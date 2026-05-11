
DROP POLICY "Authenticated users can update form_links" ON public.form_links;
CREATE POLICY "Masters can update form_links"
  ON public.form_links FOR UPDATE TO authenticated
  USING (auth.uid() = created_by OR get_nivel_acesso(auth.uid()) = 'master'::nivel_acesso);
