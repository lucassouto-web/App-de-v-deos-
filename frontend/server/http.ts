import { z } from "zod";
import { getIdentity } from "../cursor/identity.ts";
import {
  appOrigin,
  disconnect,
  finish,
  getAccount,
  InputError,
  networks,
  start,
  statuses,
} from "./accounts.ts";
import { readBody } from "./body.ts";
import { cancel, enqueue, list, tick } from "./jobs.ts";
import {
  appendPart,
  createVideo,
  discardVideo,
  uploadStatus,
} from "./videos.ts";
import { creatorInfo } from "./publish.ts";
import { ProviderError } from "./providers.ts";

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
    let result = "failed";
    try {
      result = await finish(owner, parsed.data, query);
    } catch {
      /* Never reflect authorization codes or provider errors. */
    }
    return new Response(null, {
      status: 303,
      headers: {
        ...headers,
        Location: `/?oauth=${result}&network=${parsed.data}#/credenciais`,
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
        return json(await statuses(owner));
      case "POST /api/credentials":
        if (viewer.stage === "preview")
          throw new InputError("Conecte a conta no app publicado.");
        return json(await start(owner, network.parse(query.get("network"))));
      case "DELETE /api/credentials":
        await disconnect(owner, network.parse(query.get("network")));
        return empty();
      case "GET /api/me":
        return json({
          name: viewer.name,
          email: viewer.email,
          preview: viewer.stage === "preview",
          simulated: viewer.simulated,
        });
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
        { error: "Confira os campos, o vídeo e as redes selecionadas." },
        400,
      );
    return json(
      { error: "Operação indisponível. Tente novamente mais tarde." },
      500,
    );
  }
}
