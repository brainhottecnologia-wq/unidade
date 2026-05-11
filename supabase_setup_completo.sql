-- ============================================================
-- SETUP COMPLETO DO BANCO DE DADOS - Unidade Festa Planner
-- Execute este script no SQL Editor do seu novo projeto Supabase
-- ============================================================


-- ============================================================
-- 1. EXTENSÕES
-- ============================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;


-- ============================================================
-- 2. ENUMS
-- ============================================================

CREATE TYPE public.nivel_acesso AS ENUM ('master', 'colaborador');

CREATE TYPE public.evento_status AS ENUM ('confirmado', 'cancelado', 'pendente');

CREATE TYPE public.evento_modalidade AS ENUM (
  'escolar',
  'escolar_premium',
  'escolar_promo',
  'exclusiva',
  'semi_exclusiva'
);

CREATE TYPE public.evento_unidade AS ENUM ('unidade1', 'unidade2', 'unidade3');

CREATE TYPE public.meias_opcao AS ENUM ('lembrancinha', 'trazer', 'vender', 'mae-pagar');

CREATE TYPE public.bebidas_opcao AS ENUM ('sem', 'garcom', 'chopp', 'cerveja', 'outros');


-- ============================================================
-- 3. FUNÇÃO update_updated_at_column
-- (sem dependência de tabelas, pode ser criada cedo)
-- ============================================================

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;


-- ============================================================
-- 4. TABELA: profiles  (sem políticas ainda)
-- A tabela precisa existir antes de get_nivel_acesso
-- ============================================================

CREATE TABLE public.profiles (
  id           UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id      UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  nome         TEXT NOT NULL,
  nivel_acesso nivel_acesso NOT NULL DEFAULT 'colaborador',
  unidade      TEXT,
  avatar_url   TEXT,
  email        TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();


-- ============================================================
-- 5. FUNÇÃO get_nivel_acesso
-- (agora pode referenciar profiles, pois a tabela já existe)
-- ============================================================

CREATE OR REPLACE FUNCTION public.get_nivel_acesso(_user_id UUID)
RETURNS nivel_acesso
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT nivel_acesso FROM public.profiles WHERE user_id = _user_id
$$;


-- ============================================================
-- 6. POLÍTICAS RLS de profiles
-- (dependem de get_nivel_acesso, criadas após a função)
-- ============================================================

CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Masters can view all profiles"
  ON public.profiles FOR SELECT TO authenticated
  USING (public.get_nivel_acesso(auth.uid()) = 'master');

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Masters can update any profile"
  ON public.profiles FOR UPDATE TO authenticated
  USING (public.get_nivel_acesso(auth.uid()) = 'master');

CREATE POLICY "Masters can insert profiles"
  ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (public.get_nivel_acesso(auth.uid()) = 'master');

CREATE POLICY "Service role can insert profiles"
  ON public.profiles FOR INSERT TO service_role
  WITH CHECK (true);


-- ============================================================
-- 7. TRIGGER: cria perfil automaticamente ao cadastrar usuário
-- ============================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, nome, email, nivel_acesso)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nome', split_part(NEW.email, '@', 1)),
    NEW.email,
    'colaborador'
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'Error in handle_new_user: %', SQLERRM;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();


-- ============================================================
-- 8. TABELA: eventos
-- ============================================================

CREATE TABLE public.eventos (
  id                        UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id                   UUID NOT NULL,

  -- Aniversariante
  crianca_nome              TEXT NOT NULL,
  crianca_idade             INTEGER NOT NULL,

  -- Contratante
  responsavel_nome          TEXT NOT NULL,
  responsavel_telefone      TEXT,

  -- Detalhes do evento
  unidade                   evento_unidade NOT NULL,
  ambiente                  TEXT,
  modalidade                evento_modalidade,
  data_evento               DATE NOT NULL,
  horario_inicio            TIME NOT NULL,
  horario_fim               TIME NOT NULL,

  -- Tema e decoração
  tema_da_casa              BOOLEAN NOT NULL DEFAULT true,
  tema                      TEXT,
  mesa_cor                  TEXT,
  bandejas                  TEXT[] DEFAULT '{}',
  painel                    TEXT,
  maquete                   TEXT,

  -- Convidados
  num_convidados            INTEGER NOT NULL DEFAULT 0,
  adultos                   INTEGER NOT NULL DEFAULT 0,
  kids                      INTEGER NOT NULL DEFAULT 0,
  excedentes                INTEGER NOT NULL DEFAULT 0,
  valor_excedentes          NUMERIC(10,2) NOT NULL DEFAULT 0,

  -- Meias (mantido para compatibilidade com dados antigos)
  meias                     meias_opcao,
  meias_quantidade          INTEGER,
  meias_adultos             BOOLEAN DEFAULT false,

  -- Bebidas
  bebidas                   bebidas_opcao,
  bebidas_descricao         TEXT,
  bebidas_extras            TEXT[] NOT NULL DEFAULT '{}',

  -- Decorador externo
  tem_decorador             BOOLEAN NOT NULL DEFAULT false,
  decorador_nome            TEXT,
  decorador_telefone        TEXT,
  decorador_montagem        TIME,
  decorador_desmontagem     TIME,
  decorador_observacoes     TEXT,

  -- Fornecedor de chopp
  tem_chopp                 BOOLEAN NOT NULL DEFAULT false,
  chopp_fornecedor_nome     TEXT,
  chopp_fornecedor_telefone TEXT,
  chopp_montagem            TIME,
  chopp_desmontagem         TIME,

  -- Garçons extras
  garcons_extras            INTEGER NOT NULL DEFAULT 0,

  -- Financeiro
  valor_contrato            NUMERIC(10,2) NOT NULL DEFAULT 0,
  desconto                  NUMERIC(5,2) NOT NULL DEFAULT 0,
  valor_final               NUMERIC(10,2) NOT NULL DEFAULT 0,

  -- Status e observações
  observacoes               TEXT,
  status                    evento_status NOT NULL DEFAULT 'pendente',

  -- Timestamps
  created_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at                TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.eventos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view eventos"
  ON public.eventos FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert eventos"
  ON public.eventos FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own or masters can update any evento"
  ON public.eventos FOR UPDATE TO authenticated
  USING (auth.uid() = user_id OR public.get_nivel_acesso(auth.uid()) = 'master');

CREATE POLICY "Masters can delete eventos"
  ON public.eventos FOR DELETE TO authenticated
  USING (public.get_nivel_acesso(auth.uid()) = 'master');

CREATE TRIGGER update_eventos_updated_at
  BEFORE UPDATE ON public.eventos
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER PUBLICATION supabase_realtime ADD TABLE public.eventos;


-- ============================================================
-- 9. TABELA: evento_adicionais
-- ============================================================

CREATE TABLE public.evento_adicionais (
  id          UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  evento_id   UUID NOT NULL REFERENCES public.eventos(id) ON DELETE CASCADE,
  descricao   TEXT NOT NULL,
  valor       NUMERIC(10,2) NOT NULL DEFAULT 0,
  pago        BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.evento_adicionais ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view adicionais"
  ON public.evento_adicionais FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert adicionais"
  ON public.evento_adicionais FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.eventos WHERE id = evento_id));

CREATE POLICY "Users can update adicionais of own eventos or masters"
  ON public.evento_adicionais FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.eventos
    WHERE id = evento_id
    AND (user_id = auth.uid() OR public.get_nivel_acesso(auth.uid()) = 'master')
  ));

CREATE POLICY "Users can delete adicionais of own eventos or masters"
  ON public.evento_adicionais FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.eventos
    WHERE id = evento_id
    AND (user_id = auth.uid() OR public.get_nivel_acesso(auth.uid()) = 'master')
  ));


-- ============================================================
-- 10. TABELA: form_links
-- ============================================================

CREATE TABLE public.form_links (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token       TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  unidade     TEXT NOT NULL,
  created_by  UUID NOT NULL,
  active      BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.form_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view form_links"
  ON public.form_links FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert form_links"
  ON public.form_links FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Masters can update form_links"
  ON public.form_links FOR UPDATE TO authenticated
  USING (auth.uid() = created_by OR public.get_nivel_acesso(auth.uid()) = 'master');

CREATE POLICY "Public can read active form_links"
  ON public.form_links FOR SELECT TO anon
  USING (active = true);


-- ============================================================
-- 11. TABELA: evento_checklist_pais
-- ============================================================

CREATE TABLE public.evento_checklist_pais (
  id                      UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  evento_id               UUID NOT NULL UNIQUE REFERENCES public.eventos(id) ON DELETE CASCADE,
  token                   TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),

  convidados_adultos      TEXT[] DEFAULT '{}',
  convidados_criancas     TEXT[] DEFAULT '{}',

  profissional_contratado BOOLEAN DEFAULT false,
  profissional_nome       TEXT,
  profissional_telefone   TEXT,

  itens_entrega           TEXT,
  itens_entrega_data      DATE,

  cores_forminhas         TEXT[] DEFAULT '{}',
  preferencia_meias       TEXT CHECK (preferencia_meias IN ('opcao_a', 'opcao_b')),

  estimativa_adultos      INTEGER,
  estimativa_criancas     INTEGER,

  observacoes             TEXT,

  created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.evento_checklist_pais ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view checklists"
  ON public.evento_checklist_pais FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert checklists"
  ON public.evento_checklist_pais FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.eventos WHERE eventos.id = evento_checklist_pais.evento_id
  ));

CREATE POLICY "Authenticated users can update checklists"
  ON public.evento_checklist_pais FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.eventos WHERE eventos.id = evento_checklist_pais.evento_id
  ));

CREATE TRIGGER update_evento_checklist_pais_updated_at
  BEFORE UPDATE ON public.evento_checklist_pais
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();


-- ============================================================
-- 12. TABELA: evento_checklist_simples
-- ============================================================

CREATE TABLE public.evento_checklist_simples (
  id                  UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  evento_id           UUID NOT NULL UNIQUE REFERENCES public.eventos(id) ON DELETE CASCADE,
  token               TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),

  criancas_nomes      TEXT[] DEFAULT '{}',
  adultos_nomes       TEXT[] DEFAULT '{}',
  ate_3_anos_nomes    TEXT[] DEFAULT '{}',
  quem_tras           TEXT[] DEFAULT '{}',
  quem_busca          TEXT[] DEFAULT '{}',

  estimativa_adultos  INTEGER,
  estimativa_criancas INTEGER,

  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.evento_checklist_simples ENABLE ROW LEVEL SECURITY;

CREATE UNIQUE INDEX idx_checklist_simples_evento
  ON public.evento_checklist_simples(evento_id);

CREATE POLICY "Authenticated users can view checklist simples"
  ON public.evento_checklist_simples FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert checklist simples"
  ON public.evento_checklist_simples FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.eventos WHERE eventos.id = evento_checklist_simples.evento_id
  ));

CREATE POLICY "Authenticated users can update checklist simples"
  ON public.evento_checklist_simples FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.eventos WHERE eventos.id = evento_checklist_simples.evento_id
  ));

CREATE TRIGGER update_checklist_simples_updated_at
  BEFORE UPDATE ON public.evento_checklist_simples
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();


-- ============================================================
-- APÓS EXECUTAR: como criar o primeiro usuário master
-- ============================================================
--
-- 1. Vá em Authentication > Users > Add user e crie o usuário.
-- 2. Execute o comando abaixo trocando pelo e-mail correto:
--
--   UPDATE public.profiles
--   SET nivel_acesso = 'master'
--   WHERE email = 'seu-email@exemplo.com';
--
-- ============================================================
