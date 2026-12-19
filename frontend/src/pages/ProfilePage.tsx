import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { getProfile, savePreferences } from "../api/client";
import { ConnectButton } from "../components/AccountConnection";
import { NetworkIcon } from "../components/NetworkIcon";
import { useAccounts, useStudio } from "../studio";
import {
  defaults,
  NETWORK_LABELS,
  networks,
  type Preferences,
  type Profile,
} from "../types";

export function ProfilePage() {
  const { settings, setSettings, settingsLoading, settingsError } = useStudio();
  const [edit, setEdit] = useState<Preferences | null>(null);
  const value = edit ?? settings;
  const [identity, setIdentity] = useState<Profile | null>(null);
  const [identityError, setIdentityError] = useState(false);
  const state = useAccounts();
  const { accounts, error, loading, reload } = state;
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  useEffect(() => {
    getProfile()
      .then(setIdentity)
      .catch(() => setIdentityError(true));
  }, []);
  function patch(fields: Partial<Preferences>) {
    setEdit({ ...value, ...fields });
    setFeedback("");
    setFailure("");
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFailure("");
    setFeedback("");
    try {
      setSettings(await savePreferences(value));
      setEdit(null);
      setFeedback("Preferências salvas.");
    } catch (err) {
      setFailure(
        err instanceof Error ? err.message : "Não foi possível salvar.",
      );
    } finally {
      setBusy(false);
    }
  }
  const name = value.displayName || identity?.name || "Meu perfil";
  return (
    <main className="profile">
      <div className="studio-heading">
        <h1>
          Perfil e configurações<span>.</span>
        </h1>
      </div>
      <div className="settings-grid">
        <section className="panel">
          <div className="identity">
            <div className="avatar" aria-hidden="true">
              {name.charAt(0).toUpperCase()}
            </div>
            <div className="who">
              <h2>{name}</h2>
              <span>
                {identityError
                  ? "Perfil indisponível"
                  : !identity
                    ? "Carregando…"
                    : identity.email || "E-mail indisponível"}
              </span>
              {(identity?.simulated || identity?.preview) && (
                <span className="badge badge-pending">
                  {identity.simulated ? "Modo local" : "Prévia"}
                </span>
              )}
            </div>
          </div>
          <p className="hint">
            Acesso pelo Grok Build. Alterar o nome aqui não modifica suas redes.
          </p>
          <h3>Minhas contas</h3>
          {error && !loading && (
            <div role="alert" className="toast error">
              Não foi possível consultar as contas. {error}
              <button
                type="button"
                className="btn btn-secondary"
                onClick={reload}
              >
                Atualizar contas
              </button>
            </div>
          )}
          {networks.map((n) => {
            const a = accounts.find((account) => account.network === n);
            if (!a?.connected)
              return (
                <ConnectButton
                  key={n}
                  network={n}
                  state={state}
                  surface="profile"
                  dirty={!!edit}
                />
              );
            return (
              <Link
                className="account-link"
                key={n}
                to={`/credenciais?rede=${n}`}
              >
                <NetworkIcon network={n} size="sm" />
                {NETWORK_LABELS[n]}
                <span>{a.name || "Gerenciar"}</span> ›
              </Link>
            );
          })}
          <h3>Privacidade e uso</h3>
          <ul className="menu">
            <li>
              <Link to="/privacidade">
                Política de Privacidade <span>›</span>
              </Link>
            </li>
            <li>
              <Link to="/termos">
                Termos de Uso <span>›</span>
              </Link>
            </li>
          </ul>
        </section>
        <form className="panel" onSubmit={save}>
          <h2>Preferências de publicação</h2>
          {settingsError && (
            <p className="toast error" role="alert">
              Não foi possível carregar suas preferências. Recarregue antes de
              editar.
            </p>
          )}
          {settingsLoading && (
            <p className="hint" role="status">
              Carregando preferências…
            </p>
          )}
          <fieldset
            className="field-group"
            disabled={busy || settingsError || settingsLoading}
          >
            <label className="field">
              Nome de exibição
              <input
                value={value.displayName}
                placeholder={identity?.name || "Seu nome"}
                maxLength={60}
                onChange={(e) => patch({ displayName: e.target.value })}
              />
            </label>
            <label className="field">
              Formato inicial
              <select
                value={value.media}
                onChange={(e) =>
                  patch({ media: e.target.value as Preferences["media"] })
                }
              >
                <option value="video">Vídeo</option>
                <option value="image">Imagem</option>
              </select>
            </label>
            <label className="field">
              Visibilidade inicial no YouTube
              <select
                value={value.youtubePrivacy}
                onChange={(e) =>
                  patch({
                    youtubePrivacy: e.target
                      .value as Preferences["youtubePrivacy"],
                  })
                }
              >
                <option value="private">Privado</option>
                <option value="unlisted">Não listado</option>
                <option value="public">Público</option>
              </select>
            </label>
            <label className="field">
              Assinatura da legenda
              <textarea
                maxLength={300}
                placeholder="Ex.: @meuperfil · #bastidores"
                value={value.signature}
                onChange={(e) => patch({ signature: e.target.value })}
              />
              <span className="field-help">
                Na publicação, toque em “Inserir assinatura” para adicionar este
                texto.
              </span>
            </label>
            <label className="choice">
              <input
                type="checkbox"
                checked={value.confirm}
                onChange={(e) => patch({ confirm: e.target.checked })}
              />
              Revisar antes do envio direto
            </label>
            <div className="row">
              <button className="btn btn-primary" disabled={!edit}>
                {busy ? "Salvando…" : "Salvar alterações"}
              </button>
              <button
                className="manage"
                type="button"
                onClick={() => patch(defaults)}
              >
                Restaurar padrões
              </button>
            </div>
          </fieldset>
          {feedback && (
            <p className="toast" role="status">
              {feedback} <Link to="/">Voltar à publicação →</Link>
            </p>
          )}
          {failure && (
            <p className="toast error" role="alert">
              {failure}
            </p>
          )}
        </form>
      </div>
    </main>
  );
}
