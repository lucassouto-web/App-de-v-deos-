import { z } from "zod";
import { getIdentity } from "../cursor/identity.js";
import {
  appOrigin,
  disconnect,
  finish,
  getAccount,
  InputError,
  networks,
  start,
  statuses,
} from "./accounts.js";
import { readBody } from "./body.js";
import { cancel, enqueue, list, tick } from "./jobs.js";
import {
  appendPart,
  createVideo,
  discardVideo,
  uploadStatus,
} from "./videos.js";
import { creatorInfo } from "./publish.js";
import { boards, ProviderError } from "./providers.js";
import { TikTokDiagnostic } from "./tiktokDiagnostic.js";
import { sql } from "./db.js";
import { defaults, type Preferences } from "../src/types.js";

const preferences = z.strictObject({
  displayName: z.string().trim().max(60),
  media: z.enum(["video", "image"]),
  signature: z.string().trim().max(300),
  youtubePrivacy: z.enum(["private", "unlisted", "public"]),
  confirm: z.boolean(),
});

const network = z.enum(networks);
const headers = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};
const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers });
const empty = () => new Response(null, { status: 204, headers });

async function body(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    throw new InputError("Formato inválido.");
  const text = (
    await readBody(request, 32768, "Texto muito longo.")
  ).toString();
  try {
    return JSON.parse(text);
  } catch {
    throw new InputError("Dados inválidos.");
  }
}

const loopback = /^(?:localhost|127(?:\.\d{1,3}){3}|\[::1\])$/;

// The simulated viewer only exists on a developer machine, where nothing
// verifies the caller. Any other Host (DNS rebinding, an exposed port or proxy)
// must not inherit that viewer's connected accounts.
function trustedLocalHost(url: URL) {
  if (loopback.test(url.hostname)) return true;
  try {
    return url.hostname === new URL(appOrigin()).hostname;
  } catch {
    return false;
  }
}

export async function handle(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const route = url.pathname;
  const query = url.searchParams;
  const method = request.method;
  if (route === "/api/health") return json({ ok: true });
  const viewer = await getIdentity(request);
  if (!viewer.verified && viewer.reason === "issuer_unreachable")
    return json(
      { error: "O Grok Build não conseguiu verificar sua sessão agora." },
      503,
    );
  if (
    !viewer.verified ||
    viewer.kind !== "person" ||
    request.headers.has("x-cursor-automated-caller") ||
    (viewer.simulated && !trustedLocalHost(url))
  )
    return json({ error: "Abra o PulsePost na sua conta." }, 401);
  const owner = `${viewer.stage}:${viewer.sub}`;
  // Only an authenticated browser redirect with a single-use state can finish OAuth.
  if (method === "GET" && route.startsWith("/api/oauth/")) {
    const parsed = network.safeParse(route.slice("/api/oauth/".length));
    if (!parsed.success) return json({ error: "Rede inválida." }, 404);
    const diagnostic =
      parsed.data === "tiktok" ? new TikTokDiagnostic() : undefined;
    let result = "failed";
    try {
      result = await finish(owner, parsed.data, query, diagnostic);
    } catch {
      /* Never reflect the exception or raw provider response. */
    }
    // Pinterest requires the registered callback not to issue another redirect.
    if (parsed.data === "pinterest") {
      const message =
        result === "connected"
          ? "Pinterest conectado."
          : result === "denied"
            ? "Autorização cancelada."
            : "Não foi possível conectar o Pinterest. Tente novamente.";
      return new Response(
        `<!doctype html><html lang="pt-BR"><meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1"><title>PulsePost</title>
        <main style="font:18px system-ui;text-align:center;margin:12vh auto"><h1>PulsePost</h1>
        <p>${message}</p><a href="/#/credenciais">Voltar às contas</a></main></html>`,
        { headers: { ...headers, "Content-Type": "text/html; charset=utf-8" } },
      );
    }
    const detail =
      diagnostic && (result === "failed" || result === "denied")
        ? diagnostic.fragment(query)
        : "";
    return new Response(null, {
      status: 303,
      headers: {
        ...headers,
        Location: `/?oauth=${result}&network=${parsed.data}#/credenciais${detail}`,
      },
    });
  }
  // Only the app's own pages call the API, so reads are refused to other sites
  // too. Never compare Origin with Host or the request URL: the host rewrites
  // them to the provider's address.
  const site = request.headers.get("sec-fetch-site");
  const origin = request.headers.get("origin");
  if (
    (site && !["same-origin", "none"].includes(site)) ||
    (method !== "GET" &&
      (request.headers.get("x-pulsepost") !== "1" ||
        (!site && (!origin || origin === "null"))))
  )
    return json({ error: "Origem inválida." }, 403);
  try {
    switch (`${method} ${route}`) {
      case "GET /api/credentials":
        if (query.has("boards"))
          return json(
            await boards(
              await getAccount(
                owner,
                "pinterest",
                z.uuid().parse(query.get("connection")),
              ),
            ),
          );
        try {
          return json(await statuses(owner));
        } catch {
          return json(
            { error: "O banco de contas está indisponível no momento." },
            503,
          );
        }
      case "POST /api/credentials":
        if (viewer.stage === "preview")
          throw new InputError("Conecte a conta no app publicado.");
        return json(await start(owner, network.parse(query.get("network"))));
      case "DELETE /api/credentials":
        await disconnect(owner, network.parse(query.get("network")));
        return empty();
      case "GET /api/me":
        if (query.has("preferences")) {
          const [row] = await sql<{ settings: Preferences }>(
            "SELECT settings FROM studio_preferences WHERE owner=$1",
            [owner],
          );
          return json(row?.settings ?? defaults);
        }
        return json({
          name: viewer.name,
          email: viewer.email,
          preview: viewer.stage === "preview",
          simulated: viewer.simulated,
        });
      case "PUT /api/me": {
        const parsed = preferences.safeParse(await body(request));
        if (!parsed.success)
          throw new InputError(
            "Confira seu nome e as preferências de publicação.",
          );
        await sql(
          `INSERT INTO studio_preferences(owner,settings) VALUES($1,$2)
          ON CONFLICT(owner) DO UPDATE SET settings=excluded.settings`,
          [owner, JSON.stringify(parsed.data)],
        );
        return json(parsed.data);
      }
      case "GET /api/creator":
        return json(await creatorInfo(await getAccount(owner, "tiktok")));
      case "POST /api/upload":
        return json(await createVideo(owner, await body(request)), 201);
      case "GET /api/upload":
        return json(await uploadStatus(owner, query));
      case "PUT /api/upload":
        await appendPart(owner, query, request);
        return empty();
      case "DELETE /api/upload":
        await discardVideo(owner, query);
        return empty();
      case "GET /api/publications":
        return json(await list(owner, false));
      case "POST /api/publications":
        return json(await enqueue(owner, await body(request)), 201);
      case "GET /api/queue":
        return json(await list(owner, true));
      case "POST /api/queue":
        return json(await tick(owner));
      case "DELETE /api/queue":
        await cancel(owner, query.get("id"));
        return empty();
      default:
        return json({ error: "Rota não encontrada." }, 404);
    }
  } catch (error) {
    if (error instanceof InputError || error instanceof ProviderError)
      return json({ error: error.message }, 400);
    if (error instanceof z.ZodError)
      return json(
        { error: "Confira os campos, o arquivo e as redes selecionadas." },
        400,
      );
    return json(
      { error: "Operação indisponível. Tente novamente mais tarde." },
      500,
    );
  }
}
