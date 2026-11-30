"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { bancoVazio, seed } from "./seed";
import type { DB, Evento } from "./types";

// Protótipo: os dados vivem no navegador (localStorage), começando pelo catálogo de exemplo.
// Na versão com Supabase cada `update` vira insert/update na tabela correspondente
// (veja supabase/schema.sql) e `track` vira um insert na tabela `eventos`.

const KEY = "felipe-imports-db-v1";
const MAX_EVENTOS = 25_000;

type NovoEvento =
  | { t: "view"; p: string }
  | { t: "wa"; p?: string; origem: string }
  | { t: "busca"; q: string; n: number }
  | { t: "visita"; pg: string };

type Ctx = {
  db: DB | null;
  update: (fn: (draft: DB) => void) => void;
  track: (e: NovoEvento) => void;
  reset: (vazio?: boolean) => void;
};

const StoreCtx = createContext<Ctx | null>(null);

function sessao() {
  try {
    let s = sessionStorage.getItem("fi-sessao");
    if (!s) {
      s = "w" + Math.random().toString(36).slice(2, 10);
      sessionStorage.setItem("fi-sessao", s);
    }
    return s;
  } catch {
    return "anon";
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<DB | null>(null);

  useEffect(() => {
    let inicial: DB | null = null;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) inicial = JSON.parse(raw);
    } catch {}
    // corrige o @ de exemplo antigo para o Instagram oficial
    if (inicial?.config && (!inicial.config.instagram || inicial.config.instagram === "@felipeimports"))
      inicial.config.instagram = "@felipeimportsoficial";
    setDb(inicial ?? seed());
  }, []);

  useEffect(() => {
    if (!db) return;
    const id = setTimeout(() => {
      try {
        localStorage.setItem(KEY, JSON.stringify(db));
      } catch (err) {
        console.warn("Não deu para salvar no navegador (fotos grandes demais?)", err);
      }
    }, 150);
    return () => clearTimeout(id);
  }, [db]);

  // site e painel abertos em abas diferentes ficam sincronizados
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY && e.newValue) setDb(JSON.parse(e.newValue));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const update = useCallback((fn: (draft: DB) => void) => {
    setDb((cur) => {
      if (!cur) return cur;
      const draft = structuredClone(cur);
      fn(draft);
      return draft;
    });
  }, []);

  const track = useCallback((e: NovoEvento) => {
    const ev = { ...e, s: sessao(), em: new Date().toISOString() } as Evento;
    setDb((cur) => {
      if (!cur) return cur;
      const eventos = cur.eventos.length >= MAX_EVENTOS ? cur.eventos.slice(-MAX_EVENTOS + 1000) : cur.eventos.slice();
      eventos.push(ev);
      return { ...cur, eventos };
    });
  }, []);

  const reset = useCallback((vazio?: boolean) => setDb(vazio ? bancoVazio() : seed()), []);

  return <StoreCtx.Provider value={{ db, update, track, reset }}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreCtx);
  if (!ctx) throw new Error("useStore fora do StoreProvider");
  return ctx;
}

export const uid = (p = "") => p + Math.random().toString(36).slice(2, 9);
