import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getProfile, listCredentials } from "../api/client";
import {
  NETWORK_LABELS,
  type CredentialsPublicStatus,
  type Profile,
} from "../types";

export function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [accounts, setAccounts] = useState<CredentialsPublicStatus[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    getProfile()
      .then(setProfile)
      .catch(() =>
        setError("Não foi possível carregar seu perfil. Atualize a página."),
      );
    listCredentials()
      .then(setAccounts)
      .catch(() => undefined);
  }, []);

  const label = profile?.name || profile?.email || "";
  const connected = accounts.filter((a) => a.connected);

  return (
    <main className="panel profile">
      <h2>Perfil</h2>
      <p className="hint">Sua conta no PulsePost e informações legais.</p>

      {error && (
        <p className="toast error" role="alert">
          {error}
        </p>
      )}
      {!profile && !error && <p role="status">Carregando perfil…</p>}

      {profile && (
        <article className="item identity">
          <div className="avatar" aria-hidden="true">
            {(label[0] || "?").toUpperCase()}
          </div>
          <div className="who">
            <strong>{profile.name || "Sem nome"}</strong>
            <span>{profile.email || "E-mail indisponível"}</span>
            {(profile.simulated || profile.preview) && (
              <span className="badge badge-pending">
                {profile.simulated ? "Modo local" : "Prévia"}
              </span>
            )}
          </div>
        </article>
      )}

      <article className="item">
        <h3>Entrada</h3>
        <p>
          Você entra no PulsePost pelo Grok Build. O app não guarda senha e
          nenhum cadastro adicional é necessário.
        </p>
        <div className="row soon">
          <span>Login com e-mail e senha</span>
          <span className="badge badge-pending">Em breve</span>
        </div>
      </article>

      <article className="item">
        <h3>Redes conectadas</h3>
        <p>
          {connected.length
            ? connected
                .map((a) => `${NETWORK_LABELS[a.network]}${a.name ? ` (${a.name})` : ""}`)
                .join(", ")
            : "Nenhuma rede conectada no momento."}
        </p>
        <Link to="/credenciais" className="btn btn-secondary">
          Gerenciar contas
        </Link>
      </article>

      <article className="item">
        <h3>Legal</h3>
        <ul className="menu">
          <li>
            <Link to="/privacidade">
              Política de Privacidade <span aria-hidden="true">›</span>
            </Link>
          </li>
          <li>
            <Link to="/termos">
              Termos de Uso <span aria-hidden="true">›</span>
            </Link>
          </li>
        </ul>
      </article>
    </main>
  );
}
