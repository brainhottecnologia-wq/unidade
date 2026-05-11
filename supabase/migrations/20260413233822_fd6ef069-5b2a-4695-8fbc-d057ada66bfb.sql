
CREATE TABLE public.evento_checklist_simples (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  evento_id UUID NOT NULL REFERENCES public.eventos(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE DEFAULT encode(extensions.gen_random_bytes(16), 'hex'),
  crianca_nome TEXT,
  quem_tras TEXT,
  quem_busca TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.evento_checklist_simples ENABLE ROW LEVEL SECURITY;

CREATE UNIQUE INDEX idx_checklist_simples_evento ON public.evento_checklist_simples(evento_id);

CREATE POLICY "Authenticated users can view checklist simples"
  ON public.evento_checklist_simples FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert checklist simples"
  ON public.evento_checklist_simples FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM eventos WHERE eventos.id = evento_checklist_simples.evento_id));

CREATE POLICY "Authenticated users can update checklist simples"
  ON public.evento_checklist_simples FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM eventos WHERE eventos.id = evento_checklist_simples.evento_id));

CREATE TRIGGER update_checklist_simples_updated_at
  BEFORE UPDATE ON public.evento_checklist_simples
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
