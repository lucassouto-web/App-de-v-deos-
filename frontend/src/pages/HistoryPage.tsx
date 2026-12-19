import { useEffect, useState } from "react";
import { listPublications } from "../api/client";
import { HistoryList } from "../components/HistoryList";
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
    <section className="panel">
      <h2>Histórico</h2>
      <p className="hint">Status por rede e logs de erro.</p>
      {error ? (
        <div className="toast error" role="alert">
          {error}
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
    </section>
  );
}
