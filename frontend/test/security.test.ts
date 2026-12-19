import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { randomUUID } from "node:crypto";
import { disconnect, finish, start, statuses } from "../server/accounts.ts";
import { sql } from "../server/db.ts";
import { handle } from "../server/http.ts";
import { createVideo } from "../server/videos.ts";
import { loginUrl } from "../src/api/client.ts";

delete process.env.DATABASE_URL;
delete process.env.APP_ORIGIN;
process.env.YOUTUBE_CLIENT_ID = "test-client";
process.env.YOUTUBE_CLIENT_SECRET = randomUUID();
process.env.TIKTOK_CLIENT_KEY = "test-client";
process.env.TIKTOK_CLIENT_SECRET = randomUUID();

const base = "http://localhost:5173";
const same = { "x-pulsepost": "1", "sec-fetch-site": "same-origin" };
const scope =
  "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly";
const call = (
  url: string,
  init: RequestInit & { duplex?: "half" } = {},
  headers: Record<string, string> = same,
) =>
  handle(
    new Request(url.startsWith("http") ? url : base + url, {
      ...init,
      headers: { ...headers, ...(init.headers as Record<string, string>) },
    }),
  );

function mock(t: TestContext, ...responses: unknown[]) {
  const calls: Request[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    calls.push(new Request(url, init));
    const next = responses.shift();
    if (next instanceof Error) throw next;
    return next instanceof Response ? next : Response.json(next);
  });
  return calls;
}

function endless(size: number) {
  let pulled = 0;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      pulled++;
      controller.enqueue(new Uint8Array(size));
    },
  });
  return { stream, pulled: () => pulled };
}

async function connect(owner: string, network: "youtube" | "tiktok") {
  const params = new URL((await start(owner, network)).url).searchParams;
  params.set("code", "code");
  assert.equal(await finish(owner, network, params), "connected");
}

test("o visitante simulado só existe em loopback ou na origem local configurada", async () => {
  for (const host of ["rebind.attacker.example:3001", "192.168.0.10:3001"]) {
    const response = await call(`http://${host}/api/credentials`);
    assert.equal(response.status, 401, host);
    const callback = await call(`http://${host}/api/oauth/youtube?state=x`);
    assert.equal(callback.status, 401, host);
  }
  for (const host of ["localhost:5173", "127.0.0.1:3001", "[::1]:3001"])
    assert.equal(
      (await call(`http://${host}/api/credentials`)).status,
      200,
      host,
    );
  process.env.APP_ORIGIN = "https://tunnel.example.dev";
  try {
    assert.equal(
      (await call("https://tunnel.example.dev/api/credentials")).status,
      200,
    );
  } finally {
    delete process.env.APP_ORIGIN;
  }
});

test("a API recusa outros sites, inclusive leituras, e aceita o retorno do provedor", async () => {
  for (const site of ["cross-site", "same-site"]) {
    for (const [path, method] of [
      ["/api/credentials", "GET"],
      ["/api/publications", "GET"],
      ["/api/creator", "GET"],
      ["/api/queue", "POST"],
    ])
      assert.equal(
        (await call(path, { method }, { ...same, "sec-fetch-site": site }))
          .status,
        403,
        `${site} ${method} ${path}`,
      );
  }
  const write = (headers: Record<string, string>) =>
    call("/api/queue", { method: "POST" }, headers);
  assert.equal((await write({ "sec-fetch-site": "same-origin" })).status, 403);
  assert.equal((await write({ "x-pulsepost": "1" })).status, 403);
  assert.equal(
    (await write({ "x-pulsepost": "1", origin: "null" })).status,
    403,
  );
  assert.equal(
    (await write({ "x-pulsepost": "1", origin: "https://old.browser" })).status,
    204,
  );
  assert.equal((await write(same)).status, 204);
  const read = await call("/api/credentials");
  assert.equal(read.status, 200);
  assert.equal(read.headers.get("cache-control"), "private, no-store");
  assert.equal(read.headers.get("x-content-type-options"), "nosniff");
  const callback = await call(
    "/api/oauth/youtube?state=x&code=y",
    {},
    { "sec-fetch-site": "cross-site", "sec-fetch-mode": "navigate" },
  );
  assert.equal(callback.status, 303);
  assert.equal(
    callback.headers.get("location"),
    "/?oauth=invalid&network=youtube#/credenciais",
  );
});

test("JSON e partes do upload são limitados pelos bytes lidos, não pelo Content-Length", async () => {
  const json = endless(16 * 1024);
  const response = await call("/api/publications", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: json.stream,
    duplex: "half",
  });
  assert.equal(response.status, 400);
  assert.ok(json.pulled() < 8, `leu ${json.pulled()} blocos de 16 KiB`);

  const video = await (
    await call("/api/upload", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        originalName: "a.mp4",
        mimeType: "video/mp4",
        size: 64 * 1024 * 1024,
      }),
    })
  ).json();
  const part = endless(1024 * 1024);
  const upload = await call(`/api/upload?id=${video.id}&offset=0`, {
    method: "PUT",
    body: part.stream,
    duplex: "half",
  });
  assert.equal(upload.status, 400);
  assert.match((await upload.json()).error, /muito grande/);
  assert.ok(part.pulled() < 8, `leu ${part.pulled()} MiB`);
  const [row] = await sql<{ received: number }>(
    "SELECT received FROM videos WHERE id=$1",
    [video.id],
  );
  assert.equal(row.received, 0);
});

test("a cota de vídeos usa vagas únicas por usuário e reaproveita vagas liberadas", async () => {
  const owner = "quota";
  const meta = { originalName: "v.mp4", mimeType: "video/mp4", size: 12 };
  const results = await Promise.allSettled(
    Array.from({ length: 15 }, () => createVideo(owner, meta)),
  );
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 12);
  await assert.rejects(createVideo(owner, meta), /Limite/);
  await assert.rejects(
    sql(
      `INSERT INTO videos(owner,id,filename,mime,size,slot)
      VALUES ($1,$2,'x','video/mp4',12,0)`,
      [owner, randomUUID()],
    ),
  );
  await sql("DELETE FROM videos WHERE owner=$1 AND slot=5", [owner]);
  const { id } = await createVideo(owner, meta);
  const [row] = await sql<{ slot: number }>(
    "SELECT slot FROM videos WHERE owner=$1 AND id=$2",
    [owner, id],
  );
  assert.equal(row.slot, 5);
  assert.equal((await createVideo("someone-else", meta)).size, 12);
});

test("nomes de arquivo perdem caracteres de controle e de inversão de direção", async () => {
  const meta = { mimeType: "video/mp4", size: 12 };
  const video = await createVideo("names", {
    ...meta,
    originalName: " clip\u202Egnp.mp4\u0000\n",
  });
  assert.equal(video.originalName, "clipgnp.mp4");
  const [row] = await sql<{ filename: string }>(
    "SELECT filename FROM videos WHERE id=$1",
    [video.id],
  );
  assert.equal(row.filename, "clipgnp.mp4");
  await assert.rejects(
    createVideo("names", { ...meta, originalName: "\u202E\u0007" }),
  );
});

test("Google: desconectar apaga o vínculo e revoga o acesso sem token na URL", async (t) => {
  const refreshToken = randomUUID();
  const calls = mock(
    t,
    {
      access_token: randomUUID(),
      refresh_token: refreshToken,
      expires_in: 3600,
      scope,
    },
    { items: [{ id: "one", snippet: { title: "Canal" } }] },
    new Response(null, { status: 200 }),
  );
  await connect("revoker", "youtube");
  await disconnect("revoker", "youtube");
  assert.equal(calls.length, 3);
  assert.equal(calls[2].url, "https://oauth2.googleapis.com/revoke");
  assert.equal(calls[2].method, "POST");
  assert.equal(calls[2].redirect, "error");
  assert.equal(
    new URLSearchParams(await calls[2].text()).get("token"),
    refreshToken,
  );
  assert.ok(!calls[2].url.includes(refreshToken));
  assert.equal((await statuses("revoker"))[0].connectionId, null);
});

test("TikTok: a revogação usa o endpoint oficial e falhas não impedem a desconexão", async (t) => {
  const accessToken = randomUUID();
  const calls = mock(
    t,
    {
      access_token: accessToken,
      refresh_token: randomUUID(),
      open_id: "123",
      scope: "user.info.basic,video.publish",
      expires_in: 3600,
    },
    { data: { user: { open_id: "123", display_name: "Perfil" } } },
    new Error("offline"),
  );
  await connect("revoker", "tiktok");
  await disconnect("revoker", "tiktok");
  assert.equal(calls[2].url, "https://open.tiktokapis.com/v2/oauth/revoke/");
  const body = new URLSearchParams(await calls[2].text());
  assert.equal(body.get("token"), accessToken);
  assert.equal(body.get("client_key"), "test-client");
  assert.equal(
    (await sql("SELECT 1 FROM social_accounts WHERE owner='revoker'")).length,
    0,
  );
});

test("falhas do provedor não chegam aos logs nem ao redirecionamento", async (t) => {
  const secret = `tok-${randomUUID()}`;
  const logs = (["log", "info", "warn", "error", "debug"] as const).map(
    (name) => t.mock.method(console, name, () => {}),
  );
  mock(t, new Response(JSON.stringify({ error: secret }), { status: 400 }));
  const auth = new URL(
    (
      await (
        await call("/api/credentials?network=youtube", { method: "POST" })
      ).json()
    ).url,
  );
  const response = await call(
    `/api/oauth/youtube?state=${auth.searchParams.get("state")}&code=${secret}`,
  );
  assert.equal(
    response.headers.get("location"),
    "/?oauth=failed&network=youtube#/credenciais",
  );
  assert.ok(logs.every((log) => log.mock.callCount() === 0));
});

test("o cliente só navega para a página HTTPS de login da própria rede", () => {
  assert.equal(
    loginUrl("youtube", "https://accounts.google.com/o/oauth2/v2/auth?state=a"),
    "https://accounts.google.com/o/oauth2/v2/auth?state=a",
  );
  assert.ok(
    loginUrl("instagram", "https://www.facebook.com/v27.0/dialog/oauth"),
  );
  assert.ok(loginUrl("tiktok", "https://www.tiktok.com/v2/auth/authorize/"));
  for (const value of [
    "javascript:alert(document.domain)",
    "data:text/html,<script>alert(1)</script>",
    "http://accounts.google.com/o/oauth2/v2/auth",
    "https://accounts.google.com.evil.example/",
    "https://accounts.google.com:8443/",
    "https://www.tiktok.com/v2/auth/authorize/",
    "//evil.example/",
    undefined,
    42,
  ])
    assert.throws(
      () => loginUrl("youtube", value),
      /inesperado/,
      String(value),
    );
});
