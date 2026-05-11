
-- Create checklist table for parents
CREATE TABLE public.evento_checklist_pais (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  evento_id UUID NOT NULL REFERENCES public.eventos(id) ON DELETE CASCADE,
  token TEXT NOT NULL DEFAULT encode(extensions.gen_random_bytes(16), 'hex'::text) UNIQUE,
  convidados_adultos TEXT[] DEFAULT '{}',
  convidados_criancas TEXT[] DEFAULT '{}',
  convidados_ate3 TEXT[] DEFAULT '{}',
  profissional_contratado BOOLEAN DEFAULT false,
  profissional_nome TEXT,
  profissional_telefone TEXT,
  itens_entrega TEXT,
  itens_entrega_data DATE,
  cores_forminhas TEXT[] DEFAULT '{}',
  preferencia_meias TEXT CHECK (preferencia_meias IN ('opcao_a', 'opcao_b')),
  observacoes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(evento_id)
);

-- Enable RLS
ALTER TABLE public.evento_checklist_pais ENABLE ROW LEVEL SECURITY;

-- Anon can read by token
CREATE POLICY "Public can read checklist by token"
ON public.evento_checklist_pais
FOR SELECT
TO anon
USING (true);

-- Anon can update by token (they pass token in the where clause)
CREATE POLICY "Public can update checklist by token"
ON public.evento_checklist_pais
FOR UPDATE
TO anon
USING (true);

-- Authenticated users can view all checklists
CREATE POLICY "Authenticated users can view checklists"
ON public.evento_checklist_pais
FOR SELECT
TO authenticated
USING (true);

-- Authenticated users can insert checklists for their events
CREATE POLICY "Authenticated users can insert checklists"
ON public.evento_checklist_pais
FOR INSERT
TO authenticated
WITH CHECK (EXISTS (
  SELECT 1 FROM eventos WHERE eventos.id = evento_checklist_pais.evento_id
));

-- Authenticated users can update checklists
CREATE POLICY "Authenticated users can update checklists"
ON public.evento_checklist_pais
FOR UPDATE
TO authenticated
USING (EXISTS (
  SELECT 1 FROM eventos WHERE eventos.id = evento_checklist_pais.evento_id
));

-- Trigger for updated_at
CREATE TRIGGER update_evento_checklist_pais_updated_at
BEFORE UPDATE ON public.evento_checklist_pais
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
