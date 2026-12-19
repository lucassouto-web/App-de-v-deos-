import { useEffect, useState } from "react";
import { listPublications } from "../api/client";
import { HistoryList } from "../components/HistoryList";
import { AlertIcon } from "../components/Icons";
import type { Publication } from "../types";

export function HistoryPage() {
  const [items, setItems] = useState<Publication[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const reload = () =>
      listPublications()
        .then((data) => {
          setItems(data);
          setError(null);
        })
        .catch((err: unknown) => {
          setError(err instanceof Error ? err.message : "Erro ao carregar");
        });
    void reload();
    const timer = window.setInterval(reload, 5000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <main className="panel page-narrow">
      <div className="page-head">
        <div>
          <span className="eyebrow">Registro</span>
          <h1>Histórico</h1>
          <p className="hint">
            Acompanhe confirmações, envios em andamento e orientações por rede.
          </p>
        </div>
        {items.length > 0 && (
          <span className="count-tag">
            {items.length}{" "}
            {items.length === 1 ? "publicação" : "publicações"}
          </span>
        )}
      </div>

      {error ? (
        <div className="toast error" role="alert">
          <AlertIcon />
          <span>{error}</span>
        </div>
      ) : null}

      <HistoryList items={items} />
    </main>
  );
}
