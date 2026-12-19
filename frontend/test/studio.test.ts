import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { finish, getAccount, start, statuses } from "../server/accounts.ts";
import { handle } from "../server/http.ts";
import { appendPart, createVideo } from "../server/videos.ts";
import { enqueue, list, tick } from "../server/jobs.ts";
import { boards, refresh } from "../server/providers.ts";
import { defaults, delivery, imageLimit } from "../src/types.ts";
import { loginUrl } from "../src/api/client.ts";

delete process.env.DATABASE_URL;
const base = "http://localhost:5173";
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=",
  "base64",
);
const metadata = {
  mimeType: "image/png",
  size: png.length,
  originalName: "foto.png",
};
const submission = {
  title: "Paisagem",
  caption: "Foto de hoje",
  duration: 0,
  youtubePrivacy: "private",
};
async function image(owner: string, data = png, mimeType = "image/png") {
  const { id } = await createVideo(owner, {
    ...metadata,
    mimeType,
    size: data.length,
  });
  await appendPart(
    owner,
    new URLSearchParams({ id, offset: "0" }),
    new Request(base, { method: "PUT", body: new Uint8Array(data) }),
  );
  return id;
}

test("JPEG e PNG: confere formato, limite e destinos sem confiar na duração", async () => {
  const owner = randomUUID();
  await assert.rejects(
    createVideo(owner, { ...metadata, size: imageLimit + 1 }),
  );
  await assert.rejects(image(owner, Buffer.from("0000ftypisom")));
  await assert.rejects(image(owner, png, "image/jpeg"));
  const videoId = await image(owner);
  const post = {
    ...submission,
    videoId,
    networks: ["instagram"],
    connections: { instagram: null },
  };
  await assert.rejects(enqueue(owner, post), /Envio direto/);
  await assert.rejects(enqueue(owner, { ...post, duration: 3 }), /duração/);
  await assert.rejects(
    enqueue(owner, {
      ...post,
      networks: ["youtube"],
      manualNetworks: ["youtube"],
    }),
    /apenas vídeos/,
  );
  await enqueue(owner, { ...post, manualNetworks: ["instagram"] });
  await tick(owner);
  const [item] = await list(owner, false);
  assert.equal(item.kind, "image");
  assert.equal(item.status, "manual_required");
  assert.match(item.results[0].manualInstructions!, /imagem/);
  assert.equal(delivery("tiktok", "image", true), "manual");
  assert.equal(delivery("pinterest", "video", true), "manual");
  assert.equal(delivery("youtube", "image", false), "unsupported");
});

test("Pinterest: OAuth, renovação, pastas, Pin confirmado e destino manual separado", async (t) => {
  const owner = randomUUID();
  process.env.PINTEREST_CLIENT_ID = "test";
  process.env.PINTEREST_CLIENT_SECRET = randomUUID();
  const token = {
    access_token: randomUUID(),
    refresh_token: randomUUID(),
    expires_in: 3600,
    scope: "user_accounts:read,boards:read,boards:write,pins:read,pins:write",
  };
  const profile = { id: "123", username: "teste" };
  const responses = [
    token,
    profile,
    token,
    profile,
    { items: [{ id: "456", name: "Pasta", privateField: "ignored" }] },
    { id: "789" },
  ];
  const calls: Request[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    calls.push(new Request(url, init));
    return Response.json(responses.shift());
  });
  const auth = new URL(
    loginUrl("pinterest", (await start(owner, "pinterest")).url),
  );
  assert.equal(auth.hostname, "www.pinterest.com");
  assert.throws(() => loginUrl("pinterest", "https://example.org/oauth/"));
  auth.searchParams.set("code", "test");
  assert.equal(
    await finish(owner, "pinterest", auth.searchParams),
    "connected",
  );
  assert.equal(calls[0].url, "https://api.pinterest.com/v5/oauth/token");
  assert.match(calls[0].headers.get("Authorization")!, /^Basic /);
  const account = await getAccount(owner, "pinterest");
  assert.equal((await refresh("pinterest", account)).accountId, profile.id);
  assert.deepEqual(await boards(account), [{ id: "456", name: "Pasta" }]);
  const status = (await statuses(owner)).find(
    (a) => a.network === "pinterest",
  )!;
  assert.equal(status.name, "@teste");
  assert.ok(!JSON.stringify(status).includes(token.access_token));
  const post = {
    ...submission,
    videoId: await image(owner),
    networks: ["pinterest", "instagram"],
    connections: { pinterest: status.connectionId },
    manualNetworks: ["instagram"],
  };
  await assert.rejects(enqueue(owner, post), /pasta/);
  await assert.rejects(
    enqueue(owner, { ...post, boardId: "456", caption: "a".repeat(801) }),
  );
  await enqueue(owner, { ...post, boardId: "456", altText: "Montanha" });
  await tick(owner);
  await tick(owner);
  assert.equal(calls.length, 6);
  assert.equal(calls[5].url, "https://api.pinterest.com/v5/pins");
  assert.deepEqual(await calls[5].json(), {
    board_id: "456",
    title: "Paisagem",
    description: "Foto de hoje",
    alt_text: "Montanha",
    media_source: {
      source_type: "image_base64",
      content_type: "image/png",
      data: png.toString("base64"),
    },
  });
  const [item] = await list(owner, false);
  assert.deepEqual(
    item.results.map((r) => r.status),
    ["sent", "manual_required"],
  );
  assert.equal(item.results[0].externalId, "789");
});

test("preferências persistem sem alterar a identidade e rejeitam campos extras", async () => {
  const request = (data?: unknown) =>
    handle(
      new Request(
        `${base}/api/me?preferences=1`,
        data
          ? {
              method: "PUT",
              headers: {
                "sec-fetch-site": "same-origin",
                "x-pulsepost": "1",
                "Content-Type": "application/json",
              },
              body: JSON.stringify(data),
            }
          : {},
      ),
    );
  assert.deepEqual(await (await request()).json(), defaults);
  const settings = {
    ...defaults,
    displayName: "Meu estúdio",
    media: "image",
    signature: "#viaje",
  };
  assert.equal((await request({ ...settings, owner: "other" })).status, 400);
  assert.equal((await request(settings)).status, 200);
  assert.deepEqual(await (await request()).json(), settings);
  assert.notEqual(
    (await (await handle(new Request(`${base}/api/me`))).json()).name,
    settings.displayName,
  );
});
