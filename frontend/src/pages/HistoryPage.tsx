import { useEffect, useState } from "react";
import { listPublications } from "../api/client";
import { HistoryList } from "../components/HistoryList";
import type { Publication } from "../types";

export function HistoryPage() {
  const [items, setItems] = useState<Publication[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listPublications()
      .then(setItems)
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Erro ao carregar");
      });
  }, []);

  return (
    <section className="panel">
      <h2>Histórico</h2>
      <p className="hint">Status por rede e logs de erro.</p>
      {error ? <div className="toast error">{error}</div> : null}
      <HistoryList items={items} />
    </section>
  );
}
