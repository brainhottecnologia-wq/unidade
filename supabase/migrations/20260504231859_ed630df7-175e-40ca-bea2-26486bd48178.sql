ALTER TABLE public.eventos 
  DROP COLUMN IF EXISTS responsavel_cpf,
  DROP COLUMN IF EXISTS responsavel_email,
  DROP COLUMN IF EXISTS responsavel_endereco;