
CREATE TABLE public.form_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  unidade text NOT NULL,
  created_by uuid NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.form_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view form_links"
  ON public.form_links FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert form_links"
  ON public.form_links FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Authenticated users can update form_links"
  ON public.form_links FOR UPDATE TO authenticated
  USING (true);

CREATE POLICY "Public can read active form_links"
  ON public.form_links FOR SELECT TO anon
  USING (active = true);
