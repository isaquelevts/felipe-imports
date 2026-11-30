"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Cabecalho, CardU, Depoimentos } from "@/components/uncover";
import { WaIcon } from "@/components/site";
import { useStore } from "@/lib/store";
import { buscar, diasDesde, eventosNoPeriodo, linkWhatsApp, rankingProdutos, visiveis } from "@/lib/logic";
import { CATEGORIAS, CONDICOES, nomeCategoria, type Categoria } from "@/lib/types";

const ORDENS = [
  { id: "relevancia", nome: "Destaques" },
  { id: "populares", nome: "Mais procurados" },
  { id: "menor", nome: "Menor preço" },
  { id: "maior", nome: "Maior preço" },
  { id: "novos", nome: "Chegaram agora" },
];
const ACESSORIOS: Categoria[] = ["carregadores", "capas", "outros"];
const FAIXAS = [0, 300, 1000, 3000, 6000];

export default function CatalogoPage() {
  return (
    <Suspense fallback={<div className="h-[60vh]" />}>
      <Catalogo />
    </Suspense>
  );
}

function Catalogo() {
  const { db, track } = useStore();
  const sp = useSearchParams();
  const router = useRouter();
  const [gaveta, setGaveta] = useState(false);
  const [campo, setCampo] = useState(sp.get("q") ?? "");
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => setCampo(sp.get("q") ?? ""), [sp]);
  useEffect(() => {
    if (sp.get("buscar") === "1") inputRef.current?.focus();
  }, [sp]);

  const q = sp.get("q") ?? "";
  const categoria = (sp.get("categoria") ?? "") as Categoria | "";
  const acessorios = sp.get("acessorios") === "1";
  const condicao = sp.get("condicao") ?? "";
  const marca = sp.get("marca") ?? "";
  const memoria = sp.get("memoria") ?? "";
  const ordem = sp.get("ordem") ?? "relevancia";
  const max = Number(sp.get("max") ?? 0);
  const soEstoque = sp.get("estoque") === "1";

  const set = (mud: Record<string, string>) => {
    const n = new URLSearchParams(sp.toString());
    n.delete("buscar");
    for (const [k, v] of Object.entries(mud)) v ? n.set(k, v) : n.delete(k);
    router.replace(`/catalogo${n.toString() ? "?" + n.toString() : ""}`, { scroll: false });
  };

  const ativos = useMemo(() => (db ? visiveis(db) : []), [db]);
  const encontrados = useMemo(() => buscar(ativos, q), [ativos, q]);

  const registrado = useRef<string | null>(null);
  useEffect(() => {
    if (!db || !q.trim() || registrado.current === q) return;
    registrado.current = q;
    track({ t: "busca", q: q.trim(), n: encontrados.length });
  }, [db, q, encontrados.length, track]);

  const pop = useMemo(() => {
    if (!db) return new Map<string, number>();
    return new Map(rankingProdutos(db, eventosNoPeriodo(db.eventos, 30)).map((r) => [r.p.id, r.views]));
  }, [db]);

  if (!db) return null;

  const daCategoria = encontrados.filter((p) => (categoria ? p.categoria === categoria : acessorios ? ACESSORIOS.includes(p.categoria) : true));
  const marcas = [...new Set(daCategoria.map((p) => p.marca))].sort();
  const memorias = [...new Set(daCategoria.map((p) => p.armazenamento).filter(Boolean) as string[])].sort((a, b) => parseInt(a) - parseInt(b));
  const contaCat = (c: Categoria) => encontrados.filter((p) => p.categoria === c).length;

  const preco = (p: (typeof ativos)[number]) => p.precoPix ?? p.preco;
  const lista = daCategoria
    .filter((p) => !condicao || p.condicao === condicao)
    .filter((p) => !marca || p.marca === marca)
    .filter((p) => !memoria || p.armazenamento === memoria)
    .filter((p) => !max || preco(p) <= max)
    .filter((p) => !soEstoque || p.estoque > 0)
    .sort((a, b) => {
      if (ordem === "menor") return preco(a) - preco(b);
      if (ordem === "maior") return preco(b) - preco(a);
      if (ordem === "novos") return b.ultimaEntradaEm.localeCompare(a.ultimaEntradaEm);
      if (ordem === "populares") return (pop.get(b.id) ?? 0) - (pop.get(a.id) ?? 0);
      return Number(b.destaque) - Number(a.destaque) || (pop.get(b.id) ?? 0) - (pop.get(a.id) ?? 0);
    });

  const tituloCat = categoria ? nomeCategoria(categoria) : acessorios ? "Acessórios" : condicao === "seminovo" ? "Seminovos" : "";
  const titulo = q ? `Resultados para [“${q}”]` : tituloCat ? `Catálogo [${tituloCat}]` : "Todo o [catálogo]";
  const temFiltro = !!(condicao || marca || memoria || max || soEstoque);
  const limpar = () => set({ condicao: "", marca: "", memoria: "", max: "", estoque: "" });

  const filtros = (
    <div className="grid gap-3">
      <Grupo titulo="Categoria">
        <Linha ativo={!categoria && !acessorios} onClick={() => set({ categoria: "", acessorios: "" })} n={encontrados.length}>Tudo</Linha>
        {CATEGORIAS.map((c) => (
          <Linha key={c.id} ativo={categoria === c.id} onClick={() => set({ categoria: categoria === c.id ? "" : c.id, acessorios: "", marca: "", memoria: "" })} n={contaCat(c.id)}>
            {c.curto}
          </Linha>
        ))}
      </Grupo>
      <Grupo titulo="Condição">
        {[{ id: "", nome: "Todas" }, ...CONDICOES].map((c) => (
          <Linha key={c.id || "todas"} ativo={condicao === c.id} onClick={() => set({ condicao: c.id })}>{c.nome}</Linha>
        ))}
      </Grupo>
      {marcas.length > 1 && (
        <Grupo titulo="Marca">
          <div className="flex flex-wrap gap-1">
            {marcas.map((m) => (
              <button key={m} data-on={marca === m} onClick={() => set({ marca: marca === m ? "" : m })} className="u-tab !bg-u-bg data-[on=true]:!bg-u-ink">
                {m}
              </button>
            ))}
          </div>
        </Grupo>
      )}
      {memorias.length > 1 && (
        <Grupo titulo="Armazenamento">
          <div className="flex flex-wrap gap-1">
            {memorias.map((m) => (
              <button key={m} data-on={memoria === m} onClick={() => set({ memoria: memoria === m ? "" : m })} className="u-tab !bg-u-bg data-[on=true]:!bg-u-ink">
                {m}
              </button>
            ))}
          </div>
        </Grupo>
      )}
      <Grupo titulo="Preço (no Pix)">
        {FAIXAS.map((v) => (
          <Linha key={v} ativo={max === v} onClick={() => set({ max: v ? String(v) : "" })}>
            {v ? `Até R$ ${v.toLocaleString("pt-BR")}` : "Qualquer valor"}
          </Linha>
        ))}
      </Grupo>
      <label className="bg-u-card p-5 flex items-center justify-between cursor-pointer">
        <span>Só pronta entrega</span>
        <input type="checkbox" checked={soEstoque} onChange={(e) => set({ estoque: e.target.checked ? "1" : "" })} className="size-4 accent-[var(--u-acc)]" />
      </label>
      {temFiltro && (
        <button onClick={limpar} className="u-btn w-full">Limpar filtros</button>
      )}
    </div>
  );

  return (
    <>
      <section className="u-sec !pt-[100px] md:!pt-[120px] !pb-0">
        <Cabecalho nivel={1} chip={`${lista.length} ${lista.length === 1 ? "produto" : "produtos"}`} titulo={titulo} texto="Celulares, fones, relógios, carregadores e capinhas. Filtre, compare e chame no WhatsApp." />

        <form
          className="mt-8 mx-auto max-w-[550px] bg-u-card !rounded-[calc(var(--r-sm)+8px)] p-2 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            set({ q: campo.trim() });
          }}
        >
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-u-mute" />
            <input ref={inputRef} value={campo} onChange={(e) => setCampo(e.target.value)} placeholder="Buscar: iPhone 16, AirPods, carregador 20W…" className="u-input h-10 !pl-10" aria-label="Buscar no catálogo" />
          </div>
          <button className="u-btn u-btn-dark h-10 !py-0">Buscar</button>
        </form>

        <div className="mt-6 -mx-3 px-3 flex md:justify-center gap-1 overflow-x-auto no-scrollbar">
          <button data-on={!categoria && !acessorios} onClick={() => set({ categoria: "", acessorios: "" })} className="u-tab">Tudo</button>
          {CATEGORIAS.map((c) => (
            <button key={c.id} data-on={categoria === c.id} onClick={() => set({ categoria: categoria === c.id ? "" : c.id, acessorios: "", marca: "", memoria: "" })} className="u-tab">
              {c.curto}
            </button>
          ))}
        </div>
      </section>

      <section className="u-sec !pt-10">
        <div className="mx-auto max-w-[1400px] grid lg:grid-cols-[240px_1fr] gap-3">
          <aside className="hidden lg:block self-start sticky top-[76px]">{filtros}</aside>

          <div className="min-w-0">
            <div className="bg-u-card !rounded-[var(--r-md)] p-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1">
                <button onClick={() => setGaveta(true)} className="u-tab !bg-u-bg lg:hidden">
                  <SlidersHorizontal size={14} strokeWidth={1.5} /> Filtros
                </button>
                <span className="u-sm text-u-mute px-2">{lista.length} {lista.length === 1 ? "resultado" : "resultados"}</span>
                {q && <Tirar onClick={() => set({ q: "" })}>“{q}”</Tirar>}
                {condicao && <Tirar onClick={() => set({ condicao: "" })}>{CONDICOES.find((c) => c.id === condicao)?.nome}</Tirar>}
                {marca && <Tirar onClick={() => set({ marca: "" })}>{marca}</Tirar>}
                {memoria && <Tirar onClick={() => set({ memoria: "" })}>{memoria}</Tirar>}
                {max > 0 && <Tirar onClick={() => set({ max: "" })}>Até R$ {max.toLocaleString("pt-BR")}</Tirar>}
                {soEstoque && <Tirar onClick={() => set({ estoque: "" })}>Pronta entrega</Tirar>}
              </div>
              <label className="flex items-center gap-2 u-sm text-u-mute">
                Ordenar
                <select value={ordem} onChange={(e) => set({ ordem: e.target.value === "relevancia" ? "" : e.target.value })} className="u-input !w-auto h-9 !py-0 text-u-ink" aria-label="Ordenar">
                  {ORDENS.map((o) => (
                    <option key={o.id} value={o.id}>{o.nome}</option>
                  ))}
                </select>
              </label>
            </div>

            {lista.length ? (
              <div className="mt-3 grid sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-2.5 md:gap-3">
                {lista.map((p) => (
                  <CardU key={p.id} p={p} novo={p.condicao === "lacrado" && diasDesde(p.ultimaEntradaEm) <= 10} />
                ))}
              </div>
            ) : (
              <div className="mt-3 bg-u-card px-6 py-16 text-center grid justify-items-center gap-3">
                <p className="u-h4">Não encontramos {q ? `“${q}”` : "nada com esses filtros"}</p>
                <p className="text-u-mute max-w-md leading-[1.3]">Mas a gente provavelmente consegue. Chama no WhatsApp que buscamos o modelo pra você.</p>
                <a
                  href={linkWhatsApp({ ...db, config: { ...db.config, mensagemGeral: `Olá! Procurei por "${q || "um produto"}" no site e não achei. Vocês conseguem?` } })}
                  target="_blank"
                  onClick={() => track({ t: "wa", origem: "busca-vazia" })}
                  className="u-btn u-btn-dark mt-2"
                >
                  <WaIcon size={16} /> Pedir esse modelo
                </a>
              </div>
            )}
          </div>
        </div>
      </section>

      {gaveta && (
        <div className="fixed inset-0 z-50 bg-black/30 lg:hidden" onClick={() => setGaveta(false)}>
          <div className="absolute inset-y-2 left-2 w-[88%] max-w-[360px] bg-u-bg rounded-[var(--r-lg)] overflow-y-auto p-2" onClick={(e) => e.stopPropagation()}>
            <div className="bg-u-card p-5 mb-3 flex items-center justify-between">
              <span className="u-h5">Filtros</span>
              <button onClick={() => setGaveta(false)} aria-label="Fechar filtros"><X size={18} /></button>
            </div>
            {filtros}
            <button onClick={() => setGaveta(false)} className="u-btn u-btn-dark w-full mt-3">Ver {lista.length} {lista.length === 1 ? "produto" : "produtos"}</button>
          </div>
        </div>
      )}

      <Depoimentos />
    </>
  );
}

function Grupo({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="bg-u-card p-5">
      <p className="u-sm text-u-mute mb-3">{titulo}</p>
      <div className="grid gap-0.5">{children}</div>
    </div>
  );
}

function Linha({ ativo, onClick, children, n }: { ativo: boolean; onClick: () => void; children: React.ReactNode; n?: number }) {
  return (
    <button onClick={onClick} className={`flex items-center justify-between py-1.5 text-left transition-colors ${ativo ? "text-u-acc" : "hover:text-u-acc"}`}>
      <span className="flex items-center gap-2">
        <span className={`size-1.5 rounded-full ${ativo ? "bg-u-acc" : "bg-transparent"}`} />
        {children}
      </span>
      {n !== undefined && <span className="u-sm text-u-mute">{n}</span>}
    </button>
  );
}

function Tirar({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button onClick={onClick} className="u-tab !bg-u-bg !py-1">
      {children} <X size={12} />
    </button>
  );
}
