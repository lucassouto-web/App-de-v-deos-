import { createHash } from "node:crypto";
import { z } from "zod";
import type { TikTokDiagnostic } from "./tiktokDiagnostic.js";
import {
  NETWORK_LABELS as labels,
  oauthKeys,
  type SocialNetwork,
} from "../src/types.js";

export type Network = SocialNetwork;
export type Account = {
  accountId: string;
  name: string;
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
  canPublish: boolean;
};
export class ProviderError extends Error {}
export const graph = "https://graph.facebook.com/v27.0";
const google = "https://oauth2.googleapis.com/token";
const tiktok = "https://open.tiktokapis.com/v2/oauth/token/";
export const pinterest = "https://api.pinterest.com/v5";
const pinScopes = [
  "user_accounts:read",
  "boards:read",
  "boards:write",
  "pins:read",
  "pins:write",
];
const upload = "https://www.googleapis.com/auth/youtube.upload";
const read = "https://www.googleapis.com/auth/youtube.readonly";
const metaScopes = [
  "pages_show_list",
  "instagram_basic",
  "instagram_content_publish",
  "pages_read_engagement",
];

function client(network: Network) {
  const prefix = network.toUpperCase();
  return {
    id:
      process.env[
        network === "tiktok" ? "TIKTOK_CLIENT_KEY" : `${prefix}_CLIENT_ID`
      ]?.trim() || "",
    secret: process.env[`${prefix}_CLIENT_SECRET`]?.trim() || "",
    config: process.env.META_CONFIG_ID?.trim() || "",
  };
}

// Names only: values never leave the server.
export function missingKeys(network: Network) {
  return oauthKeys[network].filter((name) => !process.env[name]?.trim());
}

export function configured(network: Network) {
  return missingKeys(network).length === 0;
}

export function notConfiguredMessage(network: Network) {
  const missing = missingKeys(network);
  return `O login do ${labels[network]} ainda não foi configurado no servidor${
    missing.length ? ` (falta ${missing.join(", ")})` : ""
  }. Salve as credenciais do aplicativo em App Secrets e atualize a página de Contas.`;
}

export function authorizationUrl(
  network: Network,
  redirect: string,
  state: string,
  verifier: string,
) {
  const { id, config } = client(network);
  const params = new URLSearchParams({
    redirect_uri: redirect,
    state,
    response_type: "code",
  });
  switch (network) {
    case "youtube":
      params.set("client_id", id);
      params.set("scope", `${upload} ${read}`);
      params.set("access_type", "offline");
      params.set("prompt", "consent select_account");
      params.set(
        "code_challenge",
        createHash("sha256").update(verifier).digest("base64url"),
      );
      params.set("code_challenge_method", "S256");
      return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
    case "instagram":
      params.set("client_id", id);
      params.set("config_id", config);
      return `https://www.facebook.com/v27.0/dialog/oauth?${params}`;
    case "tiktok":
      params.set("client_key", id);
      params.set("scope", "user.info.basic,video.publish");
      params.set("disable_auto_auth", "1");
      return `https://www.tiktok.com/v2/auth/authorize/?${params}`;
    case "pinterest":
      params.set("client_id", id);
      params.set("scope", pinScopes.join(","));
      return `https://www.pinterest.com/oauth/?${params}`;
  }
}

async function call<T>(
  url: string,
  schema: z.ZodType<T>,
  options: RequestInit,
  inspect?: (body: unknown) => void,
) {
  try {
    const response = await fetch(url, {
      ...options,
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
    if (response.ok || inspect) {
      const body: unknown = await response.json();
      inspect?.(body);
      if (response.ok) return schema.parse(body);
    }
  } catch {
    /* Never send upstream errors, URLs or token responses to the browser. */
  }
  throw new ProviderError(
    "A rede não confirmou a autorização. Confira o cadastro e as permissões.",
  );
}

const text = z.string().min(1);
const grant = z.object({
  access_token: text,
  refresh_token: text.optional(),
  expires_in: z.number().positive(),
  scope: z.string().optional(),
  open_id: text.optional(),
});
const auth = (token: string) => ({
  headers: { Authorization: `Bearer ${token}` },
});
const post = (fields: Record<string, string>) => ({
  method: "POST",
  body: new URLSearchParams(fields),
});

async function pinAccount(
  fields: Record<string, string>,
  previous?: Account,
): Promise<Account> {
  const { id, secret } = client("pinterest");
  const token = await call(`${pinterest}/oauth/token`, grant, {
    ...post({ ...fields, continuous_refresh: "true" }),
    headers: {
      Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`,
    },
  });
  const scopes = token.scope?.split(/[,\s]+/);
  if (!pinScopes.every((s) => scopes?.includes(s)))
    throw new ProviderError(
      "Autorize o acesso ao perfil, às pastas e aos Pins.",
    );
  const user = await call(
    `${pinterest}/user_account`,
    z.object({ id: text, username: text }),
    auth(token.access_token),
  );
  return {
    accountId: user.id,
    name: `@${user.username}`,
    canPublish: true,
    accessToken: token.access_token,
    refreshToken: token.refresh_token || previous?.refreshToken,
    expiresAt: Date.now() + token.expires_in * 1000,
  };
}

export async function boards(account: Account) {
  const schema = z.object({
    items: z.array(
      z.object({
        id: z.string().regex(/^\d{1,30}$/),
        name: text,
        is_ads_only: z.boolean().optional(),
      }),
    ),
  });
  const page = await call(
    `${pinterest}/boards?page_size=250`,
    schema,
    auth(account.accessToken),
  );
  return page.items
    .filter((b) => !b.is_ads_only)
    .map(({ id, name }) => ({ id, name }));
}

async function metaAccount(code: string, redirect: string) {
  const { id, secret } = client("instagram");
  const creds = { client_id: id, client_secret: secret };
  const endpoint = `${graph}/oauth/access_token`;
  const short = await call(
    endpoint,
    z.object({ access_token: text }),
    post({ ...creds, code, redirect_uri: redirect }),
  );
  const token = await call(
    endpoint,
    grant,
    post({
      ...creds,
      grant_type: "fb_exchange_token",
      fb_exchange_token: short.access_token,
    }),
  );
  const access = auth(token.access_token);
  const grants = await call(
    `${graph}/me/permissions`,
    z.object({ data: z.array(z.object({ permission: text, status: text })) }),
    access,
  );
  if (
    !metaScopes.every((scope) =>
      grants.data.some((g) => g.permission === scope && g.status === "granted"),
    )
  )
    throw new ProviderError(
      "Autorize o acesso à Página e à publicação de Reels.",
    );
  const pages = await call(
    `${graph}/me/accounts?fields=access_token,instagram_business_account{id,username}&limit=100`,
    z.object({
      data: z.array(
        z.object({
          access_token: text.optional(),
          instagram_business_account: z
            .object({ id: text, username: text })
            .nullish(),
        }),
      ),
      paging: z.object({ next: text.optional() }).optional(),
    }),
    access,
  );
  const linked = pages.data.filter(
    (p) => p.instagram_business_account && p.access_token,
  );
  // Never silently choose an account on behalf of a multi-page manager.
  const page = linked[0];
  if (
    linked.length !== 1 ||
    pages.paging?.next ||
    !page?.instagram_business_account ||
    !page.access_token
  )
    throw new ProviderError(
      "Na Meta, selecione uma única Página ligada ao Instagram profissional.",
    );
  return {
    accessToken: page.access_token,
    accountId: page.instagram_business_account.id,
    name: `@${page.instagram_business_account.username}`,
    expiresAt: Date.now() + token.expires_in * 1000,
    canPublish: true,
  };
}

export async function exchange(
  network: Network,
  redirect: string,
  code: string,
  verifier: string,
  diagnostic?: TikTokDiagnostic,
): Promise<Account> {
  const { id, secret } = client(network);
  const common = {
    grant_type: "authorization_code",
    client_secret: secret,
    redirect_uri: redirect,
    code,
  };
  if (network === "instagram") return metaAccount(code, redirect);
  if (network === "pinterest")
    return pinAccount({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirect,
    });
  if (network === "youtube") {
    const token = await call(
      google,
      grant,
      post({ ...common, client_id: id, code_verifier: verifier }),
    );
    const scopes = token.scope?.split(" ");
    if (!scopes?.includes(upload) || !scopes.includes(read))
      throw new ProviderError(
        "Autorize a leitura do canal e o envio de vídeos no Google.",
      );
    const channels = await call(
      "https://www.googleapis.com/youtube/v3/channels?mine=true&part=snippet",
      z.object({
        items: z.array(
          z.object({ id: text, snippet: z.object({ title: text }) }),
        ),
      }),
      auth(token.access_token),
    );
    if (channels.items.length !== 1)
      throw new ProviderError("Escolha uma conta com um canal do YouTube.");
    const channel = channels.items[0];
    return {
      accessToken: token.access_token,
      refreshToken: token.refresh_token,
      expiresAt: Date.now() + token.expires_in * 1000,
      accountId: channel.id,
      name: channel.snippet.title,
      canPublish: true,
    };
  }
  diagnostic?.begin("token");
  const token = await call(
    tiktok,
    grant,
    post({ ...common, client_key: id }),
    (body) => diagnostic?.capture(body),
  );
  if (diagnostic) diagnostic.stage = "scopes";
  const scopes = token.scope?.split(",");
  if (!scopes?.includes("user.info.basic"))
    throw new ProviderError("Autorize a identificação da conta no TikTok.");
  diagnostic?.begin("profile");
  const profile = await call(
    "https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name",
    z.object({
      data: z.object({
        user: z.object({ open_id: z.string().optional(), display_name: text }),
      }),
    }),
    auth(token.access_token),
    (body) =>
      diagnostic?.capture(body, token.access_token, token.refresh_token),
  );
  if (diagnostic) diagnostic.stage = "identifier";
  if (!token.open_id || token.open_id !== profile.data.user.open_id)
    throw new ProviderError("Confira a conta do TikTok.");
  return {
    accessToken: token.access_token,
    refreshToken: token.refresh_token,
    expiresAt: Date.now() + token.expires_in * 1000,
    accountId: token.open_id,
    name: profile.data.user.display_name,
    canPublish: scopes.includes("video.publish"),
  };
}

const revocation: Partial<Record<Network, string>> = {
  youtube: "https://oauth2.googleapis.com/revoke",
  tiktok: "https://open.tiktokapis.com/v2/oauth/revoke/",
};

// Best effort, after the local grant is already deleted. Meta page tokens can
// only be removed by the person in the Business Integrations settings.
export async function revoke(network: Network, account: Account) {
  const url = revocation[network];
  if (!url) return;
  const { id, secret } = client(network);
  const fields: Record<string, string> =
    network === "youtube"
      ? { token: account.refreshToken || account.accessToken }
      : { client_key: id, client_secret: secret, token: account.accessToken };
  try {
    const response = await fetch(url, {
      ...post(fields),
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    });
    await response.body?.cancel();
  } catch {
    /* The provider settings page remains the fallback. */
  }
}

export async function refresh(
  network: Network,
  account: Account,
): Promise<Account> {
  if (!account.refreshToken || network === "instagram")
    throw new ProviderError("Reconecte a conta.");
  if (network === "pinterest")
    return pinAccount(
      { grant_type: "refresh_token", refresh_token: account.refreshToken },
      account,
    );
  const { id, secret } = client(network);
  const token = await call(
    network === "youtube" ? google : tiktok,
    grant,
    post({
      grant_type: "refresh_token",
      refresh_token: account.refreshToken,
      client_secret: secret,
      [network === "youtube" ? "client_id" : "client_key"]: id,
    }),
  );
  if (token.open_id && token.open_id !== account.accountId)
    throw new ProviderError("Reconecte a conta.");
  const scopes = token.scope?.split(/[ ,]+/);
  return {
    ...account,
    accessToken: token.access_token,
    refreshToken: token.refresh_token || account.refreshToken,
    canPublish: scopes
      ? scopes.includes(network === "youtube" ? upload : "video.publish")
      : account.canPublish,
    expiresAt: Date.now() + token.expires_in * 1000,
  };
}
