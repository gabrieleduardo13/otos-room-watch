CREATE TYPE public.app_role AS ENUM ('ti');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);

GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuarios leem as proprias funcoes"
ON public.user_roles
FOR SELECT
TO authenticated
USING (user_id = (select auth.uid()));

CREATE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  );
$$;

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE FUNCTION public.grant_ti_role_to_verified_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.email_confirmed_at IS NOT NULL THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'ti')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.grant_ti_role_to_verified_user() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER on_auth_user_created_grant_ti
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.grant_ti_role_to_verified_user();

CREATE TRIGGER on_auth_user_confirmed_grant_ti
AFTER UPDATE OF email_confirmed_at ON auth.users
FOR EACH ROW
WHEN (OLD.email_confirmed_at IS NULL AND NEW.email_confirmed_at IS NOT NULL)
EXECUTE FUNCTION public.grant_ti_role_to_verified_user();

INSERT INTO public.user_roles (user_id, role)
SELECT id, 'ti'::public.app_role
FROM auth.users
WHERE email_confirmed_at IS NOT NULL
ON CONFLICT (user_id, role) DO NOTHING;

DROP POLICY "Consultorios abertos para a equipe de TI" ON public.consultorios;
DROP POLICY "Historico aberto para a equipe de TI" ON public.historico;
DROP POLICY "Estoque aberto para a equipe de TI" ON public.estoque_itens;
DROP POLICY "Movimentacoes abertas para a equipe de TI" ON public.estoque_movimentacoes;
DROP POLICY "Ar-condicionado aberto para a equipe de TI" ON public.ac_schedule;

REVOKE ALL ON public.consultorios FROM PUBLIC, anon;
REVOKE ALL ON public.historico FROM PUBLIC, anon;
REVOKE ALL ON public.estoque_itens FROM PUBLIC, anon;
REVOKE ALL ON public.estoque_movimentacoes FROM PUBLIC, anon;
REVOKE ALL ON public.ac_schedule FROM PUBLIC, anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.consultorios TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.historico TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.estoque_itens TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.estoque_movimentacoes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ac_schedule TO authenticated;

GRANT ALL ON public.consultorios TO service_role;
GRANT ALL ON public.historico TO service_role;
GRANT ALL ON public.estoque_itens TO service_role;
GRANT ALL ON public.estoque_movimentacoes TO service_role;
GRANT ALL ON public.ac_schedule TO service_role;

CREATE POLICY "Equipe de TI gerencia consultorios"
ON public.consultorios
FOR ALL
TO authenticated
USING ((select public.has_role((select auth.uid()), 'ti')))
WITH CHECK ((select public.has_role((select auth.uid()), 'ti')));

CREATE POLICY "Equipe de TI gerencia historico"
ON public.historico
FOR ALL
TO authenticated
USING ((select public.has_role((select auth.uid()), 'ti')))
WITH CHECK ((select public.has_role((select auth.uid()), 'ti')));

CREATE POLICY "Equipe de TI gerencia estoque"
ON public.estoque_itens
FOR ALL
TO authenticated
USING ((select public.has_role((select auth.uid()), 'ti')))
WITH CHECK ((select public.has_role((select auth.uid()), 'ti')));

CREATE POLICY "Equipe de TI gerencia movimentacoes"
ON public.estoque_movimentacoes
FOR ALL
TO authenticated
USING ((select public.has_role((select auth.uid()), 'ti')))
WITH CHECK ((select public.has_role((select auth.uid()), 'ti')));

CREATE POLICY "Equipe de TI gerencia ar-condicionado"
ON public.ac_schedule
FOR ALL
TO authenticated
USING ((select public.has_role((select auth.uid()), 'ti')))
WITH CHECK ((select public.has_role((select auth.uid()), 'ti')));