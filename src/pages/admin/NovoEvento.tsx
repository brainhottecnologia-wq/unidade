import { useState, useMemo, useEffect, type ChangeEvent } from "react";
import { maskPhone, capitalizeWords } from "@/lib/masks";
import { ArrowLeft, Save, Plus, Trash2, Loader2, CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { useNavigate, useSearchParams, useParams } from "react-router-dom";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const TEMAS_DA_CASA = ["Capivara", "Colors", "Formatura", "Frozen", "Game", "Jump", "Neon Fly", "Panda", "Stitch"];

const LIMITE_PESSOAS_UNIDADE = 70;

function timesOverlap(startA: string, endA: string, startB: string, endB: string) {
  const eA = endA === "00:00" ? "24:00" : endA;
  const eB = endB === "00:00" ? "24:00" : endB;
  return startA < eB && startB < eA;
}

export default function NovoEvento() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { id: editId } = useParams<{ id: string }>();
  const isEditMode = !!editId;
  const currentUser = useCurrentUser();
  const isColaborador = currentUser?.nivelAcesso === "colaborador";
  const [temaDaCasa, setTemaDaCasa] = useState(true);
  const [unidade, setUnidade] = useState("");
  const [ambiente, setAmbiente] = useState("");
  const [dataEvento, setDataEvento] = useState("");
  const [mesaCor, setMesaCor] = useState("");
  const [bandejasSelecionadas, setBandejasSelecionadas] = useState<string[]>([]);
  const [temBebidaAlcoolica, setTemBebidaAlcoolica] = useState(false);
  const [bebidasOpcao, setBebidasOpcao] = useState("");
  const [bebidasDescricao, setBebidasDescricao] = useState("");
  const [garconsExtras, setGarconsExtras] = useState(0);
  const [horarioInicio, setHorarioInicio] = useState("");
  const [horarioFim, setHorarioFim] = useState("");
  const [numConvidados, setNumConvidados] = useState(0);
  const [adultos, setAdultos] = useState(0);
  const [criancas, setCriancas] = useState(0);
  const [valorContrato, setValorContrato] = useState(0);
  const [desconto, setDesconto] = useState(0);
  const [adicionais, setAdicionais] = useState<{ descricao: string; valor: number }[]>([]);

  const [criancaNome, setCriancaNome] = useState("");
  const [criancaIdade, setCriancaIdade] = useState("");
  const [responsavelNome, setResponsavelNome] = useState("");
  const [responsavelTelefone, setResponsavelTelefone] = useState("");
  const [tema, setTema] = useState("");
  const [temaCustom, setTemaCustom] = useState("");
  const [decoradorNome, setDecoradorNome] = useState("");
  const [decoradorTelefone, setDecoradorTelefone] = useState("");
  const [decoradorMontagem, setDecoradorMontagem] = useState("");
  const [decoradorDesmontagem, setDecoradorDesmontagem] = useState("");
  const [decoradorObservacoes, setDecoradorObservacoes] = useState("");
  const [painel, setPainel] = useState("");
  const [maquete, setMaquete] = useState("");
  const [choppNome, setChoppNome] = useState("");
  const [choppTelefone, setChoppTelefone] = useState("");
  const [choppMontagem, setChoppMontagem] = useState("");
  const [choppDesmontagem, setChoppDesmontagem] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [saving, setSaving] = useState(false);
  const [loadingEdit, setLoadingEdit] = useState(isEditMode);
  const [editUserId, setEditUserId] = useState<string | null>(null);

  // Para colaboradores: preenche a unidade assim que o perfil carregar do Supabase.
  // O useState não captura o valor correto na inicialização porque o perfil ainda
  // está sendo buscado de forma assíncrona naquele momento.
  useEffect(() => {
    if (!isEditMode && isColaborador && currentUser?.unidade) {
      setUnidade(currentUser.unidade);
    }
  }, [currentUser?.unidade, isColaborador, isEditMode]);

  // Load existing event data for edit mode
  useEffect(() => {
    if (!editId) return;
    const loadEvent = async () => {
      setLoadingEdit(true);
      const { data } = await supabase.from("eventos").select("*").eq("id", editId).maybeSingle();
      if (data) {
        setCriancaNome(data.crianca_nome);
        setCriancaIdade(String(data.crianca_idade));
        setResponsavelNome(data.responsavel_nome);
        setResponsavelTelefone(data.responsavel_telefone || "");
        setUnidade(data.unidade);
        setAmbiente(data.ambiente || "");
        setDataEvento(data.data_evento);
        setHorarioInicio(data.horario_inicio?.slice(0, 5) || "");
        setHorarioFim(data.horario_fim?.slice(0, 5) || "");
        setTemaDaCasa(data.tema_da_casa);
        setTema(data.tema_da_casa ? data.tema || "" : "");
        setTemaCustom(!data.tema_da_casa ? data.tema || "" : "");
        setMesaCor(data.mesa_cor || "");
        setBandejasSelecionadas(data.bandejas || []);
        setNumConvidados(data.num_convidados);
        setAdultos(data.adultos);
        setCriancas(data.kids || 0);
        const beb = data.bebidas || "";
        setBebidasOpcao(beb);
        setTemBebidaAlcoolica(beb !== "" && beb !== "sem");
        setBebidasDescricao((data as any).bebidas_descricao || "");
        setChoppNome(data.chopp_fornecedor_nome || "");
        setChoppTelefone(data.chopp_fornecedor_telefone || "");
        setChoppMontagem(data.chopp_montagem || "");
        setChoppDesmontagem(data.chopp_desmontagem || "");
        setGarconsExtras((data as any).garcons_extras || 0);
        setDecoradorNome(data.decorador_nome || "");
        setDecoradorTelefone(data.decorador_telefone || "");
        setDecoradorMontagem(data.decorador_montagem || "");
        setDecoradorDesmontagem(data.decorador_desmontagem || "");
        setDecoradorObservacoes((data as any).decorador_observacoes || "");
        setPainel((data as any).painel || "");
        setMaquete((data as any).maquete || "");
        setObservacoes(data.observacoes || "");
        setValorContrato(data.valor_contrato);
        setDesconto(data.desconto);
        setEditUserId(data.user_id);

        // Load adicionais (only custom/manual ones)
        const { data: addData } = await supabase.from("evento_adicionais").select("*").eq("evento_id", editId);
        if (addData && addData.length > 0) {
          setAdicionais(addData.map((a) => ({ descricao: a.descricao, valor: a.valor })));
        }
      }
      setLoadingEdit(false);
    };
    loadEvent();
  }, [editId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Pre-fill from query params (coming from Agenda dialog) - only for new events
  useEffect(() => {
    if (isEditMode) return;
    const pData = searchParams.get("data");
    const pUnidade = searchParams.get("unidade");
    const pInicio = searchParams.get("horario_inicio");
    const pFim = searchParams.get("horario_fim");
    const pAmbiente = searchParams.get("ambiente");
    const pTema = searchParams.get("tema");
    const pTemaDaCasa = searchParams.get("tema_da_casa");
    const pMesaCor = searchParams.get("mesa_cor");

    if (pData) setDataEvento(pData);
    if (pUnidade && !isColaborador) setUnidade(pUnidade);
    if (pInicio) setHorarioInicio(pInicio);
    if (pFim) setHorarioFim(pFim);
    if (pAmbiente) setAmbiente(pAmbiente);
    if (pTemaDaCasa !== null) setTemaDaCasa(pTemaDaCasa === "true");
    if (pTema) setTema(pTema.toLowerCase().replace(/\s+/g, "-"));
    if (pMesaCor) setMesaCor(pMesaCor.toLowerCase());
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const formatBRL = (value: number) =>
    value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const handleCurrencyInput = (raw: string, setter: (v: number) => void) => {
    const digits = raw.replace(/\D/g, "");
    const num = Number(digits) / 100;
    setter(num);
  };

  const currencyDisplay = (value: number) => (value ? formatBRL(value) : "");

  const totalGarconsExtras = garconsExtras * 180;
  const totalAdicionais = adicionais.reduce((sum, a) => sum + a.valor, 0) + totalGarconsExtras;
  const valorComDesconto = valorContrato - (valorContrato * desconto) / 100;
  const valorFinal = valorComDesconto + totalAdicionais;

  const addAdicional = () => setAdicionais([...adicionais, { descricao: "", valor: 0 }]);
  const removeAdicional = (idx: number) => setAdicionais(adicionais.filter((_, i) => i !== idx));
  const updateAdicional = (idx: number, field: "descricao" | "valor", value: string | number) => {
    const updated = [...adicionais];
    updated[idx] = { ...updated[idx], [field]: value };
    setAdicionais(updated);
  };

  const somaConvidados = adultos + criancas;
  const somaValida = numConvidados > 0 && somaConvidados === numConvidados;
  const somaExcede = somaConvidados > numConvidados;

  // --- Lógica de data/horário com fuso de São Paulo ---
  const getNowSP = () => {
    const now = new Date();
    const spStr = now.toLocaleString("en-US", { timeZone: "America/Sao_Paulo" });
    return new Date(spStr);
  };

  const todaySP = useMemo(() => {
    const now = new Date();
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Sao_Paulo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);
    return parts; // returns "YYYY-MM-DD"
  }, []);

  // Gera slots de 30 em 30 minutos
  const allTimeSlots = useMemo(() => {
    const slots: string[] = [];
    for (let h = 8; h < 24; h++) {
      for (let m = 0; m < 60; m += 30) {
        slots.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
      }
    }
    return slots;
  }, []);

  const fullDayTimeSlots = useMemo(() => {
    const slots: string[] = [];
    for (let h = 0; h < 24; h++) {
      for (let m = 0; m < 60; m += 30) {
        slots.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
      }
    }
    return slots;
  }, []);

  const horariosInicioDisponiveis = useMemo(() => {
    if (!dataEvento) return allTimeSlots;
    const sp = getNowSP();
    const isToday = dataEvento === todaySP;
    if (!isToday) return allTimeSlots;
    const nowTime = `${String(sp.getHours()).padStart(2, "0")}:${String(sp.getMinutes()).padStart(2, "0")}`;
    return allTimeSlots.filter((t) => t > nowTime);
  }, [dataEvento, todaySP, allTimeSlots]);

  const horariosFimDisponiveis = useMemo(() => {
    if (!horarioInicio) return [];
    return [...allTimeSlots.filter((t) => t > horarioInicio), "00:00"];
  }, [horarioInicio, allTimeSlots]);

  const isunidade1 = unidade === "unidade1";
  const disponibilidadePreenchida = !!(
    dataEvento &&
    horarioInicio &&
    horarioFim &&
    unidade &&
    (!isunidade1 || ambiente)
  );

  // Busca eventos reais do dia
  const [dayEvents, setDayEvents] = useState<
    {
      id: string;
      unidade: string;
      ambiente: string | null;
      horario_inicio: string;
      horario_fim: string;
      tema: string | null;
      mesa_cor: string | null;
      num_convidados: number;
      excedentes: number;
    }[]
  >([]);

  useEffect(() => {
    if (!dataEvento) {
      setDayEvents([]);
      return;
    }
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("eventos")
        .select("id, unidade, ambiente, horario_inicio, horario_fim, tema, mesa_cor, num_convidados, excedentes")
        .in("status", ["confirmado", "pendente"])
        .eq("data_evento", dataEvento);
      if (cancelled) return;
      setDayEvents(
        (data || [])
          .filter((e) => !isEditMode || e.id !== editId)
          .map((e) => ({
            id: e.id,
            unidade: e.unidade,
            ambiente: e.ambiente,
            horario_inicio: e.horario_inicio?.slice(0, 5) || "",
            horario_fim: e.horario_fim?.slice(0, 5) || "",
            tema: e.tema,
            mesa_cor: e.mesa_cor,
            num_convidados: e.num_convidados || 0,
            excedentes: e.excedentes || 0,
          })),
      );
    })();
    return () => {
      cancelled = true;
    };
  }, [dataEvento, isEditMode, editId]);

  // Intervalos ocupados para a unidade/ambiente selecionados
  const occupiedIntervals = useMemo(() => {
    if (!unidade) return [] as { start: string; end: string }[];
    return dayEvents
      .filter((ev) => {
        if (ev.unidade !== unidade) return false;
        if (unidade === "unidade1") {
          if (ev.ambiente === "ambos") return true;
          if (!ambiente) return false;
          return ev.ambiente === ambiente;
        }
        if (!ambiente) return false;
        return ev.ambiente === ambiente;
      })
      .map((ev) => ({ start: ev.horario_inicio, end: ev.horario_fim === "00:00" ? "24:00" : ev.horario_fim }));
  }, [unidade, ambiente, dayEvents]);

  const isStartSlotOccupied = (t: string) => occupiedIntervals.some((iv) => t >= iv.start && t < iv.end);

  const isEndSlotOccupied = (t: string) => {
    if (!horarioInicio) return false;
    const tNorm = t === "00:00" ? "24:00" : t;
    return occupiedIntervals.some((iv) => timesOverlap(horarioInicio, tNorm, iv.start, iv.end));
  };

  // Conflitos por sobreposição de horário (mesma unidade) — usado para temas/vagas
  const conflictingEvents = useMemo(() => {
    if (!unidade || !horarioInicio || !horarioFim) return [];
    return dayEvents.filter(
      (ev) => ev.unidade === unidade && timesOverlap(horarioInicio, horarioFim, ev.horario_inicio, ev.horario_fim),
    );
  }, [unidade, horarioInicio, horarioFim, dayEvents]);

  const temasIndisponiveis = useMemo(
    () => conflictingEvents.map((e) => (e.tema || "").toLowerCase()).filter(Boolean),
    [conflictingEvents],
  );
  const convidadosOcupados = useMemo(
    () => conflictingEvents.reduce((s, e) => s + e.num_convidados + e.excedentes, 0),
    [conflictingEvents],
  );
  const vagasDisponiveis = Math.max(0, LIMITE_PESSOAS_UNIDADE - convidadosOcupados);

  const temasDisponiveis = TEMAS_DA_CASA.filter((t) => !temasIndisponiveis.includes(t.toLowerCase()));

  const handleSave = async () => {
    const missingFields: string[] = [];
    if (!criancaNome) missingFields.push("Nome do aniversariante");
    if (!criancaIdade || Number(criancaIdade) <= 0) missingFields.push("Idade");
    if (!responsavelNome) missingFields.push("Nome do responsável");
    if (!unidade) missingFields.push("Unidade");
    if (unidade === "unidade1" && !ambiente) missingFields.push("Ambiente");
    if (!dataEvento) missingFields.push("Data");
    if (!horarioInicio) missingFields.push("Horário início");
    if (!horarioFim) missingFields.push("Horário fim");

    if (missingFields.length > 0) {
      toast.error(`Preencha os campos obrigatórios: ${missingFields.join(", ")}`);
      return;
    }

    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.user) {
      toast.error("Você precisa estar logado para salvar.");
      return;
    }
    const user = session.user;

    setSaving(true);
    try {
      const allAdicionais = adicionais.filter((a) => a.descricao);

      const eventPayload = {
        user_id: isEditMode ? editUserId || user.id : user.id,
        crianca_nome: criancaNome,
        crianca_idade: Number(criancaIdade) || 0,
        responsavel_nome: responsavelNome,
        responsavel_telefone: responsavelTelefone || null,
        unidade: unidade as "unidade1" | "unidade2" | "unidade3",
        ambiente: ambiente || null,
        modalidade: null,
        data_evento: dataEvento,
        horario_inicio: horarioInicio,
        horario_fim: horarioFim,
        tema_da_casa: temaDaCasa,
        tema: temaDaCasa ? tema || null : temaCustom || null,
        mesa_cor: mesaCor || null,
        bandejas: bandejasSelecionadas,
        num_convidados: numConvidados,
        adultos,
        kids: criancas,
        excedentes: 0,
        valor_excedentes: 0,
        meias: null,
        meias_quantidade: null,
        meias_adultos: false,
        bebidas: temBebidaAlcoolica ? ((bebidasOpcao || null) as any) : ("sem" as any),
        bebidas_descricao: bebidasOpcao === "outros" ? bebidasDescricao : null,
        tem_decorador: !temaDaCasa && !!decoradorNome,
        decorador_nome: decoradorNome || null,
        decorador_telefone: decoradorTelefone || null,
        decorador_montagem: decoradorMontagem || null,
        decorador_desmontagem: decoradorDesmontagem || null,
        decorador_observacoes: decoradorObservacoes || null,
        painel: painel || null,
        maquete: maquete || null,
        tem_chopp: temBebidaAlcoolica && bebidasOpcao === "chopp" && !!choppNome,
        chopp_fornecedor_nome: choppNome || null,
        chopp_fornecedor_telefone: choppTelefone || null,
        chopp_montagem: choppMontagem || null,
        chopp_desmontagem: choppDesmontagem || null,
        garcons_extras: garconsExtras || 0,
        valor_contrato: valorContrato,
        desconto,
        valor_final: valorFinal,
        observacoes: observacoes || null,
        ...(isEditMode ? {} : { status: "pendente" as any }),
      };

      let eventoId: string;

      if (isEditMode) {
        const { error } = await supabase.from("eventos").update(eventPayload).eq("id", editId);
        if (error) throw error;
        eventoId = editId;
        await supabase.from("evento_adicionais").delete().eq("evento_id", editId);
      } else {
        const { data: evento, error } = await supabase.from("eventos").insert(eventPayload).select().single();
        if (error) throw error;
        eventoId = evento.id;
      }

      if (allAdicionais.length > 0) {
        const { error: addError } = await supabase
          .from("evento_adicionais")
          .insert(allAdicionais.map((a) => ({ evento_id: eventoId, descricao: a.descricao, valor: a.valor })));
        if (addError) console.error("Erro ao salvar adicionais:", addError);
      }

      toast.success(
        isEditMode
          ? "Evento atualizado com sucesso!"
          : "Evento salvo como Em Negociação. Acesse o evento para confirmá-lo.",
      );
      navigate(-1);
    } catch (err: any) {
      console.error("Erro ao salvar evento:", err);
      toast.error("Erro ao salvar evento: " + (err.message || "Tente novamente."));
    } finally {
      setSaving(false);
    }
  };

  if (loadingEdit) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate(isEditMode ? `/admin/eventos/${editId}` : "/admin/eventos")}
        >
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">
            {isEditMode ? "Editar Evento" : "Novo Evento"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isEditMode ? `Editando evento de ${criancaNome}` : "Preencha os dados para criar um novo evento"}
          </p>
        </div>
      </div>

      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Dados do Aniversariante e Contratante</CardTitle>
            <div className="h-0.5 w-full rounded-full bg-primary mt-1" />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-[2fr_1fr] gap-3">
              <div className="space-y-2">
                <Label>Nome do Aniversariante</Label>
                <Input
                  placeholder="Ex: Sofia"
                  value={criancaNome}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => {
                    e.target.value = capitalizeWords(e.target.value);
                    setCriancaNome(e.target.value);
                  }}
                />
              </div>
              <div className="space-y-2">
                <Label>Idade</Label>
                <Input
                  type="number"
                  min={0}
                  max={99}
                  maxLength={2}
                  placeholder="Ex: 5"
                  value={criancaIdade}
                  onChange={(e) => {
                    const v = e.target.value.slice(0, 2);
                    setCriancaIdade(v);
                  }}
                />
              </div>
            </div>

            <Separator className="my-4" />

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Nome do Contratante</Label>
                <Input
                  placeholder="Ex: Maria Silva"
                  value={responsavelNome}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => {
                    e.target.value = capitalizeWords(e.target.value);
                    setResponsavelNome(e.target.value);
                  }}
                />
              </div>
              <div className="space-y-2">
                <Label>Telefone</Label>
                <Input
                  placeholder="(11) 99999-9999"
                  value={responsavelTelefone}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => {
                    const masked = maskPhone(e.target.value);
                    e.target.value = masked;
                    setResponsavelTelefone(masked);
                  }}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Detalhes do Evento</CardTitle>
            <div className="h-0.5 w-full rounded-full bg-primary mt-1" />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Unidade</Label>
              <Select
                value={unidade}
                onValueChange={(v) => {
                  setUnidade(v);
                  setAmbiente("");
                  setHorarioInicio("");
                  setHorarioFim("");
                }}
                disabled={isColaborador}
              >
                <SelectTrigger className={isColaborador ? "opacity-70" : ""}>
                  <SelectValue placeholder="Selecione a unidade" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unidade1">unidade1</SelectItem>
                  <SelectItem value="unidade2">unidade2</SelectItem>
                  <SelectItem value="unidade3">unidade3</SelectItem>
                </SelectContent>
              </Select>
              {isColaborador && (
                <p className="text-xs text-muted-foreground">Unidade definida pelo seu perfil de acesso</p>
              )}
            </div>
            {unidade === "unidade1" && (
              <div className="space-y-2">
                <Label>
                  Ambiente <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={ambiente}
                  onValueChange={(v) => {
                    setAmbiente(v);
                    setHorarioInicio("");
                    setHorarioFim("");
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o ambiente" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="terreo">Térreo</SelectItem>
                    <SelectItem value="mezanino">Mezanino</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Na unidade1, a disponibilidade é definida por ambiente, data e horário
                </p>
              </div>
            )}
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2">
                <Label>Data</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal gap-2",
                        !dataEvento && "text-muted-foreground",
                      )}
                    >
                      <CalendarIcon className="w-4 h-4" />
                      {dataEvento
                        ? format(new Date(dataEvento + "T12:00:00"), "dd/MM/yyyy", { locale: ptBR })
                        : "Selecione a data"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={dataEvento ? new Date(dataEvento + "T12:00:00") : undefined}
                      onSelect={(d) => {
                        if (!d) return;
                        const yyyy = d.getFullYear();
                        const mm = String(d.getMonth() + 1).padStart(2, "0");
                        const dd = String(d.getDate()).padStart(2, "0");
                        setDataEvento(`${yyyy}-${mm}-${dd}`);
                        setHorarioInicio("");
                        setHorarioFim("");
                      }}
                      disabled={(date) => {
                        const min = new Date(todaySP + "T00:00:00");
                        return date < min;
                      }}
                      locale={ptBR}
                      initialFocus
                      className={cn("p-3 pointer-events-auto")}
                    />
                  </PopoverContent>
                </Popover>
              </div>
              <div className="space-y-2">
                <Label>Horário Início</Label>
                <Select
                  value={horarioInicio}
                  onValueChange={(v) => {
                    setHorarioInicio(v);
                    if (horarioFim && v >= horarioFim) {
                      setHorarioFim("");
                    }
                  }}
                  disabled={!dataEvento || (unidade === "unidade1" && !ambiente)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {horariosInicioDisponiveis.map((h) => {
                      const occupied = isStartSlotOccupied(h);
                      return (
                        <SelectItem
                          key={h}
                          value={h}
                          disabled={occupied}
                          className={occupied ? "text-muted-foreground opacity-50" : ""}
                        >
                          {h}
                          {occupied ? " · ocupado" : ""}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Horário Fim</Label>
                <Select value={horarioFim} onValueChange={setHorarioFim} disabled={!horarioInicio}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {horariosFimDisponiveis.map((h) => {
                      const occupied = isEndSlotOccupied(h);
                      return (
                        <SelectItem
                          key={h}
                          value={h}
                          disabled={occupied}
                          className={occupied ? "text-muted-foreground opacity-50" : ""}
                        >
                          {h}
                          {occupied ? " · ocupado" : ""}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Tema da Festa</Label>
                <div className="flex items-center gap-2">
                  <Label htmlFor="tema-da-casa" className="text-xs text-muted-foreground">
                    Tema da casa
                  </Label>
                  <Switch id="tema-da-casa" checked={temaDaCasa} onCheckedChange={setTemaDaCasa} />
                </div>
              </div>
              {temaDaCasa ? (
                <>
                  <Select value={tema} onValueChange={setTema} disabled={!disponibilidadePreenchida}>
                    <SelectTrigger>
                      <SelectValue
                        placeholder={
                          !disponibilidadePreenchida ? "Preencha unidade, data e horário primeiro" : "Selecione o tema"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {temasDisponiveis.map((tema) => (
                        <SelectItem key={tema} value={tema.toLowerCase().replace(/\s+/g, "-")}>
                          {tema}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {disponibilidadePreenchida && temasIndisponiveis.length > 0 && (
                    <p className="text-xs text-muted-foreground">
                      {temasIndisponiveis.length} tema(s) indisponível(is) para este horário
                    </p>
                  )}
                </>
              ) : (
                <Input
                  placeholder="Digite o tema da festa"
                  value={temaCustom}
                  onChange={(e) => setTemaCustom(e.target.value)}
                />
              )}
            </div>
            {!temaDaCasa && (
              <div className="ml-4 space-y-3 border-l-2 border-muted pl-4">
                <Label className="text-sm font-medium">Decorador(a)</Label>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">Nome</Label>
                    <Input
                      placeholder="Nome do decorador(a)"
                      value={decoradorNome}
                      onChange={(e: ChangeEvent<HTMLInputElement>) => {
                        const v = capitalizeWords(e.target.value);
                        e.target.value = v;
                        setDecoradorNome(v);
                      }}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">Telefone</Label>
                    <Input
                      placeholder="(11) 99999-9999"
                      value={decoradorTelefone}
                      onChange={(e: ChangeEvent<HTMLInputElement>) => {
                        const masked = maskPhone(e.target.value);
                        e.target.value = masked;
                        setDecoradorTelefone(masked);
                      }}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">Horário de Montagem</Label>
                    <Select value={decoradorMontagem} onValueChange={setDecoradorMontagem}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        {fullDayTimeSlots.map((h) => (
                          <SelectItem key={h} value={h}>{h}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">Horário de Desmontagem</Label>
                    <Select value={decoradorDesmontagem} onValueChange={setDecoradorDesmontagem}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        {fullDayTimeSlots.map((h) => (
                          <SelectItem key={h} value={h}>{h}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Observações</Label>
                  <Textarea
                    placeholder="Observações sobre o decorador(a)"
                    value={decoradorObservacoes}
                    onChange={(e) => setDecoradorObservacoes(e.target.value)}
                    rows={3}
                  />
                </div>
              </div>
            )}
            {!temaDaCasa && <Separator className="my-6" />}
            <div className="grid grid-cols-2 gap-4 mt-2">
              <div className="space-y-2">
                <Label>Mobiliário</Label>
                <Input
                  placeholder="Descreva o mobiliário"
                  value={mesaCor}
                  onChange={(e) => setMesaCor(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Bandejas</Label>
                <Input
                  placeholder="Descreva as bandejas"
                  value={bandejasSelecionadas[0] || ""}
                  onChange={(e) => setBandejasSelecionadas(e.target.value ? [e.target.value] : [])}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 mt-4">
              <div className="space-y-2">
                <Label>Painel</Label>
                <Input placeholder="Descreva o painel" value={painel} onChange={(e) => setPainel(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Maquete</Label>
                <Input placeholder="Descreva a maquete" value={maquete} onChange={(e) => setMaquete(e.target.value)} />
              </div>
            </div>
            <div className="space-y-2 mt-4">
              <Label>
                Nº de Convidados{" "}
                {disponibilidadePreenchida && (
                  <span className="text-xs text-muted-foreground font-normal">({vagasDisponiveis} disponíveis)</span>
                )}
              </Label>
              <Input
                type="number"
                min={0}
                max={disponibilidadePreenchida ? vagasDisponiveis : undefined}
                placeholder={disponibilidadePreenchida ? `Máx: ${vagasDisponiveis}` : "Ex: 30"}
                value={numConvidados || ""}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value));
                  setNumConvidados(val);
                }}
              />
            </div>
            {numConvidados > 0 && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Adultos</Label>
                    <Input
                      type="number"
                      min={0}
                      placeholder="0"
                      value={adultos || ""}
                      onChange={(e) => setAdultos(Math.max(0, Number(e.target.value)))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Crianças</Label>
                    <Input
                      type="number"
                      min={0}
                      placeholder="0"
                      value={criancas || ""}
                      onChange={(e) => setCriancas(Math.max(0, Number(e.target.value)))}
                    />
                  </div>
                </div>
                <div className="text-sm">
                  <span className={somaValida ? "text-green-600 font-medium" : "text-muted-foreground"}>
                    Total: {somaConvidados} / {numConvidados}
                    {somaExcede && ` (Excedentes: ${somaConvidados - numConvidados})`}
                    {somaValida && " ✓"}
                    {!somaValida && !somaExcede && numConvidados > 0 && ` (Faltam ${numConvidados - somaConvidados})`}
                  </span>
                </div>
              </>
            )}
            <Separator className="my-2" />
            <div className="space-y-3">
              <Label>Bebidas Alcoólicas</Label>
              <RadioGroup
                value={temBebidaAlcoolica ? bebidasOpcao || "sim" : "sem"}
                onValueChange={(v) => {
                  if (v === "sem") {
                    setTemBebidaAlcoolica(false);
                    setBebidasOpcao("");
                    setBebidasDescricao("");
                  } else {
                    setTemBebidaAlcoolica(true);
                    setBebidasOpcao(v);
                    if (v !== "outros") setBebidasDescricao("");
                  }
                }}
                className="flex gap-8"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="sem" id="bebida-sem" />
                  <Label htmlFor="bebida-sem" className="font-normal">
                    Sem bebida
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="chopp" id="bebida-chopp" />
                  <Label htmlFor="bebida-chopp" className="font-normal">
                    Chopp
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="cerveja" id="bebida-cerveja" />
                  <Label htmlFor="bebida-cerveja" className="font-normal">
                    Cerveja
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="outros" id="bebida-outros" />
                  <Label htmlFor="bebida-outros" className="font-normal">
                    Outros
                  </Label>
                </div>
              </RadioGroup>
              {bebidasOpcao === "chopp" && temBebidaAlcoolica && (
                <div className="ml-4 space-y-3 border-l-2 border-muted pl-4">
                  <Label className="text-sm font-medium">Fornecedor de Chopp</Label>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">Nome</Label>
                      <Input
                        placeholder="Nome do fornecedor"
                        value={choppNome}
                        onChange={(e: ChangeEvent<HTMLInputElement>) => {
                          const v = capitalizeWords(e.target.value);
                          e.target.value = v;
                          setChoppNome(v);
                        }}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">Telefone</Label>
                      <Input
                        placeholder="(11) 99999-9999"
                        value={choppTelefone}
                        onChange={(e: ChangeEvent<HTMLInputElement>) => {
                          const masked = maskPhone(e.target.value);
                          e.target.value = masked;
                          setChoppTelefone(masked);
                        }}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">Horário de Montagem</Label>
                      <Select value={choppMontagem} onValueChange={setChoppMontagem}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent>
                          {fullDayTimeSlots.map((h) => (
                            <SelectItem key={h} value={h}>{h}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">Horário de Desmontagem</Label>
                      <Select value={choppDesmontagem} onValueChange={setChoppDesmontagem}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent>
                          {fullDayTimeSlots.map((h) => (
                            <SelectItem key={h} value={h}>{h}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              )}
              {bebidasOpcao === "outros" && temBebidaAlcoolica && (
                <div className="ml-4 space-y-2 border-l-2 border-muted pl-4">
                  <Label className="text-sm font-medium">Descreva</Label>
                  <Input
                    placeholder="Ex: Gin, Whisky, etc."
                    value={bebidasDescricao}
                    onChange={(e) => setBebidasDescricao(e.target.value)}
                  />
                </div>
              )}
              {temBebidaAlcoolica && (
                <div className="space-y-2 pt-2">
                  <Label>Garçons Extras</Label>
                  <p className="text-xs text-muted-foreground">Cada garçom extra custa R$ 180,00.</p>
                  <Input
                    type="number"
                    min={0}
                    className="w-32"
                    placeholder="0"
                    value={garconsExtras || ""}
                    onChange={(e) => setGarconsExtras(Math.max(0, Number(e.target.value) || 0))}
                  />
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Adicionais</CardTitle>
            <div className="h-0.5 w-full rounded-full bg-primary mt-1" />
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">* Preencher somente mediante comprovante de pagamento.</p>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-xs text-muted-foreground">Adicionar item</Label>
                <Button type="button" variant="outline" size="sm" onClick={addAdicional}>
                  <Plus className="w-3.5 h-3.5 mr-1" />
                  Adicionar
                </Button>
              </div>
              {adicionais.map((adicional, idx) => (
                <div key={idx} className="flex items-end gap-3">
                  <div className="flex-1 space-y-2">
                    <Label className="text-xs text-muted-foreground">Descrição</Label>
                    <Input
                      placeholder="Ex: DJ, Fotógrafo..."
                      value={adicional.descricao}
                      onChange={(e) => updateAdicional(idx, "descricao", e.target.value)}
                    />
                  </div>
                  <div className="w-28 space-y-2">
                    <Label className="text-xs text-muted-foreground">Valor (R$)</Label>
                    <Input
                      type="text"
                      inputMode="decimal"
                      placeholder="0,00"
                      value={currencyDisplay(adicional.valor)}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, "");
                        const num = Number(digits) / 100;
                        updateAdicional(idx, "valor", num);
                      }}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive mb-0.5"
                    onClick={() => removeAdicional(idx)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
            <Separator className="my-2" />
            <div className="flex items-center justify-between pt-1">
              <Label className="text-sm font-semibold">Total Adicionais</Label>
              <span className="text-base font-semibold text-primary">R$ {formatBRL(totalAdicionais)}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Observações</CardTitle>
            <div className="h-0.5 w-full rounded-full bg-primary mt-1" />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Observações Gerais</Label>
              <Textarea
                placeholder="Informações adicionais sobre o evento..."
                className="min-h-[120px]"
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-end gap-3">
        <Button variant="outline" onClick={() => navigate(isEditMode ? `/admin/eventos/${editId}` : "/admin/eventos")}>
          Cancelar
        </Button>
        <Button className="gradient-primary" onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
          {saving ? "Salvando..." : isEditMode ? "Atualizar Evento" : "Salvar Evento"}
        </Button>
      </div>
    </div>
  );
}
