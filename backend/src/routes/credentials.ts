import { Router } from "express";
import { z } from "zod";
import type { CredentialsService } from "../services/credentials.js";
import type { SocialNetwork } from "../types/index.js";

const networkParam = z.enum(["youtube", "instagram", "tiktok"]);

const upsertSchema = z.object({
  clientId: z.string().optional(),
  clientSecret: z.string().optional(),
  accessToken: z.string().optional(),
  refreshToken: z.string().optional(),
  extra: z.record(z.string(), z.string()).optional(),
  connected: z.boolean().optional(),
});

export function createCredentialsRouter(credentials: CredentialsService) {
  const router = Router();

  router.get("/", async (_req, res) => {
    res.json(await credentials.listPublic());
  });

  router.put("/:network", async (req, res) => {
    const network = networkParam.safeParse(req.params.network);
    if (!network.success) {
      res.status(400).json({ error: "Rede inválida" });
      return;
    }
    const body = upsertSchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: body.error.flatten() });
      return;
    }
    const status = await credentials.upsert(
      network.data as SocialNetwork,
      body.data,
    );
    res.json(status);
  });

  router.get("/:network/auth-url", async (req, res) => {
    const network = networkParam.safeParse(req.params.network);
    if (!network.success) {
      res.status(400).json({ error: "Rede inválida" });
      return;
    }
    const creds = await credentials.get(network.data);
    res.json({
      network: network.data,
      url: credentials.getAuthUrl(network.data, creds),
      stub: true,
      hint: "Abra a URL após preencher clientId/secret. O callback apenas registra um token stub.",
    });
  });

  /** Callback OAuth stub: grava um accessToken fictício para destravar o fluxo local. */
  router.get("/:network/callback", async (req, res) => {
    const network = networkParam.safeParse(req.params.network);
    if (!network.success) {
      res.status(400).send("Rede inválida");
      return;
    }
    const code = typeof req.query.code === "string" ? req.query.code : "stub_code";
    await credentials.upsert(network.data, {
      accessToken: `stub_access_${network.data}_${code.slice(0, 8)}`,
      refreshToken: `stub_refresh_${network.data}`,
      connected: true,
      extra:
        network.data === "instagram"
          ? { instagramUserId: "stub_ig_user" }
          : network.data === "tiktok"
            ? { postingEnabled: "true" }
            : {},
    });

    res.send(`<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"/><title>OAuth stub</title></head>
<body style="font-family:system-ui;padding:2rem">
  <h1>Conexão stub: ${network.data}</h1>
  <p>Token simulado salvo. Feche esta janela e volte ao app.</p>
  <script>setTimeout(() => window.close(), 1500)</script>
</body></html>`);
  });

  return router;
}
