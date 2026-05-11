import { useMemo, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarCheck, CalendarClock, CalendarIcon, PartyPopper, XCircle, Clock, Users, Baby, DollarSign, TrendingUp, CalendarDays, CalendarOff, Sun, MapPin, Calendar as CalendarLucide, ListChecks, BarChart3, LayoutDashboard } from "lucide-react";
import { format, isWithinInterval, parseISO, isBefore, eachWeekendOfInterval, eachDayOfInterval, isSameDay, isSaturday, isSunday, startOfMonth, endOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import { StatCard } from "@/components/dashboard/StatCard";
import { UpcomingEvents, EventItem } from "@/components/dashboard/UpcomingEvents";
import { EventStatusBadge } from "@/components/dashboard/EventStatusBadge";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Line, ComposedChart, Bar, BarChart, Legend, PieChart, Pie, Cell } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/hooks/useCurrentUser";

const UNITS = [
  { value: "todas", label: "Todas Unidades" },
  { value: "unidade1", label: "unidade1" },
  { value: "unidade2", label: "unidade2" },
  { value: "unidade3", label: "unidade3" },
];

const unitLabels: Record<string, string> = {
  unidade1: "unidade1",
  unidade2: "unidade2",
  unidade3: "unidade3",
};

const modalidadeLabels: Record<string, string> = {
  escolar: "Escolar",
  escolar_premium: "Escolar Premium",
  escolar_promo: "Escolar Promo",
  exclusiva: "Exclusiva",
  semi_exclusiva: "Semiexclusiva",
};

function formatDateBR(isoDate: string) {
  const [y, m, d] = isoDate.split("-");
  return `${d}/${m}/${y}`;
}

interface DBEvent {
  id: string;
  responsavel_nome: string;
  crianca_nome: string;
  crianca_idade: number;
  data_evento: string;
  horario_inicio: string;
  horario_fim: string;
  unidade: string;
  modalidade: string | null;
  num_convidados: number;
  status: string;
  adultos: number;
  kids: number;
  valor_final: number;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const currentUser = useCurrentUser();
  const isMaster = currentUser?.nivelAcesso === "master";
  const userUnit = currentUser?.unidade?.toLowerCase() || "";

  const [dateFrom, setDateFrom] = useState<Date | undefined>(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [dateTo, setDateTo] = useState<Date | undefined>(new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0));
  const [selectedUnit, setSelectedUnit] = useState("todas");
  const [chartYear, setChartYear] = useState(String(new Date().getFullYear()));
  const [events, setEvents] = useState<DBEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [dashView, setDashView] = useState<"indicadores" | "detalhado">("indicadores");

  // For colaboradores, lock unit filter
  useEffect(() => {
    if (!isMaster && userUnit) {
      setSelectedUnit(userUnit);
    }
  }, [isMaster, userUnit]);

  useEffect(() => {
    const fetchEvents = async () => {
      setLoading(true);
      const { data } = await supabase
        .from("eventos")
        .select("id, responsavel_nome, crianca_nome, crianca_idade, data_evento, horario_inicio, horario_fim, unidade, modalidade, num_convidados, status, adultos, kids, valor_final")
        .gte("data_evento", `${chartYear}-01-01`)
        .lte("data_evento", `${chartYear}-12-31`);

      setEvents((data as DBEvent[]) || []);
      setLoading(false);
    };
    fetchEvents();
  }, [chartYear]);

  const today = new Date();

  const filteredEvents = useMemo(() => {
    return events.filter((e) => {
      if (selectedUnit !== "todas" && e.unidade !== selectedUnit) return false;
      if (dateFrom && dateTo) {
        const eventDate = parseISO(e.data_evento);
        if (!isWithinInterval(eventDate, { start: dateFrom, end: dateTo })) return false;
      }
      return true;
    });
  }, [events, selectedUnit, dateFrom, dateTo]);

  const confirmados = filteredEvents.filter((e) => e.status === "confirmado");
  const pendentes = filteredEvents.filter((e) => e.status === "pendente").length;
  const cancelados = filteredEvents.filter((e) => e.status === "cancelado").length;
  const realizados = confirmados.filter((e) => isBefore(parseISO(e.data_evento), today)).length;
  const proximos = confirmados.filter((e) => !isBefore(parseISO(e.data_evento), today)).length;
  const totalEvents = realizados + proximos + pendentes + cancelados;

  // Weekend stats
  const weekendStats = useMemo(() => {
    if (!dateFrom || !dateTo) return { sabOcioso: 0, domOcioso: 0, totalSab: 0, totalDom: 0 };
    const weekendDays = eachWeekendOfInterval({ start: dateFrom, end: dateTo });
    const saturdays = weekendDays.filter((d) => isSaturday(d));
    const sundays = weekendDays.filter((d) => isSunday(d));
    const activeEvents = filteredEvents.filter((e) => e.status === "confirmado");
    const sabComFesta = saturdays.filter((d) => activeEvents.some((e) => isSameDay(parseISO(e.data_evento), d))).length;
    const domComFesta = sundays.filter((d) => activeEvents.some((e) => isSameDay(parseISO(e.data_evento), d))).length;
    return {
      sabOcioso: saturdays.length - sabComFesta,
      domOcioso: sundays.length - domComFesta,
      totalSab: saturdays.length,
      totalDom: sundays.length,
    };
  }, [filteredEvents, dateFrom, dateTo]);

  // Total adults & kids
  const totals = useMemo(() => {
    const active = filteredEvents.filter((e) => e.status === "confirmado");
    return {
      adultos: active.reduce((sum, e) => sum + (e.adultos || 0), 0),
      criancas: active.reduce((sum, e) => sum + (e.kids || 0), 0),
    };
  }, [filteredEvents]);

  // Revenue (master only) - split realized vs future
  const financeiro = useMemo(() => {
    const realizadosList = filteredEvents.filter((e) => e.status === "confirmado" && isBefore(parseISO(e.data_evento), today));
    const fatRealizado = realizadosList.reduce((sum, e) => sum + (e.valor_final || 0), 0);
    const ticketRealizado = realizadosList.length > 0 ? fatRealizado / realizadosList.length : 0;
    // Futuros: todos os eventos futuros (sem filtro de período), respeitando apenas filtro de unidade
    const futurosList = events.filter((e) => {
      if (selectedUnit !== "todas" && e.unidade !== selectedUnit) return false;
      return e.status === "confirmado" && !isBefore(parseISO(e.data_evento), today);
    });
    const fatFuturo = futurosList.reduce((sum, e) => sum + (e.valor_final || 0), 0);
    const ticketFuturo = futurosList.length > 0 ? fatFuturo / futurosList.length : 0;
    return { fatRealizado, ticketRealizado, eventosRealizados: realizadosList.length, fatFuturo, ticketFuturo, eventosFuturos: futurosList.length };
  }, [filteredEvents, events, selectedUnit]);

  const byUnit = useMemo(() => {
    const counts: Record<string, number> = { unidade1: 0, unidade2: 0, unidade3: 0 };
    filteredEvents.forEach((e) => { counts[e.unidade] = (counts[e.unidade] || 0) + 1; });
    return [
      { name: "unidade1", events: counts.unidade1, color: "bg-primary" },
      { name: "unidade2", events: counts.unidade2, color: "bg-secondary" },
      { name: "unidade3", events: counts.unidade3, color: "bg-accent" },
    ];
  }, [filteredEvents]);

  const byStatus = useMemo(() => {
    return [
      { status: "Confirmado", count: confirmados.length, color: "bg-success" },
      { status: "Em Negociação", count: pendentes, color: "bg-yellow-500" },
      { status: "Cancelado", count: cancelados, color: "bg-destructive" },
    ];
  }, [confirmados.length, pendentes, cancelados]);

  const upcomingEvents: EventItem[] = useMemo(() => {
    return filteredEvents
      .filter((e) => e.status === "confirmado" && !isBefore(parseISO(e.data_evento), today))
      .sort((a, b) => a.data_evento.localeCompare(b.data_evento))
      .slice(0, 5)
      .map((e) => ({
        id: e.id,
        clientName: e.responsavel_nome,
        childName: e.crianca_nome,
        date: formatDateBR(e.data_evento),
        time: e.horario_inicio?.slice(0, 5) || "",
        unit: unitLabels[e.unidade] || e.unidade,
        type: modalidadeLabels[e.modalidade || ""] || e.modalidade || "-",
        guests: e.num_convidados,
        status: e.status,
      }));
  }, [filteredEvents]);

  // Eventos realizados e previstos para relatório estratégico
  const eventosRealizadosList = useMemo(() => {
    return filteredEvents
      .filter((e) => e.status === "confirmado" && isBefore(parseISO(e.data_evento), today))
      .sort((a, b) => b.data_evento.localeCompare(a.data_evento));
  }, [filteredEvents]);

  const eventosPrevistosList = useMemo(() => {
    return events
      .filter((e) => {
        if (selectedUnit !== "todas" && e.unidade !== selectedUnit) return false;
        return e.status === "confirmado" && !isBefore(parseISO(e.data_evento), today);
      })
      .sort((a, b) => a.data_evento.localeCompare(b.data_evento));
  }, [events, selectedUnit]);



  const ORANGE_SHADES = [
    "hsl(24, 95%, 40%)",
    "hsl(24, 90%, 55%)",
    "hsl(24, 80%, 68%)",
    "hsl(24, 70%, 78%)",
    "hsl(24, 55%, 87%)",
    "hsl(24, 40%, 92%)",
  ];

  const modalidadeChartData = useMemo(() => {
    const chartLabels: Record<string, string> = { ...modalidadeLabels, sem_modalidade: "Sem Modalidade" };
    const counts: Record<string, number> = {};
    const activeEvents = filteredEvents.filter((e) => e.status === "confirmado");
    activeEvents.forEach((e) => {
      const mod = e.modalidade || "sem_modalidade";
      counts[mod] = (counts[mod] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([key, value]) => ({
        name: chartLabels[key] || key,
        value,
        color: "", // will be assigned after sorting
      }))
      .sort((a, b) => b.value - a.value)
      .map((item, index) => ({
        ...item,
        color: ORANGE_SHADES[index % ORANGE_SHADES.length],
      }));
  }, [filteredEvents]);

  const chartData = useMemo(() => {
    const months = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
    const currentMonth = today.getMonth();
    const isCurrentYear = Number(chartYear) === today.getFullYear();
    return months.map((month, idx) => {
      const monthEvents = events.filter((e) => {
        const d = parseISO(e.data_evento);
        return d.getFullYear() === Number(chartYear) && d.getMonth() === idx && e.status === "confirmado";
      });
      const realizadoEvents = monthEvents.filter((e) => isCurrentYear ? idx < currentMonth || (idx === currentMonth && isBefore(parseISO(e.data_evento), today)) : true);
      const previstoEvents = monthEvents.filter((e) => isCurrentYear ? idx > currentMonth || (idx === currentMonth && !isBefore(parseISO(e.data_evento), today)) : false);
      return {
        month,
        total: monthEvents.length,
        eventosRealizados: realizadoEvents.length,
        eventosPrevistos: previstoEvents.length,
        unidade1: monthEvents.filter((e) => e.unidade === "unidade1").length,
        unidade2: monthEvents.filter((e) => e.unidade === "unidade2").length,
        unidade3: monthEvents.filter((e) => e.unidade === "unidade3").length,
        realizado: realizadoEvents.reduce((sum, e) => sum + (e.valor_final || 0), 0),
        previsto: previstoEvents.reduce((sum, e) => sum + (e.valor_final || 0), 0),
      };
    });
  }, [events, chartYear]);

  // Weekend idleness chart data (only months with events, past only)
  const weekendChartData = useMemo(() => {
    const months = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
    const year = Number(chartYear);
    const currentMonth = today.getMonth();
    const isCurrentYear = year === today.getFullYear();
    const activeEvents = events.filter((e) => {
      if (selectedUnit !== "todas" && e.unidade !== selectedUnit) return false;
      return e.status === "confirmado";
    });
    return months.map((month, idx) => {
      const monthStart = startOfMonth(new Date(year, idx));
      const monthEnd = endOfMonth(new Date(year, idx));
      const monthEvents = activeEvents.filter((e) => {
        const d = parseISO(e.data_evento);
        return d.getFullYear() === year && d.getMonth() === idx;
      });
      if (monthEvents.length === 0) return null;
      const allDays = eachDayOfInterval({ start: monthStart, end: monthEnd });
      const sabs = allDays.filter(isSaturday);
      const doms = allDays.filter(isSunday);
      const sabOcioso = sabs.filter((d) => !monthEvents.some((e) => isSameDay(parseISO(e.data_evento), d))).length;
      const domOcioso = doms.filter((d) => !monthEvents.some((e) => isSameDay(parseISO(e.data_evento), d))).length;
      return { month, sabOcioso, domOcioso, totalSab: sabs.length, totalDom: doms.length };
    }).filter(Boolean);
  }, [events, chartYear, selectedUnit]);

  const unitSubtitle = selectedUnit === "todas"
    ? "em todas as unidades"
    : `na ${UNITS.find((u) => u.value === selectedUnit)?.label}`;

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-display font-bold flex items-center gap-2"><TrendingUp className="w-6 h-6 text-primary" />Relatório</h1>
          <p className="text-sm text-muted-foreground mt-1">Resumo do período selecionado</p>
        </div>
        {isMaster && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
            <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-hide">
              {UNITS.map((unit) => (
                <button
                  key={unit.value}
                  onClick={() => setSelectedUnit(unit.value)}
                  className={cn(
                    "px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap flex-shrink-0",
                    selectedUnit === unit.value
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary"
                  )}
                >
                  {unit.label}
                </button>
              ))}
            </div>
            <div className="h-5 w-px bg-border hidden sm:block" />
            <div className="flex items-center gap-2">
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className={cn("justify-start text-left font-normal gap-2 flex-1 sm:flex-none", !dateFrom && "text-muted-foreground")}>
                    <CalendarIcon className="w-4 h-4" />
                    {dateFrom ? format(dateFrom, "dd/MM/yyyy") : "De"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} locale={ptBR} initialFocus className={cn("p-3 pointer-events-auto")} />
                </PopoverContent>
              </Popover>
              <span className="text-sm text-muted-foreground">Até</span>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className={cn("justify-start text-left font-normal gap-2 flex-1 sm:flex-none", !dateTo && "text-muted-foreground")}>
                    <CalendarIcon className="w-4 h-4" />
                    {dateTo ? format(dateTo, "dd/MM/yyyy") : "Até"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="end">
                  <Calendar mode="single" selected={dateTo} onSelect={setDateTo} locale={ptBR} disabled={(date) => dateFrom ? date < dateFrom : false} initialFocus className={cn("p-3 pointer-events-auto")} />
                </PopoverContent>
              </Popover>
            </div>
          </div>
        )}
      </motion.div>

      {isMaster && (
        <div className="flex gap-1.5">
          {(["indicadores", "detalhado"] as const).map((view) => (
            <button
              key={view}
              onClick={() => setDashView(view)}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors",
                dashView === view
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary"
              )}
            >
              {view === "indicadores" ? "Geral" : "Estratégico"}
            </button>
          ))}
        </div>
      )}

      {dashView === "indicadores" ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4">
          <StatCard title="Total de Eventos" value={totalEvents} icon={PartyPopper} variant="primary" subtitle={unitSubtitle} />
          <StatCard title="Confirmados" value={confirmados.length} icon={CalendarCheck} variant="default" subtitle="Eventos confirmados" />
          <StatCard title="Em Negociação" value={pendentes} icon={Clock} variant="default" subtitle="Aguardando preenchimento" />
        </div>
      ) : (
        <>
          {isMaster && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="bg-card rounded-xl shadow-card p-5 md:p-6">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-2.5 h-2.5 rounded-full bg-success" />
                  <h3 className="font-display font-bold text-base">Realizados</h3>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Eventos</span>
                    <span className="text-sm font-bold">{financeiro.eventosRealizados}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Faturamento</span>
                    <span className="text-sm font-bold text-success">R$ {financeiro.fatRealizado.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Ticket Médio</span>
                    <span className="text-sm font-bold">R$ {financeiro.ticketRealizado.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>
              </motion.div>
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="bg-card rounded-xl shadow-card p-5 md:p-6">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-2.5 h-2.5 rounded-full bg-primary" />
                  <h3 className="font-display font-bold text-base">Previsão Futura</h3>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Eventos</span>
                    <span className="text-sm font-bold">{financeiro.eventosFuturos}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Faturamento Previsto</span>
                    <span className="text-sm font-bold text-primary">R$ {financeiro.fatFuturo.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Ticket Médio</span>
                    <span className="text-sm font-bold">R$ {financeiro.ticketFuturo.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>
              </motion.div>
            </div>
          )}

          {isMaster && (
            <div className="grid lg:grid-cols-5 gap-4">
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-card rounded-xl shadow-card p-5 lg:col-span-3">
                <div className="flex items-center justify-between mb-1">
                  <div>
                    <h3 className="font-display font-bold text-base">Faturamento por Mês</h3>
                    <p className="text-xs text-muted-foreground flex items-center gap-3">
                      <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-success inline-block" />Realizado</span>
                      <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-primary inline-block" />Previsto</span>
                    </p>
                  </div>
                  <Select value={chartYear} onValueChange={setChartYear}>
                    <SelectTrigger className="w-[100px] h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="2025">2025</SelectItem>
                      <SelectItem value="2026">2026</SelectItem>
                      <SelectItem value="2027">2027</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="mb-4" />
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="greenGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="hsl(var(--success))" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="hsl(var(--success))" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} tickFormatter={(v: number) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v)} />
                      <Tooltip
                        content={({ active, payload, label }) => {
                          if (!active || !payload?.length) return null;
                          const data = payload[0].payload;
                          return (
                            <div className="bg-card border border-border rounded-lg shadow-lg p-3 text-xs" style={{ boxShadow: "0 4px 20px rgba(0,0,0,0.1)" }}>
                              <p className="font-bold text-sm text-foreground mb-2">{label}</p>
                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between gap-4">
                                  <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-success" />Faturamento ({data.eventosRealizados} eventos)</span>
                                  <span className="font-semibold text-success">R$ {data.realizado.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
                                </div>
                                <div className="flex items-center justify-between gap-4">
                                  <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-primary" />Previsto ({data.eventosPrevistos} eventos)</span>
                                  <span className="font-semibold text-primary">R$ {data.previsto.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
                                </div>
                              </div>
                              <div className="border-t border-border mt-2 pt-2 space-y-1">
                                <div className="flex items-center justify-between gap-4">
                                  <span className="font-bold text-foreground">Total ({data.total} eventos)</span>
                                  <span className="font-bold text-foreground text-sm">R$ {(data.realizado + data.previsto).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
                                </div>
                              </div>
                            </div>
                          );
                        }}
                      />
                      <Area type="monotone" dataKey="realizado" stroke="#22c55e" strokeWidth={3} fill="url(#greenGradient)" dot={{ r: 4, fill: "#22c55e", stroke: "#22c55e", strokeWidth: 2 }} activeDot={{ r: 4, fill: "#22c55e", stroke: "#22c55e", strokeWidth: 2 }} isAnimationActive={false} name="Realizado" />
                      <Line type="monotone" dataKey="previsto" stroke="hsl(var(--primary))" strokeWidth={3} dot={false} activeDot={{ r: 4, fill: "hsl(var(--primary))", stroke: "hsl(var(--primary))", strokeWidth: 2 }} isAnimationActive={false} name="Previsto" />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>

              {modalidadeChartData.length > 0 && (() => {
                const totalEventos = modalidadeChartData.reduce((sum, d) => sum + d.value, 0);
                return (
                  <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="bg-card rounded-xl shadow-card p-5 lg:col-span-2">
                    <div className="mb-3">
                      <h3 className="font-display font-bold text-base">Por Modalidade</h3>
                      <p className="text-xs text-muted-foreground">No período selecionado</p>
                    </div>
                    <div className="flex flex-col sm:flex-row items-center gap-4">
                      <div className="w-full sm:flex-1 aspect-square max-h-[260px] mx-auto">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
                            <Pie
                              data={modalidadeChartData}
                              cx="50%"
                              cy="50%"
                              innerRadius="45%"
                              outerRadius="85%"
                              paddingAngle={2}
                              cornerRadius={4}
                              dataKey="value"
                              isAnimationActive={false}
                              label={({ cx, cy, midAngle, innerRadius: ir, outerRadius: or, value }) => {
                                const RADIAN = Math.PI / 180;
                                const radius = Number(ir) + (Number(or) - Number(ir)) * 0.55;
                                const x = Number(cx) + radius * Math.cos(-midAngle * RADIAN);
                                const y = Number(cy) + radius * Math.sin(-midAngle * RADIAN);
                                const pct = Math.round((value / totalEventos) * 100);
                                if (pct < 5) return null;
                                return (
                                  <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={700}>
                                    {pct}%
                                  </text>
                                );
                              }}
                              labelLine={false}
                            >
                              {modalidadeChartData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                              ))}
                            </Pie>
                            <Tooltip
                              content={({ active, payload }) => {
                                if (!active || !payload?.length) return null;
                                const data = payload[0].payload;
                                return (
                                  <div className="bg-card border border-border rounded-lg shadow-lg p-2.5 text-xs">
                                    <p className="font-bold">{data.name}</p>
                                    <p className="text-muted-foreground">{data.value} evento{data.value !== 1 ? "s" : ""}</p>
                                  </div>
                                );
                              }}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="space-y-2 shrink-0 min-w-[110px]">
                        {modalidadeChartData.map((item) => (
                          <div key={item.name} className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full inline-block shrink-0" style={{ background: item.color }} />
                            <span className="text-xs truncate">{item.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                );
              })()}
            </div>
          )}

          <div className="flex items-center gap-4" style={{ marginTop: "85px" }}>
            <h2 className="font-display font-bold text-xl md:text-2xl whitespace-nowrap flex items-center gap-2"><ListChecks className="w-6 h-6" />Detalhado</h2>
            <div className="flex-1 h-px bg-border" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 md:gap-4">
            <StatCard title="Sábados Ociosos" value={`${weekendStats.sabOcioso}/${weekendStats.totalSab}`} icon={CalendarOff} variant="default" subtitle="Sem eventos agendados" />
            <StatCard title="Domingos Ociosos" value={`${weekendStats.domOcioso}/${weekendStats.totalDom}`} icon={Sun} variant="default" subtitle="Sem eventos agendados" />
            <StatCard title="Total Adultos" value={totals.adultos} icon={Users} variant="default" subtitle="No período selecionado" />
            <StatCard title="Total Crianças" value={totals.criancas} icon={Baby} variant="default" subtitle="No período selecionado" />
          </div>

        </>
      )}

      {dashView === "indicadores" && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-card rounded-xl shadow-card p-5">
          <div className="flex items-center justify-between mb-1">
            <div>
              <h3 className="font-display font-bold text-base">Eventos por Mês</h3>
              <p className="text-xs text-muted-foreground">Apenas eventos confirmados</p>
            </div>
            <Select value={chartYear} onValueChange={setChartYear}>
              <SelectTrigger className="w-[100px] h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="2025">2025</SelectItem>
                <SelectItem value="2026">2026</SelectItem>
                <SelectItem value="2027">2027</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="mb-4" />
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="orangeGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    const data = payload[0].payload;
                    return (
                      <div className="bg-card border border-border rounded-lg shadow-lg p-3 text-xs" style={{ boxShadow: "0 4px 20px rgba(0,0,0,0.1)" }}>
                        <p className="font-bold text-sm text-foreground mb-2">{label}</p>
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-4">
                            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-primary" />unidade1</span>
                            <span className="font-semibold">{data.unidade1}</span>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-secondary" />unidade2</span>
                            <span className="font-semibold">{data.unidade2}</span>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full" style={{ background: "hsl(330 70% 55%)" }} />unidade3</span>
                            <span className="font-semibold">{data.unidade3}</span>
                          </div>
                        </div>
                        <div className="border-t border-border mt-2 pt-2 flex items-center justify-between">
                          <span className="font-bold text-foreground">Total</span>
                          <span className="font-bold text-primary text-sm">{data.total}</span>
                        </div>
                      </div>
                    );
                  }}
                />
                <Area type="monotone" dataKey="total" stroke="hsl(var(--primary))" strokeWidth={3} fill="url(#orangeGradient)" dot={{ r: 4, fill: "hsl(var(--primary))", stroke: "hsl(var(--primary))", strokeWidth: 2 }} activeDot={{ r: 4, fill: "hsl(var(--primary))", stroke: "hsl(var(--primary))", strokeWidth: 2 }} name="Total" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      )}

      {dashView === "detalhado" && isMaster && weekendChartData.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-card rounded-xl shadow-card p-5">
          <div className="mb-4">
            <h3 className="font-display font-bold text-base">Fins de Semana Ociosos por Mês</h3>
            <p className="text-xs text-muted-foreground flex items-center gap-3">
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: "hsl(24, 70%, 78%)" }} />Sábado</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: "hsl(24, 95%, 40%)" }} />Domingo</span>
            </p>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekendChartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    const data = payload[0].payload;
                    return (
                      <div className="bg-card border border-border rounded-lg shadow-lg p-3 text-xs" style={{ boxShadow: "0 4px 20px rgba(0,0,0,0.1)" }}>
                        <p className="font-bold text-sm text-foreground mb-2">{label}</p>
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-4">
                            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full" style={{ background: "hsl(24, 70%, 78%)" }} />Sáb. Ociosos</span>
                            <span className="font-semibold">{data.sabOcioso}/{data.totalSab}</span>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full" style={{ background: "hsl(24, 95%, 40%)" }} />Dom. Ociosos</span>
                            <span className="font-semibold">{data.domOcioso}/{data.totalDom}</span>
                          </div>
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="sabOcioso" name="Sábados Ociosos" fill="hsl(24, 70%, 78%)" radius={[4, 4, 0, 0]} barSize={20} label={{ position: "top", fontSize: 11, fill: "hsl(var(--muted-foreground))", fontWeight: 600 }} />
                <Bar dataKey="domOcioso" name="Domingos Ociosos" fill="hsl(24, 95%, 40%)" radius={[4, 4, 0, 0]} barSize={20} label={{ position: "top", fontSize: 11, fill: "hsl(var(--muted-foreground))", fontWeight: 600 }} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      )}

      {dashView === "detalhado" && isMaster && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="grid lg:grid-cols-2 gap-4">
          <div className="bg-card rounded-xl shadow-card p-5">
            <div className="mb-4">
              <h3 className="font-display font-bold text-base flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-success inline-block" />
                Realizados ({eventosRealizadosList.length})
              </h3>
              <p className="text-xs text-muted-foreground">Eventos já realizados no período</p>
            </div>
            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
              {eventosRealizadosList.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-6">Nenhum evento realizado no período</p>
              ) : (
                eventosRealizadosList.map((event) => (
                  <div key={event.id} onClick={() => navigate(`/admin/eventos/${event.id}`)} className="bg-green-50 dark:bg-green-950/20 border-l-4 border-l-green-500 rounded-lg p-3 hover:bg-green-100 dark:hover:bg-green-950/30 transition-colors cursor-pointer">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <p className="font-display font-bold text-sm">{event.responsavel_nome}</p>
                      <EventStatusBadge status={event.status} />
                      {event.modalidade && <span className="text-[11px] px-2 py-0.5 rounded-full bg-secondary/10 text-secondary font-medium">{modalidadeLabels[event.modalidade] || event.modalidade}</span>}
                    </div>
                    <p className="text-xs text-muted-foreground mb-1.5">Aniversariante: {event.crianca_nome}{event.crianca_idade ? `, ${event.crianca_idade} anos` : ""}</p>
                    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1"><CalendarLucide className="w-3 h-3" />{formatDateBR(event.data_evento)} · {event.horario_inicio?.slice(0, 5)} - {event.horario_fim?.slice(0, 5)}</span>
                      <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{unitLabels[event.unidade] || event.unidade}</span>
                      <span className="flex items-center gap-1"><Users className="w-3 h-3" />{event.num_convidados}</span>
                      <span className="flex items-center gap-1"><DollarSign className="w-3 h-3" />R$ {event.valor_final?.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
          <div className="bg-card rounded-xl shadow-card p-5">
            <div className="mb-4">
              <h3 className="font-display font-bold text-base flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-primary inline-block" />
                Previstos ({eventosPrevistosList.length})
              </h3>
              <p className="text-xs text-muted-foreground">Eventos futuros confirmados/pendentes</p>
            </div>
            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
              {eventosPrevistosList.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-6">Nenhum evento previsto</p>
              ) : (
                eventosPrevistosList.map((event) => (
                  <div key={event.id} onClick={() => navigate(`/admin/eventos/${event.id}`)} className="bg-primary/5 border-l-4 border-l-primary rounded-lg p-3 hover:bg-primary/10 transition-colors cursor-pointer">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <p className="font-display font-bold text-sm">{event.responsavel_nome}</p>
                      <EventStatusBadge status={event.status} />
                      {event.modalidade && <span className="text-[11px] px-2 py-0.5 rounded-full bg-secondary/10 text-secondary font-medium">{modalidadeLabels[event.modalidade] || event.modalidade}</span>}
                    </div>
                    <p className="text-xs text-muted-foreground mb-1.5">Aniversariante: {event.crianca_nome}{event.crianca_idade ? `, ${event.crianca_idade} anos` : ""}</p>
                    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1"><CalendarLucide className="w-3 h-3" />{formatDateBR(event.data_evento)} · {event.horario_inicio?.slice(0, 5)} - {event.horario_fim?.slice(0, 5)}</span>
                      <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{unitLabels[event.unidade] || event.unidade}</span>
                      <span className="flex items-center gap-1"><Users className="w-3 h-3" />{event.num_convidados}</span>
                      <span className="flex items-center gap-1"><DollarSign className="w-3 h-3" />R$ {event.valor_final?.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </motion.div>
      )}

      {dashView === "indicadores" && (
        <div className="grid lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <UpcomingEvents events={upcomingEvents} />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-1 gap-3 sm:gap-4">
            <div className="bg-card rounded-xl shadow-card p-4 md:p-5">
              <h3 className="font-display font-bold text-sm md:text-base mb-3">Por Unidade</h3>
              <div className="space-y-3">
                {byUnit.map((unit) => (
                  <div key={unit.name} className="flex items-center gap-3">
                    <div className={`w-2.5 h-2.5 rounded-full ${unit.color}`} />
                    <p className="text-sm font-medium flex-1 truncate">{unit.name}</p>
                    <span className="text-sm font-bold">{unit.events}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-card rounded-xl shadow-card p-4 md:p-5">
              <h3 className="font-display font-bold text-sm md:text-base mb-3">Por Status</h3>
              <div className="space-y-2">
                {byStatus.map((item) => (
                  <div key={item.status} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${item.color}`} />
                      <span className="text-sm">{item.status}</span>
                    </div>
                    <span className="text-sm font-bold">{item.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
