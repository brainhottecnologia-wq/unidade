const statusConfig: Record<string, { label: string; className: string }> = {
  confirmado: { label: "Confirmado", className: "status-confirmado" },
  pendente: { label: "Em Negociação", className: "bg-yellow-100 text-yellow-800" },
  cancelado: { label: "Cancelado", className: "status-cancelado" },
};

interface EventStatusBadgeProps {
  status: string;
}

export function EventStatusBadge({ status }: EventStatusBadgeProps) {
  const config = statusConfig[status] || { label: status, className: "bg-muted text-muted-foreground" };

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${config.className}`}>
      {config.label}
    </span>
  );
}
