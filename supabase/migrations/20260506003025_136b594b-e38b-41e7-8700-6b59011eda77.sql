ALTER TABLE public.evento_checklist_pais 
  ADD COLUMN IF NOT EXISTS estimativa_adultos integer,
  ADD COLUMN IF NOT EXISTS estimativa_criancas integer;

ALTER TABLE public.evento_checklist_simples 
  ADD COLUMN IF NOT EXISTS estimativa_adultos integer,
  ADD COLUMN IF NOT EXISTS estimativa_criancas integer;