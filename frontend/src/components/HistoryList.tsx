import { Link } from "react-router-dom";
import { NETWORK_LABELS, type Publication } from "../types";
import { ArrowRightIcon, HistoryEmptyArt } from "./Icons";
import { NetworkIcon } from "./NetworkIcon";
import { ManualActions } from "./ManualActions";
import { StatusBadge } from "./StatusBadge";

interface Props {
  items: Publication[];
}

export function HistoryList({ items }: Props) {
  if (!items.length) {
    return (
      <div className="empty-state">
        <HistoryEmptyArt />
        <h3>Nenhuma publicação ainda</h3>
        <p>
          Quando você salvar a primeira publicação, o status detalhado de cada
          rede aparecerá aqui.
        </p>
        <Link to="/" className="btn btn-primary">
          Criar publicação
          <ArrowRightIcon />
        </Link>
      </div>
    );
  }

  return (
    <div className="list">
      {items.map((item) => (
        <article key={item.id} className="item history-item">
          <div className="item-head">
            <div className="item-copy">
              <div className="item-title">{item.title || "Sem título"}</div>
              <div className="item-meta">
                {new Date(item.createdAt).toLocaleString("pt-BR", {
                  dateStyle: "short",
                  timeStyle: "short",
                })}
                {item.caption
                  ? ` · ${item.caption.slice(0, 90)}${item.caption.length > 90 ? "…" : ""}`
                  : ""}
              </div>
            </div>
            <StatusBadge status={item.status} />
          </div>

          <div className="results-list">
            {item.results.map((result) => (
              <div key={`${item.id}-${result.network}`} className="result-row">
                <div className="result-head">
                  <div className="result-network">
                    <NetworkIcon network={result.network} size="sm" />
                    <strong>{NETWORK_LABELS[result.network]}</strong>
                  </div>
                  <StatusBadge status={result.status} />
                </div>
                {result.message ? (
                  <p className="result-message">{result.message}</p>
                ) : null}
                {result.errorLog ? (
                  <div className="error-log">{result.errorLog}</div>
                ) : null}
                {result.manualInstructions ? (
                  <div className="manual-box">
                    <span className="manual-box-label">
                      Concluir manualmente
                    </span>
                    <div>{result.manualInstructions}</div>
                    <ManualActions
                      title={item.title}
                      caption={item.caption}
                      targets={[result.network]}
                      image={item.kind === "image"}
                    />
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </article>
      ))}
    </div>
  );
}
