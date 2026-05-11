// Cliente Supabase customizado para uso em ambiente self-hosted (fora do Lovable Cloud).
// 
// Este arquivo permite trocar a conexão para SEU PRÓPRIO Supabase após exportar
// o projeto para o GitHub, sem depender dos arquivos auto-gerados pelo Lovable.
//
// Como usar:
// 1. Exporte o projeto para o GitHub
// 2. Crie um arquivo .env.local (ou configure as variáveis na sua VPS/Docker) com:
//    VITE_CUSTOM_SUPABASE_URL=https://SEU_PROJETO.supabase.co
//    VITE_CUSTOM_SUPABASE_ANON_KEY=sua_anon_key_aqui
// 3. Em src/integrations/supabase/client.ts, troque o export para reexportar este cliente:
//    export { supabase } from "./custom-client";
//
// Enquanto rodar dentro do Lovable, este arquivo NÃO é usado.

import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

const SUPABASE_URL =
  import.meta.env.VITE_CUSTOM_SUPABASE_URL ||
  import.meta.env.VITE_SUPABASE_URL;

const SUPABASE_ANON_KEY =
  import.meta.env.VITE_CUSTOM_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error(
    "Configure VITE_CUSTOM_SUPABASE_URL e VITE_CUSTOM_SUPABASE_ANON_KEY no .env"
  );
}

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: localStorage,
    persistSession: true,
    autoRefreshToken: true,
  },
});
