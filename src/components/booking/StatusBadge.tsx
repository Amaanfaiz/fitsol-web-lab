import { STATUS_LABEL, type BookingStatus } from "@/lib/booking";

const STYLE: Record<BookingStatus, string> = {
  pending: "bg-warning-50 text-warning-700",
  confirmed: "bg-success-50 text-success-700",
  completed: "bg-canvas text-ink-muted",
  cancelled: "bg-danger-50 text-danger-600",
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span className={`inline-flex shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${STYLE[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}
