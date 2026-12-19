import {
  createCipheriv,
  createDecipheriv,
  createHash,
  hkdfSync,
  randomBytes,
  randomUUID,
} from "node:crypto";
import {
  networks,
  publishedCallback,
  publishedOrigin,
  type CredentialsPublicStatus,
} from "../src/types.js";
import { sql } from "./db.js";
import type { TikTokDiagnostic } from "./tiktokDiagnostic.js";
import {
  authorizationUrl,
  configured,
  exchange,
  missingKeys,
  notConfiguredMessage,
  refresh,
  revoke,
  type Network,
  type Account,
} from "./providers.js";

export { networks };
export class InputError extends Error {}
type Row = { network: Network; connection_id: string; sealed: string };

// Never trust the proxy's Host or a redirect URI supplied by the browser.
export function appOrigin() {
  return process.env.CURSOR_APP_ID || process.env.VERCEL
    ? publishedOrigin
    : process.env.APP_ORIGIN || "http://localhost:5173";
}

function callback(network: Network) {
  const origin = appOrigin();
  return origin === publishedOrigin
    ? publishedCallback(network)
    : new URL(`/api/oauth/${network}`, origin).href;
}

// Derive a distinct key per provider and viewer. A database dump alone cannot
// decrypt grants; rotating a provider's client secret requires reconnecting.
function key(owner: string, network: Network) {
  const secret = process.env[`${network.toUpperCase()}_CLIENT_SECRET`]?.trim();
  if (!secret) throw new InputError(notConfiguredMessage(network));
  return Buffer.from(
    hkdfSync("sha256", secret, owner, `pulsepost:${network}:v1`, 32),
  );
}

function seal(owner: string, network: Network, account: Account) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(owner, network), iv);
  const data = Buffer.concat([
    cipher.update(JSON.stringify(account)),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64");
}

function open(owner: string, row: Row): Account {
  const data = Buffer.from(row.sealed, "base64");
  const decipher = createDecipheriv(
    "aes-256-gcm",
    key(owner, row.network),
    data.subarray(0, 12),
  );
  decipher.setAuthTag(data.subarray(12, 28));
  return JSON.parse(
    Buffer.concat([
      decipher.update(data.subarray(28)),
      decipher.final(),
    ]).toString(),
  );
}

const hash = (state: string) =>
  createHash("sha256").update(state).digest("hex");

export async function start(owner: string, network: Network) {
  if (!configured(network)) throw new InputError(notConfiguredMessage(network));
  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(48).toString("base64url");
  const url = authorizationUrl(network, callback(network), state, verifier);
  await sql(
    `INSERT INTO oauth_attempts VALUES ($1,$2,$3,$4,now()+interval '10 minutes')
    ON CONFLICT (owner,network) DO UPDATE SET state_hash=excluded.state_hash,
    verifier=excluded.verifier, expires_at=excluded.expires_at`,
    [owner, network, hash(state), verifier],
  );
  return { url };
}

export async function finish(
  owner: string,
  network: Network,
  query: URLSearchParams,
  diagnostic?: TikTokDiagnostic,
) {
  const state = query.get("state");
  if (!state || state.length !== 43) return "invalid";
  const [attempt] = await sql<{ verifier: string }>(
    `DELETE FROM oauth_attempts
    WHERE owner=$1 AND network=$2 AND state_hash=$3 AND expires_at>now() RETURNING verifier`,
    [owner, network, hash(state)],
  );
  if (!attempt) return "invalid";
  if (query.has("error") || query.has("error_reason")) {
    diagnostic?.begin("authorization");
    diagnostic?.capture({
      error: query.get("error"),
      log_id: query.get("log_id"),
    });
    return "denied";
  }
  if (!configured(network)) {
    // Credentials may have changed after login started. Do not send an
    // empty secret to TikTok, but explain the failed exchange precondition.
    if (diagnostic && !process.env.TIKTOK_CLIENT_SECRET?.trim()) {
      diagnostic.begin("token");
      return "failed";
    }
    return "unconfigured";
  }
  const code = query.get("code");
  if (!code || code.length > 4096) return "invalid";
  const account = await exchange(
    network,
    callback(network),
    code,
    attempt.verifier,
    diagnostic,
  );
  if (diagnostic) diagnostic.stage = "save";
  await sql(
    `INSERT INTO social_accounts VALUES ($1,$2,$3,$4)
    ON CONFLICT (owner,network) DO UPDATE SET sealed=excluded.sealed, connection_id=excluded.connection_id`,
    [owner, network, randomUUID(), seal(owner, network, account)],
  );
  return "connected";
}

export async function disconnect(owner: string, network: Network) {
  const account = await getAccount(owner, network).catch(() => undefined);
  await sql(
    `WITH pending AS (DELETE FROM oauth_attempts WHERE owner=$1 AND network=$2)
    DELETE FROM social_accounts WHERE owner=$1 AND network=$2`,
    [owner, network],
  );
  if (account) await revoke(network, account);
}

export async function statuses(
  owner: string,
): Promise<CredentialsPublicStatus[]> {
  const rows = await sql<Row>("SELECT * FROM social_accounts WHERE owner=$1", [
    owner,
  ]);
  return networks.map((network) => {
    const row = rows.find((r) => r.network === network);
    let account: Account | undefined;
    if (row && configured(network)) {
      try {
        account = open(owner, row);
      } catch {
        /* rotated secret */
      }
    }
    const connected =
      !!account && (account.expiresAt > Date.now() || !!account.refreshToken);
    return {
      network,
      configured: configured(network),
      missingKeys: missingKeys(network),
      connected,
      canPublish: connected && !!account?.canPublish,
      connectionId: row?.connection_id ?? null,
      name: account?.name ?? null,
      redirectUri: callback(network),
      needsReconnect: !!row && !connected,
    };
  });
}

export async function getAccount(
  owner: string,
  network: Network,
  expectedId?: string | null,
) {
  const [row] = await sql<Row>(
    "SELECT * FROM social_accounts WHERE owner=$1 AND network=$2",
    [owner, network],
  );
  if (!configured(network)) throw new InputError(notConfiguredMessage(network));
  if (!row || (expectedId !== undefined && row.connection_id !== expectedId))
    throw new InputError(
      "Conta desconectada ou alterada. Confira a aba Contas.",
    );
  try {
    const account = open(owner, row);
    const margin = account.refreshToken ? 120000 : 0;
    if (account.expiresAt > Date.now() + margin) return account;
    const renewed = await refresh(network, account);
    if (renewed.accountId !== account.accountId) throw new Error();
    const saved = await sql(
      `UPDATE social_accounts SET sealed=$4
      WHERE owner=$1 AND network=$2 AND connection_id=$3 AND sealed=$5 RETURNING connection_id`,
      [
        owner,
        network,
        row.connection_id,
        seal(owner, network, renewed),
        row.sealed,
      ],
    );
    if (!saved.length) throw new Error();
    return renewed;
  } catch {
    throw new InputError(
      "Não foi possível renovar o acesso. Reconecte a conta.",
    );
  }
}
