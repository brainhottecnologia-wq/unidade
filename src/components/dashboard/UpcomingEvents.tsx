import { useNavigate } from "react-router-dom";
import { EventStatusBadge } from "./EventStatusBadge";
import { Calendar, MapPin, Users } from "lucide-react";

export interface EventItem {
  id: string;
  clientName: string;
  childName: string;
  date: string;
  time: string;
  unit: string;
  type: string;
  guests: number;
  status: string;
}

const defaultEvents: EventItem[] = [
  { id: "1", clientName: "Maria Silva", childName: "Sofia", date: "08/03/2026", time: "14:00", unit: "Unidade Centro", type: "Exclusiva", guests: 40, status: "confirmado" },
  { id: "2", clientName: "Ana Costa", childName: "Pedro", date: "09/03/2026", time: "10:00", unit: "Unidade Norte", type: "Semiexclusiva", guests: 25, status: "confirmado" },
  { id: "3", clientName: "Juliana Santos", childName: "Lucas", date: "10/03/2026", time: "16:00", unit: "Unidade Sul", type: "Escolar", guests: 30, status: "confirmado" },
  { id: "4", clientName: "Fernanda Lima", childName: "Beatriz", date: "12/03/2026", time: "14:00", unit: "Unidade Centro", type: "Exclusiva", guests: 50, status: "confirmado" },
];

interface UpcomingEventsProps {
  events?: EventItem[];
}

export function UpcomingEvents({ events = defaultEvents }: UpcomingEventsProps) {
  const navigate = useNavigate();

  return (
    <div className="bg-card rounded-xl shadow-card">
      <div className="p-5 border-b border-border">
        <h3 className="font-display font-bold text-base">Próximos Eventos</h3>
        <p className="text-xs text-muted-foreground mt-0.5">Eventos dos próximos 7 dias</p>
      </div>
      {events.length === 0 ? (
        <div className="p-8 text-center text-muted-foreground text-sm">
          Nenhum evento próximo encontrado.
        </div>
      ) : (
        <div className="divide-y divide-border">
          {events.map((event) => (
            <div key={event.id} onClick={() => navigate(`/admin/eventos/${event.id}`)} className="p-4 hover:bg-muted/50 transition-colors cursor-pointer">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-semibold text-sm truncate">🎂 {event.childName}</p>
                    <EventStatusBadge status={event.status} />
                  </div>
                  <p className="text-xs text-muted-foreground mb-2">{event.clientName} · {event.type}</p>
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{event.date} às {event.time}</span>
                    <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{event.unit}</span>
                    <span className="flex items-center gap-1"><Users className="w-3 h-3" />{event.guests} convidados</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
