import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "GET, PUT, POST, OPTIONS",
};

const SP_OFFSET_MS = 3 * 60 * 60 * 1000;
const ONE_HOUR_MS = 60 * 60 * 1000;
const EXPIRADO_MSG = "Este link de checklist não está mais disponível, pois o evento está próximo de começar. Caso precise atualizar alguma informação, por favor entre em contato diretamente com o responsável pelo seu atendimento.";

function isEventoEncerrado(evento: any): boolean {
  if (!evento?.data_evento || !evento?.horario_inicio) return false;
  const startTime = evento.horario_inicio.length === 5 ? evento.horario_inicio + ":00" : evento.horario_inicio;
  const eventStartUtcMs = Date.parse(`${evento.data_evento}T${startTime}Z`) + SP_OFFSET_MS;
  return Date.now() > (eventStartUtcMs - ONE_HOUR_MS);
}

const EVENT_SELECT = "id, crianca_nome, crianca_idade, data_evento, horario_inicio, horario_fim, num_convidados, adultos, kids, unidade, modalidade, responsavel_nome, meias, meias_quantidade, meias_adultos, bebidas, bebidas_descricao, bebidas_extras, tem_chopp";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const url = new URL(req.url);

    if (req.method === "GET") {
      const token = url.searchParams.get("token");
      if (!token) throw new Error("Token obrigatório");

      const { data: checklist, error } = await supabaseAdmin
        .from("evento_checklist_pais")
        .select(`*, eventos(${EVENT_SELECT})`)
        .eq("token", token)
        .single();

      if (error || !checklist) {
        console.error("GET checklist error:", error, "token:", token);
        throw new Error("Checklist não encontrado: " + (error?.message || "sem dados"));
      }
      if (isEventoEncerrado((checklist as any).eventos)) throw new Error(EXPIRADO_MSG);

      const eventoId = (checklist as any).eventos?.id;
      const { data: adicionais } = await supabaseAdmin
        .from("evento_adicionais")
        .select("descricao, valor, pago")
        .eq("evento_id", eventoId);

      return new Response(JSON.stringify({ checklist, adicionais: adicionais || [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (req.method === "PUT") {
      const { token, evento_updates, adicionais_novos, ...updateData } = await req.json();
      if (!token) throw new Error("Token obrigatório");

      const { data: existing } = await supabaseAdmin
        .from("evento_checklist_pais")
        .select(`id, eventos(${EVENT_SELECT})`)
        .eq("token", token)
        .single();

      if (!existing) throw new Error("Checklist não encontrado");
      const evt = (existing as any).eventos;
      if (isEventoEncerrado(evt)) throw new Error(EXPIRADO_MSG);

      // Atualiza checklist (estimativa + campos antigos opcionais)
      const checklistPatch: any = {};
      const camposChecklist = [
        "estimativa_adultos", "estimativa_criancas",
        "convidados_adultos", "convidados_criancas",
        "profissional_contratado", "profissional_nome", "profissional_telefone",
        "itens_entrega", "itens_entrega_data", "cores_forminhas", "observacoes",
      ];
      for (const k of camposChecklist) if (k in updateData) checklistPatch[k] = updateData[k];

      if (Object.keys(checklistPatch).length > 0) {
        const { error } = await supabaseAdmin
          .from("evento_checklist_pais")
          .update(checklistPatch)
          .eq("token", token);
        if (error) throw error;
      }

      // Atualiza evento (apenas campos que estavam vazios no evento original)
      if (evento_updates && evt?.id) {
        const evtPatch: any = {};
        if (evento_updates.meias) {
          evtPatch.meias = evento_updates.meias;
          evtPatch.meias_quantidade = evento_updates.meias === "lembrancinha" ? (evento_updates.meias_quantidade ?? null) : null;
          evtPatch.meias_adultos = evento_updates.meias === "lembrancinha" ? !!evento_updates.meias_adultos : false;
        }
        if (evento_updates.bebidas) {
          evtPatch.bebidas = evento_updates.bebidas;
          evtPatch.bebidas_descricao = evento_updates.bebidas === "outros" || (Array.isArray(evento_updates.bebidas_extras) && evento_updates.bebidas_extras.includes("outros")) ? (evento_updates.bebidas_descricao ?? null) : null;
          if (Array.isArray(evento_updates.bebidas_extras)) evtPatch.bebidas_extras = evento_updates.bebidas_extras;
        }
        if (Object.keys(evtPatch).length > 0) {
          await supabaseAdmin.from("eventos").update(evtPatch).eq("id", evt.id);
        }
      }

      // Adicionais novos (apenas insere os novos enviados)
      if (Array.isArray(adicionais_novos) && adicionais_novos.length > 0 && evt?.id) {
        const novos = adicionais_novos
          .filter((a: any) => a?.descricao?.trim())
          .map((a: any) => ({ evento_id: evt.id, descricao: a.descricao, valor: Number(a.valor) || 0 }));
        if (novos.length > 0) {
          await supabaseAdmin.from("evento_adicionais").insert(novos);
        }
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    throw new Error("Método não suportado");
  } catch (error) {
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
