import { motion } from "framer-motion";
import { CalendarPlus, PartyPopper, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { EventStatusBadge } from "@/components/dashboard/EventStatusBadge";

const mockClientEvents = [
  { id: "1", childName: "Sofia", date: "08/03/2026", time: "14:00 - 18:00", unit: "Unidade Centro", type: "Exclusiva", status: "confirmado" },
  { id: "2", childName: "Pedro", date: "15/06/2026", time: "10:00 - 14:00", unit: "Unidade Norte", type: "Semiexclusiva", status: "confirmado" },
];

export default function ClienteDashboard() {
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <h1 className="text-xl font-display font-bold">Olá! 👋</h1>
        <p className="text-sm text-muted-foreground mt-1">Gerencie suas festas</p>
      </motion.div>

      <Button
        onClick={() => navigate("/cliente/eventos/novo")}
        className="w-full gradient-primary text-primary-foreground font-semibold h-12 gap-2"
      >
        <CalendarPlus className="w-5 h-5" />
        Solicitar Agendamento
      </Button>

      <div>
        <h2 className="font-display font-bold text-base mb-3">Meus Eventos</h2>
        <div className="space-y-3">
          {mockClientEvents.map((event, idx) => (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="bg-card rounded-xl shadow-card p-4 cursor-pointer hover:shadow-card-hover transition-shadow"
            >
              <div className="flex items-center gap-2 mb-2">
                <PartyPopper className="w-4 h-4 text-primary" />
                <p className="font-display font-bold text-sm">Festa da {event.childName}</p>
                <EventStatusBadge status={event.status} />
              </div>
              <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">📅 {event.date}</span>
                <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{event.time}</span>
                <span>📍 {event.unit}</span>
                <span className="px-2 py-0.5 rounded-full bg-secondary/10 text-secondary font-medium">{event.type}</span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
