import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test, type TestContext } from "node:test";
import { getIdentity } from "../cursor/identity.ts";
import { finish, start, statuses } from "../server/accounts.ts";
import { sql } from "../server/db.ts";
import { handle } from "../server/http.ts";
import { enqueue, list, tick } from "../server/jobs.ts";
import { appendPart, createVideo, readVideo } from "../server/videos.ts";

delete process.env.DATABASE_URL;
const base = "http://localhost:5173";
const headers = { "x-pulsepost": "1", "sec-fetch-site": "same-origin" };
const local = (path: string, method = "GET") =>
  handle(new Request(base + path, { method, headers }));
const scope =
  "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly";
const bytes = Buffer.from("0000ftypisom");
const viewer = await getIdentity(new Headers());
assert.ok(viewer.verified && viewer.kind === "person");
const httpOwner = `${viewer.stage}:${viewer.sub}`;

function mock(t: TestContext, ...responses: (Response | Promise<Response>)[]) {
  const calls: string[] = [];
  const method = t.mock.method(globalThis, "fetch", async (url: string) => {
    calls.push(String(url));
    const next = responses.shift();
    if (!next) throw new Error("Requisição inesperada");
    return next;
  });
  return { calls, restore: () => method.mock.restore() };
}

async function connectYoutube(t: TestContext, owner: string) {
  const fetch = mock(
    t,
    Response.json({ access_token: randomUUID(), expires_in: 3600, scope }),
    Response.json({ items: [{ id: "c", snippet: { title: "Canal" } }] }),
  );
  const params = new URL((await start(owner, "youtube")).url).searchParams;
  params.set("code", "code");
  assert.equal(await finish(owner, "youtube", params), "connected");
  fetch.restore();
  return (await statuses(owner)).find((a) => a.network === "youtube")!;
}

async function uploaded(owner: string) {
  const video = await createVideo(owner, {
    originalName: "Video.mp4",
    mimeType: "video/mp4",
    size: bytes.length,
  });
  await appendPart(
    owner,
    new URLSearchParams({ id: video.id, offset: "0" }),
    new Request(base, { method: "PUT", body: bytes }),
  );
  return video.id;
}

async function queueYoutube(t: TestContext, owner: string) {
  const account = await connectYoutube(t, owner);
  return enqueue(owner, {
    videoId: await uploaded(owner),
    title: "Vídeo",
    caption: "",
    duration: 5,
    networks: ["youtube"],
    connections: { youtube: account.connectionId },
    youtubePrivacy: "private",
  });
}

test("OAuth não configurado: mensagem em PT-BR com os nomes das chaves, nunca valores", async () => {
  delete process.env.YOUTUBE_CLIENT_ID;
  process.env.YOUTUBE_CLIENT_SECRET = "valor-secreto";
  const response = await local("/api/credentials?network=youtube", "POST");
  assert.equal(response.status, 400);
  const { error } = await response.json();
  assert.match(error, /login do YouTube ainda não foi configurado/);
  assert.match(error, /YOUTUBE_CLIENT_ID/);
  assert.doesNotMatch(error, /YOUTUBE_CLIENT_SECRET|valor-secreto/);

  const accounts = await (await local("/api/credentials")).json();
  const youtube = accounts.find((a: { network: string }) => a.network === "youtube");
  assert.equal(youtube.configured, false);
  assert.deepEqual(youtube.missingKeys, ["YOUTUBE_CLIENT_ID"]);
  assert.doesNotMatch(JSON.stringify(accounts), /valor-secreto/);

  const creator = await local("/api/creator");
  assert.equal(creator.status, 400);
  assert.match((await creator.json()).error, /TikTok ainda não foi configurado/);
});

test("OAuth: chaves removidas entre o início e o retorno resultam em 'unconfigured'", async () => {
  process.env.YOUTUBE_CLIENT_ID = "test-client";
  process.env.YOUTUBE_CLIENT_SECRET = randomUUID();
  const params = new URL((await start("viewer", "youtube")).url).searchParams;
  params.set("code", "code");
  delete process.env.YOUTUBE_CLIENT_ID;
  assert.equal(await finish("viewer", "youtube", params), "unconfigured");
  process.env.YOUTUBE_CLIENT_ID = "test-client";
});

test("upload: o navegador consulta o progresso para retomar e descarta envios abandonados", async () => {
  const owner = httpOwner;
  const video = await createVideo(owner, {
    originalName: "Video.mp4",
    mimeType: "video/mp4",
    size: bytes.length,
  });
  const status = () => local(`/api/upload?id=${video.id}`);
  assert.deepEqual(await (await status()).json(), {
    received: 0,
    size: bytes.length,
  });
  await appendPart(
    owner,
    new URLSearchParams({ id: video.id, offset: "0" }),
    new Request(base, { method: "PUT", body: bytes }),
  );
  assert.equal((await (await status()).json()).received, bytes.length);
  assert.equal((await local(`/api/upload?id=${video.id}`, "DELETE")).status, 204);
  const gone = await status();
  assert.equal(gone.status, 400);
  assert.match((await gone.json()).error, /Selecione o arquivo novamente/);
});

test("upload: descartar não remove vídeos que já estão na fila", async (t) => {
  const owner = httpOwner;
  const item = await queueYoutube(t, owner);
  assert.equal(
    (await local(`/api/upload?id=${item.videoId}`, "DELETE")).status,
    204,
  );
  assert.equal((await readVideo(owner, item.videoId)).bytes.length, bytes.length);
});

test("fila: informa quando há outra rede pronta e quando não há trabalho", async (t) => {
  const owner = "multi";
  const account = await connectYoutube(t, owner);
  await enqueue(owner, {
    videoId: await uploaded(owner),
    title: "Vídeo",
    caption: "",
    duration: 5,
    networks: ["tiktok", "youtube"],
    connections: { tiktok: null, youtube: account.connectionId },
    youtubePrivacy: "private",
  });
  assert.deepEqual(await tick(owner), { processed: true, more: true });
  mock(t, new Response(null, { status: 401 }));
  assert.deepEqual(await tick(owner), { processed: true, more: false });
  const [publication] = await list(owner, false);
  assert.equal(publication.status, "failed");
  assert.equal(publication.results[0].status, "manual_required");
  assert.match(publication.results[1].errorLog!, /Reconecte a conta/);
  assert.deepEqual(await tick(owner), { processed: false, more: false });
});

test("fila: envio interrompido não é repetido; consulta de status interrompida é retomada", async (t) => {
  const owner = "interrupted";
  await queueYoutube(t, owner);
  const stale = `UPDATE publications SET locked_at=now()-interval '11 minutes',
    lock_id=gen_random_uuid() WHERE owner=$1`;
  await sql(stale, [owner]);
  const fetch = mock(t);
  await tick(owner);
  assert.equal(fetch.calls.length, 0);
  const [failed] = await list(owner, false);
  assert.equal(failed.status, "failed");
  assert.match(failed.results[0].errorLog!, /interrompido/);
  fetch.restore();

  const check = await queueYoutube(t, "checking");
  await sql(
    `UPDATE publications SET details=jsonb_set(details,'{results,0}',$2::jsonb)
    WHERE owner=$1`,
    [
      "checking",
      JSON.stringify({
        ...check.results[0],
        status: "processing",
        externalId: "video_1",
      }),
    ],
  );
  await sql(stale, ["checking"]);
  const resumed = mock(
    t,
    Response.json({ items: [{ status: { uploadStatus: "processed" } }] }),
  );
  await tick("checking");
  assert.equal(resumed.calls.length, 1);
  assert.match(resumed.calls[0], /youtube\/v3\/videos\?part=status&id=video_1$/);
  assert.equal((await list("checking", false))[0].status, "sent");
});

test("fila: um worker com bloqueio expirado não sobrescreve o trabalho seguinte", async (t) => {
  const owner = "slow";
  await queueYoutube(t, owner);
  let release!: (response: Response) => void;
  const blocked = new Promise<Response>((resolve) => (release = resolve));
  const fetch = mock(t, blocked);
  const running = tick(owner);
  while (!fetch.calls.length) await new Promise((r) => setTimeout(r, 5));
  await sql("UPDATE publications SET lock_id=gen_random_uuid() WHERE owner=$1", [
    owner,
  ]);
  release(new Response(null, { status: 401 }));
  assert.deepEqual(await running, { processed: true, more: false });
  const [publication] = await list(owner, false);
  assert.equal(publication.status, "processing");
  assert.equal(publication.results[0].status, "pending");
});
