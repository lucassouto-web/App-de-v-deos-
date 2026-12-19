import { useEffect, useState } from "react";
import { listPublications } from "../api/client";
import { HistoryList } from "../components/HistoryList";
import { AlertIcon } from "../components/Icons";
import type { Publication } from "../types";

export function HistoryPage() {
  const [items, setItems] = useState<Publication[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const reload = () =>
      listPublications()
        .then((data) => {
          if (!active) return;
          setItems(data);
          setError(null);
        })
        .catch((err: unknown) => {
          if (!active) return;
          setError(
            err instanceof Error
              ? err.message
              : "Não foi possível carregar o histórico.",
          );
        });
    void reload();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void reload();
    }, 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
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
        {items && items.length > 0 && (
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

      {items === null ? (
        !error && (
          <p className="empty" role="status">
            Carregando histórico…
          </p>
        )
      ) : (
        <HistoryList items={items} />
      )}
    </main>
  );
}
