import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { formatDateTime } from "@/lib/estoque";
import {
  ABAS_MURAL,
  CAMPOS_NOTA,
  melhoriasQuery,
  muralNotasQuery,
  type AbaMural,
  type CampoNota,
  type Melhoria,
  type MuralNota,
} from "@/lib/mural";

export const Route = createFileRoute("/mural")({
  validateSearch: (search: Record<string, unknown>): { aba?: string } => {
    const aba = search["aba"];
    return typeof aba === "string" && aba ? { aba } : {};
  },
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Mural Diário — TI e Manutenção | OTOS" },
      {
        name: "description",
        content: "Rotina do dia, passagem de turno e anotações da TI e da Manutenção, além das melhorias futuras da clínica OTOS.",
      },
      { property: "og:title", content: "Mural Diário — TI e Manutenção | OTOS" },
      {
        property: "og:description",
        content: "Pendências do dia, passagem de turno e ideias de melhorias para a clínica.",
      },
    ],
  }),
  loader: ({ context }) => {
    void context.queryClient.ensureQueryData(muralNotasQuery);
    void context.queryClient.ensureQueryData(melhoriasQuery);
  },
  component: Mural,
  errorComponent: ({ error }) => (
    <div role="alert" className="p-8 text-sm text-prob">
      Não foi possível carregar o mural: {error instanceof Error ? error.message : "Erro inesperado"}
    </div>
  ),
  notFoundComponent: () => <div className="p-8 text-sm text-muted">Nada por aqui.</div>,
});

const inputClass =
  "w-full rounded-md bg-canvas px-2.5 py-2 text-sm text-ink ring-1 ring-line placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand/40";
const labelClass = "block font-mono text-[10px] uppercase tracking-[0.15em] text-muted";

function UltimaAtualizacao({ iso }: { iso: string | null }) {
  return (
    <p className="font-mono text-[11px] text-muted">
      Última atualização: {iso ? formatDateTime(iso) : "—"}
    </p>
  );
}

function Mural() {
  const { aba: abaParam } = Route.useSearch();
  const aba: AbaMural = ABAS_MURAL.find((a) => a.slug === abaParam)?.slug ?? "ti";
  const { data: notas } = useSuspenseQuery(muralNotasQuery);

  return (
    <AppShell>
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted">Rotina da clínica</p>
        <h1 className="mt-1 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">Mural Diário</h1>
      </div>

      <div role="tablist" aria-label="Seções do mural" className="mt-6 flex gap-1 overflow-x-auto whitespace-nowrap rounded-lg bg-panel p-1 ring-1 ring-black/5">
        {ABAS_MURAL.map((a) => (
          <Link
            key={a.slug}
            to="/mural"
            search={a.slug === "ti" ? {} : { aba: a.slug }}
            role="tab"
            aria-selected={aba === a.slug}
            className={
              aba === a.slug
                ? "rounded-md bg-brand px-4 py-2 text-sm font-medium text-panel"
                : "rounded-md px-4 py-2 text-sm text-ink hover:bg-canvas"
            }
          >
            {a.label}
          </Link>
        ))}
      </div>

      <div className="mt-6">
        {aba === "melhorias" ? (
          <Melhorias />
        ) : (
          <NotasAba key={aba} aba={aba} nota={notas.find((n) => n.aba === aba) ?? null} />
        )}
      </div>
    </AppShell>
  );
}

type Rascunho = Record<CampoNota, string>;

function paraRascunho(nota: MuralNota | null): Rascunho {
  return { situacoes: nota?.situacoes ?? "", atento: nota?.atento ?? "", anotacoes: nota?.anotacoes ?? "" };
}

function igual(a: Rascunho, b: Rascunho) {
  return CAMPOS_NOTA.every((c) => a[c.key] === b[c.key]);
}

function NotasAba({ aba, nota }: { aba: AbaMural; nota: MuralNota | null }) {
  const queryClient = useQueryClient();
  const servidor = paraRascunho(nota);
  const [rascunho, setRascunho] = useState<Rascunho>(servidor);
  const base = useRef<Rascunho>(servidor);
  const [salvo, setSalvo] = useState(false);

  // Accept changes from other devices only while this screen has no unsaved edits.
  useEffect(() => {
    const novo = paraRascunho(nota);
    setRascunho((atual) => (igual(atual, base.current) ? novo : atual));
    base.current = novo;
  }, [nota?.situacoes, nota?.atento, nota?.anotacoes]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!salvo) return;
    const t = setTimeout(() => setSalvo(false), 3000);
    return () => clearTimeout(t);
  }, [salvo]);

  const alterado = !igual(rascunho, servidor);

  const salvar = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("mural_notas")
        .upsert({ aba, ...rascunho }, { onConflict: "aba" });
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      base.current = rascunho;
      await queryClient.invalidateQueries({ queryKey: ["mural-notas"] });
      setSalvo(true);
    },
  });

  return (
    <section aria-label={ABAS_MURAL.find((a) => a.slug === aba)?.label}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <UltimaAtualizacao iso={nota?.updated_at ?? null} />
        <div className="flex flex-wrap items-center gap-3">
          {salvar.isError && (
            <span role="alert" className="text-xs text-prob">Não foi possível salvar. Tente de novo.</span>
          )}
          {salvo && !alterado && (
            <span role="status" className="flex items-center gap-1 text-xs font-medium text-ok">
              <Check aria-hidden="true" className="size-3.5" /> Alterações salvas
            </span>
          )}
          {alterado && !salvar.isPending && <span className="text-xs text-attn">Alterações não salvas</span>}
          <button
            type="button"
            disabled={!alterado || salvar.isPending}
            onClick={() => salvar.mutate()}
            className="rounded-md bg-brand px-3 py-2 text-sm font-medium text-panel hover:opacity-90 disabled:opacity-50"
          >
            {salvar.isPending ? "Salvando…" : "Salvar alterações"}
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-3">
        {CAMPOS_NOTA.map((c) => {
          const id = `mural-${aba}-${c.key}`;
          return (
            <div key={c.key} className="flex flex-col rounded-lg bg-panel p-4 ring-1 ring-black/5">
              <label htmlFor={id} className="text-sm font-medium tracking-tight">{c.label}</label>
              <textarea
                id={id}
                value={rascunho[c.key]}
                onChange={(e) => {
                  const v = e.target.value;
                  setRascunho((r) => ({ ...r, [c.key]: v }));
                }}
                placeholder={c.placeholder}
                rows={10}
                className={`${inputClass} mt-3 min-h-48 grow resize-y leading-relaxed`}
              />
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Melhorias() {
  const { data: melhorias } = useSuspenseQuery(melhoriasQuery);
  const queryClient = useQueryClient();
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 3000);
    return () => clearTimeout(t);
  }, [aviso]);

  const invalidar = () => queryClient.invalidateQueries({ queryKey: ["mural-melhorias"] });

  const adicionar = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("mural_melhorias")
        .insert({ titulo: titulo.trim(), descricao: descricao.trim() });
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      setTitulo("");
      setDescricao("");
      await invalidar();
      setAviso("Melhoria adicionada");
    },
  });

  const ultima = melhorias.reduce<string | null>(
    (acc, m) => (!acc || m.updated_at > acc ? m.updated_at : acc),
    null,
  );
  const abertas = melhorias.filter((m) => !m.concluida);
  const concluidas = melhorias.filter((m) => m.concluida);

  return (
    <section aria-label="Melhorias Futuras">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <UltimaAtualizacao iso={ultima} />
        {aviso && (
          <span role="status" className="flex items-center gap-1 text-xs font-medium text-ok">
            <Check aria-hidden="true" className="size-3.5" /> {aviso}
          </span>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (titulo.trim()) adicionar.mutate();
        }}
        className="mt-4 rounded-lg bg-panel p-4 ring-1 ring-black/5"
      >
        <p className="text-sm font-medium tracking-tight">Nova ideia ou projeto</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] sm:items-end">
          <div>
            <label htmlFor="melhoria-titulo" className={labelClass}>Título</label>
            <input id="melhoria-titulo" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ex.: Trocar roteador do 1º andar" className={`${inputClass} mt-1`} />
          </div>
          <div>
            <label htmlFor="melhoria-descricao" className={labelClass}>Detalhes (opcional)</label>
            <input id="melhoria-descricao" value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Motivo, custo estimado, responsável…" className={`${inputClass} mt-1`} />
          </div>
          <button
            type="submit"
            disabled={!titulo.trim() || adicionar.isPending}
            className="flex items-center justify-center gap-1.5 rounded-md bg-brand px-3 py-2 text-sm font-medium text-panel hover:opacity-90 disabled:opacity-50"
          >
            <Plus aria-hidden="true" className="size-4" /> Adicionar
          </button>
        </div>
        {adicionar.isError && <p role="alert" className="mt-2 text-xs text-prob">Não foi possível adicionar. Tente de novo.</p>}
      </form>

      <ListaMelhorias titulo="Em aberto" itens={abertas} vazio="Nenhuma melhoria em aberto." onAviso={setAviso} />
      <ListaMelhorias titulo="Concluídas" itens={concluidas} vazio="Nenhuma melhoria concluída ainda." onAviso={setAviso} />
    </section>
  );
}

function ListaMelhorias({ titulo, itens, vazio, onAviso }: { titulo: string; itens: Melhoria[]; vazio: string; onAviso: (m: string) => void }) {
  return (
    <div className="mt-8">
      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
        {titulo} · {itens.length}
      </p>
      {itens.length === 0 ? (
        <p className="mt-3 rounded-lg bg-panel p-4 text-sm text-muted ring-1 ring-black/5">{vazio}</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {itens.map((m) => (
            <ItemMelhoria key={m.id} item={m} onAviso={onAviso} />
          ))}
        </ul>
      )}
    </div>
  );
}

function ItemMelhoria({ item, onAviso }: { item: Melhoria; onAviso: (m: string) => void }) {
  const queryClient = useQueryClient();
  const [editando, setEditando] = useState(false);
  const [titulo, setTitulo] = useState(item.titulo);
  const [descricao, setDescricao] = useState(item.descricao);
  const invalidar = () => queryClient.invalidateQueries({ queryKey: ["mural-melhorias"] });

  const atualizar = useMutation({
    mutationFn: async (dados: { titulo?: string; descricao?: string; concluida?: boolean }) => {
      const { error } = await supabase.from("mural_melhorias").update(dados).eq("id", item.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: async (_r, dados) => {
      await invalidar();
      if (dados.concluida !== undefined) onAviso(dados.concluida ? "Marcada como concluída" : "Reaberta");
      else {
        setEditando(false);
        onAviso("Alterações salvas");
      }
    },
  });

  const apagar = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("mural_melhorias").delete().eq("id", item.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      await invalidar();
      onAviso("Melhoria excluída");
    },
  });

  return (
    <li className="rounded-lg bg-panel p-4 ring-1 ring-black/5">
      {editando ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (titulo.trim()) atualizar.mutate({ titulo: titulo.trim(), descricao: descricao.trim() });
          }}
          className="space-y-2"
        >
          <label className={labelClass} htmlFor={`edit-t-${item.id}`}>Título</label>
          <input id={`edit-t-${item.id}`} value={titulo} onChange={(e) => setTitulo(e.target.value)} className={inputClass} />
          <label className={labelClass} htmlFor={`edit-d-${item.id}`}>Detalhes</label>
          <textarea id={`edit-d-${item.id}`} value={descricao} onChange={(e) => setDescricao(e.target.value)} rows={3} className={inputClass} />
          <div className="flex gap-2">
            <button type="submit" disabled={!titulo.trim() || atualizar.isPending} className="rounded-md bg-brand px-3 py-1.5 text-sm font-medium text-panel hover:opacity-90 disabled:opacity-50">
              {atualizar.isPending ? "Salvando…" : "Salvar alterações"}
            </button>
            <button
              type="button"
              onClick={() => {
                setTitulo(item.titulo);
                setDescricao(item.descricao);
                setEditando(false);
              }}
              className="rounded-md px-3 py-1.5 text-sm text-ink ring-1 ring-line hover:bg-canvas"
            >
              Cancelar
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3">
          <input
            type="checkbox"
            checked={item.concluida}
            disabled={atualizar.isPending}
            onChange={(e) => atualizar.mutate({ concluida: e.target.checked })}
            aria-label={`Marcar "${item.titulo}" como concluída`}
            className="mt-0.5 size-5 accent-[var(--brand)]"
          />
          <div className="min-w-0">
            <p className={`text-sm font-medium tracking-tight ${item.concluida ? "text-muted line-through" : "text-ink"}`}>{item.titulo}</p>
            {item.descricao && <p className="mt-1 whitespace-pre-wrap text-sm text-muted">{item.descricao}</p>}
            <p className="mt-2 font-mono text-[10px] text-muted">Atualizada em {formatDateTime(item.updated_at)}</p>
          </div>
          <div className="flex shrink-0 gap-1">
            <button
              type="button"
              onClick={() => {
                setTitulo(item.titulo);
                setDescricao(item.descricao);
                setEditando(true);
              }}
              aria-label={`Editar "${item.titulo}"`}
              className="rounded-md p-1.5 text-muted hover:bg-canvas hover:text-ink"
            >
              <Pencil aria-hidden="true" className="size-4" />
            </button>
            <button
              type="button"
              disabled={apagar.isPending}
              onClick={() => {
                if (window.confirm(`Excluir "${item.titulo}"?`)) apagar.mutate();
              }}
              aria-label={`Excluir "${item.titulo}"`}
              className="rounded-md p-1.5 text-muted hover:bg-canvas hover:text-prob"
            >
              <Trash2 aria-hidden="true" className="size-4" />
            </button>
          </div>
        </div>
      )}
      {(atualizar.isError || apagar.isError) && <p role="alert" className="mt-2 text-xs text-prob">Não foi possível salvar. Tente de novo.</p>}
    </li>
  );
}
