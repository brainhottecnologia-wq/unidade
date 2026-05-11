import { useState, useEffect, useMemo } from "react";
import { useParams } from "react-router-dom";
import { Loader2, PartyPopper, Check, Users, Beer, Footprints, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Toaster as Sonner } from "@/components/ui/sonner";

const unidadeLabels: Record<string, string> = { unidade1: "unidade1", unidade2: "unidade2", unidade3: "unidade3" };

const meiasLabel: Record<string, string> = {
  lembrancinha: "Lembrancinha",
  trazer: "Irão trazer",
  vender: "Vender",
  "mae-pagar": "Mãe vai pagar depois",
  mae_pagar: "Mãe vai pagar depois",
};

const bebidasLabel: Record<string, string> = {
  sem: "Sem bebida alcoólica",
  chopp: "Chopp",
  cerveja: "Cerveja",
  outros: "Outros",
  sim: "Sim",
};

interface EventoInfo {
  id: string;
  crianca_nome: string;
  crianca_idade: number;
  data_evento: string;
  horario_inicio: string;
  horario_fim: string;
  num_convidados: number;
  adultos: number;
  kids: number;
  unidade: string;
  modalidade?: string | null;
  meias: string | null;
  meias_quantidade: number | null;
  meias_adultos: boolean | null;
  bebidas: string | null;
  bebidas_descricao: string | null;
  bebidas_extras?: string[] | null;
}

interface AdicionalRow { descricao: string; valor: number; pago?: boolean; }

const ADICIONAIS_PREDEFINIDOS: { descricao: string; valor: number }[] = [
  { descricao: "Combo Fashion", valor: 300 },
  { descricao: "Monitora Camarim", valor: 190 },
  { descricao: "Tatuagem", valor: 180 },
];

const TULIPAS_ITEM = { descricao: "Tulipas", valor: 60 };
const GARCOM_ITEM = { descricao: "Garçom", valor: 180 };

const ADICIONAL_SYNONYMS: Record<string, string> = {
  tatoo: "tatuagem",
};

const normalizeAdicionalName = (value: string) => {
  const base = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\b(do|da|de|dos|das)\b/g, "")
    .replace(/[^a-z0-9]+/g, "")
    .trim();
  return ADICIONAL_SYNONYMS[base] ?? base;
};

const currencyDisplay = (v: number) =>
  v ? v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "";

const getFunctionsBaseUrl = () => {
  const supabaseUrl =
    import.meta.env.VITE_CUSTOM_SUPABASE_URL || import.meta.env.VITE_SUPABASE_URL;
  if (supabaseUrl) return `${supabaseUrl.replace(/\/$/, "")}/functions/v1`;

  return `https://${import.meta.env.VITE_SUPABASE_PROJECT_ID}.supabase.co/functions/v1`;
};

const getFunctionHeaders = () => {
  const apiKey =
    import.meta.env.VITE_CUSTOM_SUPABASE_ANON_KEY ||
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  return apiKey ? { apikey: apiKey } : {};
};

const readFunctionResponse = async (res: Response) => {
  const text = await res.text();
  const result = text ? JSON.parse(text) : {};

  if (!res.ok || result.error) {
    throw new Error(result.error || "Link inválido ou expirado");
  }

  return result;
};

interface Props {
  endpoint: "checklist-pais" | "checklist-simples";
}

export default function ChecklistShared({ endpoint }: Props) {
  const { token } = useParams<{ token: string }>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [evento, setEvento] = useState<EventoInfo | null>(null);

  // Estimativa
  const [estAdultos, setEstAdultos] = useState<number | "">("");
  const [estCriancas, setEstCriancas] = useState<number | "">("");

  // Meias (se evento.meias for null)
  const [meiasOpcao, setMeiasOpcao] = useState("");
  const [meiasQuantidade, setMeiasQuantidade] = useState(0);
  const [meiasAdultos, setMeiasAdultos] = useState(false);

  // Bebidas (se evento.bebidas for null) — múltipla seleção
  const [bebidasSelecionadas, setBebidasSelecionadas] = useState<string[]>([]);
  const [bebidasDescricao, setBebidasDescricao] = useState("");
  const [garcomQtd, setGarcomQtd] = useState(0);

  // Adicionais existentes (read-only) e novos
  const [adicionaisExistentes, setAdicionaisExistentes] = useState<AdicionalRow[]>([]);
  const [adicionaisNovos, setAdicionaisNovos] = useState<AdicionalRow[]>([]);

  const limAdultos = evento?.adultos ?? 0;
  const limKids = evento?.kids ?? 0;

  useEffect(() => {
    const fetch_ = async () => {
      if (!token) return;
      try {
        const res = await fetch(
          `${getFunctionsBaseUrl()}/${endpoint}?token=${token}`,
          { headers: getFunctionHeaders() }
        );

        const result = await readFunctionResponse(res);

      const checklist = result.checklist;
      setEvento(checklist.eventos);
      setEstAdultos(checklist.estimativa_adultos ?? "");
      setEstCriancas(checklist.estimativa_criancas ?? "");
      if (checklist.eventos?.bebidas) {
        const principal = checklist.eventos.bebidas;
        const extras: string[] = checklist.eventos.bebidas_extras || [];
        const arr = principal === "sem" ? ["sem"] : Array.from(new Set([principal, ...extras])).filter((b) => b && b !== "sem");
        setBebidasSelecionadas(arr);
        setBebidasDescricao(checklist.eventos.bebidas_descricao ?? "");
      }
      if (checklist.eventos?.meias) {
        setMeiasOpcao(checklist.eventos.meias);
        setMeiasQuantidade(checklist.eventos.meias_quantidade ?? 0);
        setMeiasAdultos(!!checklist.eventos.meias_adultos);
      }
      setAdicionaisExistentes(result.adicionais || []);
      setLoading(false);
      } catch (e) {
        console.error("Checklist fetch error:", e);
        setError("Erro ao carregar checklist. Tente novamente.");
        setLoading(false);
      }
    };
    fetch_();
  }, [token, endpoint]);

  const handleSave = async () => {
    if (!evento) return;
    const maxAdultos = evento.adultos;
    const maxKids = evento.kids ?? 0;

    if (estAdultos !== "" && Number(estAdultos) > maxAdultos) {
      toast.error(`Estimativa de adultos não pode ultrapassar ${maxAdultos}`);
      return;
    }
    if (estCriancas !== "" && Number(estCriancas) > maxKids) {
      toast.error(`Estimativa de crianças não pode ultrapassar ${maxKids}`);
      return;
    }

    setSaving(true);

    const eventoUpdates: any = {};
    if (meiasOpcao) {
      eventoUpdates.meias = meiasOpcao;
      eventoUpdates.meias_quantidade = meiasOpcao === "lembrancinha" ? meiasQuantidade : null;
      eventoUpdates.meias_adultos = meiasOpcao === "lembrancinha" ? meiasAdultos : false;
    }
    if (bebidasSelecionadas.length > 0) {
      const isSem = bebidasSelecionadas.includes("sem");
      const principal = isSem ? "sem" : bebidasSelecionadas[0];
      const extras = isSem ? [] : bebidasSelecionadas.slice(1);
      eventoUpdates.bebidas = principal;
      eventoUpdates.bebidas_extras = extras;
      eventoUpdates.bebidas_descricao = bebidasSelecionadas.includes("outros") ? bebidasDescricao : null;
    }

    // Garçom (vai como adicional novo, com quantidade)
    const garcomFinal: AdicionalRow[] = [];
    if (garcomQtd > 0 && !bebidasSelecionadas.includes("sem") && bebidasSelecionadas.length > 0) {
      for (let i = 0; i < garcomQtd; i++) {
        garcomFinal.push({ descricao: GARCOM_ITEM.descricao, valor: GARCOM_ITEM.valor });
      }
    }

    const res = await fetch(
      `${getFunctionsBaseUrl()}/${endpoint}`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...getFunctionHeaders() },
        body: JSON.stringify({
          token,
          estimativa_adultos: estAdultos === "" ? null : Number(estAdultos),
          estimativa_criancas: estCriancas === "" ? null : Number(estCriancas),
          evento_updates: Object.keys(eventoUpdates).length > 0 ? eventoUpdates : undefined,
          adicionais_novos: [...adicionaisNovos.filter(a => a.descricao.trim()), ...garcomFinal],
        }),
      }
    );

    try {
      await readFunctionResponse(res);
      setSaved(true);
      // recarrega adicionais
      const novos = adicionaisNovos.filter(a => a.descricao.trim());
      const novosCombinados = [...novos, ...garcomFinal];
      if (novosCombinados.length > 0) {
        setAdicionaisExistentes([...adicionaisExistentes, ...novosCombinados]);
        setAdicionaisNovos([]);
        setGarcomQtd(0);
      }
      // travar campos do evento que foram salvos
      if (eventoUpdates.meias) setEvento({ ...evento, meias: eventoUpdates.meias, meias_quantidade: eventoUpdates.meias_quantidade ?? null, meias_adultos: !!eventoUpdates.meias_adultos });
      if (eventoUpdates.bebidas) setEvento(prev => prev ? { ...prev, bebidas: eventoUpdates.bebidas, bebidas_descricao: eventoUpdates.bebidas_descricao ?? null, bebidas_extras: eventoUpdates.bebidas_extras ?? [] } : prev);
      toast.success("Informações salvas com sucesso! 🎉");
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      toast.error((error as Error).message);
    }
    setSaving(false);
  };

  const formatDate = (d: string) => {
    const [y, m, day] = d.split("-");
    return `${day}/${m}/${y}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-pink-50">
        <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
      </div>
    );
  }

  if (error || !evento) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-pink-50 p-4">
        <Card className="max-w-md w-full text-center">
          <CardContent className="pt-8 pb-8 space-y-3">
            <p className="text-4xl mb-2">⏰</p>
            <h2 className="text-lg font-bold">Link indisponível</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">{error || "Este link não é válido ou já expirou."}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const meiasJaPreenchido = !!evento.meias;
  const bebidasJaPreenchido = !!evento.bebidas;
  const isEscolar = evento.modalidade === "escolar";

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-pink-50">
      <Sonner />
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-orange-100 mb-2">
            <PartyPopper className="w-8 h-8 text-orange-500" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Checklist da Festa 🎉</h1>
          <p className="text-gray-600">
            <strong>{evento.crianca_nome}</strong>, {evento.crianca_idade} anos
          </p>
          <p className="text-sm text-gray-500">
            📅 {formatDate(evento.data_evento)} · ⏰ {evento.horario_inicio?.slice(0, 5)} - {evento.horario_fim?.slice(0, 5)} · 📍 {unidadeLabels[evento.unidade] || evento.unidade}
          </p>
        </div>

        {/* Estimativa de convidados */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="w-4 h-4 text-orange-500" />
              Estimativa de convidados
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Informe um número estimado de convidados, respeitando o limite contratado.
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-sm">Adultos <span className="text-xs text-muted-foreground">(máx {limAdultos})</span></Label>
                <Input
                  type="number"
                  min={0}
                  max={limAdultos}
                  value={estAdultos}
                  onChange={(e) => {
                    const v = e.target.value === "" ? "" : Math.max(0, Math.min(limAdultos, Number(e.target.value)));
                    setEstAdultos(v);
                  }}
                  placeholder="0"
                />
              </div>
              <div>
                <Label className="text-sm">Crianças <span className="text-xs text-muted-foreground">(máx {limKids})</span></Label>
                <Input
                  type="number"
                  min={0}
                  max={limKids}
                  value={estCriancas}
                  onChange={(e) => {
                    const v = e.target.value === "" ? "" : Math.max(0, Math.min(limKids, Number(e.target.value)));
                    setEstCriancas(v);
                  }}
                  placeholder="0"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Meias */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Footprints className="w-4 h-4 text-orange-500" />
              Meias antiderrapantes
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {meiasJaPreenchido ? (
              <div className="text-sm space-y-1">
                <p><span className="text-muted-foreground">Opção:</span> <strong>{meiasLabel[evento.meias!] || evento.meias}</strong></p>
                {evento.meias === "lembrancinha" && (
                  <>
                    <p><span className="text-muted-foreground">Quantidade:</span> <strong>{evento.meias_quantidade ?? 0}</strong></p>
                    <p><span className="text-muted-foreground">Pode dar para adultos:</span> <strong>{evento.meias_adultos ? "Sim" : "Não"}</strong></p>
                  </>
                )}
              </div>
            ) : (
              <>
                <RadioGroup value={meiasOpcao} onValueChange={setMeiasOpcao} className="grid grid-cols-2 gap-2">
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="lembrancinha" id="m-lembrancinha" />
                    <Label htmlFor="m-lembrancinha" className="font-normal text-sm">Lembrancinha</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="trazer" id="m-trazer" />
                    <Label htmlFor="m-trazer" className="font-normal text-sm">Irão trazer</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="vender" id="m-vender" />
                    <Label htmlFor="m-vender" className="font-normal text-sm">Vender</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="mae-pagar" id="m-mae" />
                    <Label htmlFor="m-mae" className="font-normal text-sm">Mãe vai pagar depois</Label>
                  </div>
                </RadioGroup>
                {meiasOpcao === "lembrancinha" && (
                  <div className="space-y-2 pt-2">
                    <div>
                      <Label className="text-sm">Quantidade</Label>
                      <Input type="number" min={0} value={meiasQuantidade || ""} onChange={(e) => setMeiasQuantidade(Math.max(0, Number(e.target.value)))} />
                    </div>
                    <div className="flex items-center gap-2">
                      <Checkbox id="m-adultos" checked={meiasAdultos} onCheckedChange={(v) => setMeiasAdultos(!!v)} />
                      <Label htmlFor="m-adultos" className="font-normal text-sm">Pode dar para adultos</Label>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Bebidas alcoólicas (não aplicável para Escolar) */}
        {!isEscolar && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Beer className="w-4 h-4 text-orange-500" />
              Bebidas alcoólicas
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(() => {
              const toggle = (val: string) => {
                if (val === "sem") {
                  setBebidasSelecionadas(["sem"]);
                  return;
                }
                setBebidasSelecionadas((prev) => {
                  const semSem = prev.filter((v) => v !== "sem");
                  return semSem.includes(val) ? semSem.filter((v) => v !== val) : [...semSem, val];
                });
              };
              const opts = [
                { v: "sem", l: "Sem bebida alcoólica" },
                { v: "chopp", l: "Chopp" },
                { v: "cerveja", l: "Cerveja" },
                { v: "outros", l: "Outros" },
              ];
              return (
                <div className="grid grid-cols-1 gap-2">
                  {opts.map((o) => (
                    <div key={o.v} className="flex items-center gap-2">
                      <Checkbox
                        id={`b-${o.v}`}
                        checked={bebidasSelecionadas.includes(o.v)}
                        onCheckedChange={() => toggle(o.v)}
                      />
                      <Label htmlFor={`b-${o.v}`} className="font-normal text-sm cursor-pointer">{o.l}</Label>
                    </div>
                  ))}
                </div>
              );
            })()}
            {bebidasSelecionadas.includes("outros") && (
              <div>
                <Label className="text-sm">Descrição</Label>
                <Input placeholder="Ex: Gin, Whisky, etc." value={bebidasDescricao} onChange={(e) => setBebidasDescricao(e.target.value)} />
              </div>
            )}

            {/* Tulipas e Garçom (vinculados a bebida alcoólica) */}
            {(() => {
              const temAlcool = bebidasSelecionadas.length > 0 && !bebidasSelecionadas.includes("sem");
              if (!temAlcool) return null;

              // Tulipas
              const tulipasContratado = adicionaisExistentes.find(
                (a) => normalizeAdicionalName(a.descricao) === normalizeAdicionalName(TULIPAS_ITEM.descricao)
              );
              const tulipasIdx = adicionaisNovos.findIndex(
                (a) => normalizeAdicionalName(a.descricao) === normalizeAdicionalName(TULIPAS_ITEM.descricao)
              );
              const tulipasSelecionado = tulipasIdx >= 0;
              const tulipasDisabled = !!tulipasContratado;

              // Garçom já contratados (read-only)
              const garcomExistentes = adicionaisExistentes.filter(
                (a) => normalizeAdicionalName(a.descricao) === normalizeAdicionalName(GARCOM_ITEM.descricao)
              );

              return (
                <div className="pt-3 mt-3 border-t space-y-3">
                  {/* Tulipas */}
                  <div
                    className={`flex items-center justify-between gap-3 p-3 rounded-lg border ${
                      tulipasContratado ? "bg-muted/50" : tulipasSelecionado ? "border-orange-400 bg-orange-50" : ""
                    }`}
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <Checkbox
                        id="add-tulipas"
                        checked={tulipasSelecionado || !!tulipasContratado}
                        disabled={tulipasDisabled}
                        onCheckedChange={(v) => {
                          if (v) {
                            setAdicionaisNovos([
                              ...adicionaisNovos,
                              { descricao: TULIPAS_ITEM.descricao, valor: TULIPAS_ITEM.valor },
                            ]);
                          } else if (tulipasIdx >= 0) {
                            setAdicionaisNovos(adicionaisNovos.filter((_, j) => j !== tulipasIdx));
                          }
                        }}
                      />
                      <Label htmlFor="add-tulipas" className={`font-medium text-sm cursor-pointer ${tulipasDisabled ? "opacity-70" : ""}`}>
                        Tulipas (copos para chopp/cerveja)
                      </Label>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-sm font-semibold">{currencyDisplay(TULIPAS_ITEM.valor)}</span>
                      {tulipasContratado ? (
                        tulipasContratado.pago ? (
                          <span className="text-[10px] font-semibold text-green-700 bg-green-100 px-2 py-0.5 rounded-full">✓ Pagamento confirmado</span>
                        ) : (
                          <span className="text-[10px] font-semibold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">Pendente confirmação de pagamento</span>
                        )
                      ) : tulipasSelecionado ? (
                        <span className="text-[10px] font-semibold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">Pendente confirmação de pagamento</span>
                      ) : null}
                    </div>
                  </div>

                  {/* Garçom */}
                  <div
                    className={`flex items-center justify-between gap-3 p-3 rounded-lg border ${
                      garcomQtd > 0 ? "border-orange-400 bg-orange-50" : ""
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <Label className="font-medium text-sm">Garçom</Label>
                      <p className="text-xs text-muted-foreground">Selecione a quantidade desejada (até 3).</p>
                      {garcomExistentes.length > 0 && (
                        <p className="text-[11px] text-muted-foreground mt-1">
                          Já contratado(s): <strong>{garcomExistentes.length}</strong>
                        </p>
                      )}
                      <div className="flex items-center gap-2 mt-2">
                        {[0, 1, 2, 3].map((n) => (
                          <Button
                            key={n}
                            type="button"
                            size="sm"
                            variant={garcomQtd === n ? "default" : "outline"}
                            className={garcomQtd === n ? "bg-orange-500 hover:bg-orange-600 text-white" : ""}
                            onClick={() => setGarcomQtd(n)}
                          >
                            {n}
                          </Button>
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-sm font-semibold">
                        {currencyDisplay(GARCOM_ITEM.valor * Math.max(garcomQtd, 1))}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {currencyDisplay(GARCOM_ITEM.valor)} /un
                      </span>
                      {garcomQtd > 0 && (
                        <span className="text-[10px] font-semibold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                          Pendente confirmação de pagamento
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}
          </CardContent>
        </Card>
        )}

        {/* Adicionais */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Package className="w-4 h-4 text-orange-500" />
              Adicionais
            </CardTitle>
            <p className="text-xs text-muted-foreground">Selecione os itens extras que deseja contratar.</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              {ADICIONAIS_PREDEFINIDOS.map((item) => {
                const jaContratado = adicionaisExistentes.find(
                  (a) => normalizeAdicionalName(a.descricao) === normalizeAdicionalName(item.descricao)
                );
                const selecionadoIdx = adicionaisNovos.findIndex(
                  (a) => normalizeAdicionalName(a.descricao) === normalizeAdicionalName(item.descricao)
                );
                const selecionado = selecionadoIdx >= 0;
                const disabled = !!jaContratado;

                return (
                  <div
                    key={item.descricao}
                    className={`flex items-center justify-between gap-3 p-3 rounded-lg border ${
                      jaContratado ? "bg-muted/50" : selecionado ? "border-orange-400 bg-orange-50" : ""
                    }`}
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <Checkbox
                        id={`add-${item.descricao}`}
                        checked={selecionado || !!jaContratado}
                        disabled={disabled}
                        onCheckedChange={(v) => {
                          if (v) {
                            setAdicionaisNovos([
                              ...adicionaisNovos,
                              { descricao: item.descricao, valor: item.valor },
                            ]);
                          } else if (selecionadoIdx >= 0) {
                            setAdicionaisNovos(
                              adicionaisNovos.filter((_, j) => j !== selecionadoIdx)
                            );
                          }
                        }}
                      />
                      <Label
                        htmlFor={`add-${item.descricao}`}
                        className={`font-medium text-sm cursor-pointer ${disabled ? "opacity-70" : ""}`}
                      >
                        {item.descricao}
                      </Label>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-sm font-semibold">{currencyDisplay(item.valor)}</span>
                      {jaContratado ? (
                        jaContratado.pago ? (
                          <span className="text-[10px] font-semibold text-green-700 bg-green-100 px-2 py-0.5 rounded-full">
                            ✓ Pagamento confirmado
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                            Pendente confirmação de pagamento
                          </span>
                        )
                      ) : selecionado ? (
                        <span className="text-[10px] font-semibold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                          Pendente confirmação de pagamento
                        </span>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>

            {adicionaisExistentes.filter(
              (a) => !ADICIONAIS_PREDEFINIDOS.some(
                (p) => normalizeAdicionalName(p.descricao) === normalizeAdicionalName(a.descricao)
              )
              && normalizeAdicionalName(a.descricao) !== normalizeAdicionalName(TULIPAS_ITEM.descricao)
              && normalizeAdicionalName(a.descricao) !== normalizeAdicionalName(GARCOM_ITEM.descricao)
            ).length > 0 && (
              <div className="space-y-1 pt-2 border-t">
                <p className="text-xs text-muted-foreground mb-1">Outros itens contratados:</p>
                {adicionaisExistentes
                  .filter((a) => !ADICIONAIS_PREDEFINIDOS.some(
                    (p) => normalizeAdicionalName(p.descricao) === normalizeAdicionalName(a.descricao)
                  )
                  && normalizeAdicionalName(a.descricao) !== normalizeAdicionalName(TULIPAS_ITEM.descricao)
                  && normalizeAdicionalName(a.descricao) !== normalizeAdicionalName(GARCOM_ITEM.descricao))
                  .map((a, i) => (
                    <div key={i} className="flex justify-between items-center text-sm pb-1">
                      <span>{a.descricao}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">{currencyDisplay(Number(a.valor))}</span>
                        {a.pago ? (
                          <span className="text-[10px] font-semibold text-green-700 bg-green-100 px-2 py-0.5 rounded-full">✓ Pago</span>
                        ) : (
                          <span className="text-[10px] font-semibold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">Pendente</span>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Save */}
        <Button
          onClick={handleSave}
          disabled={saving}
          className="w-full bg-orange-500 hover:bg-orange-600 text-white h-12 text-base font-semibold rounded-xl"
        >
          {saving ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : saved ? <Check className="w-5 h-5 mr-2" /> : null}
          {saving ? "Salvando..." : saved ? "Salvo!" : "Salvar ✅"}
        </Button>

        <p className="text-center text-xs text-gray-400">
          Você pode voltar a este link para atualizar as informações a qualquer momento.
        </p>
      </div>
    </div>
  );
}
