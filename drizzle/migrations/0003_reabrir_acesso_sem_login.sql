DROP POLICY IF EXISTS "Equipe de TI gerencia ar-condicionado" ON public.ac_schedule;
DROP POLICY IF EXISTS "Equipe de TI gerencia consultorios" ON public.consultorios;
DROP POLICY IF EXISTS "Equipe de TI gerencia estoque" ON public.estoque_itens;
DROP POLICY IF EXISTS "Equipe de TI gerencia movimentacoes" ON public.estoque_movimentacoes;
DROP POLICY IF EXISTS "Equipe de TI gerencia historico" ON public.historico;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ac_schedule TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.consultorios TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.estoque_itens TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.estoque_movimentacoes TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.historico TO anon, authenticated;

CREATE POLICY "Acesso aberto ao ar-condicionado" ON public.ac_schedule FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Acesso aberto aos consultorios" ON public.consultorios FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Acesso aberto ao estoque" ON public.estoque_itens FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Acesso aberto as movimentacoes" ON public.estoque_movimentacoes FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Acesso aberto ao historico" ON public.historico FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);