import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const ABAS_MURAL = [
  { slug: "ti", label: "TI" },
  { slug: "manutencao", label: "Manutenção" },
  { slug: "melhorias", label: "Melhorias Futuras" },
] as const;

export type AbaMural = (typeof ABAS_MURAL)[number]["slug"];

export const CAMPOS_NOTA = [
  { key: "situacoes", label: "Situações do Dia / Pendências Atuais", placeholder: "O que está acontecendo hoje e o que ainda está pendente…" },
  { key: "atento", label: "Ficar Atento / Passagem de Turno", placeholder: "Pontos de atenção para quem assume o próximo turno…" },
  { key: "anotacoes", label: "Anotações Gerais", placeholder: "Outras observações do dia…" },
] as const;

export type CampoNota = (typeof CAMPOS_NOTA)[number]["key"];

export type MuralNota = {
  id: string;
  aba: string;
  situacoes: string;
  atento: string;
  anotacoes: string;
  updated_at: string;
};

export type Melhoria = {
  id: string;
  titulo: string;
  descricao: string;
  concluida: boolean;
  created_at: string;
  updated_at: string;
};

export const muralNotasQuery = queryOptions({
  queryKey: ["mural-notas"],
  queryFn: async (): Promise<MuralNota[]> => {
    const { data, error } = await supabase
      .from("mural_notas")
      .select("id, aba, situacoes, atento, anotacoes, updated_at");
    if (error) throw new Error(error.message);
    return data ?? [];
  },
});

export const melhoriasQuery = queryOptions({
  queryKey: ["mural-melhorias"],
  queryFn: async (): Promise<Melhoria[]> => {
    const { data, error } = await supabase
      .from("mural_melhorias")
      .select("id, titulo, descricao, concluida, created_at, updated_at")
      .order("created_at", { ascending: false })
      .order("id")
      .limit(500);
    if (error) throw new Error(error.message);
    return data ?? [];
  },
});
