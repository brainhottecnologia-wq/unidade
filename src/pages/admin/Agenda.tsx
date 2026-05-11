import { useState, useEffect, useMemo } from "react";
import { capitalizeWords } from "@/lib/masks";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { ChevronLeft, ChevronRight, Plus, Clock, Building2, MapPin, Loader2, PartyPopper, Calendar, Sun, Sunset, Moon, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

const DAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

interface CalendarEvent {
  id: string;
  day: number;
  childName: string;
  childAge: number;
  timeStart: string;
  timeEnd: string;
  ambiente: string;
  tema: string;
  status: string;
  unit: string;
  modalidade: string;
  hasPendingAdicional?: boolean;
}

const UNITS = [
  { value: "todas", label: "Todas Unidades" },
  { value: "unidade1", label: "unidade1" },
  { value: "unidade2", label: "unidade2" },
  { value: "unidade3", label: "unidade3" },
];

const UNIT_OPTIONS = [
  { value: "unidade1", label: "unidade1" },
  { value: "unidade2", label: "unidade2" },
  { value: "unidade3", label: "unidade3" },
];

const unitDotColor: Record<string, string> = {
  unidade1: "bg-primary",
  unidade2: "bg-secondary",
  unidade3: "bg-[hsl(330_70%_55%)]",
};

const ambienteLabels: Record<string, string> = {
  terreo: "Térreo",
  mezanino: "Mezanino",
  ambos: "Térreo e Mezanino",
};

const modalidadeLabels: Record<string, string> = {
  "escolar": "Escolar",
  "escolar_premium": "Escolar Premium",
  "escolar_promo": "Escolar Promo",
  "premium": "Premium",
  "promo": "Promo",
  "exclusiva": "Exclusiva",
  "semi_exclusiva": "Semi Exclusiva",
};

const formatModalidade = (m?: string) => {
  if (!m) return "";
  const key = m.toLowerCase().replace(/-/g, "_");
  return modalidadeLabels[key] || capitalizeWords(m.replace(/[-_]/g, " "));
};

const formatUnidade = (u?: string) => {
  if (!u) return "";
  const key = u.toLowerCase();
  return UNITS.find((x) => x.value === key)?.label || capitalizeWords(u);
};

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}
function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

function generateTimeSlots() {
  const slots: string[] = [];
  for (let h = 8; h <= 22; h++) {
    slots.push(`${String(h).padStart(2, "0")}:00`);
    if (h < 22) slots.push(`${String(h).padStart(2, "0")}:30`);
  }
  return slots;
}

function generateEndTimeSlots() {
  const slots: string[] = [];
  for (let h = 8; h <= 23; h++) {
    slots.push(`${String(h).padStart(2, "0")}:00`);
    slots.push(`${String(h).padStart(2, "0")}:30`);
  }
  slots.push("00:00");
  return slots;
}

const TIME_SLOTS = generateTimeSlots();
const END_TIME_SLOTS = generateEndTimeSlots();

function timesOverlap(startA: string, endA: string, startB: string, endB: string) {
  // Treat "00:00" end time as "24:00" (midnight = end of day)
  const eA = endA === "00:00" ? "24:00" : endA;
  const eB = endB === "00:00" ? "24:00" : endB;
  return startA < eB && startB < eA;
}

export default function Agenda() {
  const navigate = useNavigate();
  const currentUser = useCurrentUser();
  const isMaster = currentUser?.nivelAcesso === "master";
  const userUnit = currentUser?.unidade?.toLowerCase() || "";
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedUnit, setSelectedUnit] = useState("todas");
  const [selectedStatus, setSelectedStatus] = useState<"todos" | "confirmado" | "pendente">("todos");
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"mes" | "semana">("semana");
  const [calendarEvents, setCalendarEvents] = useState<(CalendarEvent & { dateISO: string })[]>([]);
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  const today = new Date();

  // Current time in São Paulo timezone
  const nowSP = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
  const nowSPHour = nowSP.getHours();
  const nowSPMinute = nowSP.getMinutes();

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [kanbanOpen, setKanbanOpen] = useState(false);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [dialogUnit, setDialogUnit] = useState("");
  const [dialogModalidade, setDialogModalidade] = useState("");
  const [dialogAmbiente, setDialogAmbiente] = useState("");
  const [dialogHorarioInicio, setDialogHorarioInicio] = useState("");
  const [dialogHorarioFim, setDialogHorarioFim] = useState("");

  // Day events for availability
  const [dayEvents, setDayEvents] = useState<{ unidade: string; ambiente: string | null; horario_inicio: string; horario_fim: string; tema: string | null; mesa_cor: string | null; num_convidados: number; excedentes: number }[]>([]);
  const [loadingAvailability, setLoadingAvailability] = useState(false);

  // Tema + mesa state (inline in first dialog)
  const [dialogTema, setDialogTema] = useState("");
  const [dialogTemaDaCasa, setDialogTemaDaCasa] = useState(true);
  const [dialogMesaCor, setDialogMesaCor] = useState("");

  // Lock unit for colaboradores
  useEffect(() => {
    if (!isMaster && userUnit) {
      setSelectedUnit(userUnit);
    }
  }, [isMaster, userUnit]);

  // Week range (Sunday-Saturday) for currentDate
  const weekStart = useMemo(() => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() - d.getDay());
    d.setHours(0, 0, 0, 0);
    return d;
  }, [currentDate]);
  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + i);
      return d;
    });
  }, [weekStart]);
  const toISO = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  useEffect(() => {
    const fetchEvents = async () => {
      let startDate: string;
      let endDate: string;
      if (viewMode === "mes") {
        startDate = `${year}-${String(month + 1).padStart(2, "0")}-01`;
        endDate = `${year}-${String(month + 1).padStart(2, "0")}-${daysInMonth}`;
      } else {
        startDate = toISO(weekDays[0]);
        endDate = toISO(weekDays[6]);
      }

      const { data } = await supabase
        .from("eventos")
        .select("id, crianca_nome, crianca_idade, responsavel_nome, data_evento, horario_inicio, horario_fim, ambiente, tema, status, unidade, modalidade")
        .in("status", ["confirmado", "pendente"])
        .gte("data_evento", startDate)
        .lte("data_evento", endDate);

      if (data) {
        const ids = data.map((e) => e.id);
        const pendingSet = new Set<string>();
        if (ids.length > 0) {
          const { data: adicionais } = await supabase
            .from("evento_adicionais")
            .select("evento_id, pago")
            .in("evento_id", ids)
            .eq("pago", false);
          (adicionais || []).forEach((a) => pendingSet.add(a.evento_id));
        }
        const mapped = data.map((e) => ({
          id: e.id,
          day: new Date(e.data_evento + "T12:00:00").getDate(),
          dateISO: e.data_evento,
          childName: e.responsavel_nome || e.crianca_nome,
          childAge: e.crianca_idade,
          timeStart: e.horario_inicio?.slice(0, 5) || "",
          timeEnd: e.horario_fim?.slice(0, 5) || "",
          ambiente: e.ambiente || "-",
          tema: e.tema || "-",
          status: e.status,
          unit: e.unidade,
          modalidade: e.modalidade || "",
          hasPendingAdicional: pendingSet.has(e.id),
        }));
        setCalendarEvents(mapped);
      }
    };
    fetchEvents();
  }, [year, month, daysInMonth, viewMode, weekDays]);

  const fetchDayAvailability = async (dateStr: string) => {
    setLoadingAvailability(true);
    const { data } = await supabase
      .from("eventos")
      .select("unidade, ambiente, horario_inicio, horario_fim, tema, mesa_cor, tema_da_casa, num_convidados, excedentes")
      .in("status", ["confirmado", "pendente"])
      .eq("data_evento", dateStr);

    setDayEvents(
      (data || []).map((e) => ({
        unidade: e.unidade,
        ambiente: e.ambiente,
        horario_inicio: e.horario_inicio?.slice(0, 5) || "",
        horario_fim: e.horario_fim?.slice(0, 5) || "",
        tema: e.tema,
        mesa_cor: e.mesa_cor,
        num_convidados: e.num_convidados || 0,
        excedentes: e.excedentes || 0,
      }))
    );
    setLoadingAvailability(false);
  };

  const goPrev = () => {
    if (viewMode === "mes") setCurrentDate(new Date(year, month - 1, 1));
    else { const d = new Date(currentDate); d.setDate(d.getDate() - 7); setCurrentDate(d); }
  };
  const goNext = () => {
    if (viewMode === "mes") setCurrentDate(new Date(year, month + 1, 1));
    else { const d = new Date(currentDate); d.setDate(d.getDate() + 7); setCurrentDate(d); }
  };

  const days: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) days.push(null);
  for (let i = 1; i <= daysInMonth; i++) days.push(i);

  const filteredEvents = calendarEvents.filter((e) => {
    if (selectedUnit !== "todas" && e.unit !== selectedUnit) return false;
    if (selectedStatus !== "todos" && e.status !== selectedStatus) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!e.childName.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const getEventsForDay = (day: number) => filteredEvents.filter((e) => e.day === day && new Date(e.dateISO + "T12:00:00").getMonth() === month);
  const getEventsForDate = (d: Date) => filteredEvents.filter((e) => e.dateISO === toISO(d));

  const handleEventClick = (e: React.MouseEvent, event: CalendarEvent) => {
    e.stopPropagation();
    navigate(`/admin/eventos/${event.id}`);
  };

  const [selectedDate, setSelectedDateState] = useState<Date | null>(null);
  const handleDayClick = (day: number, date?: Date) => {
    const clickedDate = date || new Date(year, month, day);
    const todaySP = new Date(nowSP.getFullYear(), nowSP.getMonth(), nowSP.getDate());
    if (clickedDate < todaySP) return;

    setSelectedDay(day);
    setSelectedDateState(clickedDate);
    setKanbanOpen(true);
  };

  const openNewEventDialogForDate = (date: Date) => {
    const todaySP = new Date(nowSP.getFullYear(), nowSP.getMonth(), nowSP.getDate());
    if (date < todaySP) return;
    setSelectedDay(date.getDate());
    setSelectedDateState(date);
    setDialogUnit("");
    setDialogModalidade("");
    setDialogAmbiente("");
    setDialogHorarioInicio("");
    setDialogHorarioFim("");
    setDialogTema("");
    setDialogTemaDaCasa(true);
    setDialogMesaCor("");
    setDayEvents([]);
    setKanbanOpen(false);
    setDialogOpen(true);
    fetchDayAvailability(toISO(date));
  };

  const openNewEventDialog = () => {
    if (!selectedDate) return;
    openNewEventDialogForDate(selectedDate);
  };

  // Events for the selected day, distributed by period
  const kanbanEventsByPeriod = useMemo(() => {
    if (!selectedDate) return { manha: [], tarde: [], noite: [] } as Record<string, (CalendarEvent & { dateISO: string })[]>;
    const iso = toISO(selectedDate);
    const dayEvts = filteredEvents.filter((e) => e.dateISO === iso);
    const manha: (CalendarEvent & { dateISO: string })[] = [];
    const tarde: (CalendarEvent & { dateISO: string })[] = [];
    const noite: (CalendarEvent & { dateISO: string })[] = [];
    dayEvts.forEach((e) => {
      const h = parseInt(e.timeStart?.split(":")[0] || "0", 10);
      if (h < 12) manha.push(e);
      else if (h < 18) tarde.push(e);
      else noite.push(e);
    });
    const sortByTime = (a: CalendarEvent, b: CalendarEvent) => a.timeStart.localeCompare(b.timeStart);
    return { manha: manha.sort(sortByTime), tarde: tarde.sort(sortByTime), noite: noite.sort(sortByTime) };
  }, [selectedDate, filteredEvents]);

  // Filter start time slots: if selected day is today, only show future slots
  const isSelectedDayToday = selectedDate !== null &&
    selectedDate.getDate() === nowSP.getDate() &&
    selectedDate.getMonth() === nowSP.getMonth() &&
    selectedDate.getFullYear() === nowSP.getFullYear();

  const startTimeSlots = useMemo(() => {
    if (!isSelectedDayToday) return TIME_SLOTS;
    const nowTimeStr = `${String(nowSPHour).padStart(2, "0")}:${nowSPMinute < 30 ? "30" : "59"}`;
    return TIME_SLOTS.filter((t) => t > nowTimeStr);
  }, [isSelectedDayToday, nowSPHour, nowSPMinute]);

  // Occupied intervals for the selected unit (+ambiente for unidade1)
  const occupiedIntervals = useMemo(() => {
    if (!dialogUnit) return [] as { start: string; end: string }[];
    // unidade1: qualquer evento ocupa ambos os ambientes no intervalo
    // Demais unidades: só conflita se for o mesmo ambiente (eventos simultâneos permitidos em ambientes diferentes)
    return dayEvents
      .filter((ev) => {
        if (ev.unidade !== dialogUnit) return false;
        if (dialogUnit === "unidade1") return true;
        if (!dialogAmbiente) return false;
        return ev.ambiente === dialogAmbiente;
      })
      .map((ev) => ({ start: ev.horario_inicio, end: ev.horario_fim === "00:00" ? "24:00" : ev.horario_fim }));
  }, [dialogUnit, dialogAmbiente, dayEvents]);

  const isStartSlotOccupied = (t: string) =>
    occupiedIntervals.some((iv) => t >= iv.start && t < iv.end);

  const isEndSlotOccupied = (t: string) => {
    if (!dialogHorarioInicio) return false;
    const tNorm = t === "00:00" ? "24:00" : t;
    return occupiedIntervals.some((iv) => timesOverlap(dialogHorarioInicio, tNorm, iv.start, iv.end));
  };

  const filteredStartSlots = startTimeSlots;
  const endTimeSlots = END_TIME_SLOTS.filter((t) => t === "00:00" || t > dialogHorarioInicio);

  // Whether the chosen unit/ambiente has any free slots
  const isunidade1ExclusivaSel = dialogUnit === "unidade1" && dialogModalidade === "exclusiva";
  const unitAvailable = dialogUnit
    ? (dialogUnit === "unidade1"
        ? ((dialogAmbiente || isunidade1ExclusivaSel) ? filteredStartSlots.some((t) => !isStartSlotOccupied(t)) : true)
        : filteredStartSlots.some((t) => !isStartSlotOccupied(t)))
    : true;

  // Show tema+mesa step when times are picked
  const showTemaStep = !!(
    dialogUnit &&
    dialogModalidade &&
    (dialogUnit !== "unidade1" || isunidade1ExclusivaSel || dialogAmbiente) &&
    dialogHorarioInicio &&
    dialogHorarioFim
  );

  const isDialogValid =
    dialogUnit &&
    dialogModalidade &&
    dialogHorarioInicio &&
    dialogHorarioFim &&
    (dialogUnit === "unidade1" ? (isunidade1ExclusivaSel || !!dialogAmbiente) : unitAvailable) &&
    dialogMesaCor &&
    (dialogTemaDaCasa ? !!dialogTema : true);

  // Temas da casa
  const TEMAS_DA_CASA = ["Capivara", "Colors", "Formatura", "Frozen", "Game", "Jump", "Neon Fly", "Panda", "Stitch"];
  const MESA_CORES = ["Azul", "Branco"];

  // Available temas based on conflicts for the selected unit+time (shared across ambientes)
  const availableTemas = useMemo(() => {
    if (!dialogUnit || !dialogHorarioInicio || !dialogHorarioFim) return TEMAS_DA_CASA;
    const conflicting = dayEvents.filter((ev) =>
      ev.unidade === dialogUnit &&
      timesOverlap(dialogHorarioInicio, dialogHorarioFim, ev.horario_inicio, ev.horario_fim)
    );
    const usedTemas = conflicting.map((ev) => ev.tema?.toLowerCase()).filter(Boolean);
    return TEMAS_DA_CASA.filter((t) => !usedTemas.includes(t.toLowerCase()));
  }, [dialogUnit, dialogHorarioInicio, dialogHorarioFim, dayEvents]);

  // Available mesa colors based on conflicts (shared across ambientes)
  const availableMesas = useMemo(() => {
    if (!dialogUnit || !dialogHorarioInicio || !dialogHorarioFim) return MESA_CORES;
    const conflicting = dayEvents.filter((ev) =>
      ev.unidade === dialogUnit &&
      timesOverlap(dialogHorarioInicio, dialogHorarioFim, ev.horario_inicio, ev.horario_fim)
    );
    const usedMesas = conflicting.map((ev) => ev.mesa_cor?.toLowerCase()).filter(Boolean);
    return MESA_CORES.filter((m) => !usedMesas.includes(m.toLowerCase()));
  }, [dialogUnit, dialogHorarioInicio, dialogHorarioFim, dayEvents]);

  // Vagas disponíveis (limite 70 por unidade unidade1)
  const LIMITE_CONVIDADOS = 70;
  const vagasDisponiveis = useMemo(() => {
    if (!dialogUnit || !dialogHorarioInicio || !dialogHorarioFim) return LIMITE_CONVIDADOS;
    const conflicting = dayEvents.filter((ev) =>
      ev.unidade === dialogUnit &&
      timesOverlap(dialogHorarioInicio, dialogHorarioFim, ev.horario_inicio, ev.horario_fim)
    );
    const totalOcupado = conflicting.reduce((sum, ev) => sum + ev.num_convidados + ev.excedentes, 0);
    return Math.max(0, LIMITE_CONVIDADOS - totalOcupado);
  }, [dialogUnit, dialogHorarioInicio, dialogHorarioFim, dayEvents]);

  const handleConfirmNewEvent = () => {
    if (!selectedDate) return;
    const dateStr = toISO(selectedDate);
    const params = new URLSearchParams({
      data: dateStr,
      unidade: dialogUnit,
      horario_inicio: dialogHorarioInicio,
      horario_fim: dialogHorarioFim,
    });
    if (dialogUnit === "unidade1") {
      params.set("ambiente", isunidade1ExclusivaSel ? "ambos" : dialogAmbiente);
    }
    if (dialogModalidade) params.set("modalidade", dialogModalidade);
    if (dialogTemaDaCasa && dialogTema) params.set("tema", dialogTema);
    params.set("tema_da_casa", String(dialogTemaDaCasa));
    if (dialogMesaCor) params.set("mesa_cor", dialogMesaCor);
    navigate(`/admin/eventos/novo?${params.toString()}`);
    setDialogOpen(false);
  };

  const formattedSelectedDate = selectedDate
    ? `${String(selectedDate.getDate()).padStart(2, "0")} de ${MONTHS[selectedDate.getMonth()]} de ${selectedDate.getFullYear()}`
    : "";

  const isunidade1Exclusiva = dialogUnit === "unidade1" && dialogModalidade === "exclusiva";
  const showAmbienteStep = dialogUnit === "unidade1" && !isunidade1Exclusiva;
  const showHorarioStep = dialogUnit && dialogModalidade && (dialogUnit !== "unidade1" || isunidade1Exclusiva || !!dialogAmbiente);
  const ambienteOptions = ["terreo", "mezanino"];

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] gap-5">
      <div className="flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-xl md:text-2xl font-display font-bold flex items-center gap-2"><Calendar className="w-6 h-6 text-primary" />Agenda</h1>
          <p className="text-sm text-muted-foreground">Visualize e gerencie os eventos</p>
        </div>
        <Button className="gradient-primary text-primary-foreground gap-1.5" onClick={() => navigate("/admin/eventos/novo")}>
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Novo Evento</span>
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Buscar pelo nome da contratante..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      <div className="flex items-center justify-between gap-2 flex-wrap">
        {isMaster ? (
          <div className="flex gap-2 flex-wrap">
            {UNITS.map((unit) => (
              <button
                key={unit.value}
                onClick={() => setSelectedUnit(unit.value)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  selectedUnit === unit.value ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary"
                }`}
              >
                {unit.label}
              </button>
            ))}
          </div>
        ) : <div />}
        <div className="flex gap-2 flex-wrap ml-auto">
          {([
            { value: "todos", label: "Todos Status" },
            { value: "confirmado", label: "Confirmado" },
            { value: "pendente", label: "Em Negociação" },
          ] as const).map((s) => (
            <button
              key={s.value}
              onClick={() => setSelectedStatus(s.value)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                selectedStatus === s.value ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="bg-card rounded-xl shadow-card overflow-hidden flex flex-col flex-1 min-h-0">
        <div className="flex items-center justify-between p-4 border-b border-border gap-2">
          {kanbanOpen ? (
            <>
              <Button variant="ghost" size="sm" onClick={() => setKanbanOpen(false)} className="gap-1.5">
                <ChevronLeft className="w-4 h-4" /> Voltar
              </Button>
              <h2 className="font-display font-bold text-base text-center flex-1 flex items-center justify-center gap-2">
                <Calendar className="w-4 h-4 text-primary" />
                {formattedSelectedDate}
              </h2>
              <div className="w-[88px]" />
            </>
          ) : (
            <>
              <Button variant="ghost" size="icon" onClick={goPrev}><ChevronLeft className="w-4 h-4" /></Button>
              <h2 className="font-display font-bold text-base text-center flex-1">
                {viewMode === "mes"
                  ? `${MONTHS[month]} ${year}`
                  : `${String(weekDays[0].getDate()).padStart(2, "0")} ${MONTHS[weekDays[0].getMonth()].slice(0, 3)} – ${String(weekDays[6].getDate()).padStart(2, "0")} ${MONTHS[weekDays[6].getMonth()].slice(0, 3)} ${weekDays[6].getFullYear()}`}
              </h2>
              <div className="flex items-center gap-1">
                <div className="flex rounded-full bg-muted p-0.5 mr-1">
                  <button
                    onClick={() => setViewMode("semana")}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${viewMode === "semana" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    Semana
                  </button>
                  <button
                    onClick={() => setViewMode("mes")}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${viewMode === "mes" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    Mês
                  </button>
                </div>
                <Button variant="ghost" size="icon" onClick={goNext}><ChevronRight className="w-4 h-4" /></Button>
              </div>
            </>
          )}
        </div>

        {kanbanOpen ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 flex-1 min-h-0 overflow-y-auto">
            {([
              { key: "manha", label: "Dia", subtitle: "Antes das 12h", color: "text-amber-500", bar: "bg-amber-500", Icon: Sun },
              { key: "tarde", label: "Tarde", subtitle: "12h às 18h", color: "text-orange-500", bar: "bg-orange-500", Icon: Sunset },
              { key: "noite", label: "Noite", subtitle: "A partir das 18h", color: "text-purple-500", bar: "bg-purple-500", Icon: Moon },
            ] as const).map((col) => {
              const evts = kanbanEventsByPeriod[col.key];
              const ColIcon = col.Icon;
              return (
                <div key={col.key} className="bg-muted/40 rounded-xl p-3 flex flex-col min-h-[260px]">
                  <div className="mb-3">
                    <div className="flex items-center justify-between px-1 py-1">
                      <div className="flex items-center gap-2">
                        <ColIcon className={`w-4 h-4 ${col.color}`} />
                        <div>
                          <p className="font-display font-bold text-sm leading-tight">{col.label}</p>
                          <p className="text-[10px] text-muted-foreground">{col.subtitle}</p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold bg-background/60 rounded-full px-2 py-0.5">{evts.length}</span>
                    </div>
                    <div className={`h-0.5 rounded-full ${col.bar} mt-1`} />
                  </div>
                  <div className="space-y-2 flex-1">
                    {evts.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center py-6">Sem eventos</p>
                    ) : (
                      evts.map((event) => {
                        const statusStyles =
                          event.status === "confirmado"
                            ? "border-l-green-500 bg-green-50"
                            : "border-l-yellow-500 bg-yellow-50";
                        return (
                          <button
                            key={event.id}
                            onClick={() => { setKanbanOpen(false); navigate(`/admin/eventos/${event.id}`); }}
                            className={`w-full text-left bg-card rounded-lg p-3 shadow-sm hover:shadow-md transition-shadow border-l-4 ${statusStyles}`}
                          >
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-xs font-semibold text-foreground">
                                {event.timeStart} – {event.timeEnd}
                              </span>
                              {event.hasPendingAdicional && (
                                <span
                                  title="Aguardando pagamento de adicionais"
                                  aria-label="Aguardando pagamento de adicionais"
                                  className="w-2 h-2 rounded-full bg-orange-500 ring-2 ring-orange-200 flex-shrink-0"
                                />
                              )}
                            </div>
                            <p className="font-display font-bold text-sm truncate">
                              {capitalizeWords(event.childName)}
                              {event.modalidade ? ` - ${formatModalidade(event.modalidade)}` : ""}
                            </p>
                            <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                              {formatUnidade(event.unit)}
                              {event.unit === "unidade1" && event.modalidade === "exclusiva"
                                ? " · Térreo e Mezanino"
                                : event.ambiente && event.ambiente !== "-" ? ` · ${ambienteLabels[event.ambiente] || event.ambiente}` : ""}
                            </p>
                            {event.tema && event.tema !== "-" && (
                              <p className="text-[11px] text-muted-foreground truncate">Tema: {event.tema}</p>
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : viewMode === "mes" ? (
          <>
        <div className="grid grid-cols-7 border-b border-border flex-shrink-0">
          {DAYS.map((day) => (
            <div key={day} className="text-center text-[11px] font-semibold text-muted-foreground py-2.5">
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 flex-1 min-h-0" style={{ gridAutoRows: '1fr' }}>
          {days.map((day) => day ? { date: new Date(year, month, day), day, empty: false } : { date: null, day: null, empty: true }).map((cell, idx) => {
            const events = cell.date ? (viewMode === "mes" ? getEventsForDay(cell.day as number) : getEventsForDate(cell.date)) : [];
            const isToday = cell.date ? cell.date.getDate() === today.getDate() && cell.date.getMonth() === today.getMonth() && cell.date.getFullYear() === today.getFullYear() : false;
            const isPast = cell.date ? cell.date < new Date(nowSP.getFullYear(), nowSP.getMonth(), nowSP.getDate()) : false;
            const cellHeight = "h-full min-h-0";
            return (
              <div
                key={idx}
                onClick={() => cell.date && !isPast && handleDayClick(cell.date.getDate(), cell.date)}
                className={`${cellHeight} border-b border-r border-border p-1 md:p-2 transition-colors overflow-hidden ${cell.date ? (isPast ? "bg-muted/30 opacity-50 cursor-not-allowed" : "hover:bg-muted/50 cursor-pointer") : "bg-muted/20"}`}
              >
                {cell.date && (
                  <>
                    <span className={`text-xs font-medium inline-flex items-center justify-center w-6 h-6 rounded-full ${isToday ? "bg-primary text-primary-foreground" : ""}`}>{cell.day}</span>
                    {events.length > 0 && (() => {
                      const byUnit: Record<string, { confirmado: number; pendente: number }> = {};
                      events.forEach((ev) => {
                        if (!byUnit[ev.unit]) byUnit[ev.unit] = { confirmado: 0, pendente: 0 };
                        if (ev.status === "confirmado") byUnit[ev.unit].confirmado++;
                        else if (ev.status === "pendente") byUnit[ev.unit].pendente++;
                      });
                      const unitsOrder = ["unidade1", "unidade2", "unidade3"];
                      const unitsPresent = unitsOrder.filter((u) => byUnit[u]);
                      const stripeColor = unitDotColor[unitsPresent[0]]?.replace('bg-', 'border-') || 'border-primary';
                      return (
                        <div className={`mt-1 rounded-md bg-card p-1.5 space-y-1 shadow-md border-l-[4px] ${stripeColor}`}>
                          <div className="text-[10px] font-semibold text-foreground">
                            {events.length} {events.length === 1 ? "evento" : "eventos"}
                          </div>
                          <div className="space-y-0.5">
                            {unitsPresent.map((u) => (
                              <div key={u} className="flex items-center gap-1.5 text-[9px] md:text-[10px]">
                                <span className="font-medium truncate">{formatUnidade(u)}</span>
                                <span className="ml-auto flex items-center gap-1 flex-shrink-0">
                                  {byUnit[u].confirmado > 0 && (
                                    <span className="px-1 rounded bg-green-100 text-green-800 font-semibold">{byUnit[u].confirmado}</span>
                                  )}
                                  {byUnit[u].pendente > 0 && (
                                    <span className="px-1 rounded bg-yellow-100 text-yellow-800 font-semibold">{byUnit[u].pendente}</span>
                                  )}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })()}
                  </>
                )}
              </div>
            );
          })}
        </div>
        </>
        ) : (
          <WeekTimeGrid
            weekDays={weekDays}
            events={filteredEvents}
            today={today}
            nowSP={nowSP}
            onDayHeaderClick={(d) => handleDayClick(d.getDate(), d)}
            onSlotClick={(d) => openNewEventDialogForDate(d)}
            onEventClick={(e, ev) => handleEventClick(e, ev)}
          />
        )}
      </motion.div>

      {/* Legenda */}
      <div className="flex flex-wrap items-center gap-4 px-2 mt-3 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-orange-500 inline-block" />
          <span>Aguardando pagamento de adicionais</span>
        </div>
      </div>



      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5 text-primary" />
              Novo Evento
            </DialogTitle>
            <DialogDescription>{formattedSelectedDate}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* 1. Unidade */}
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5 text-sm">
                <Building2 className="w-4 h-4 text-muted-foreground" />
                Unidade
              </Label>
              <Select value={dialogUnit} onValueChange={(v) => { setDialogUnit(v); setDialogModalidade(""); setDialogAmbiente(""); setDialogHorarioInicio(""); setDialogHorarioFim(""); }}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a unidade" />
                </SelectTrigger>
                <SelectContent>
                  {UNIT_OPTIONS.map((u) => (
                    <SelectItem key={u.value} value={u.value}>{u.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* 2. Modalidade */}
            {dialogUnit && (
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5 text-sm">
                  <PartyPopper className="w-4 h-4 text-muted-foreground" />
                  Modalidade
                </Label>
                <Select value={dialogModalidade} onValueChange={(v) => { setDialogModalidade(v); setDialogAmbiente(""); setDialogHorarioInicio(""); setDialogHorarioFim(""); }}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a modalidade" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="escolar">Escolar</SelectItem>
                    <SelectItem value="escolar-premium">Escolar Premium</SelectItem>
                    <SelectItem value="escolar-promo">Escolar Promo</SelectItem>
                    <SelectItem value="exclusiva">Exclusiva</SelectItem>
                    <SelectItem value="semi-exclusiva">Semi Exclusiva</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* 3. Ambiente (unidade1 apenas, exceto Exclusiva) */}
            {showAmbienteStep && dialogModalidade && (
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5 text-sm">
                  <MapPin className="w-4 h-4 text-muted-foreground" />
                  Ambiente
                </Label>
                <Select value={dialogAmbiente} onValueChange={(v) => { setDialogAmbiente(v); setDialogHorarioInicio(""); setDialogHorarioFim(""); setDialogTema(""); setDialogMesaCor(""); }}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o ambiente" />
                  </SelectTrigger>
                  <SelectContent>
                    {ambienteOptions.map((amb) => (
                      <SelectItem key={amb} value={amb}>{ambienteLabels[amb] || capitalizeWords(amb)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* unidade1 Exclusiva: aviso de reserva total */}
            {isunidade1Exclusiva && (
              <div className="flex items-start gap-2 rounded-md border border-primary/30 bg-primary/5 p-3 text-sm">
                <MapPin className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                <span>Modalidade <strong>Exclusiva</strong>: Térreo e Mezanino serão reservados.</span>
              </div>
            )}

            {/* 3. Horários (com slots ocupados desabilitados) */}
            {showHorarioStep && (
              <>
                {loadingAvailability ? (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Verificando disponibilidade...
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label className="flex items-center gap-1.5 text-sm">
                        <Clock className="w-4 h-4 text-muted-foreground" />
                        Início
                      </Label>
                      <Select value={dialogHorarioInicio} onValueChange={(v) => {
                        setDialogHorarioInicio(v);
                        // Auto-calcula fim conforme modalidade: escolar* = 3:30h, exclusiva/semi = 4h
                        const durMin = dialogModalidade?.startsWith("escolar") ? 210 : (dialogModalidade === "exclusiva" || dialogModalidade === "semi-exclusiva") ? 240 : 0;
                        if (durMin > 0) {
                          const [h, m] = v.split(":").map(Number);
                          const total = h * 60 + m + durMin;
                          const eh = Math.floor(total / 60) % 24;
                          const em = total % 60;
                          const fim = `${String(eh).padStart(2, "0")}:${String(em).padStart(2, "0")}`;
                          setDialogHorarioFim(fim);
                        } else {
                          setDialogHorarioFim("");
                        }
                      }}>
                        <SelectTrigger>
                          <SelectValue placeholder="00:00" />
                        </SelectTrigger>
                        <SelectContent>
                          {filteredStartSlots.map((t) => {
                            const occupied = isStartSlotOccupied(t);
                            return (
                              <SelectItem
                                key={t}
                                value={t}
                                disabled={occupied}
                                className={occupied ? "text-muted-foreground opacity-50" : ""}
                              >
                                {t}{occupied ? " · ocupado" : ""}
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label className="flex items-center gap-1.5 text-sm">
                        <Clock className="w-4 h-4 text-muted-foreground" />
                        Fim
                      </Label>
                      <Select value={dialogHorarioFim} onValueChange={(v) => setDialogHorarioFim(v)} disabled={!dialogHorarioInicio}>
                        <SelectTrigger>
                          <SelectValue placeholder="00:00" />
                        </SelectTrigger>
                        <SelectContent>
                          {endTimeSlots.map((t) => {
                            const occupied = isEndSlotOccupied(t);
                            return (
                              <SelectItem
                                key={t}
                                value={t}
                                disabled={occupied}
                                className={occupied ? "text-muted-foreground opacity-50" : ""}
                              >
                                {t}{occupied ? " · ocupado" : ""}
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}
                {!loadingAvailability && !unitAvailable && (
                  <p className="text-sm text-destructive">
                    Não há horários disponíveis para esta unidade/ambiente neste dia.
                  </p>
                )}
              </>
            )}

            {/* 4. Tema + Mesa (after ambiente is resolved) */}
            {showTemaStep && vagasDisponiveis === 0 && (
              <div className="border-t border-border pt-4 space-y-4">
                <div className="flex items-center gap-2 text-sm font-medium px-3 py-2 rounded-lg bg-destructive/10 text-destructive">
                  <span>⚠ Não há vagas disponíveis neste horário e unidade. Escolha outro horário ou unidade.</span>
                </div>
              </div>
            )}
            {showTemaStep && vagasDisponiveis > 0 && (
              <>
               <div className="border-t border-border pt-4 space-y-4">

                  {/* Tema da casa toggle */}
                  <div className="space-y-2">
                    <Label className="flex items-center gap-1.5 text-sm font-medium">
                      <PartyPopper className="w-4 h-4 text-muted-foreground" />
                      Tema da Festa
                    </Label>
                    <div className="flex gap-2">
                      <button
                        onClick={() => { setDialogTemaDaCasa(true); setDialogTema(""); }}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                          dialogTemaDaCasa ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-primary/10"
                        }`}
                      >
                        Tema da Casa
                      </button>
                      <button
                        onClick={() => { setDialogTemaDaCasa(false); setDialogTema(""); }}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                          !dialogTemaDaCasa ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-primary/10"
                        }`}
                      >
                        Tema Externo
                      </button>
                    </div>
                  </div>

                  {/* Tema selection */}
                  {dialogTemaDaCasa && (
                    <div className="space-y-2">
                      <Label className="text-sm">Tema Disponível</Label>
                      {availableTemas.length > 0 ? (
                        <Select value={dialogTema} onValueChange={setDialogTema}>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione o tema" />
                          </SelectTrigger>
                          <SelectContent>
                            {availableTemas.map((t) => (
                              <SelectItem key={t} value={t}>{t}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <p className="text-sm text-destructive py-2">
                          Nenhum tema da casa disponível neste horário.
                        </p>
                      )}
                    </div>
                  )}

                  {/* Mesa */}
                  <div className="space-y-2">
                    <Label className="text-sm">Mobiliário</Label>
                    {availableMesas.length > 0 ? (
                      <Select value={dialogMesaCor} onValueChange={setDialogMesaCor}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione a cor" />
                        </SelectTrigger>
                        <SelectContent>
                          {availableMesas.map((m) => (
                            <SelectItem key={m} value={m}>{m}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <p className="text-sm text-destructive py-2">
                        Nenhuma mesa disponível neste horário.
                      </p>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button
              className="gradient-primary text-primary-foreground"
              disabled={!isDialogValid || vagasDisponiveis === 0}
              onClick={handleConfirmNewEvent}
            >
              Continuar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const HOUR_START = 8;
const HOUR_END = 23; // grid spans 08:00 - 23:00
const HOURS = Array.from({ length: HOUR_END - HOUR_START + 1 }, (_, i) => HOUR_START + i);

function timeToMinutes(t: string) {
  if (!t) return 0;
  const [h, m] = t.split(":").map(Number);
  if (h === 0 && m === 0) return 24 * 60;
  return h * 60 + m;
}

interface WeekTimeGridProps {
  weekDays: Date[];
  events: (CalendarEvent & { dateISO: string })[];
  today: Date;
  nowSP: Date;
  onDayHeaderClick: (d: Date) => void;
  onSlotClick: (d: Date) => void;
  onEventClick: (e: React.MouseEvent, ev: CalendarEvent) => void;
}

function WeekTimeGrid({ weekDays, events, today, nowSP, onDayHeaderClick, onSlotClick, onEventClick }: WeekTimeGridProps) {
  const totalMinutes = (HOUR_END - HOUR_START + 1) * 60;
  const toISO = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  // Tick re-render every minute for the "now" line
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 60_000);
    return () => clearInterval(id);
  }, []);

  const nowMinutes = nowSP.getHours() * 60 + nowSP.getMinutes();
  const nowOffset = ((nowMinutes - HOUR_START * 60) / totalMinutes) * 100;
  const showNowLine = nowMinutes >= HOUR_START * 60 && nowMinutes <= HOUR_END * 60 + 60;
  const todayISO = toISO(nowSP);
  const todayColIndex = weekDays.findIndex((d) => toISO(d) === todayISO);

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
      {/* Single scroll container so header aligns with body columns */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        {/* Header: empty corner + days (sticky) */}
        <div className="grid border-b border-border sticky top-0 bg-background z-20" style={{ gridTemplateColumns: "56px repeat(7, 1fr)" }}>
          <div />
          {weekDays.map((d, i) => {
            const isToday = toISO(d) === todayISO;
            const isPast = d < new Date(nowSP.getFullYear(), nowSP.getMonth(), nowSP.getDate());
            return (
              <button
                key={i}
                type="button"
                onClick={() => !isPast && onDayHeaderClick(d)}
                disabled={isPast}
                className={`text-center py-2.5 border-l border-border transition-colors ${isPast ? "opacity-50 cursor-not-allowed" : "hover:bg-muted/50 cursor-pointer"}`}
              >
                <div className="text-[11px] font-semibold text-muted-foreground uppercase">{DAYS[d.getDay()]}</div>
                <div className={`text-sm font-display font-bold inline-flex items-center justify-center w-7 h-7 rounded-full mt-0.5 ${isToday ? "bg-primary text-primary-foreground" : ""}`}>
                  {d.getDate()}
                </div>
              </button>
            );
          })}
        </div>

        <div className="relative grid" style={{ gridTemplateColumns: "56px repeat(7, 1fr)" }}>
          {/* Hours column */}
          <div className="flex flex-col">
            {HOURS.map((h, idx) => (
              <div key={h} className="h-14 border-b border-border text-[10px] text-muted-foreground text-right pr-2 relative">
                <span className={`absolute right-2 ${idx === 0 ? "top-0" : "-top-1.5"}`}>
                  {String(h).padStart(2, "0")}:00
                </span>
              </div>
            ))}
          </div>

          {/* Day columns */}
          {weekDays.map((day, dIdx) => {
            const dayEvents = events.filter((e) => e.dateISO === toISO(day));
            const isPast = day < new Date(nowSP.getFullYear(), nowSP.getMonth(), nowSP.getDate());

            // Compute overlap layout: assign column index + total columns per event
            const sorted = [...dayEvents]
              .map((ev) => ({ ev, start: timeToMinutes(ev.timeStart), end: timeToMinutes(ev.timeEnd) }))
              .sort((a, b) => a.start - b.start || a.end - b.end);
            const layout = new Map<string, { col: number; cols: number }>();
            let cluster: typeof sorted = [];
            let clusterEnd = -1;
            const flushCluster = () => {
              if (cluster.length === 0) return;
              const cols: number[] = []; // each col holds last end
              const assign: { item: typeof cluster[number]; col: number }[] = [];
              cluster.forEach((it) => {
                let placed = -1;
                for (let i = 0; i < cols.length; i++) {
                  if (cols[i] <= it.start) { placed = i; cols[i] = it.end; break; }
                }
                if (placed === -1) { placed = cols.length; cols.push(it.end); }
                assign.push({ item: it, col: placed });
              });
              const total = cols.length;
              assign.forEach(({ item, col }) => layout.set(item.ev.id, { col, cols: total }));
              cluster = [];
              clusterEnd = -1;
            };
            sorted.forEach((it) => {
              if (cluster.length === 0 || it.start < clusterEnd) {
                cluster.push(it);
                clusterEnd = Math.max(clusterEnd, it.end);
              } else {
                flushCluster();
                cluster.push(it);
                clusterEnd = it.end;
              }
            });
            flushCluster();

            return (
              <div
                key={dIdx}
                className={`relative border-l border-border ${isPast ? "bg-muted/20" : "hover:bg-muted/30 cursor-pointer"}`}
                onClick={() => !isPast && onSlotClick(day)}
              >
                {/* Hour lines */}
                {HOURS.map((h) => (
                  <div key={h} className="h-14 border-b border-border" />
                ))}

                {/* Events */}
                {dayEvents.map((event, eIdx) => {
                  const startMin = timeToMinutes(event.timeStart);
                  const endMin = timeToMinutes(event.timeEnd);
                  const top = ((startMin - HOUR_START * 60) / totalMinutes) * 100;
                  const height = ((endMin - startMin) / totalMinutes) * 100;
                  if (top < 0 || top > 100) return null;
                  const statusStyles =
                    event.status === "confirmado"
                      ? "bg-green-50 border-l-green-500 text-green-900"
                      : "bg-yellow-50 border-l-yellow-500 text-yellow-900";
                  const lay = layout.get(event.id) || { col: 0, cols: 1 };
                  const widthPct = 100 / lay.cols;
                  const leftPct = widthPct * lay.col;
                  return (
                    <div
                      key={eIdx}
                      onClick={(e) => onEventClick(e, event)}
                      className={`absolute rounded border-l-4 px-1.5 py-1 text-[10px] cursor-pointer hover:brightness-95 overflow-hidden flex flex-col gap-0.5 ${statusStyles}`}
                      style={{
                        top: `${top}%`,
                        height: `${Math.max(height, 2)}%`,
                        minHeight: "20px",
                        left: `calc(${leftPct}% + 2px)`,
                        width: `calc(${widthPct}% - 4px)`,
                      }}
                    >
                      <div className="flex items-center gap-1">
                        <span className="font-semibold truncate">{event.timeStart}–{event.timeEnd}</span>
                        {event.hasPendingAdicional && (
                          <span
                            title="Aguardando pagamento de adicionais"
                            className="w-1.5 h-1.5 rounded-full bg-orange-500 flex-shrink-0"
                          />
                        )}
                      </div>
                      <div className="font-display font-bold truncate">
                        {capitalizeWords(event.childName)}
                        {event.modalidade ? ` - ${formatModalidade(event.modalidade)}` : ""}
                      </div>
                      <div className="truncate opacity-80">
                        {formatUnidade(event.unit)}
                        {event.unit === "unidade1" && event.modalidade === "exclusiva"
                          ? " · Térreo e Mezanino"
                          : event.ambiente && event.ambiente !== "-" ? ` · ${ambienteLabels[event.ambiente] || capitalizeWords(event.ambiente)}` : ""}
                      </div>
                      {event.tema && event.tema !== "-" && (
                        <div className="truncate opacity-70">Tema: {capitalizeWords(event.tema)}</div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
          {/* Now line */}
          {showNowLine && (
            <div
              className="absolute left-0 right-0 pointer-events-none z-10"
              style={{ top: `${nowOffset}%` }}
            >
              <div className="flex items-center" style={{ marginLeft: "56px" }}>
                <div className="w-2 h-2 rounded-full bg-destructive -ml-1" />
                <div className="flex-1 h-px bg-destructive" />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
