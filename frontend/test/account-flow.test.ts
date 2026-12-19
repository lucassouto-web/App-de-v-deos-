import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { GET, POST, DELETE } from "../api/credentials.js";
import { GET as youtube } from "../api/oauth/youtube.js";
import { GET as instagram } from "../api/oauth/instagram.js";
import { GET as tiktok } from "../api/oauth/tiktok.js";
import { GET as pinterest } from "../api/oauth/pinterest.js";
import { getAuthUrl, listCredentials, loginUrl } from "../src/api/client.js";
import {
  networks,
  oauthKeys,
  publishedCallback,
  type CredentialsPublicStatus,
} from "../src/types.js";
import { sql } from "../server/db.js";

delete process.env.DATABASE_URL;
const base = "http://localhost:5173";
process.env.APP_ORIGIN = base;
const headers = { "sec-fetch-site": "same-origin", "x-pulsepost": "1" };
const request = (path = "", method = "GET") =>
  new Request(`${base}/api/credentials${path}`, { method, headers });
const read = async (): Promise<CredentialsPublicStatus[]> => {
  const response = await GET(request());
  assert.equal(response.status, 200);
  return response.json();
};

test("primeiro acesso não inicia OAuth; falha temporária repete apenas a consulta", async (t) => {
  for (const key of Object.values(oauthKeys).flat()) delete process.env[key];
  const accounts = await read();
  assert.deepEqual(
    accounts.map((a) => a.network),
    networks,
  );
  for (const a of accounts) {
    assert.equal(a.connected || a.configured || a.needsReconnect, false);
    assert.deepEqual(a.missingKeys, oauthKeys[a.network]);
    assert.equal(a.redirectUri, `${base}/api/oauth/${a.network}`);
  }
  const calls: string[] = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (_url: string, options: RequestInit) => {
      calls.push(options.method ?? "GET");
      return calls.length === 2
        ? Response.json(accounts)
        : new Response(null, { status: 503 });
    },
  );
  assert.deepEqual(await listCredentials(), accounts);
  await assert.rejects(getAuthUrl("youtube"));
  assert.deepEqual(calls, ["GET", "GET", "POST"]);
  assert.deepEqual(await sql("SELECT * FROM oauth_attempts"), []);
});

test("YouTube volta pela página aceita pelo Google; as outras redes direto ao app", () => {
  assert.equal(
    publishedCallback("youtube"),
    "https://lucassouto-web.github.io/App-de-v-deos-/oauth/youtube.html",
  );
  for (const network of networks.filter((n) => n !== "youtube"))
    assert.equal(
      publishedCallback(network),
      `https://pulsepost.apps.grok.bot/api/oauth/${network}`,
    );
});

test("não confunde sessão expirada ou resposta incompleta com contas desconectadas", async (t) => {
  const replies = [new Response(null, { status: 401 }), Response.json([null])];
  t.mock.method(globalThis, "fetch", async () => replies.shift());
  await assert.rejects(listCredentials(), { status: 401 });
  await assert.rejects(listCredentials(), { status: 502 });
});

test("funções HTTP: ativar, autorizar, confirmar o perfil e desconectar cada rede", async (t) => {
  const callbacks = { youtube, instagram, tiktok, pinterest };
  const token = { access_token: randomUUID(), expires_in: 3600 };
  const responses = {
    youtube: [
      {
        ...token,
        scope:
          "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly",
      },
      { items: [{ id: "1", snippet: { title: "Canal" } }] },
    ],
    instagram: [
      token,
      token,
      {
        data: [
          "pages_show_list",
          "instagram_basic",
          "instagram_content_publish",
          "pages_read_engagement",
        ].map((permission) => ({ permission, status: "granted" })),
      },
      {
        data: [
          {
            access_token: randomUUID(),
            instagram_business_account: { id: "2", username: "perfil" },
          },
        ],
      },
    ],
    tiktok: [
      { ...token, open_id: "3", scope: "user.info.basic,video.publish" },
      { data: { user: { open_id: "3", display_name: "Teste" } } },
    ],
    pinterest: [
      {
        ...token,
        scope:
          "user_accounts:read,boards:read,boards:write,pins:read,pins:write",
      },
      { id: "4", username: "pasta" },
    ],
  };
  const replies: unknown[] = [];
  t.mock.method(globalThis, "fetch", async () =>
    Response.json(replies.shift() ?? {}),
  );
  for (const network of networks) {
    for (const key of oauthKeys[network]) process.env[key] = randomUUID();
    const suffix = `?network=${network}`;
    const account = async () =>
      (await read()).find((a) => a.network === network)!;
    assert.equal((await account()).configured, true);
    const start = await POST(request(suffix, "POST"));
    assert.equal(start.status, 200);
    const auth = new URL(loginUrl(network, (await start.json()).url));
    const callback = new URL(auth.searchParams.get("redirect_uri")!);
    assert.equal(callback.href, `${base}/api/oauth/${network}`);
    callback.searchParams.set("state", auth.searchParams.get("state")!);
    callback.searchParams.set("code", randomUUID());
    replies.push(...responses[network]);
    const result = await callbacks[network](
      new Request(callback, { headers: { "sec-fetch-site": "cross-site" } }),
    );
    if (network === "pinterest")
      assert.match(await result.text(), /Pinterest conectado/);
    else
      assert.equal(
        result.headers.get("location"),
        `/?oauth=connected&network=${network}#/credenciais`,
      );
    const linked = await account();
    assert.ok(
      linked.connected &&
        linked.canPublish &&
        linked.name &&
        linked.connectionId,
    );
    assert.ok(!JSON.stringify(linked).includes(token.access_token));
    assert.equal((await DELETE(request(suffix, "DELETE"))).status, 204);
    assert.equal((await account()).connected, false);
  }
});
