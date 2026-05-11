
ALTER TABLE public.evento_checklist_simples
  DROP COLUMN IF EXISTS crianca_nome,
  DROP COLUMN IF EXISTS quem_tras,
  DROP COLUMN IF EXISTS quem_busca;

ALTER TABLE public.evento_checklist_simples
  ADD COLUMN criancas_nomes TEXT[] DEFAULT '{}'::text[],
  ADD COLUMN quem_tras TEXT[] DEFAULT '{}'::text[],
  ADD COLUMN quem_busca TEXT[] DEFAULT '{}'::text[];
