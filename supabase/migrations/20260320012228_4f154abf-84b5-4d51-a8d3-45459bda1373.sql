
-- Fix: restrict UPDATE on eventos to owner or master
DROP POLICY "Authenticated users can update eventos" ON public.eventos;
CREATE POLICY "Users can update own or masters can update any evento"
  ON public.eventos FOR UPDATE TO authenticated
  USING (auth.uid() = user_id OR public.get_nivel_acesso(auth.uid()) = 'master');

-- Fix: restrict UPDATE on adicionais to evento owner or master
DROP POLICY "Authenticated users can update adicionais" ON public.evento_adicionais;
CREATE POLICY "Users can update adicionais of own eventos or masters"
  ON public.evento_adicionais FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.eventos 
    WHERE id = evento_id 
    AND (user_id = auth.uid() OR public.get_nivel_acesso(auth.uid()) = 'master')
  ));

-- Fix: restrict DELETE on adicionais
DROP POLICY "Authenticated users can delete adicionais" ON public.evento_adicionais;
CREATE POLICY "Users can delete adicionais of own eventos or masters"
  ON public.evento_adicionais FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.eventos 
    WHERE id = evento_id 
    AND (user_id = auth.uid() OR public.get_nivel_acesso(auth.uid()) = 'master')
  ));
