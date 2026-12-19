import type { ReactNode } from "react";
import { Link } from "react-router-dom";

export const LEGAL_UPDATED = "19 de dezembro de 2026";

export function LegalLayout({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <main className="panel legal">
      <Link to="/perfil" className="back">
        ← Perfil
      </Link>
      <h2>{title}</h2>
      <p className="hint">Atualizado em {LEGAL_UPDATED}</p>
      <p className="lead">{intro}</p>
      {children}
      <nav className="legal-links" aria-label="Documentos legais">
        <Link to="/privacidade">Política de Privacidade</Link>
        <Link to="/termos">Termos de Uso</Link>
      </nav>
    </main>
  );
}

export function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section>
      <h3>{title}</h3>
      {children}
    </section>
  );
}
