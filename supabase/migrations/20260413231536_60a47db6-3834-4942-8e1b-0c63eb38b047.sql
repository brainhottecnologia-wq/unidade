
-- Drop overly permissive anon policies
DROP POLICY "Public can read checklist by token" ON public.evento_checklist_pais;
DROP POLICY "Public can update checklist by token" ON public.evento_checklist_pais;
