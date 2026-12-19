import { useEffect, useState } from "react";
import {
  getAuthUrl,
  listCredentials,
  saveCredentials,
} from "../api/client";
import {
  NETWORK_LABELS,
  type CredentialsPublicStatus,
  type SocialNetwork,
} from "../types";

type Draft = {
  clientId: string;
  clientSecret: string;
  accessToken: string;
  refreshToken: string;
  extraJson: string;
};

const emptyDraft = (): Draft => ({
  clientId: "",
  clientSecret: "",
  accessToken: "",
  refreshToken: "",
  extraJson: "{}",
});

export function CredentialsPage() {
  const [statuses, setStatuses] = useState<CredentialsPublicStatus[]>([]);
  const [drafts, setDrafts] = useState<Record<SocialNetwork, Draft>>({
    youtube: emptyDraft(),
    instagram: emptyDraft(),
    tiktok: emptyDraft(),
  });
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listCredentials()
      .then((data) => {
        setStatuses(data);
        setDrafts((prev) => {
          const next = { ...prev };
          for (const s of data) {
            if (s.network === "instagram") {
              next.instagram = {
                ...next.instagram,
                extraJson: JSON.stringify(
                  { instagramUserId: "" },
                  null,
                  2,
                ),
              };
            }
            if (s.network === "tiktok") {
              next.tiktok = {
                ...next.tiktok,
                extraJson: JSON.stringify({ postingEnabled: "false" }, null, 2),
              };
            }
          }
          return next;
        });
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Erro ao carregar");
      });
  }, []);

  function updateDraft(network: SocialNetwork, patch: Partial<Draft>) {
    setDrafts((prev) => ({ ...prev, [network]: { ...prev[network], ...patch } }));
  }

  async function onSave(network: SocialNetwork) {
    setMessage(null);
    setError(null);
    const draft = drafts[network];
    let extra: Record<string, string> = {};
    try {
      extra = JSON.parse(draft.extraJson || "{}") as Record<string, string>;
    } catch {
      setError("JSON de campos extras inválido.");
      return;
    }
    try {
      const status = await saveCredentials(network, {
        clientId: draft.clientId || undefined,
        clientSecret: draft.clientSecret || undefined,
        accessToken: draft.accessToken || undefined,
        refreshToken: draft.refreshToken || undefined,
        extra,
      });
      setStatuses((prev) =>
        prev.map((s) => (s.network === network ? status : s)),
      );
      setMessage(`Credenciais de ${NETWORK_LABELS[network]} salvas.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao salvar");
    }
  }

  async function onOAuth(network: SocialNetwork) {
    setError(null);
    try {
      const { url, hint } = await getAuthUrl(network);
      window.open(url, "_blank", "noopener,noreferrer");
      setMessage(hint);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao abrir OAuth");
    }
  }

  return (
    <section className="panel">
      <h2>Credenciais</h2>
      <p className="hint">
        Configure OAuth por rede. Valores sensíveis não voltam na API — só o
        status.
      </p>

      {message ? <div className="toast">{message}</div> : null}
      {error ? <div className="toast error">{error}</div> : null}

      <div className="cred-grid">
        {statuses.map((status) => {
          const network = status.network;
          const draft = drafts[network];
          return (
            <article key={network} className="item">
              <div className="item-head">
                <div>
                  <div className="item-title">{NETWORK_LABELS[network]}</div>
                  <div className="item-meta">{status.notes}</div>
                </div>
                <span
                  className={`badge ${status.connected ? "badge-ok" : "badge-pending"}`}
                >
                  {status.connected ? "Conectado" : "Pendente"}
                </span>
              </div>

              <div className="field" style={{ marginTop: 12 }}>
                <label>Client ID / App ID</label>
                <input
                  value={draft.clientId}
                  onChange={(e) =>
                    updateDraft(network, { clientId: e.target.value })
                  }
                  placeholder={
                    status.hasClientId ? "(já salvo — deixe em branco)" : ""
                  }
                />
              </div>
              <div className="field">
                <label>Client Secret</label>
                <input
                  type="password"
                  value={draft.clientSecret}
                  onChange={(e) =>
                    updateDraft(network, { clientSecret: e.target.value })
                  }
                  placeholder={
                    status.hasClientSecret
                      ? "(já salvo — deixe em branco)"
                      : ""
                  }
                />
              </div>
              <div className="field">
                <label>Access Token (opcional / manual)</label>
                <input
                  type="password"
                  value={draft.accessToken}
                  onChange={(e) =>
                    updateDraft(network, { accessToken: e.target.value })
                  }
                  placeholder={
                    status.hasAccessToken
                      ? "(já salvo — deixe em branco)"
                      : ""
                  }
                />
              </div>
              <div className="field">
                <label>Refresh Token</label>
                <input
                  type="password"
                  value={draft.refreshToken}
                  onChange={(e) =>
                    updateDraft(network, { refreshToken: e.target.value })
                  }
                />
              </div>
              <div className="field">
                <label>Extras (JSON)</label>
                <textarea
                  value={draft.extraJson}
                  onChange={(e) =>
                    updateDraft(network, { extraJson: e.target.value })
                  }
                />
              </div>

              <div className="row">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => void onSave(network)}
                >
                  Salvar
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => void onOAuth(network)}
                >
                  Abrir OAuth
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
