ALTER TABLE public.evento_checklist_simples
  ADD COLUMN IF NOT EXISTS adultos_nomes text[] DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS ate_3_anos_nomes text[] DEFAULT '{}'::text[];