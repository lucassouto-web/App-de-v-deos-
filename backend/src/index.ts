import "dotenv/config";
import { serve } from "@hono/node-server";
import { handle } from "../../frontend/server/http.ts";
import { getIdentity } from "../../frontend/cursor/identity.ts";
import { tick } from "../../frontend/server/jobs.ts";

// Development only: the published app runs the same handlers via frontend/api.
serve({
  fetch: handle,
  hostname: "127.0.0.1",
  port: Number(process.env.PORT || 3001),
});

const viewer = await getIdentity(new Headers());
if (viewer.verified && viewer.kind === "person") {
  setInterval(() => {
    tick(`${viewer.stage}:${viewer.sub}`).catch(() =>
      console.error("Falha na fila local."),
    );
  }, 30000);
}
