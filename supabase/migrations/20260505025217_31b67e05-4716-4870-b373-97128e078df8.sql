ALTER TABLE public.eventos 
  ADD COLUMN IF NOT EXISTS painel text,
  ADD COLUMN IF NOT EXISTS maquete text;