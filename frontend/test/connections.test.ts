import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { createHash, randomUUID } from "node:crypto";
import {
  finish,
  getAccount,
  start,
  statuses,
  disconnect,
} from "../server/accounts.ts";
import { sql } from "../server/db.ts";
import { handle } from "../server/http.ts";
import { enqueue, list, tick, cancel } from "../server/jobs.ts";
import { appendPart, createVideo, readVideo } from "../server/videos.ts";
import { exchange, refresh } from "../server/providers.ts";

delete process.env.DATABASE_URL;
const base = "http://localhost:5173";
const owner = "test";
const scope =
  "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly";
const headers = { "x-pulsepost": "1", "sec-fetch-site": "same-origin" };
const local = (path: string, method = "GET") =>
  handle(new Request(base + path, { method, headers }));
function mock(t: TestContext, ...responses: unknown[]) {
  const calls: Request[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    calls.push(new Request(url, init));
    return Response.json(responses.shift());
  });
  return calls;
}

test("missing keys, cross-site attempts and invalid callbacks never connect", async () => {
  delete process.env.YOUTUBE_CLIENT_ID;
  assert.equal(
    (await local("/api/credentials?network=youtube", "POST")).status,
    400,
  );
  const unsafe = new Request(`${base}/api/credentials?network=youtube`, {
    method: "POST",
    headers: { ...headers, "sec-fetch-site": "cross-site" },
  });
  assert.equal((await handle(unsafe)).status, 403);
  const response = await local("/api/oauth/youtube?code=untrusted");
  assert.equal(response.status, 303);
  assert.equal(
    response.headers.get("location"),
    "/?oauth=invalid&network=youtube#/credenciais",
  );
  assert.equal(
    (await local("/api/credentials")).headers.get("cache-control"),
    "private, no-store",
  );
});

test("Google: state tied to person and network, one use, PKCE, encrypted storage, no tokens in browser", async (t) => {
  process.env.YOUTUBE_CLIENT_ID = "test-client";
  process.env.YOUTUBE_CLIENT_SECRET = randomUUID();
  const token = randomUUID();
  const calls = mock(
    t,
    {
      access_token: token,
      refresh_token: randomUUID(),
      expires_in: 3600,
      scope,
    },
    { items: [{ id: "one", snippet: { title: "Canal" } }] },
  );
  const auth = new URL((await start(owner, "youtube")).url);
  assert.equal(auth.hostname, "accounts.google.com");
  const state = auth.searchParams.get("state")!;
  const query = new URLSearchParams({ state, code: "test" });
  assert.equal(await finish("other", "youtube", query), "invalid");
  assert.equal(await finish(owner, "instagram", query), "invalid");
  assert.equal(await finish(owner, "youtube", query), "connected");
  assert.equal(await finish(owner, "youtube", query), "invalid");
  const verifier = new URLSearchParams(await calls[0].text()).get(
    "code_verifier",
  )!;
  assert.equal(
    createHash("sha256").update(verifier).digest("base64url"),
    auth.searchParams.get("code_challenge"),
  );
  assert.equal(calls.length, 2);
  const publicInfo = await statuses(owner);
  assert.equal(publicInfo[0].name, "Canal");
  assert.ok(!JSON.stringify(publicInfo).includes(token));
  assert.ok(
    !JSON.stringify(await sql("SELECT * FROM social_accounts")).includes(token),
  );
  assert.equal((await getAccount(owner, "youtube")).accessToken, token);
  assert.equal((await statuses("other"))[0].connected, false);
  await assert.rejects(getAccount(owner, "youtube", randomUUID()));
  await disconnect(owner, "youtube");
  await assert.rejects(getAccount(owner, "youtube"));
});

test("cancelled, expired and failed attempts cannot become connections", async (t) => {
  const calls = mock(t, { error: "denied" });
  for (const result of ["denied", "invalid", "failed"]) {
    const auth = new URL(
      (await (await local("/api/credentials?network=youtube", "POST")).json())
        .url,
    );
    const state = auth.searchParams.get("state");
    if (result === "invalid")
      await sql(
        "UPDATE oauth_attempts SET expires_at=now()-interval '1 second'",
      );
    const response = await local(
      `/api/oauth/youtube?state=${state}&${result === "denied" ? "error=access_denied" : "code=secret"}`,
    );
    assert.equal(
      response.headers.get("location"),
      `/?oauth=${result}&network=youtube#/credenciais`,
    );
  }
  assert.equal(calls.length, 1);
  assert.equal((await sql("SELECT * FROM social_accounts")).length, 0);
});

test("Meta: Facebook Login for Business, granted permissions and exactly one professional profile", async (t) => {
  process.env.INSTAGRAM_CLIENT_ID = "test-client";
  process.env.INSTAGRAM_CLIENT_SECRET = randomUUID();
  process.env.META_CONFIG_ID = "123";
  const auth = new URL((await start(owner, "instagram")).url);
  assert.equal(auth.searchParams.get("config_id"), "123");
  const page = {
    access_token: randomUUID(),
    instagram_business_account: { id: "222", username: "canal" },
  };
  const grants = [
    { access_token: "short" },
    { access_token: "long", expires_in: 3600 },
    {
      data: [
        "pages_show_list",
        "instagram_basic",
        "instagram_content_publish",
        "pages_read_engagement",
      ].map((permission) => ({ permission, status: "granted" })),
    },
  ];
  mock(t, ...grants, { data: [page] }, ...grants, { data: [page, page] });
  const result = await exchange("instagram", base, "code", "verifier");
  assert.equal(result.name, "@canal");
  assert.equal(result.accessToken, page.access_token);
  await assert.rejects(
    exchange("instagram", base, "code", "verifier"),
    /única Página/,
  );
});

test("TikTok: no publish scope means manual; rotated refresh token replaces prior grant", async (t) => {
  process.env.TIKTOK_CLIENT_KEY = "test-client";
  process.env.TIKTOK_CLIENT_SECRET = randomUUID();
  const auth = new URL((await start(owner, "tiktok")).url);
  assert.equal(auth.searchParams.get("scope"), "user.info.basic,video.publish");
  const grant = {
    access_token: randomUUID(),
    refresh_token: randomUUID(),
    open_id: "123",
    scope: "user.info.basic",
    expires_in: 3600,
  };
  const rotated = randomUUID();
  mock(
    t,
    grant,
    { data: { user: { open_id: "123", display_name: "Perfil" } } },
    { ...grant, refresh_token: rotated },
  );
  const account = await exchange("tiktok", base, "code", "verifier");
  assert.equal(account.canPublish, false);
  assert.equal((await refresh("tiktok", account)).refreshToken, rotated);
});

test("upload, queue, scheduling and cancellation are isolated by viewer; no duplicate submissions", async () => {
  const bytes = Buffer.from("0000ftypisom");
  const options = {
    title: "Teste",
    caption: "Texto",
    duration: 2,
    networks: ["tiktok"],
    connections: { tiktok: null },
    youtubePrivacy: "private",
  };
  for (const schedule of [true, false]) {
    const video = await createVideo(owner, {
      originalName: "Teste.mp4",
      mimeType: "video/mp4",
      size: bytes.length,
    });
    const query = new URLSearchParams({ id: video.id, offset: "0" });
    const request = () => new Request(base, { method: "PUT", body: bytes });
    await assert.rejects(appendPart("other", query, request()));
    await appendPart(owner, query, request());
    await assert.rejects(appendPart(owner, query, request()));
    assert.deepEqual((await readVideo(owner, video.id)).bytes, bytes);
    const input = {
      ...options,
      videoId: video.id,
      scheduledAt: schedule ? new Date(Date.now() + 60000).toISOString() : null,
    };
    await assert.rejects(enqueue("other", input));
    const item = await enqueue(owner, input);
    await assert.rejects(enqueue(owner, input));
    assert.equal((await list("other", true)).length, 0);
    await Promise.all([tick(owner), tick(owner)]);
    if (schedule) {
      assert.equal((await list(owner, true))[0].status, "scheduled");
      await assert.rejects(cancel("other", item.id));
      await cancel(owner, item.id);
    } else {
      assert.equal((await list(owner, false))[0].status, "manual_required");
    }
    assert.equal((await list(owner, true)).length, 0);
    await assert.rejects(readVideo(owner, video.id));
  }
});

test("a queued video is never posted to a replacement channel", async (t) => {
  const calls = mock(
    t,
    { access_token: randomUUID(), expires_in: 3600, scope },
    { items: [{ id: "a", snippet: { title: "Original" } }] },
    { access_token: randomUUID(), expires_in: 3600, scope },
    { items: [{ id: "b", snippet: { title: "Outro" } }] },
  );
  const viewer = "publisher";
  const connect = async () => {
    const params = new URL((await start(viewer, "youtube")).url).searchParams;
    params.set("code", "code");
    assert.equal(await finish(viewer, "youtube", params), "connected");
  };
  await connect();
  const { id } = await createVideo(viewer, {
    originalName: "Video.mp4",
    mimeType: "video/mp4",
    size: 12,
  });
  await appendPart(
    viewer,
    new URLSearchParams({ id, offset: "0" }),
    new Request(base, { method: "PUT", body: "0000ftypisom" }),
  );
  const original = (await statuses(viewer))[0];
  await enqueue(viewer, {
    videoId: id,
    title: "Vídeo",
    caption: "",
    duration: 12,
    networks: ["youtube"],
    connections: { youtube: original.connectionId },
    youtubePrivacy: "private",
  });
  await connect();
  await tick(viewer);
  assert.equal(calls.length, 4);
  const [publication] = await list(viewer, false);
  assert.equal(publication.status, "failed");
  assert.match(publication.results[0].errorLog!, /alterada/);
});

test("profile exposes only name, email and environment flags, never the identifier", async () => {
  const response = await local("/api/me");
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  const body = (await response.json()) as Record<string, unknown>;
  assert.deepEqual(Object.keys(body).sort(), [
    "email",
    "name",
    "preview",
    "simulated",
  ]);
  assert.equal(typeof body.name, "string");
  assert.equal(typeof body.email, "string");
});
