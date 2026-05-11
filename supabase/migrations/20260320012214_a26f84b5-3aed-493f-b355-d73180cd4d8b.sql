
-- Create enum for event status
CREATE TYPE public.evento_status AS ENUM ('confirmado', 'cancelado', 'pendente');

-- Create enum for event modality
CREATE TYPE public.evento_modalidade AS ENUM ('escolar', 'escolar_premium', 'escolar_promo', 'exclusiva', 'semi_exclusiva');

-- Create enum for unit
CREATE TYPE public.evento_unidade AS ENUM ('unidade1', 'unidade2', 'unidade3');

-- Create enum for meias option
CREATE TYPE public.meias_opcao AS ENUM ('lembrancinha', 'trazer', 'vender', 'mae-pagar');

-- Create enum for bebidas option
CREATE TYPE public.bebidas_opcao AS ENUM ('sem', 'garcom', 'chopp', 'cerveja');

-- Create main eventos table
CREATE TABLE public.eventos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  
  -- Child info
  crianca_nome TEXT NOT NULL,
  crianca_idade INTEGER NOT NULL,
  
  -- Responsible info
  responsavel_nome TEXT NOT NULL,
  responsavel_cpf TEXT,
  responsavel_telefone TEXT,
  responsavel_email TEXT,
  responsavel_endereco TEXT,
  
  -- Event details
  unidade evento_unidade NOT NULL,
  ambiente TEXT,
  modalidade evento_modalidade,
  data_evento DATE NOT NULL,
  horario_inicio TIME NOT NULL,
  horario_fim TIME NOT NULL,
  
  -- Theme & decoration
  tema_da_casa BOOLEAN NOT NULL DEFAULT true,
  tema TEXT,
  mesa_cor TEXT,
  bandejas TEXT[] DEFAULT '{}',
  
  -- Guests
  num_convidados INTEGER NOT NULL DEFAULT 0,
  adultos INTEGER NOT NULL DEFAULT 0,
  kids INTEGER NOT NULL DEFAULT 0,
  ate_3_anos INTEGER NOT NULL DEFAULT 0,
  excedentes INTEGER NOT NULL DEFAULT 0,
  valor_excedentes NUMERIC(10,2) NOT NULL DEFAULT 0,
  
  -- Socks
  meias meias_opcao,
  meias_quantidade INTEGER,
  meias_adultos BOOLEAN DEFAULT false,
  
  -- Drinks
  bebidas bebidas_opcao,
  
  -- Decorator
  tem_decorador BOOLEAN NOT NULL DEFAULT false,
  decorador_nome TEXT,
  decorador_telefone TEXT,
  decorador_montagem TIME,
  decorador_desmontagem TIME,
  
  -- Chopp supplier
  tem_chopp BOOLEAN NOT NULL DEFAULT false,
  chopp_fornecedor_nome TEXT,
  chopp_fornecedor_telefone TEXT,
  chopp_montagem TIME,
  chopp_desmontagem TIME,
  
  -- Financials
  valor_contrato NUMERIC(10,2) NOT NULL DEFAULT 0,
  desconto NUMERIC(5,2) NOT NULL DEFAULT 0,
  valor_final NUMERIC(10,2) NOT NULL DEFAULT 0,
  
  -- Notes
  observacoes TEXT,
  
  -- Status
  status evento_status NOT NULL DEFAULT 'confirmado',
  
  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create adicionais table
CREATE TABLE public.evento_adicionais (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  evento_id UUID NOT NULL REFERENCES public.eventos(id) ON DELETE CASCADE,
  descricao TEXT NOT NULL,
  valor NUMERIC(10,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.eventos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evento_adicionais ENABLE ROW LEVEL SECURITY;

-- Eventos policies: authenticated users can CRUD
CREATE POLICY "Authenticated users can view eventos"
  ON public.eventos FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert eventos"
  ON public.eventos FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Authenticated users can update eventos"
  ON public.eventos FOR UPDATE TO authenticated
  USING (true);

CREATE POLICY "Masters can delete eventos"
  ON public.eventos FOR DELETE TO authenticated
  USING (public.get_nivel_acesso(auth.uid()) = 'master');

-- Adicionais policies
CREATE POLICY "Authenticated users can view adicionais"
  ON public.evento_adicionais FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert adicionais"
  ON public.evento_adicionais FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.eventos WHERE id = evento_id));

CREATE POLICY "Authenticated users can update adicionais"
  ON public.evento_adicionais FOR UPDATE TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can delete adicionais"
  ON public.evento_adicionais FOR DELETE TO authenticated
  USING (true);

-- Trigger for updated_at
CREATE TRIGGER update_eventos_updated_at
  BEFORE UPDATE ON public.eventos
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Enable realtime for eventos
ALTER PUBLICATION supabase_realtime ADD TABLE public.eventos;
