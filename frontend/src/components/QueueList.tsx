import { Link } from "react-router-dom";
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
    return (
      <p className="empty">
        Nada na fila agora. <Link to="/">Envie um vídeo</Link> para publicar ou
        agendar; os resultados ficam no <Link to="/historico">Histórico</Link>.
      </p>
    );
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
          {item.results.length > 1 && (
            <div className="row" style={{ marginTop: 8, flexWrap: "wrap" }}>
              {item.results.map((result) => (
                <span key={result.network} className="item-meta">
                  {NETWORK_LABELS[result.network]}{" "}
                  <StatusBadge status={result.status} />
                </span>
              ))}
            </div>
          )}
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
