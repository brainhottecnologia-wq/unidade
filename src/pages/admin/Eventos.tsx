import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Filter, Plus, Calendar as CalendarLucide, MapPin, Users, Link2, Loader2, PartyPopper, CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { EventStatusBadge } from "@/components/dashboard/EventStatusBadge";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { toast } from "sonner";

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

interface Event {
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
}

const statusTabs = [
  { label: "Todos", value: "all" },
  { label: "Confirmados", value: "confirmado" },
  { label: "Aguardando Pagamento", value: "aguardando_pagamento" },
  { label: "Em Negociação", value: "pendente" },
  { label: "Cancelados", value: "cancelado" },
];

const UNITS = [
  { value: "todas", label: "Todas Unidades" },
  { value: "unidade1", label: "unidade1" },
  { value: "unidade2", label: "unidade2" },
  { value: "unidade3", label: "unidade3" },
];

export default function Eventos() {
  const [activeTab, setActiveTab] = useState("all");
  const [copyingId, setCopyingId] = useState<string | null>(null);
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [events, setEvents] = useState<Event[]>([]);
  const [eventosAguardandoPgto, setEventosAguardandoPgto] = useState<Set<string>>(new Set());
  const [selectedUnit, setSelectedUnit] = useState("todas");
  const today = new Date();
  const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
  const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  const toISO = (d: Date | undefined) => d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` : "";
  const [dateFrom, setDateFrom] = useState<Date | undefined>(firstDay);
  const [dateTo, setDateTo] = useState<Date | undefined>(lastDay);
  const dataInicio = toISO(dateFrom);
  const dataFim = toISO(dateTo);
  const currentUser = useCurrentUser();
  const isMaster = currentUser?.nivelAcesso === "master";
  const userUnit = currentUser?.unidade?.toLowerCase() || "";

  useEffect(() => {
    if (!isMaster && userUnit) {
      setSelectedUnit(userUnit);
    }
  }, [isMaster, userUnit]);

  useEffect(() => {
    const fetchEvents = async () => {
      const { data } = await supabase
        .from("eventos")
        .select("id, responsavel_nome, crianca_nome, crianca_idade, data_evento, horario_inicio, horario_fim, unidade, modalidade, num_convidados, status")
        .order("data_evento", { ascending: false });

      setEvents((data as Event[]) || []);

      const { data: adicionaisData } = await supabase
        .from("evento_adicionais")
        .select("evento_id, pago");
      const pendentes = new Set<string>();
      (adicionaisData || []).forEach((a: any) => {
        if (!a.pago) pendentes.add(a.evento_id);
      });
      setEventosAguardandoPgto(pendentes);
    };
    fetchEvents();
  }, []);

  const filtered = events.filter((e) => {
    if (selectedUnit !== "todas" && e.unidade !== selectedUnit) return false;
    if (dataInicio && e.data_evento < dataInicio) return false;
    if (dataFim && e.data_evento > dataFim) return false;
    if (activeTab === "aguardando_pagamento") {
      if (e.status !== "confirmado" || !eventosAguardandoPgto.has(e.id)) return false;
    } else if (activeTab !== "all" && e.status !== activeTab) return false;
    if (search && !e.responsavel_nome.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const formatDate = (iso: string) => {
    const [y, m, d] = iso.split("-");
    return `${d}/${m}/${y}`;
  };

  const isExclusiva = (modalidade: string | null) =>
    modalidade === "exclusiva" || modalidade === "semi_exclusiva";

  const handleCopyChecklist = async (e: React.MouseEvent, eventId: string, modalidade: string | null) => {
    e.stopPropagation();
    setCopyingId(eventId);

    if (isExclusiva(modalidade)) {
      // Full checklist
      const { data: existing } = await supabase
        .from("evento_checklist_pais")
        .select("token")
        .eq("evento_id", eventId)
        .maybeSingle();

      let token = existing?.token;
      if (!token) {
        const { data, error } = await supabase
          .from("evento_checklist_pais")
          .insert({ evento_id: eventId })
          .select("token")
          .single();
        if (error) { toast.error("Erro ao gerar link"); setCopyingId(null); return; }
        token = data.token;
      }

      const url = `${window.location.origin}/checklist/${token}`;
      await navigator.clipboard.writeText(url);
    } else {
      // Simple checklist
      const { data: existing } = await supabase
        .from("evento_checklist_simples" as any)
        .select("token")
        .eq("evento_id", eventId)
        .maybeSingle();

      let token = (existing as any)?.token;
      if (!token) {
        const { data, error } = await supabase
          .from("evento_checklist_simples" as any)
          .insert({ evento_id: eventId } as any)
          .select("token")
          .single();
        if (error) { toast.error("Erro ao gerar link"); setCopyingId(null); return; }
        token = (data as any).token;
      }

      const url = `${window.location.origin}/checklist-escolar/${token}`;
      await navigator.clipboard.writeText(url);
    }

    toast.success("Link do checklist copiado!");
    setCopyingId(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl md:text-2xl font-display font-bold flex items-center gap-2"><PartyPopper className="w-6 h-6 text-primary" />Eventos</h1>
          <p className="text-sm text-muted-foreground">Gerencie todos os eventos</p>
        </div>
        <Button className="gradient-primary text-primary-foreground gap-1.5" onClick={() => navigate("/admin/eventos/novo")}>
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Novo Evento</span>
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Buscar pelo nome da contratante..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <div className="flex items-center gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className={cn("justify-start text-left font-normal gap-2", !dateFrom && "text-muted-foreground")}>
                <CalendarIcon className="w-4 h-4" />
                {dateFrom ? format(dateFrom, "dd/MM/yyyy") : "Início"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} locale={ptBR} initialFocus className={cn("p-3 pointer-events-auto")} />
            </PopoverContent>
          </Popover>
          <span className="text-sm text-muted-foreground">—</span>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className={cn("justify-start text-left font-normal gap-2", !dateTo && "text-muted-foreground")}>
                <CalendarIcon className="w-4 h-4" />
                {dateTo ? format(dateTo, "dd/MM/yyyy") : "Fim"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <Calendar mode="single" selected={dateTo} onSelect={setDateTo} locale={ptBR} disabled={(date) => dateFrom ? date < dateFrom : false} initialFocus className={cn("p-3 pointer-events-auto")} />
            </PopoverContent>
          </Popover>
        </div>
      </div>
      <div className="flex items-center justify-between gap-4">
        {isMaster && (
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {UNITS.map((unit) => (
              <button
                key={unit.value}
                onClick={() => setSelectedUnit(unit.value)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                  selectedUnit === unit.value ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-primary/10"
                }`}
              >
                {unit.label}
              </button>
            ))}
          </div>
        )}
        <div className="flex gap-1.5 overflow-x-auto pb-1 ml-auto">
          {statusTabs.map((tab) => (
            <button key={tab.value} onClick={() => setActiveTab(tab.value)} className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${activeTab === tab.value ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-primary/10"}`}>
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <p className="text-sm">Nenhum evento encontrado</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((event, idx) => (
            <motion.div key={event.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }} onClick={() => navigate(`/admin/eventos/${event.id}`)} className="bg-card rounded-xl shadow-card p-4 hover:shadow-card-hover transition-shadow cursor-pointer">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <p className="font-display font-bold text-sm">{event.responsavel_nome}</p>
                    {event.status === "confirmado" && eventosAguardandoPgto.has(event.id) ? (
                      <>
                        <EventStatusBadge status={event.status} />
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 border border-orange-300 font-medium">
                          Aguardando pagamento de adicionais
                        </span>
                      </>
                    ) : (
                      <EventStatusBadge status={event.status} />
                    )}
                    {event.modalidade && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-secondary/10 text-secondary font-medium">
                        {modalidadeLabels[event.modalidade] || event.modalidade}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mb-2">Aniversariante: {event.crianca_nome}{event.crianca_idade ? `, ${event.crianca_idade} anos` : ""}</p>
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><CalendarLucide className="w-3 h-3" />{formatDate(event.data_evento)} · {event.horario_inicio?.slice(0, 5)} - {event.horario_fim?.slice(0, 5)}</span>
                    <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{unitLabels[event.unidade] || event.unidade}</span>
                    <span className="flex items-center gap-1"><Users className="w-3 h-3" />{event.num_convidados}</span>
                  </div>
                </div>
                <button
                  onClick={(e) => handleCopyChecklist(e, event.id, event.modalidade)}
                  disabled={copyingId === event.id}
                  className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 text-primary font-medium text-xs hover:bg-primary/20 transition-colors border border-primary/20"
                  title="Copiar link do checklist"
                >
                  {copyingId === event.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}
                  <span className="hidden sm:inline">Checklist</span>
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
