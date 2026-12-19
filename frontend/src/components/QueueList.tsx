import { Link } from "react-router-dom";
import { NETWORK_LABELS, type Publication } from "../types";
import { ArrowRightIcon, CalendarIcon, QueueEmptyArt } from "./Icons";
import { NetworkIcon } from "./NetworkIcon";
import { StatusBadge } from "./StatusBadge";

interface Props {
  items: Publication[];
  onRemove: (id: string) => void;
  busyId?: string | null;
}

function formatWhen(iso: string | null) {
  if (!iso) return "Envio imediato · na fila";
  return new Date(iso).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

export function QueueList({ items, onRemove, busyId }: Props) {
  if (!items.length) {
    return (
      <div className="empty-state">
        <QueueEmptyArt />
        <h3>Nenhum vídeo na fila</h3>
        <p>
          Os vídeos agendados ou aguardando envio aparecem aqui em tempo real.
          Resultados ficam no{" "}
          <Link to="/historico">Histórico</Link>.
        </p>
        <Link to="/" className="btn btn-primary">
          Preparar publicação
          <ArrowRightIcon />
        </Link>
      </div>
    );
  }

  return (
    <div className="list">
      {items.map((item) => (
        <article key={item.id} className="item queue-item">
          <div className="item-head">
            <div className="item-copy">
              <div className="item-title">
                {item.title || "Vídeo sem título"}
              </div>
              <div className="item-schedule">
                <CalendarIcon />
                <span>{formatWhen(item.scheduledAt)}</span>
              </div>
            </div>
            <StatusBadge status={item.status} />
          </div>

          <div className="item-foot">
            <div className="network-strip" aria-label="Redes selecionadas">
              {item.networks.map((n) => (
                <span key={n} className="network-inline">
                  <NetworkIcon network={n} size="xs" />
                  <span>{NETWORK_LABELS[n]}</span>
                </span>
              ))}
            </div>

            {(item.status === "pending" || item.status === "scheduled") && (
              <button
                type="button"
                className="btn btn-danger"
                disabled={busyId === item.id}
                onClick={() => onRemove(item.id)}
              >
                {busyId === item.id ? "Removendo…" : "Remover"}
              </button>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
