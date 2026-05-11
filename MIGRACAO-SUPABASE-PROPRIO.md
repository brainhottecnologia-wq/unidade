# Migração para Supabase Próprio (Self-Hosted)

Este guia explica como migrar o projeto do **Lovable Cloud** para o **seu próprio Supabase** após exportá-lo para o GitHub.

---

## 1. Preparar o banco de dados

No seu Supabase (Dashboard → SQL Editor), rode o script SQL completo que foi fornecido em mensagem anterior (criação de enums, tabelas, RLS, triggers e função `handle_new_user`).

> **Importante**: o trigger em `auth.users` é essencial — sem ele, novos usuários não terão perfil criado.

---

## 2. Deploy das Edge Functions

Instale a CLI do Supabase e faça login:

```bash
npm install -g supabase
supabase login
supabase link --project-ref ccouwqahsvqjbkjpnqct
```

Faça deploy de todas as functions:

```bash
supabase functions deploy create-user
supabase functions deploy update-user
supabase functions deploy delete-user
supabase functions deploy checklist-pais
supabase functions deploy checklist-simples
```

As variáveis `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` são injetadas automaticamente pelo Supabase.

---

## 3. Trocar o cliente Supabase

Após exportar para o GitHub, edite `src/integrations/supabase/client.ts` para usar o cliente customizado:

```ts
// src/integrations/supabase/client.ts
export { supabase } from "./custom-client";
```

> O arquivo `src/integrations/supabase/custom-client.ts` já está pronto no projeto e lê as variáveis `VITE_CUSTOM_SUPABASE_URL` e `VITE_CUSTOM_SUPABASE_ANON_KEY`.

---

## 4. Configurar variáveis de ambiente

Crie um `.env.local` (ou `.env.production` na VPS) com:

```env
VITE_CUSTOM_SUPABASE_URL=https://ccouwqahsvqjbkjpnqct.supabase.co
VITE_CUSTOM_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNjb3V3cWFoc3ZxamJranBucWN0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI5MDcxNzEsImV4cCI6MjA4ODQ4MzE3MX0.W3hFmeoUiNp_nPZe7tqBty0_lXRt5OKOyqpBQEAYD70
```

### No Docker (`docker-compose.yml`)

Adicione no bloco `environment` do serviço da app:

```yaml
environment:
  - VITE_CUSTOM_SUPABASE_URL=https://ccouwqahsvqjbkjpnqct.supabase.co
  - VITE_CUSTOM_SUPABASE_ANON_KEY=eyJhbGciOi...
```

> ⚠️ Variáveis `VITE_*` são embarcadas no build. Reconstrua a imagem após alterá-las: `docker compose up -d --build`.

---

## 5. Criar o primeiro usuário Master

Após rodar o script SQL, crie um usuário pelo Authentication → Users do Supabase, então promova-o:

```sql
UPDATE public.profiles 
SET nivel_acesso = 'master' 
WHERE email = 'seu@email.com';
```

---

## 6. Configurações de Auth

No Supabase Dashboard → Authentication → URL Configuration:

- **Site URL**: `https://unidade.seudominio.com`
- **Redirect URLs**: adicione o mesmo domínio

E em → Providers → Email: desative "Confirm email" se quiser auto-confirmação (opcional).

---

## Pronto! 🎉

A aplicação rodará 100% no seu Supabase próprio, e você pode hospedar tudo na sua VPS via Docker + Traefik.
