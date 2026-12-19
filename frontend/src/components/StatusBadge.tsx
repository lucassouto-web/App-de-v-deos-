import { STATUS_LABELS, type PublicationStatus } from "../types";

export function StatusBadge({ status }: { status: PublicationStatus }) {
  return (
    <span className={`status-tag status-${status}`}>
      <span className="status-dot" aria-hidden="true" />
      {STATUS_LABELS[status]}
    </span>
  );
}
