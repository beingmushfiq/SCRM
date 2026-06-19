import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type StatusVariant = "default" | "success" | "warning" | "danger" | "info";

interface StatusBadgeProps {
  status: string;
  variant?: StatusVariant;
}

const statusColorMap: Record<string, string> = {
  // Success statuses
  active: "bg-green-100 text-green-800 border-green-200",
  delivered: "bg-green-100 text-green-800 border-green-200",
  completed: "bg-green-100 text-green-800 border-green-200",
  approved: "bg-green-100 text-green-800 border-green-200",
  paid: "bg-green-100 text-green-800 border-green-200",
  confirmed: "bg-green-100 text-green-800 border-green-200",
  // Danger statuses
  cancelled: "bg-red-100 text-red-800 border-red-200",
  rejected: "bg-red-100 text-red-800 border-red-200",
  failed: "bg-red-100 text-red-800 border-red-200",
  inactive: "bg-red-100 text-red-800 border-red-200",
  overdue: "bg-red-100 text-red-800 border-red-200",
  // Warning statuses
  pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
  processing: "bg-yellow-100 text-yellow-800 border-yellow-200",
  draft: "bg-yellow-100 text-yellow-800 border-yellow-200",
  review: "bg-yellow-100 text-yellow-800 border-yellow-200",
  "on hold": "bg-yellow-100 text-yellow-800 border-yellow-200",
  // Info statuses
  shipped: "bg-blue-100 text-blue-800 border-blue-200",
  "in transit": "bg-blue-100 text-blue-800 border-blue-200",
  scheduled: "bg-blue-100 text-blue-800 border-blue-200",
  open: "bg-blue-100 text-blue-800 border-blue-200",
};

const variantColorMap: Record<StatusVariant, string> = {
  default: "bg-gray-100 text-gray-800 border-gray-200",
  success: "bg-green-100 text-green-800 border-green-200",
  warning: "bg-yellow-100 text-yellow-800 border-yellow-200",
  danger: "bg-red-100 text-red-800 border-red-200",
  info: "bg-blue-100 text-blue-800 border-blue-200",
};

function getStatusVariant(status: string): StatusVariant {
  const normalized = status.toLowerCase();
  if (
    ["active", "delivered", "completed", "approved", "paid", "confirmed"].includes(
      normalized
    )
  )
    return "success";
  if (
    ["cancelled", "rejected", "failed", "inactive", "overdue"].includes(normalized)
  )
    return "danger";
  if (
    ["pending", "processing", "draft", "review", "on hold"].includes(normalized)
  )
    return "warning";
  if (
    ["shipped", "in transit", "scheduled", "open"].includes(normalized)
  )
    return "info";
  return "default";
}

export function StatusBadge({ status, variant }: StatusBadgeProps) {
  const colorClass =
    variant && variant in variantColorMap
      ? variantColorMap[variant]
      : statusColorMap[status.toLowerCase()] ||
        variantColorMap[getStatusVariant(status)];

  return (
    <Badge
      variant="outline"
      className={cn("capitalize", colorClass)}
    >
      {status}
    </Badge>
  );
}
