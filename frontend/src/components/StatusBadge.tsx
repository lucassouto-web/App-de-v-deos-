import { STATUS_LABELS, type PublicationStatus } from "../types";

export function StatusBadge({ status }: { status: PublicationStatus }) {
  return (
    <span className={`badge badge-${status}`}>{STATUS_LABELS[status]}</span>
  );
}
