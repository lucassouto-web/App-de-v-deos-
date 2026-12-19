import { useCallback, useEffect, useState } from "react";
import { listQueue, removeFromQueue } from "../api/client";
import { QueueList } from "../components/QueueList";
import type { Publication } from "../types";

export function QueuePage() {
  const [items, setItems] = useState<Publication[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setItems(await listQueue());
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Não foi possível carregar a fila.",
      );
    }
  }, []);

  useEffect(() => {
    void refresh();
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, 8000);
    return () => window.clearInterval(id);
  }, [refresh]);

  async function onRemove(id: string) {
    setBusyId(id);
    try {
      await removeFromQueue(id);
      await refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Não foi possível remover o item.",
      );
      await refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="panel">
      <h2>Fila</h2>
      <p className="hint">
        Mantenha o PulsePost aberto para executar a fila. Se fechar, ela
        continua quando você voltar.
      </p>
      {error ? (
        <div className="toast error" role="alert">
          {error}
        </div>
      ) : null}
      {items === null ? (
        !error && (
          <p className="empty" role="status">
            Carregando fila…
          </p>
        )
      ) : (
        <QueueList items={items} onRemove={onRemove} busyId={busyId} />
      )}
    </section>
  );
}
