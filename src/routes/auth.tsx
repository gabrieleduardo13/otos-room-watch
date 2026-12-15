import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";

function destinoSeguro(destino?: string) {
  if (!destino || !destino.startsWith("/") || destino.startsWith("//")) return "/";
  return destino;
}

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } =>
    typeof search["redirect"] === "string" ? { redirect: search["redirect"] } : {},
  head: () => ({
    meta: [
      { title: "Acesso da equipe de TI — Consultórios OTOS" },
      {
        name: "description",
        content: "Entrada segura da equipe de TI no sistema interno de gestão dos consultórios OTOS.",
      },
      { property: "og:title", content: "Acesso da equipe de TI — Consultórios OTOS" },
      {
        property: "og:description",
        content: "Acesso restrito à equipe de TI da clínica OTOS.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const field =
  "mt-2 w-full rounded-md border border-line bg-canvas px-3 py-2.5 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand/40";
const label = "block font-mono text-[10px] uppercase tracking-[0.15em] text-muted";

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const destino = destinoSeguro(search.redirect);
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    let ativo = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (ativo && data.user) void navigate({ href: destino, replace: true });
    });
    return () => {
      ativo = false;
    };
  }, [destino, navigate]);

  async function entrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro("");
    setCarregando(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: senha,
    });
    if (error) {
      setErro("Não foi possível entrar. Confira o e-mail e a senha.");
      setCarregando(false);
      return;
    }
    queryClient.clear();
    await navigate({ href: destino, replace: true });
  }

  return (
    <main className="grid min-h-screen place-items-center bg-canvas px-5 py-10 font-sans text-ink">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-md bg-brand font-mono text-base font-semibold text-panel">
            O
          </span>
          <div>
            <p className="text-sm font-semibold tracking-tight">OTOS</p>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">Gestão de TI</p>
          </div>
        </div>

        <section className="mt-8 rounded-lg bg-panel p-6 ring-1 ring-black/5">
          <h1 className="text-2xl font-semibold tracking-tight">Acesso da equipe</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Entre com a conta de e-mail criada pelo administrador do sistema.
          </p>

          <form className="mt-6 space-y-4" onSubmit={entrar}>
            <label className={label}>
              E-mail
              <input
                className={field}
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                autoFocus
              />
            </label>
            <label className={label}>
              Senha
              <input
                className={field}
                type="password"
                autoComplete="current-password"
                value={senha}
                onChange={(event) => setSenha(event.target.value)}
                required
              />
            </label>
            {erro && (
              <p role="alert" className="rounded-md bg-prob/10 px-3 py-2 text-sm text-prob">
                {erro}
              </p>
            )}
            <button
              type="submit"
              disabled={carregando}
              className="min-h-11 w-full rounded-md bg-brand px-4 py-2.5 text-sm font-medium text-panel disabled:opacity-60"
            >
              {carregando ? "Entrando…" : "Entrar"}
            </button>
          </form>
        </section>
        <p className="mt-4 text-center text-xs leading-relaxed text-muted">
          Acesso restrito à equipe de TI. O cadastro de novas contas é feito pelo administrador.
        </p>
      </div>
    </main>
  );
}
