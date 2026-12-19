import { Link } from "react-router-dom";
import { NETWORK_LABELS, type Publication } from "../types";
import { StatusBadge } from "./StatusBadge";

interface Props {
  items: Publication[];
}

export function HistoryList({ items }: Props) {
  if (!items.length) {
    return (
      <p className="empty">
        Nenhuma publicação ainda. <Link to="/">Envie seu primeiro vídeo</Link>.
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
                {new Date(item.createdAt).toLocaleString("pt-BR", {
                  dateStyle: "short",
                  timeStyle: "short",
                })}
                {item.caption ? ` · ${item.caption.slice(0, 80)}` : ""}
              </div>
            </div>
            <StatusBadge status={item.status} />
          </div>

          <div className="list" style={{ marginTop: 10 }}>
            {item.results.map((result) => (
              <div key={`${item.id}-${result.network}`}>
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <strong style={{ fontSize: "0.88rem" }}>
                    {NETWORK_LABELS[result.network]}
                  </strong>
                  <StatusBadge status={result.status} />
                </div>
                {result.message ? (
                  <p className="item-meta">{result.message}</p>
                ) : null}
                {result.errorLog ? (
                  <div className="error-log">{result.errorLog}</div>
                ) : null}
                {result.manualInstructions ? (
                  <div className="manual-box">{result.manualInstructions}</div>
                ) : null}
              </div>
            ))}
          </div>
        </article>
      ))}
    </div>
  );
}
