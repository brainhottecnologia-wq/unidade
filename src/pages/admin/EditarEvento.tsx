import { useState, useEffect } from "react";
import { ArrowLeft, Pencil, Calendar, Clock, MapPin, User, Phone, Mail, Home, CreditCard, PartyPopper, Users, Shirt, Beer, Loader2, Ban, Trash2, Copy, Link2, Download, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useNavigate, useParams } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";

import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/hooks/useCurrentUser";


const statusLabels: Record<string, string> = {
  "confirmado": "Confirmado",
  "cancelado": "Cancelado",
  "pendente": "Em Negociação",
};

const statusBadgeVariant: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  confirmado: "default",
  cancelado: "destructive",
  pendente: "secondary",
};

const unidadeLabels: Record<string, string> = { unidade1: "unidade1", unidade2: "unidade2", unidade3: "unidade3" };
const ambienteLabels: Record<string, string> = { terreo: "Térreo", mezanino: "Mezanino" };
const modalidadeLabels: Record<string, string> = { escolar: "Escolar", escolar_premium: "Escolar Premium", escolar_promo: "Escolar Promo", exclusiva: "Exclusiva", semi_exclusiva: "Semi Exclusiva", completa: "Festa Completa", basica: "Festa Básica", mini: "Mini Festa" };
const meiasLabels: Record<string, string> = { lembrancinha: "Lembrancinha", trazer: "Irão trazer", vender: "Vender", "mae-pagar": "Mãe vai pagar depois" };
const bebidasLabels: Record<string, string> = { sem: "Não", garcom: "Sim - Garçom", chopp: "Sim - Chopp", cerveja: "Sim - Cerveja", outros: "Sim - Outros" };
const temaLabels: Record<string, string> = {
  formatura: "Formatura", stitch: "Stitch", panda: "Panda", capivara: "Capivara",
  frozen: "Frozen", colors: "Colors", game: "Game", "neon-fly": "Neon Fly", jump: "Jump",
};

function formatDate(dateStr: string) {
  const [y, m, d] = dateStr.split("-");
  return `${d}/${m}/${y}`;
}

function formatBRL(value: number) {
  return value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// Info display component
function InfoRow({ icon: Icon, label, value }: { icon?: React.ElementType; label: string; value: string | number | undefined }) {
  if (!value && value !== 0) return null;
  return (
    <div className="flex items-start gap-3 py-1.5">
      {Icon && <Icon className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />}
      <div className="flex-1 min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium text-foreground">{value}</p>
      </div>
    </div>
  );
}

export default function EditarEvento() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const currentUser = useCurrentUser();
  const isMaster = currentUser?.nivelAcesso === "master";
  const [loading, setLoading] = useState(true);
  const [checklistToken, setChecklistToken] = useState<string | null>(null);
  const [checklistSimplesToken, setChecklistSimplesToken] = useState<string | null>(null);
  const [creatingChecklist, setCreatingChecklist] = useState(false);
  const [saving, setSaving] = useState(false);
  const [adicionais, setAdicionais] = useState<{ id: string; descricao: string; valor: number; pago: boolean }[]>([]);
  const [eventData, setEventData] = useState<{
    nomeAniversariante: string; idade: number; nomeResponsavel: string; cpf: string;
    telefone: string; email: string; endereco: string; unidade: string; ambiente: string;
    modalidade: string; data: string; horarioInicio: string; horarioFim: string;
    temaDaCasa: boolean; tema: string; painel: string; bandejas: string; mesas: string;
    maquete: string; numConvidados: number; adultos: number; kids: number;
    excedentes: number; valorExcedentes: number; meiasOpcao: string; meiasQtd: number;
    meiasAdultos: boolean; bebidasOpcao: string; bebidasDescricao: string; choppFornecedor: string; choppTelefone: string;
    choppMontagem: string; choppDesmontagem: string; observacoes: string; outrosProfissionais: string;
    status: string;
    garconsExtras: number;
    decoradorNome: string; decoradorTelefone: string; decoradorMontagem: string; decoradorDesmontagem: string; decoradorObservacoes: string;
    valorContrato: number; desconto: number; valorFinal: number;
  } | null>(null);

  

  useEffect(() => {
    const fetchEvent = async () => {
      if (!id) { setLoading(false); return; }
      const { data } = await supabase
        .from("eventos")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (data) {
        setEventData({
          nomeAniversariante: data.crianca_nome,
          idade: data.crianca_idade,
          nomeResponsavel: data.responsavel_nome,
          cpf: "",
          telefone: data.responsavel_telefone || "",
          email: "",
          endereco: "",
          unidade: data.unidade,
          ambiente: data.ambiente || "",
          modalidade: data.modalidade || "",
          data: data.data_evento,
          horarioInicio: data.horario_inicio?.slice(0, 5) || "",
          horarioFim: data.horario_fim?.slice(0, 5) || "",
          temaDaCasa: data.tema_da_casa,
          tema: data.tema || "",
          painel: (data as any).painel || "",
          bandejas: data.bandejas?.join(", ") || "",
          mesas: (data as any).mesa_cor || "",
          maquete: (data as any).maquete || "",
          numConvidados: data.num_convidados,
          adultos: data.adultos,
          kids: data.kids,
          excedentes: data.excedentes,
          valorExcedentes: data.valor_excedentes,
          meiasOpcao: data.meias || "",
          meiasQtd: data.meias_quantidade || 0,
          meiasAdultos: data.meias_adultos || false,
          bebidasOpcao: data.bebidas || "",
          bebidasDescricao: (data as any).bebidas_descricao || "",
          choppFornecedor: data.chopp_fornecedor_nome || "",
          choppTelefone: data.chopp_fornecedor_telefone || "",
          choppMontagem: data.chopp_montagem || "",
          choppDesmontagem: data.chopp_desmontagem || "",
          observacoes: data.observacoes || "",
          outrosProfissionais: "",
          status: data.status,
          garconsExtras: (data as any).garcons_extras || 0,
          decoradorNome: (data as any).decorador_nome || "",
          decoradorTelefone: (data as any).decorador_telefone || "",
          decoradorMontagem: (data as any).decorador_montagem?.slice(0,5) || "",
          decoradorDesmontagem: (data as any).decorador_desmontagem?.slice(0,5) || "",
          decoradorObservacoes: (data as any).decorador_observacoes || "",
          valorContrato: Number(data.valor_contrato) || 0,
          desconto: Number(data.desconto) || 0,
          valorFinal: Number(data.valor_final) || 0,
        });
      }
      // Fetch checklist tokens
      const { data: checklistData } = await supabase
        .from("evento_checklist_pais")
        .select("token")
        .eq("evento_id", id)
        .maybeSingle();
      if (checklistData) setChecklistToken(checklistData.token);

      const { data: checklistSimplesData } = await supabase
        .from("evento_checklist_simples" as any)
        .select("token")
        .eq("evento_id", id)
        .maybeSingle();
      if (checklistSimplesData) setChecklistSimplesToken((checklistSimplesData as any).token);

      const { data: adicionaisData } = await supabase
        .from("evento_adicionais")
        .select("id, descricao, valor, pago")
        .eq("evento_id", id);
      if (adicionaisData) setAdicionais(adicionaisData as any);

      setLoading(false);
    };
    fetchEvent();
  }, [id]);

  // Edit mode states (kept for view calculations)
  const [temaDaCasa, setTemaDaCasa] = useState(false);
  const [unidade, setUnidade] = useState("");

  useEffect(() => {
    if (eventData) {
      setTemaDaCasa(eventData.temaDaCasa);
      setUnidade(eventData.unidade);
    }
  }, [eventData]);


  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!eventData) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/admin/agenda")}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <h1 className="text-2xl font-display font-bold text-foreground">Evento não encontrado</h1>
        </div>
      </div>
    );
  }

  const handleCancel = async () => {
    if (!id) return;
    const { error } = await supabase.from("eventos").update({ status: "cancelado" as any }).eq("id", id);
    if (error) {
      toast({ title: "Erro", description: "Não foi possível cancelar o evento.", variant: "destructive" });
      return;
    }
    setEventData({ ...eventData!, status: "cancelado" });
    toast({ title: "Evento cancelado", description: `O evento de ${eventData!.nomeAniversariante} foi cancelado.` });
  };

  const adicionaisPendentes = adicionais.filter((a) => !a.pago);
  const podeConfirmar = adicionaisPendentes.length === 0;

  const handleToggleAdicionalPago = (adicionalId: string, pago: boolean) => {
    setAdicionais(adicionais.map((a) => (a.id === adicionalId ? { ...a, pago } : a)));
  };

  const handleSaveAndBack = async () => {
    setSaving(true);
    try {
      await Promise.all(
        adicionais.map(async (adicional) => {
          const { error } = await supabase
            .from("evento_adicionais")
            .update({ pago: adicional.pago } as any)
            .eq("id", adicional.id);
          if (error) throw error;
        }),
      );
      toast({ title: "Evento salvo", description: "As alterações foram salvas com sucesso." });
      navigate(-1);
    } catch {
      toast({ title: "Erro", description: "Não foi possível salvar o evento.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirm = async () => {
    if (!id) return;
    const { error } = await supabase.from("eventos").update({ status: "confirmado" as any }).eq("id", id);
    if (error) {
      toast({ title: "Erro", description: "Não foi possível confirmar o evento.", variant: "destructive" });
      return;
    }
    setEventData({ ...eventData!, status: "confirmado" });
    toast({ title: "Evento confirmado! ✅", description: `O evento de ${eventData!.nomeAniversariante} foi confirmado.` });
  };

  const handleDelete = async () => {
    if (!id) return;
    const { error } = await supabase.from("eventos").delete().eq("id", id);
    if (error) {
      toast({ title: "Erro", description: "Não foi possível excluir o evento.", variant: "destructive" });
      return;
    }
    toast({ title: "Evento excluído", description: `O evento de ${eventData!.nomeAniversariante} foi removido.` });
    navigate("/admin/eventos");
  };


  const isExclusiva = eventData?.modalidade === "exclusiva" || eventData?.modalidade === "semi_exclusiva";

  const handleCopyChecklistLink = async () => {
    if (!id) return;
    setCreatingChecklist(true);

    if (isExclusiva) {
      let token = checklistToken;
      if (!token) {
        const { data, error } = await supabase
          .from("evento_checklist_pais")
          .insert({ evento_id: id })
          .select("token")
          .single();
        if (error) {
          toast({ title: "Erro", description: "Não foi possível gerar o link.", variant: "destructive" });
          setCreatingChecklist(false);
          return;
        }
        token = data.token;
        setChecklistToken(token);
      }
      const url = `${window.location.origin}/checklist/${token}`;
      await navigator.clipboard.writeText(url);
    } else {
      let token = checklistSimplesToken;
      if (!token) {
        const { data, error } = await supabase
          .from("evento_checklist_simples" as any)
          .insert({ evento_id: id } as any)
          .select("token")
          .single();
        if (error) {
          toast({ title: "Erro", description: "Não foi possível gerar o link.", variant: "destructive" });
          setCreatingChecklist(false);
          return;
        }
        token = (data as any).token;
        setChecklistSimplesToken(token);
      }
      const url = `${window.location.origin}/checklist-escolar/${token}`;
      await navigator.clipboard.writeText(url);
    }

    toast({ title: "Link copiado! 🔗", description: "Envie para o responsável pelo WhatsApp." });
    setCreatingChecklist(false);
  };

  const handleDownloadFicha = async () => {
    const { default: jsPDF } = await import("jspdf");
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const margin = 15;
    const pageWidth = doc.internal.pageSize.getWidth();
    const contentWidth = pageWidth - margin * 2;
    let y = 0;

    // Colors
    const orange = { r: 245, g: 130, b: 50 };
    const darkOrange = { r: 200, g: 90, b: 20 };
    const lightBg = { r: 255, g: 248, b: 242 };
    const white = { r: 255, g: 255, b: 255 };
    const dark = { r: 40, g: 40, b: 40 };
    const gray = { r: 120, g: 120, b: 120 };

    // --- Top Header ---
    y = 18;
    doc.setFontSize(20);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(orange.r, orange.g, orange.b);
    doc.text("Ficha do Evento", pageWidth / 2, y, { align: "center" });
    y += 9;
    // Highlighted: Contratante
    doc.setFontSize(15);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(dark.r, dark.g, dark.b);
    doc.text(eventData.nomeResponsavel, pageWidth / 2, y, { align: "center" });
    y += 7;
    // Highlighted: Data e Horário
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(darkOrange.r, darkOrange.g, darkOrange.b);
    doc.text(`${formatDate(eventData.data)}  •  ${eventData.horarioInicio} - ${eventData.horarioFim}`, pageWidth / 2, y, { align: "center" });
    y += 6;
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(gray.r, gray.g, gray.b);
    doc.text(unidadeLabels[eventData.unidade] || eventData.unidade, pageWidth / 2, y, { align: "center" });
    doc.setTextColor(dark.r, dark.g, dark.b);
    y += 5;
    doc.setDrawColor(orange.r, orange.g, orange.b);
    doc.setLineWidth(0.5);
    doc.line(margin, y, pageWidth - margin, y);
    y += 8;

    // Helper: section header with orange bar
    const addSection = (title: string): void => {
      if (y > 265) { doc.addPage(); y = 15; }
      doc.setFillColor(orange.r, orange.g, orange.b);
      doc.roundedRect(margin, y, contentWidth, 8, 1, 1, "F");
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(255, 255, 255);
      doc.text(title, margin + 4, y + 5.5);
      doc.setTextColor(dark.r, dark.g, dark.b);
      y += 12;
    };

    // Helper: field row with label/value in a light card
    const addFieldRow = (fields: { label: string; value: string | number | undefined }[]) => {
      const validFields = fields.filter(f => f.value !== undefined && f.value !== null && f.value !== "");
      if (validFields.length === 0) return;
      if (y > 278) { doc.addPage(); y = 15; }

      const colWidth = contentWidth / validFields.length;
      // Light bg stripe
      doc.setFillColor(lightBg.r, lightBg.g, lightBg.b);
      doc.roundedRect(margin, y - 1, contentWidth, 10, 1, 1, "F");

      validFields.forEach((f, i) => {
        const x = margin + i * colWidth + 4;
        doc.setFontSize(7);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(gray.r, gray.g, gray.b);
        doc.text(f.label, x, y + 3);
        doc.setFontSize(9);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(dark.r, dark.g, dark.b);
        doc.text(String(f.value), x, y + 7.5);
      });
      y += 12;
    };

    // Helper: simple single field
    const addField = (label: string, value: string | number | undefined) => {
      addFieldRow([{ label, value }]);
    };

    // --- Aniversariante ---
    addSection("ANIVERSARIANTE");
    addFieldRow([
      { label: "Nome", value: eventData.nomeAniversariante },
      { label: "Idade", value: `${eventData.idade} anos` },
    ]);

    // --- Contratante ---
    addSection("CONTRATANTE");
    addFieldRow([
      { label: "Nome", value: eventData.nomeResponsavel },
      { label: "Telefone", value: eventData.telefone },
    ]);

    // --- Evento ---
    addSection("DETALHES DO EVENTO");
    addFieldRow([
      { label: "Unidade", value: unidadeLabels[eventData.unidade] || eventData.unidade },
      { label: "Ambiente", value: ambienteLabels[eventData.ambiente] || eventData.ambiente },
      { label: "Modalidade", value: modalidadeLabels[eventData.modalidade] || eventData.modalidade },
    ]);
    addFieldRow([
      { label: "Data", value: formatDate(eventData.data) },
      { label: "Horário", value: `${eventData.horarioInicio} - ${eventData.horarioFim}` },
    ]);
    addFieldRow([
      { label: "Tema", value: eventData.temaDaCasa ? `${temaLabels[eventData.tema] || eventData.tema} (da casa)` : `${eventData.tema} (externo)` },
      ...(eventData.mesas ? [{ label: "Mesa", value: eventData.mesas }] : []),
      ...(eventData.bandejas ? [{ label: "Bandejas", value: eventData.bandejas }] : []),
    ]);
    if (eventData.painel || eventData.maquete) {
      addFieldRow([
        ...(eventData.painel ? [{ label: "Painel", value: eventData.painel }] : []),
        ...(eventData.maquete ? [{ label: "Maquete", value: eventData.maquete }] : []),
      ]);
    }

    // --- Decorador (tema externo) ---
    if (!eventData.temaDaCasa && eventData.decoradorNome) {
      addSection("DECORADOR");
      addFieldRow([
        { label: "Nome", value: eventData.decoradorNome },
        { label: "Telefone", value: eventData.decoradorTelefone },
      ]);
      if (eventData.decoradorMontagem || eventData.decoradorDesmontagem) {
        addFieldRow([
          { label: "Montagem", value: eventData.decoradorMontagem },
          { label: "Desmontagem", value: eventData.decoradorDesmontagem },
        ]);
      }
      if (eventData.decoradorObservacoes) {
        addField("Observações", eventData.decoradorObservacoes);
      }
    }

    // --- Convidados ---
    addSection("CONVIDADOS");
    addFieldRow([
      { label: "Total", value: eventData.numConvidados },
      { label: "Adultos", value: eventData.adultos },
      { label: "Crianças", value: eventData.kids },
    ]);
    if (eventData.excedentes > 0) {
      addFieldRow([
        { label: "Excedentes", value: eventData.excedentes },
      ]);
    }

    // --- Meias e Bebidas ---
    addSection("MEIAS E BEBIDAS");
    const meiasFields: { label: string; value: string | number | undefined }[] = [
      { label: "Meias", value: meiasLabels[eventData.meiasOpcao] || eventData.meiasOpcao },
    ];
    if (eventData.meiasOpcao === "lembrancinha") {
      meiasFields.push({ label: "Quantidade", value: eventData.meiasQtd });
      meiasFields.push({ label: "Para adultos", value: eventData.meiasAdultos ? "Sim" : "Não" });
    }
    addFieldRow(meiasFields);

    const bebidasFields: { label: string; value: string | number | undefined }[] = [
      { label: "Bebida Alcoólica", value: bebidasLabels[eventData.bebidasOpcao] || eventData.bebidasOpcao || "Não" },
    ];
    if (eventData.bebidasOpcao === "outros" && eventData.bebidasDescricao) {
      bebidasFields.push({ label: "Descrição", value: eventData.bebidasDescricao });
    }
    if (eventData.bebidasOpcao === "chopp" && eventData.choppFornecedor) {
      bebidasFields.push({ label: "Fornecedor", value: eventData.choppFornecedor });
      bebidasFields.push({ label: "Tel. Fornecedor", value: eventData.choppTelefone });
    }
    addFieldRow(bebidasFields);
    if (eventData.bebidasOpcao === "chopp" && eventData.choppMontagem) {
      addFieldRow([
        { label: "Montagem Chopp", value: eventData.choppMontagem },
        { label: "Desmontagem Chopp", value: eventData.choppDesmontagem },
      ]);
    }
    const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
    const tulipasAdic = adicionais.find((a) => norm(a.descricao) === "tulipas");
    if (tulipasAdic) {
      addFieldRow([
        { label: "Tulipas", value: tulipasAdic.pago ? "Pago" : "Aguardando comprovante" },
      ]);
    }
    const garcomAdic = adicionais.find((a) => norm(a.descricao).startsWith("garcom") || norm(a.descricao).startsWith("garçom") || norm(a.descricao) === "garcom");
    if (eventData.garconsExtras > 0 || garcomAdic) {
      addFieldRow([
        { label: "Garçons Extras", value: eventData.garconsExtras || (garcomAdic ? 1 : 0) },
        ...(garcomAdic ? [{ label: "Pagamento", value: garcomAdic.pago ? "Pago" : "Aguardando comprovante" }] : []),
      ]);
    }

    // --- Adicionais (excluindo Tulipas e Garçom, já exibidos acima) ---
    const adicionaisFiltrados = adicionais.filter((a) => {
      const n = norm(a.descricao);
      return n !== "tulipas" && !n.startsWith("garcom") && !n.startsWith("garçom");
    });
    if (adicionaisFiltrados.length > 0) {
      addSection("ADICIONAIS");
      adicionaisFiltrados.forEach((a) => {
        addField(a.descricao, a.pago ? "Pago" : "Aguardando comprovante");
      });
    }

    // --- Observações ---
    if (eventData.observacoes) {
      addSection("OBSERVAÇÕES");
      doc.setFillColor(lightBg.r, lightBg.g, lightBg.b);
      const obsLines = doc.splitTextToSize(eventData.observacoes, contentWidth - 8);
      const obsHeight = obsLines.length * 4.5 + 4;
      doc.roundedRect(margin, y - 1, contentWidth, obsHeight, 1, 1, "F");
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(dark.r, dark.g, dark.b);
      doc.text(obsLines, margin + 4, y + 3.5);
      y += obsHeight + 4;
    }

    // --- Footer line ---
    doc.setDrawColor(orange.r, orange.g, orange.b);
    doc.setLineWidth(0.5);
    doc.line(margin, y + 2, margin + contentWidth, y + 2);
    doc.setFontSize(7);
    doc.setTextColor(gray.r, gray.g, gray.b);
    doc.setFont("helvetica", "italic");
    doc.text("unidade — Gestão de Eventos", pageWidth / 2, y + 7, { align: "center" });


    doc.save(`ficha-${eventData.nomeResponsavel || eventData.nomeAniversariante}.pdf`);
    toast({ title: "Ficha gerada! 📄", description: "O PDF foi baixado com sucesso." });
  };


  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/admin/agenda")}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-display font-bold text-foreground">Detalhes do Evento</h1>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <Badge variant={statusBadgeVariant[eventData.status] || "outline"} className={eventData.status === "pendente" ? "bg-yellow-100 text-yellow-800 hover:bg-yellow-100" : ""}>
                {statusLabels[eventData.status] || eventData.status}
              </Badge>
              {eventData.status === "confirmado" && adicionais.length > 0 && (
                adicionaisPendentes.length > 0 ? (
                  <Badge className="bg-orange-100 text-orange-800 hover:bg-orange-100 border border-orange-300">
                    Aguardando pagamento de adicionais
                  </Badge>
                ) : (
                  <Badge className="bg-green-100 text-green-800 hover:bg-green-100 border border-green-300">
                    Adicionais pagos
                  </Badge>
                )
              )}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          {eventData.status === "pendente" && (
            <Button
              size="sm"
              className="bg-success text-success-foreground hover:bg-success/90"
              onClick={handleConfirm}
            >
              Confirmar Evento
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={handleDownloadFicha}>
            <Download className="w-4 h-4 mr-2" />
            Baixar Ficha
          </Button>
          <Button variant="outline" size="sm" onClick={handleCopyChecklistLink} disabled={creatingChecklist}>
            {creatingChecklist ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Link2 className="w-4 h-4 mr-2" />}
            {isExclusiva ? "Checklist Pais" : "Checklist Escolar"}
          </Button>
          <Button className="gradient-primary text-primary-foreground" size="sm" onClick={() => navigate(`/admin/eventos/${id}/editar`)}>
            <Pencil className="w-4 h-4 mr-2" />
            Editar
          </Button>
        </div>
      </div>

      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Aniversariante</CardTitle>
            <div className="h-0.5 w-full rounded-full bg-primary mt-1" />
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
              <InfoRow icon={PartyPopper} label="Nome" value={eventData.nomeAniversariante} />
              <InfoRow icon={Calendar} label="Idade" value={`${eventData.idade} anos`} />
            </div>
            <Separator className="my-3" />
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Contratante</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
              <InfoRow icon={User} label="Nome" value={eventData.nomeResponsavel} />
              <InfoRow icon={Phone} label="Telefone" value={eventData.telefone} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Detalhes do Evento</CardTitle>
            <div className="h-0.5 w-full rounded-full bg-primary mt-1" />
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-x-8">
              <InfoRow icon={MapPin} label="Unidade" value={unidadeLabels[eventData.unidade] || eventData.unidade} />
              <InfoRow label="Ambiente" value={ambienteLabels[eventData.ambiente] || eventData.ambiente} />
              <InfoRow label="Modalidade" value={modalidadeLabels[eventData.modalidade] || eventData.modalidade} />
            </div>
            <Separator className="my-3" />
            <div className="grid grid-cols-1 md:grid-cols-4 gap-x-8">
              <InfoRow icon={Calendar} label="Data" value={formatDate(eventData.data)} />
              <InfoRow icon={Clock} label="Início" value={eventData.horarioInicio} />
              <InfoRow icon={Clock} label="Término" value={eventData.horarioFim} />
              <InfoRow icon={Clock} label="Duração" value={(() => {
                const [hi, mi] = eventData.horarioInicio.split(":").map(Number);
                const [hf, mf] = eventData.horarioFim.split(":").map(Number);
                const diff = (hf * 60 + mf) - (hi * 60 + mi);
                if (diff <= 0) return "—";
                const hours = Math.floor(diff / 60);
                const mins = diff % 60;
                return mins > 0 ? `${hours}h${mins}min` : `${hours}h`;
              })()} />
            </div>
            <Separator className="my-3" />
            <InfoRow icon={PartyPopper} label="Tema" value={eventData.temaDaCasa ? (temaLabels[eventData.tema] || eventData.tema) + " (tema da casa)" : eventData.tema + " (tema externo)"} />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-x-8 mt-1">
              {eventData.mesas && <InfoRow label="Mesa" value={eventData.mesas} />}
              {eventData.bandejas && <InfoRow label="Bandejas" value={eventData.bandejas} />}
              {eventData.painel && <InfoRow label="Painel" value={eventData.painel} />}
              {eventData.maquete && <InfoRow label="Maquete" value={eventData.maquete} />}
            </div>
            {!eventData.temaDaCasa && eventData.decoradorNome && (
              <>
                <Separator className="my-3" />
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Decorador</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-x-8">
                  <InfoRow label="Nome" value={eventData.decoradorNome} />
                  <InfoRow label="Telefone" value={eventData.decoradorTelefone} />
                  <InfoRow label="Montagem" value={eventData.decoradorMontagem} />
                  <InfoRow label="Desmontagem" value={eventData.decoradorDesmontagem} />
                </div>
                {eventData.decoradorObservacoes && (
                  <InfoRow label="Observações" value={eventData.decoradorObservacoes} />
                )}
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Convidados</CardTitle>
            <div className="h-0.5 w-full rounded-full bg-primary mt-1" />
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-x-8">
              <InfoRow icon={Users} label="Total" value={eventData.numConvidados} />
              <InfoRow label="Adultos" value={eventData.adultos} />
              <InfoRow label="Crianças" value={eventData.kids} />
            </div>
            {eventData.excedentes > 0 && (
              <>
                <Separator className="my-3" />
                <div className="grid grid-cols-2 gap-x-8">
                  <InfoRow label="Excedentes" value={eventData.excedentes} />
                  <InfoRow label="Valor Excedentes" value={`R$ ${formatBRL(eventData.valorExcedentes)}`} />
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Meias e Bebidas</CardTitle>
            <div className="h-0.5 w-full rounded-full bg-primary mt-1" />
          </CardHeader>
          <CardContent>
            <InfoRow icon={Shirt} label="Meias" value={meiasLabels[eventData.meiasOpcao] || eventData.meiasOpcao} />
            {eventData.meiasOpcao === "lembrancinha" && (
              <div className="grid grid-cols-2 gap-x-8 ml-7">
                <InfoRow label="Quantidade" value={eventData.meiasQtd} />
                <InfoRow label="Para adultos" value={eventData.meiasAdultos ? "Sim" : "Não"} />
              </div>
            )}
            <Separator className="my-3" />
            <InfoRow icon={Beer} label="Bebida Alcoólica" value={bebidasLabels[eventData.bebidasOpcao] || eventData.bebidasOpcao || "Não"} />
            {eventData.bebidasOpcao === "outros" && eventData.bebidasDescricao && (
              <div className="ml-7 mt-1">
                <InfoRow label="Descrição" value={eventData.bebidasDescricao} />
              </div>
            )}
            {eventData.bebidasOpcao === "chopp" && eventData.choppFornecedor && (
              <div className="grid grid-cols-2 gap-x-8 ml-7 mt-1">
                <InfoRow label="Fornecedor" value={eventData.choppFornecedor} />
                <InfoRow label="Telefone" value={eventData.choppTelefone} />
                <InfoRow label="Montagem" value={eventData.choppMontagem} />
                <InfoRow label="Desmontagem" value={eventData.choppDesmontagem} />
              </div>
            )}
            {eventData.garconsExtras > 0 && (
              <>
                <Separator className="my-3" />
                <div className="grid grid-cols-2 gap-x-8">
                  <InfoRow label="Garçons Extras" value={eventData.garconsExtras} />
                  <InfoRow label="Valor Garçons" value={`R$ ${formatBRL(eventData.garconsExtras * 180)}`} />
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {(eventData.valorContrato > 0 || eventData.valorFinal > 0) && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Valores</CardTitle>
              <div className="h-0.5 w-full rounded-full bg-primary mt-1" />
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-x-8">
                <InfoRow label="Valor do Contrato" value={`R$ ${formatBRL(eventData.valorContrato)}`} />
                {eventData.desconto > 0 && (
                  <InfoRow label="Desconto" value={`${eventData.desconto}%`} />
                )}
                <InfoRow label="Valor Final" value={`R$ ${formatBRL(eventData.valorFinal)}`} />
              </div>
            </CardContent>
          </Card>
        )}

        {adicionais.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center justify-between">
                <span>Adicionais</span>
                {adicionaisPendentes.length > 0 && (
                  <span className="text-[11px] font-semibold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                    {adicionaisPendentes.length} pendente{adicionaisPendentes.length > 1 ? "s" : ""} de pagamento
                  </span>
                )}
              </CardTitle>
              <div className="h-0.5 w-full rounded-full bg-primary mt-1" />
              <p className="text-xs text-muted-foreground mt-2">
                Marque os itens cujo comprovante de pagamento foi recebido.
              </p>
            </CardHeader>
            <CardContent className="space-y-2">
              {adicionais.map((a) => (
                <div
                  key={a.id}
                  className={`flex items-center justify-between gap-3 p-3 rounded-lg border ${
                    a.pago ? "bg-green-50 border-green-200" : "bg-amber-50 border-amber-200"
                  }`}
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <Checkbox
                      id={`pago-${a.id}`}
                      checked={a.pago}
                      onCheckedChange={(v) => handleToggleAdicionalPago(a.id, !!v)}
                    />
                    <label htmlFor={`pago-${a.id}`} className="flex-1 min-w-0 cursor-pointer">
                      <p className="text-sm font-medium truncate">{a.descricao}</p>
                      <p className="text-xs text-muted-foreground">R$ {formatBRL(Number(a.valor))}</p>
                    </label>
                  </div>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                      a.pago ? "text-green-700 bg-green-100" : "text-amber-700 bg-amber-100"
                    }`}
                  >
                    {a.pago ? "✓ Pago" : "Aguardando comprovante"}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {eventData.observacoes && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Observações</CardTitle>
              <div className="h-0.5 w-full rounded-full bg-primary mt-1" />
            </CardHeader>
            <CardContent className="space-y-3">
              {eventData.observacoes && (
                <div className="bg-muted/50 rounded-lg p-3">
                  <p className="text-xs font-semibold text-muted-foreground mb-1">Observações Gerais</p>
                  <p className="text-sm">{eventData.observacoes}</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Action buttons at the bottom */}
      <div className="flex gap-3">
        {eventData.status !== "cancelado" && !(eventData.status === "confirmado" && new Date(eventData.data + "T23:59:59") < new Date()) && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" className="flex-1">
                <Ban className="w-4 h-4 mr-2" />
                Cancelar
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Cancelar este evento?</AlertDialogTitle>
                <AlertDialogDescription>
                  O evento de <strong>{eventData.nomeAniversariante}</strong> será marcado como cancelado.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Voltar</AlertDialogCancel>
                <AlertDialogAction onClick={handleCancel} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                  Sim, cancelar evento
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
        {isMaster && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" className="flex-1 border-destructive text-destructive hover:bg-destructive/10">
                <Trash2 className="w-4 h-4 mr-2" />
                Excluir
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Excluir este evento permanentemente?</AlertDialogTitle>
                <AlertDialogDescription>
                  Esta ação não pode ser desfeita. O evento de <strong>{eventData.nomeAniversariante}</strong> será permanentemente removido.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Voltar</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                  Sim, excluir permanentemente
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
        <Button
          variant="default"
          className="flex-1 gradient-primary text-primary-foreground"
          onClick={handleSaveAndBack}
          disabled={saving}
        >
          {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
          {saving ? "Salvando..." : "Salvar"}
        </Button>
      </div>

    </div>
  );
}
