CREATE TABLE public.mural_notas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  aba text NOT NULL UNIQUE,
  situacoes text NOT NULL DEFAULT '',
  atento text NOT NULL DEFAULT '',
  anotacoes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.mural_melhorias (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo text NOT NULL,
  descricao text NOT NULL DEFAULT '',
  concluida boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX mural_melhorias_created_idx ON public.mural_melhorias (created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.mural_notas TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mural_melhorias TO anon, authenticated;

ALTER TABLE public.mural_notas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mural_melhorias ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Acesso aberto ao mural" ON public.mural_notas FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Acesso aberto as melhorias" ON public.mural_melhorias FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE TRIGGER mural_notas_updated_at BEFORE UPDATE ON public.mural_notas
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER mural_melhorias_updated_at BEFORE UPDATE ON public.mural_melhorias
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.mural_notas (aba) VALUES ('ti'), ('manutencao');

ALTER PUBLICATION supabase_realtime ADD TABLE public.mural_notas;
ALTER PUBLICATION supabase_realtime ADD TABLE public.mural_melhorias;