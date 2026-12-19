import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { checkStatus, creatorInfo, publish } from "../server/publish.ts";

const account = {
  accessToken: "secret-token",
  expiresAt: Date.now() + 3600000,
  accountId: "1234",
  name: "Canal",
  canPublish: true,
};
const post = {
  title: "Título",
  caption: "Minha legenda #vídeo",
  duration: 20,
  youtubePrivacy: "unlisted",
  tiktokPrivacy: "SELF_ONLY",
  tiktokConsent: true,
} as const;
const video = Buffer.from("0123456789");
const mime = "video/mp4";
const googleSession =
  "https://www.googleapis.com/upload/youtube/v3/videos?upload_id=secret-session";
const tiktokUrl =
  "https://open-upload.tiktokapis.com/video/?upload_token=secret-upload";
const tiktokId = "v_pub_file~v2-1.123456789";
const creator = {
  creator_nickname: "Criador",
  privacy_level_options: ["SELF_ONLY", "UNVERIFIED"],
  max_video_post_duration_sec: 30,
};
const ok = (data: unknown) => Response.json({ error: { code: "ok" }, data });
const session = (location: string) =>
  new Response(null, { headers: { location } });

function mockFetch(t: TestContext, ...responses: (Response | Error)[]) {
  const requests: Request[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    requests.push(new Request(url, init));
    const response = responses.shift();
    if (response instanceof Error) throw response;
    if (!response) throw new Error("Requisição inesperada");
    return response;
  });
  t.after(() => {
    assert.equal(responses.length, 0);
    for (const req of requests) {
      assert.equal(req.redirect, "manual");
      assert.ok(!req.url.includes(account.accessToken));
    }
  });
  return requests;
}

test("YouTube: inicia sessão, consulta o intervalo após falha e retoma do byte confirmado", async (t) => {
  const calls = mockFetch(
    t,
    session(googleSession),
    new Response(null, { status: 503 }),
    new Response(null, { status: 308, headers: { Range: "bytes=0-2" } }),
    Response.json(
      { id: "video_123", status: { uploadStatus: "uploaded" } },
      { status: 201 },
    ),
    Response.json({ items: [{ status: { uploadStatus: "processed" } }] }),
  );
  const result = await publish("youtube", account, post, video, mime);
  assert.equal(result.status, "processing");
  assert.equal(result.externalId, "video_123");
  assert.equal(
    new URL(calls[0].url).searchParams.get("uploadType"),
    "resumable",
  );
  assert.equal(calls[0].headers.get("X-Upload-Content-Length"), "10");
  const metadata = await calls[0].json();
  assert.equal(metadata.snippet.title, post.title);
  assert.equal(metadata.snippet.description, post.caption);
  assert.equal(metadata.status.privacyStatus, "unlisted");
  assert.equal(calls[1].url, googleSession);
  assert.equal(calls[1].method, "PUT");
  assert.equal(calls[2].headers.get("Content-Range"), "bytes */10");
  assert.equal(calls[3].headers.get("Content-Range"), "bytes 3-9/10");
  assert.equal(await calls[3].text(), "3456789");
  assert.equal(
    (await checkStatus("youtube", account, result.externalId)).status,
    "sent",
  );
  assert.equal(calls.length, 5);
});

test("Instagram: envia o arquivo sem URL pública e só publica o contêiner pronto", async (t) => {
  const uri = "https://rupload.facebook.com/ig-api-upload/v27.0/6789";
  const calls = mockFetch(
    t,
    Response.json({ id: "6789", uri }),
    Response.json({ success: true }),
    Response.json({ status_code: "IN_PROGRESS" }),
    Response.json({ status_code: "FINISHED" }),
    Response.json({ id: "999" }),
    Response.json({ status_code: "PUBLISHED" }),
  );
  const result = await publish("instagram", account, post, video, mime);
  assert.equal(result.status, "processing");
  assert.equal(result.externalId, "6789");
  assert.equal(calls.length, 3);
  assert.match(
    calls[0].url,
    /^https:\/\/graph\.facebook\.com\/v\d+\.0\/1234\/media$/,
  );
  assert.deepEqual(await calls[0].json(), {
    media_type: "REELS",
    upload_type: "resumable",
    caption: post.caption,
  });
  assert.equal(calls[1].url, uri);
  assert.equal(
    calls[1].headers.get("authorization"),
    `OAuth ${account.accessToken}`,
  );
  assert.equal(calls[1].headers.get("offset"), "0");
  assert.equal(calls[1].headers.get("file_size"), "10");
  assert.equal(await calls[1].text(), video.toString());
  assert.match(calls[2].url, /\/6789\?fields=status_code$/);
  const published = await checkStatus("instagram", account, result.externalId);
  assert.equal(published.status, "sent");
  assert.equal(published.externalId, "999");
  assert.match(calls[4].url, /\/1234\/media_publish$/);
  assert.deepEqual(await calls[4].json(), { creation_id: "6789" });
  assert.equal(
    (await checkStatus("instagram", account, "6789")).status,
    "sent",
  );
  assert.equal(calls.length, 6);
});

test("Instagram: orienta publicação manual se a Meta não emitir sessão retomável", async (t) => {
  const calls = mockFetch(t, Response.json({ id: "6789" }));
  assert.equal(
    (await publish("instagram", account, post, video, mime)).status,
    "manual_required",
  );
  assert.equal(calls.length, 1);
});

test("TikTok: revalida as opções, envia partes sem OAuth e aguarda confirmação", async (t) => {
  const calls = mockFetch(
    t,
    ok(creator),
    ok(creator),
    ok({ publish_id: tiktokId, upload_url: tiktokUrl }),
    new Response(null, { status: 206 }),
    new Response(null, { status: 201 }),
    ok({ status: "PROCESSING_UPLOAD" }),
    ok({ status: "PUBLISH_COMPLETE" }),
  );
  assert.deepEqual(await creatorInfo(account), {
    name: "Criador",
    privacy: ["SELF_ONLY"],
    maxDuration: 30,
  });
  const result = await publish(
    "tiktok",
    account,
    post,
    Buffer.alloc(20_000_123),
    mime,
  );
  assert.equal(result.status, "processing");
  assert.equal(result.externalId, tiktokId);
  assert.match(calls[1].url, /\/creator_info\/query\/$/);
  assert.equal(calls[1].method, "POST");
  assert.equal(calls[1].body, null);
  assert.match(calls[2].url, /\/publish\/video\/init\/$/);
  assert.deepEqual(await calls[2].json(), {
    post_info: {
      title: post.caption,
      privacy_level: "SELF_ONLY",
      disable_comment: true,
      disable_stitch: true,
      disable_duet: true,
      brand_content_toggle: false,
      brand_organic_toggle: false,
    },
    source_info: {
      source: "FILE_UPLOAD",
      video_size: 20_000_123,
      chunk_size: 10_000_000,
      total_chunk_count: 2,
    },
  });
  assert.equal(calls[3].url, tiktokUrl);
  assert.equal(calls[3].headers.get("authorization"), null);
  assert.equal(
    calls[3].headers.get("content-range"),
    "bytes 0-9999999/20000123",
  );
  assert.equal(
    calls[4].headers.get("content-range"),
    "bytes 10000000-20000122/20000123",
  );
  assert.equal(calls[4].headers.get("content-length"), "10000123");
  assert.deepEqual(await calls[5].json(), { publish_id: tiktokId });
  assert.equal((await checkStatus("tiktok", account, tiktokId)).status, "sent");
  assert.equal(calls.length, 7);
});

test("TikTok: nunca presume consentimento, privacidade, duração permitida ou autorização", async (t) => {
  const calls = mockFetch(t, ok(creator), ok(creator));
  for (const change of [
    { tiktokConsent: false },
    { tiktokPrivacy: "" },
    { tiktokPrivacy: "UNVERIFIED" },
  ]) {
    assert.equal(
      (await publish("tiktok", account, { ...post, ...change }, video, mime))
        .status,
      "manual_required",
    );
  }
  assert.equal(
    (
      await publish(
        "tiktok",
        { ...account, canPublish: false },
        post,
        video,
        mime,
      )
    ).status,
    "manual_required",
  );
  assert.equal(calls.length, 0);
  assert.equal(
    (
      await publish(
        "tiktok",
        account,
        { ...post, tiktokPrivacy: "PUBLIC_TO_EVERYONE" },
        video,
        mime,
      )
    ).status,
    "manual_required",
  );
  assert.equal(
    (await publish("tiktok", account, { ...post, duration: 31 }, video, mime))
      .status,
    "failed",
  );
  assert.equal(calls.length, 2);
});

test("TikTok: restrições mesmo com HTTP 200; não expõe mensagens, URLs ou tokens", async (t) => {
  const message = `${account.accessToken} ${tiktokUrl}`;
  const calls = mockFetch(
    t,
    Response.json({ error: { code: "reached_active_user_cap", message } }),
    ok(creator),
    Response.json(
      {
        error: {
          code: "unaudited_client_can_only_post_to_private_accounts",
          message,
        },
      },
      { status: 403 },
    ),
    new Error(message),
    ok({ status: "FAILED", fail_reason: message }),
    new Error(message),
  );
  for (let i = 0; i < 2; i++) {
    const result = await publish("tiktok", account, post, video, mime);
    assert.equal(result.status, "manual_required");
    assert.ok(result.manualInstructions);
    assert.doesNotMatch(JSON.stringify(result), /secret/);
  }
  await assert.rejects(creatorInfo(account), /Não foi possível verificar/);
  const result = await checkStatus("tiktok", account, tiktokId);
  assert.equal(result.status, "failed");
  assert.doesNotMatch(JSON.stringify(result), /secret/);
  assert.equal(
    (await checkStatus("tiktok", account, tiktokId)).status,
    "processing",
  );
  assert.equal(calls.length, 6);
});

test("recusa sessões com domínio falso, protocolo inseguro ou contêiner divergente", async (t) => {
  const calls = mockFetch(
    t,
    session(googleSession.replace(".com/", ".com.invalid/")),
    Response.json({
      id: "456",
      uri: "https://rupload.facebook.com/ig-api-upload/v27.0/789",
    }),
    ok(creator),
    ok({
      publish_id: tiktokId,
      upload_url: tiktokUrl.replace("https:", "http:"),
    }),
  );
  for (const network of ["youtube", "instagram", "tiktok"] as const) {
    const result = await publish(network, account, post, video, mime);
    assert.equal(result.status, "failed");
    assert.doesNotMatch(JSON.stringify(result), /secret/);
  }
  assert.equal(calls.length, 4);
});

test("não trata falhas temporárias como rejeição nem repete um envio", async (t) => {
  const calls = mockFetch(
    t,
    new Response(null, { status: 429 }),
    new Response(null, { status: 503 }),
    Response.json({ items: [{ status: { uploadStatus: "rejected" } }] }),
    Response.json({ status_code: "EXPIRED" }),
  );
  for (const status of ["processing", "failed"]) {
    assert.equal(
      (await checkStatus("youtube", account, "video_123")).status,
      status,
    );
    assert.equal(
      (await checkStatus("instagram", account, "6789")).status,
      status,
    );
  }
  assert.equal(calls.length, 4);
  assert.ok(calls.every((request) => request.method === "GET"));
});
