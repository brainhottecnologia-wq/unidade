#!/usr/bin/env bash
# =============================================================================
# Script para criar todas as Edge Functions do projeto unidade
# =============================================================================
# Como usar:
#   1. Salve este arquivo como setup-edge-functions.sh na raiz do seu projeto
#   2. Dê permissão: chmod +x setup-edge-functions.sh
#   3. Execute: ./setup-edge-functions.sh
#   4. Depois faça deploy:
#        supabase link --project-ref ccouwqahsvqjbkjpnqct
#        supabase functions deploy create-user --no-verify-jwt
#        supabase functions deploy update-user --no-verify-jwt
#        supabase functions deploy delete-user --no-verify-jwt
#        supabase functions deploy checklist-pais --no-verify-jwt
#        supabase functions deploy checklist-simples --no-verify-jwt
# =============================================================================

set -e

echo "📁 Criando estrutura de pastas..."
mkdir -p supabase/functions/create-user
mkdir -p supabase/functions/update-user
mkdir -p supabase/functions/delete-user
mkdir -p supabase/functions/checklist-pais
mkdir -p supabase/functions/checklist-simples

# -----------------------------------------------------------------------------
# create-user
# -----------------------------------------------------------------------------
echo "✏️  Gerando create-user/index.ts..."
cat > supabase/functions/create-user/index.ts << 'EOF'
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Não autenticado");
    const token = authHeader.replace("Bearer ", "");
    const { data: { user: caller } } = await supabaseAdmin.auth.getUser(token);
    if (!caller) throw new Error("Não autenticado");

    const { data: callerProfile } = await supabaseAdmin
      .from("profiles")
      .select("nivel_acesso")
      .eq("user_id", caller.id)
      .single();

    if (callerProfile?.nivel_acesso !== "master") {
      throw new Error("Sem permissão");
    }

    const { email, password, nome, nivel_acesso, unidade } = await req.json();

    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { nome },
    });

    if (error) throw error;

    if (data.user) {
      await supabaseAdmin
        .from("profiles")
        .update({ nivel_acesso, unidade, nome, email })
        .eq("user_id", data.user.id);
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("create-user error:", error);
    return new Response(
      JSON.stringify({ error: (error as Error).message }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
EOF

# -----------------------------------------------------------------------------
# update-user
# -----------------------------------------------------------------------------
echo "✏️  Gerando update-user/index.ts..."
cat > supabase/functions/update-user/index.ts << 'EOF'
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Não autenticado");
    const token = authHeader.replace("Bearer ", "");
    const { data: { user: caller } } = await supabaseAdmin.auth.getUser(token);
    if (!caller) throw new Error("Não autenticado");

    const { data: callerProfile } = await supabaseAdmin
      .from("profiles")
      .select("nivel_acesso")
      .eq("user_id", caller.id)
      .single();

    if (callerProfile?.nivel_acesso !== "master") {
      throw new Error("Sem permissão");
    }

    const { user_id, nome, nivel_acesso, unidade, password } = await req.json();

    if (password && password.length >= 6) {
      const { error: authError } = await supabaseAdmin.auth.admin.updateUserById(user_id, {
        password,
      });
      if (authError) throw authError;
    }

    const { error } = await supabaseAdmin
      .from("profiles")
      .update({ nome, nivel_acesso, unidade })
      .eq("user_id", user_id);

    if (error) throw error;

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("update-user error:", error);
    return new Response(
      JSON.stringify({ error: (error as Error).message }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
EOF

# -----------------------------------------------------------------------------
# delete-user
# -----------------------------------------------------------------------------
echo "✏️  Gerando delete-user/index.ts..."
cat > supabase/functions/delete-user/index.ts << 'EOF'
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Não autenticado");
    const token = authHeader.replace("Bearer ", "");
    const { data: { user: caller } } = await supabaseAdmin.auth.getUser(token);
    if (!caller) throw new Error("Não autenticado");

    const { data: callerProfile } = await supabaseAdmin
      .from("profiles")
      .select("nivel_acesso")
      .eq("user_id", caller.id)
      .single();

    if (callerProfile?.nivel_acesso !== "master") {
      throw new Error("Sem permissão");
    }

    const { user_id } = await req.json();

    const { error } = await supabaseAdmin.auth.admin.deleteUser(user_id);
    if (error) throw error;

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("delete-user error:", error);
    return new Response(
      JSON.stringify({ error: (error as Error).message }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
EOF

# -----------------------------------------------------------------------------
# checklist-pais
# -----------------------------------------------------------------------------
echo "✏️  Gerando checklist-pais/index.ts..."
cat > supabase/functions/checklist-pais/index.ts << 'EOF'
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "GET, PUT, POST, OPTIONS",
};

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
        .select("*, eventos(crianca_nome, crianca_idade, data_evento, horario_inicio, horario_fim, num_convidados, adultos, kids, ate_3_anos, unidade, responsavel_nome)")
        .eq("token", token)
        .single();

      if (error || !checklist) throw new Error("Checklist não encontrado");

      const evento = checklist.eventos;
      if (evento?.data_evento && evento?.horario_fim) {
        const endTime = evento.horario_fim === "00:00" || evento.horario_fim === "00:00:00" ? "24:00:00" : evento.horario_fim;
        const eventEnd = new Date(`${evento.data_evento}T${endTime.length === 5 ? endTime + ":00" : endTime}`);
        if (new Date() > eventEnd) {
          throw new Error("Este checklist não está mais disponível. O evento já foi encerrado.");
        }
      }
      return new Response(JSON.stringify({ checklist }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (req.method === "PUT") {
      const { token, ...updateData } = await req.json();
      if (!token) throw new Error("Token obrigatório");

      const { data: existing } = await supabaseAdmin
        .from("evento_checklist_pais")
        .select("id, eventos(data_evento, horario_fim)")
        .eq("token", token)
        .single();

      if (!existing) throw new Error("Checklist não encontrado");

      const evtData = (existing as any).eventos;
      if (evtData?.data_evento && evtData?.horario_fim) {
        const endTime = evtData.horario_fim === "00:00" || evtData.horario_fim === "00:00:00" ? "24:00:00" : evtData.horario_fim;
        const eventEnd = new Date(`${evtData.data_evento}T${endTime.length === 5 ? endTime + ":00" : endTime}`);
        if (new Date() > eventEnd) {
          throw new Error("Este checklist não está mais disponível. O evento já foi encerrado.");
        }
      }

      if (updateData.cores_forminhas && updateData.cores_forminhas.length > 3) {
        throw new Error("Máximo de 3 cores para forminhas");
      }

      if (updateData.preferencia_meias && !["opcao_a", "opcao_b"].includes(updateData.preferencia_meias)) {
        throw new Error("Opção de meias inválida");
      }

      const { error } = await supabaseAdmin
        .from("evento_checklist_pais")
        .update({
          convidados_adultos: updateData.convidados_adultos,
          convidados_criancas: updateData.convidados_criancas,
          convidados_ate3: updateData.convidados_ate3,
          profissional_contratado: updateData.profissional_contratado,
          profissional_nome: updateData.profissional_nome,
          profissional_telefone: updateData.profissional_telefone,
          itens_entrega: updateData.itens_entrega,
          itens_entrega_data: updateData.itens_entrega_data,
          cores_forminhas: updateData.cores_forminhas,
          preferencia_meias: updateData.preferencia_meias,
          observacoes: updateData.observacoes,
        })
        .eq("token", token);

      if (error) throw error;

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
EOF

# -----------------------------------------------------------------------------
# checklist-simples
# -----------------------------------------------------------------------------
echo "✏️  Gerando checklist-simples/index.ts..."
cat > supabase/functions/checklist-simples/index.ts << 'EOF'
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "GET, PUT, POST, OPTIONS",
};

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
        .from("evento_checklist_simples")
        .select("*, eventos(crianca_nome, crianca_idade, data_evento, horario_inicio, horario_fim, num_convidados, kids, ate_3_anos, unidade, responsavel_nome, modalidade)")
        .eq("token", token)
        .single();

      if (error || !checklist) throw new Error("Checklist não encontrado");

      const evento = checklist.eventos;
      if (evento?.data_evento && evento?.horario_fim) {
        const endTime = evento.horario_fim === "00:00" || evento.horario_fim === "00:00:00" ? "24:00:00" : evento.horario_fim;
        const eventEnd = new Date(`${evento.data_evento}T${endTime.length === 5 ? endTime + ":00" : endTime}`);
        if (new Date() > eventEnd) {
          throw new Error("Este checklist não está mais disponível. O evento já foi encerrado.");
        }
      }

      return new Response(JSON.stringify({ checklist }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (req.method === "PUT") {
      const { token, ...updateData } = await req.json();
      if (!token) throw new Error("Token obrigatório");

      const { data: existing } = await supabaseAdmin
        .from("evento_checklist_simples")
        .select("id, eventos(data_evento, horario_fim)")
        .eq("token", token)
        .single();

      if (!existing) throw new Error("Checklist não encontrado");

      const evtData = (existing as any).eventos;
      if (evtData?.data_evento && evtData?.horario_fim) {
        const endTime = evtData.horario_fim === "00:00" || evtData.horario_fim === "00:00:00" ? "24:00:00" : evtData.horario_fim;
        const eventEnd = new Date(`${evtData.data_evento}T${endTime.length === 5 ? endTime + ":00" : endTime}`);
        if (new Date() > eventEnd) {
          throw new Error("Este checklist não está mais disponível. O evento já foi encerrado.");
        }
      }

      const { error } = await supabaseAdmin
        .from("evento_checklist_simples")
        .update({
          criancas_nomes: updateData.criancas_nomes,
          quem_tras: updateData.quem_tras,
          quem_busca: updateData.quem_busca,
        })
        .eq("token", token);

      if (error) throw error;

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
EOF

echo ""
echo "✅ Todas as 5 edge functions foram criadas em supabase/functions/"
echo ""
echo "📦 Próximos passos para fazer deploy:"
echo ""
echo "  1. supabase login"
echo "  2. supabase link --project-ref ccouwqahsvqjbkjpnqct"
echo "  3. supabase secrets set SUPABASE_SERVICE_ROLE_KEY=SUA_SERVICE_ROLE_KEY_AQUI"
echo "  4. supabase functions deploy create-user --no-verify-jwt"
echo "     supabase functions deploy update-user --no-verify-jwt"
echo "     supabase functions deploy delete-user --no-verify-jwt"
echo "     supabase functions deploy checklist-pais --no-verify-jwt"
echo "     supabase functions deploy checklist-simples --no-verify-jwt"
echo ""
