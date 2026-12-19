import { NETWORK_LABELS, type Publication } from "../types";
import { StatusBadge } from "./StatusBadge";

interface Props {
  items: Publication[];
  onRemove: (id: string) => void;
  busyId?: string | null;
}

function formatWhen(iso: string | null) {
  if (!iso) return "Imediato / na fila";
  return new Date(iso).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

export function QueueList({ items, onRemove, busyId }: Props) {
  if (!items.length) {
    return <p className="empty">Fila vazia. Publique ou agende um vídeo.</p>;
  }

  return (
    <div className="list">
      {items.map((item) => (
        <article key={item.id} className="item">
          <div className="item-head">
            <div>
              <div className="item-title">{item.title}</div>
              <div className="item-meta">
                {item.networks.map((n) => NETWORK_LABELS[n]).join(" · ")}
                {" · "}
                {formatWhen(item.scheduledAt)}
              </div>
            </div>
            <StatusBadge status={item.status} />
          </div>
          {(item.status === "pending" || item.status === "scheduled") && (
            <div className="row" style={{ marginTop: 10 }}>
              <button
                type="button"
                className="btn btn-danger"
                disabled={busyId === item.id}
                onClick={() => onRemove(item.id)}
              >
                Remover
              </button>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
