import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { POST } from "../api/credentials.js";
import { GET } from "../api/oauth/tiktok.js";
import { sql } from "../server/db.js";
import { readTikTokDiagnostic } from "../src/tiktokDiagnostic.js";

delete process.env.DATABASE_URL;
const base = "http://localhost:5173";
process.env.APP_ORIGIN = base;
const clientKey = randomUUID();
const secret = randomUUID();
const grant = {
  access_token: randomUUID(),
  refresh_token: randomUUID(),
  open_id: randomUUID(),
  expires_in: 3600,
  scope: "user.info.basic,video.publish",
};
const logId = "20261219110000ABCDEF12345678901234";
const profile = {
  data: { user: { open_id: grant.open_id, display_name: "Perfil" } },
  error: { code: "ok", log_id: logId },
};

async function attempt() {
  process.env.TIKTOK_CLIENT_KEY = clientKey;
  process.env.TIKTOK_CLIENT_SECRET = secret;
  const response = await POST(
    new Request(`${base}/api/credentials?network=tiktok`, {
      method: "POST",
      headers: { "sec-fetch-site": "same-origin", "x-pulsepost": "1" },
    }),
  );
  assert.equal(response.status, 200);
  const state = new URL((await response.json()).url).searchParams.get("state")!;
  const code = randomUUID();
  const query = new URLSearchParams({ state, code });
  async function finish() {
    const result = await GET(new Request(`${base}/api/oauth/tiktok?${query}`));
    assert.equal(result.status, 303);
    assert.equal(await result.text(), "");
    const location = result.headers.get("location")!;
    for (const value of [
      state,
      code,
      clientKey,
      secret,
      grant.access_token,
      grant.refresh_token,
      grant.open_id,
    ]) {
      assert.ok(
        !location.includes(value),
        "O retorno não pode conter dados privados",
      );
    }
    const url = new URL(location, base);
    assert.equal(url.searchParams.get("network"), "tiktok");
    assert.deepEqual([...url.searchParams.keys()], ["oauth", "network"]);
    const fragment = new URLSearchParams(url.hash.split("?")[1]);
    return {
      result: url.searchParams.get("oauth"),
      detail: readTikTokDiagnostic(fragment),
      fragment,
    };
  }
  return { query, finish };
}

test("TikTok: erro OAuth plano, diagnóstico do segredo efetivo e retorno de uso único", async (t) => {
  const mock = t.mock.method(globalThis, "fetch", async () =>
    Response.json(
      {
        error: "invalid_client",
        error_description: secret,
        log_id: logId,
      },
      { status: 400 },
    ),
  );
  for (const [value, isName, empty, nonAlphanumeric] of [
    ["TIKTOK_CLIENT_SECRET", true, false, true],
    [" \n", false, true, false],
    [" \tAbC123\n", false, false, false],
    [secret, false, false, true],
  ] as const) {
    const { finish } = await attempt();
    process.env.TIKTOK_CLIENT_SECRET = value;
    const { result, detail, fragment } = await finish();
    assert.equal(result, "failed");
    assert.ok(!fragment.toString().includes(value.trim()) || empty);
    assert.deepEqual(detail, {
      stage: "Troca do token",
      error: empty ? undefined : "invalid_client",
      logId: empty ? undefined : logId,
      checks: { isName, empty, nonAlphanumeric },
    });
    const replay = await finish();
    assert.equal(replay.result, "invalid");
    assert.equal(replay.fragment.size, 0);
  }
  assert.equal(mock.mock.callCount(), 3);
});

test("TikTok: escopos, leitura do perfil, identificação, salvamento e modo manual", async (t) => {
  const replies: Response[] = [];
  t.mock.method(globalThis, "fetch", async () => replies.shift());
  async function run(...responses: Response[]) {
    replies.push(...responses);
    const { finish } = await attempt();
    const outcome = await finish();
    assert.equal(replies.length, 0);
    assert.equal(outcome.fragment.has("checks"), false);
    return outcome;
  }
  const scope = await run(
    Response.json({ ...grant, scope: "video.publish", log_id: logId }),
  );
  assert.equal(scope.detail?.stage, "Escopos");
  assert.equal(scope.detail?.logId, logId);
  assert.equal(scope.detail?.error, undefined);
  const read = await run(
    Response.json(grant),
    Response.json({
      error: {
        code: "scope_not_authorized",
        message: grant.access_token,
        log_id: logId,
      },
    }),
  );
  assert.equal(read.detail?.stage, "Leitura do perfil");
  assert.equal(read.detail?.error, "scope_not_authorized");
  assert.equal(read.detail?.logId, logId);
  const mismatch = await run(
    Response.json({ ...grant, open_id: randomUUID() }),
    Response.json(profile),
  );
  assert.equal(mismatch.detail?.stage, "Identificador da conta");
  assert.equal(mismatch.detail?.error, undefined);
  assert.equal(mismatch.detail?.logId, logId);
  const manual = await run(
    Response.json({ ...grant, scope: "user.info.basic" }),
    Response.json(profile),
  );
  assert.equal(manual.result, "connected");
  assert.equal(manual.fragment.size, 0);
  await sql(
    "ALTER TABLE social_accounts ADD CONSTRAINT simulate_save_failure CHECK (false) NOT VALID",
  );
  try {
    const saved = await run(Response.json(grant), Response.json(profile));
    assert.equal(saved.detail?.stage, "Salvamento");
    assert.equal(saved.detail?.error, undefined);
    assert.equal(saved.detail?.logId, logId);
  } finally {
    await sql(
      "ALTER TABLE social_accounts DROP CONSTRAINT simulate_save_failure",
    );
  }
});

test("TikTok: falhas de rede e campos refletidos não expõem dados privados", async (t) => {
  const replies: Response[] = [];
  t.mock.method(globalThis, "fetch", async () => {
    const response = replies.shift();
    if (!response) throw new Error(secret);
    return response;
  });
  for (const stage of ["Troca do token", "Leitura do perfil"]) {
    const { finish } = await attempt();
    if (stage === "Leitura do perfil")
      replies.push(Response.json({ ...grant, log_id: logId }));
    const { detail } = await finish();
    assert.equal(detail?.stage, stage);
    assert.equal(detail?.error, undefined);
    assert.equal(detail?.logId, undefined);
  }
  for (const field of [
    "code",
    "state",
    "access_token",
    "refresh_token",
    "key",
    "secret",
  ]) {
    const { query, finish } = await attempt();
    const value =
      query.get(field) ??
      (field === "key"
        ? clientKey
        : field === "secret"
          ? secret
          : field === "access_token"
            ? grant.access_token
            : grant.refresh_token);
    replies.push(
      Response.json(grant),
      Response.json(
        {
          error: { code: value, log_id: value, message: value },
        },
        { status: 401 },
      ),
    );
    const { detail } = await finish();
    assert.equal(detail?.error, undefined);
    assert.equal(detail?.logId, undefined);
  }
  const denied = await attempt();
  denied.query.set("error", "access_denied");
  denied.query.set("log_id", denied.query.get("code")!);
  const { detail, result } = await denied.finish();
  assert.equal(result, "denied");
  assert.equal(detail?.error, "access_denied");
  assert.equal(detail?.logId, undefined);
  assert.equal(detail?.checks, undefined);
});
