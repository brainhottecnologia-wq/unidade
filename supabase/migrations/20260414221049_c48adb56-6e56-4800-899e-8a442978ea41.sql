
ALTER TYPE public.bebidas_opcao ADD VALUE IF NOT EXISTS 'outros';

ALTER TABLE public.eventos ADD COLUMN IF NOT EXISTS bebidas_descricao text;
