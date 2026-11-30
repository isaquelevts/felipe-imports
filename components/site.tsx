"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, AtSign, Clock, CornerDownLeft, MapPin, Menu, Search, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { brl, buscar, linkWhatsApp, visiveis } from "@/lib/logic";
import { CATEGORIAS, curtoCategoria, type Produto } from "@/lib/types";
import { FotoProduto } from "./produto-visual";

export function WaIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.7-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3zM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4C2.7 15.6 2.2 13.8 2.2 12 2.2 6.6 6.6 2.2 12 2.2c2.6 0 5.1 1 6.9 2.9 1.8 1.8 2.9 4.3 2.9 6.9 0 5.4-4.4 9.8-9.8 9.8zm8.3-18.1C18.1 1.5 15.1.3 12 .3 5.5.3.3 5.5.3 12c0 2.1.5 4.1 1.6 5.9L.2 23.8l6-1.6c1.7.9 3.7 1.4 5.7 1.4 6.5 0 11.7-5.2 11.7-11.7.1-3.1-1.2-6.1-3.3-8.2z" />
    </svg>
  );
}

/**
 * Logo da loja. Se existir /public/logo.png (a logo oficial), usa ela;
 * senão mostra a marca em texto. `claro` = sobre fundo escuro.
 */
export function Logo({ className = "", claro = false }: { className?: string; claro?: boolean }) {
  const [temImagem, setTemImagem] = useState(false);
  useEffect(() => {
    const img = new Image();
    img.onload = () => setTemImagem(true);
    img.src = "/logo.png";
  }, []);
  if (temImagem)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src="/logo.png" alt="Felipe Imports" className={`h-8 w-auto ${claro ? "" : "invert"} ${className}`} />
    );
  return (
    <span className={`inline-flex items-center gap-2 font-bold tracking-tight ${className}`}>
      <span className={`grid place-items-center size-8 rounded-full text-[13px] leading-none font-extrabold ${claro ? "bg-white text-black" : "bg-black text-white"}`}>
        FI
      </span>
      <span className={claro ? "text-white" : "text-ink"}>Felipe Imports</span>
    </span>
  );
}

/* ───────────── busca rápida (abre com o ícone da lupa, "/" ou Ctrl+K) ───────────── */

function BuscaRapida({ aberta, fechar }: { aberta: boolean; fechar: () => void }) {
  const { db } = useStore();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  // escolheu um item com as setas/mouse → Enter abre o produto; só digitou → Enter busca
  const selecionouProduto = useRef(false);

  useEffect(() => {
    if (aberta) {
      setQ("");
      setSel(0);
      selecionouProduto.current = false;
      setTimeout(() => input.current?.focus(), 10);
    }
  }, [aberta]);

  const ativos = useMemo(() => (db ? visiveis(db) : []), [db]);
  const achados = useMemo(() => (q.trim() ? buscar(ativos, q).slice(0, 6) : []), [ativos, q]);
  const sugestoes = ["iPhone 17 Pro", "AirPods", "Carregador 20W", "Galaxy S25", "Apple Watch", "Power bank"];

  if (!aberta) return null;

  const irPara = (href: string) => {
    fechar();
    router.push(href);
  };
  const enviar = () => {
    if (selecionouProduto.current && achados[sel]) {
      irPara(`/produto/${achados[sel].slug}`);
    } else if (q.trim()) irPara(`/catalogo?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm px-4 pt-[12vh]" onClick={fechar}>
      <div className="mx-auto max-w-xl l-card !bg-[#0b0b0c] overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <form
          className="flex items-center gap-3 px-5 border-b border-l-line"
          onSubmit={(e) => {
            e.preventDefault();
            enviar();
          }}
        >
          <Search size={18} className="text-l-mute shrink-0" />
          <input
            ref={input}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setSel(0);
              selecionouProduto.current = false;
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") fechar();
              if (e.key === "ArrowDown") {
                e.preventDefault();
                selecionouProduto.current = true;
                setSel((s) => Math.min(s + 1, achados.length - 1));
              }
              if (e.key === "ArrowUp") {
                e.preventDefault();
                selecionouProduto.current = true;
                setSel((s) => Math.max(s - 1, 0));
              }
            }}
            placeholder="O que você procura? iPhone, fone, carregador…"
            className="flex-1 bg-transparent py-4 text-[15px] outline-none placeholder:text-[#6b6b70]"
            aria-label="Buscar produtos"
          />
          <button type="button" onClick={fechar} className="text-l-mute hover:text-white" aria-label="Fechar busca">
            <X size={18} />
          </button>
        </form>

        {!q.trim() ? (
          <div className="p-5">
            <p className="text-xs text-l-mute mb-3">Mais buscados</p>
            <div className="flex flex-wrap gap-2">
              {sugestoes.map((s) => (
                <button key={s} className="l-pill !py-1.5 !text-[13px]" onClick={() => irPara(`/catalogo?q=${encodeURIComponent(s)}`)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : achados.length ? (
          <ul className="p-2">
            {achados.map((p, i) => (
              <li key={p.id}>
                <button
                  onMouseEnter={() => {
                    setSel(i);
                    selecionouProduto.current = true;
                  }}
                  onClick={() => irPara(`/produto/${p.slug}`)}
                  className={`w-full flex items-center gap-3 rounded-xl p-2 text-left ${sel === i && selecionouProduto.current ? "bg-l-card-2" : ""}`}
                >
                  <span className="size-12 rounded-lg bg-l-card-2 grid place-items-center shrink-0">
                    <FotoProduto p={p} className="w-[78%] h-[78%]" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-semibold truncate">
                      {p.nome} {p.armazenamento}
                    </span>
                    <span className="block text-xs text-l-mute">{curtoCategoria(p.categoria)}{p.cor ? ` · ${p.cor}` : ""}</span>
                  </span>
                  <span className="text-sm font-semibold">{brl(p.precoPix ?? p.preco)}</span>
                </button>
              </li>
            ))}
            <li>
              <button onClick={() => irPara(`/catalogo?q=${encodeURIComponent(q.trim())}`)} className="w-full flex items-center justify-between rounded-xl px-3 py-3 text-sm text-l-mute hover:text-white">
                Ver todos os resultados para “{q.trim()}” <CornerDownLeft size={15} />
              </button>
            </li>
          </ul>
        ) : (
          <div className="p-6 text-center">
            <p className="font-semibold">Nada com “{q.trim()}” no catálogo</p>
            <p className="text-sm text-l-mute mt-1">A gente pode trazer sob encomenda.</p>
            <button onClick={() => irPara(`/catalogo?q=${encodeURIComponent(q.trim())}`)} className="l-btn l-btn-escuro l-btn-sm mt-4">
              Pedir pelo WhatsApp <ArrowRight size={14} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/** Campo grande de busca (usado no herói) — leva para o catálogo filtrado. */
export function BuscaTopo({ inicial = "", className = "" }: { inicial?: string; className?: string }) {
  const [q, setQ] = useState(inicial);
  const router = useRouter();
  return (
    <form
      className={`relative ${className}`}
      onSubmit={(e) => {
        e.preventDefault();
        router.push(`/catalogo?q=${encodeURIComponent(q.trim())}`);
      }}
    >
      <Search size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-l-mute" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Buscar iPhone 17, AirPods, carregador…"
        className="l-input !pl-12 !pr-32 !py-4"
        aria-label="Buscar produtos"
      />
      <button className="l-btn l-btn-branco l-btn-sm absolute right-2 top-1/2 -translate-y-1/2">Buscar</button>
    </form>
  );
}

/* ───────────── topo: barra em pílula flutuante ───────────── */

export function Topo() {
  const { db, track } = useStore();
  const path = usePathname();
  const [busca, setBusca] = useState(false);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement;
      const digitando = alvo.tagName === "INPUT" || alvo.tagName === "TEXTAREA" || alvo.tagName === "SELECT";
      if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !digitando)) {
        e.preventDefault();
        setBusca(true);
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);

  useEffect(() => setMenu(false), [path]);

  const links = [
    { href: "/catalogo", t: "Catálogo" },
    { href: "/catalogo?categoria=iphone", t: "iPhone" },
    { href: "/catalogo?categoria=carregadores", t: "Acessórios" },
    { href: "/catalogo?condicao=seminovo", t: "Seminovos" },
    { href: "/#duvidas", t: "Dúvidas" },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 px-4 pt-4">
        <div className="mx-auto max-w-[860px] flex items-center gap-2 rounded-full border border-l-line bg-[#0c0c0d]/85 backdrop-blur-md pl-5 pr-2 py-2">
          <Link href="/" aria-label="Início" className="shrink-0">
            <Logo claro />
          </Link>
          <nav className="hidden md:flex items-center gap-1 mx-auto">
            {links.map((l) => (
              <Link key={l.t} href={l.href} className="px-3 py-1.5 text-[15px] text-[#b9b9bf] hover:text-white">
                {l.t}
              </Link>
            ))}
          </nav>
          <button onClick={() => setBusca(true)} className="ml-auto md:ml-0 grid place-items-center size-10 rounded-full text-[#b9b9bf] hover:text-white hover:bg-l-card-2" aria-label="Buscar (Ctrl+K)">
            <Search size={19} />
          </button>
          {db && (
            <a
              href={linkWhatsApp(db)}
              target="_blank"
              onClick={() => track({ t: "wa", origem: "topo" })}
              className="l-btn l-btn-branco !py-2.5 !px-4 hidden sm:inline-flex"
            >
              <WaIcon size={16} /> Fale conosco
            </a>
          )}
          <button onClick={() => setMenu((m) => !m)} className="md:hidden grid place-items-center size-10 rounded-full bg-l-card-2 text-white" aria-label="Menu">
            {menu ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>

        {menu && (
          <div className="md:hidden mx-auto max-w-[860px] mt-2 l-card !bg-[#0c0c0d] p-3">
            {links.map((l) => (
              <Link key={l.t} href={l.href} className="block rounded-xl px-3 py-3 text-[15px] hover:bg-l-card-2">
                {l.t}
              </Link>
            ))}
            <p className="px-3 pt-3 pb-2 text-xs text-l-mute">Categorias</p>
            <div className="flex flex-wrap gap-2 px-2 pb-2">
              {CATEGORIAS.map((c) => (
                <Link key={c.id} href={`/catalogo?categoria=${c.id}`} className="l-pill !py-1.5 !text-[13px]">
                  {c.curto}
                </Link>
              ))}
            </div>
          </div>
        )}
      </header>
      <BuscaRapida aberta={busca} fechar={() => setBusca(false)} />
    </>
  );
}

/* ───────────── rodapé: card grande centralizado ───────────── */

export function Rodape() {
  const { db, track } = useStore();
  if (!db) return null;
  const c = db.config;
  return (
    <footer className="px-4 pb-4 mt-28">
      <div className="mx-auto max-w-7xl rounded-[1.75rem] bg-l-card border border-l-line px-6 pt-14 pb-6">
        <div className="text-center">
          <Logo claro className="mx-auto !h-10" />
          <p className="mt-5 text-l-mute max-w-md mx-auto text-[15px] leading-relaxed">
            iPhone, importados e acessórios originais — novos e seminovos revisados, com garantia e atendimento direto no WhatsApp.
          </p>
          <div className="mt-7 inline-flex flex-wrap justify-center gap-1 rounded-full border border-l-line bg-[#0a0a0b] p-1">
            {CATEGORIAS.slice(0, 6).map((x) => (
              <Link key={x.id} href={`/catalogo?categoria=${x.id}`} className="px-3.5 py-2 text-sm text-[#b9b9bf] hover:text-white rounded-full">
                {x.curto}
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-3 text-sm text-[#b9b9bf]">
          <p className="flex gap-2 justify-center sm:justify-start"><MapPin size={16} className="shrink-0 mt-0.5 text-l-mute" /> {c.endereco}</p>
          <p className="flex gap-2 justify-center"><Clock size={16} className="shrink-0 mt-0.5 text-l-mute" /> {c.horario}</p>
          <p className="flex gap-2 justify-center sm:justify-end"><AtSign size={16} className="shrink-0 mt-0.5 text-l-mute" /> {c.instagram}</p>
        </div>

        <div className="mt-8 pt-6 border-t border-l-line flex flex-wrap items-center justify-between gap-3 text-xs text-l-mute">
          <span>© {new Date().getFullYear()} {c.nomeLoja}. Preços sujeitos a alteração.</span>
          <a href={linkWhatsApp(db)} target="_blank" onClick={() => track({ t: "wa", origem: "rodape" })} className="l-pill !py-1.5 !text-xs">
            <WaIcon size={14} /> Atendimento no WhatsApp
          </a>
          <Link href="/painel" className="hover:text-white">Área da loja</Link>
        </div>
      </div>
    </footer>
  );
}

export function WhatsFlutuante() {
  const { db, track } = useStore();
  if (!db) return null;
  return (
    <a
      href={linkWhatsApp(db)}
      target="_blank"
      onClick={() => track({ t: "wa", origem: "flutuante" })}
      className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-[#0c0c0d] border border-l-line-2 pl-2 pr-4 py-2 text-sm font-semibold text-white hover:border-[#4a4a4f]"
      aria-label="Falar no WhatsApp"
    >
      <span className="grid place-items-center size-9 rounded-full bg-l-wa text-[#04210f]">
        <WaIcon size={19} />
      </span>
      <span className="hidden sm:inline">Fale com a gente</span>
    </a>
  );
}

/* ───────────── produto ───────────── */

export function SeloCondicao({ p }: { p: Produto }) {
  if (p.condicao === "seminovo") return <span className="l-tag l-tag-ambar">Seminovo{p.saudeBateria ? ` · ${p.saudeBateria}%` : ""}</span>;
  if (p.condicao === "vitrine") return <span className="l-tag l-tag-azul">Vitrine</span>;
  return <span className="l-tag l-tag-verde">Lacrado</span>;
}

export function Parcela({ p, className = "" }: { p: Produto; className?: string }) {
  if (!p.parcelas) return null;
  return (
    <span className={className}>
      ou {p.parcelas}x de {brl(Math.ceil((p.preco / p.parcelas) * 100) / 100)}
    </span>
  );
}

/** Card no estilo da referência: imagem grande arredondada, nome + preço em pílula embaixo. */
export function CardProduto({ p, grande = false }: { p: Produto; grande?: boolean }) {
  const esgotado = p.estoque <= 0;
  return (
    <Link href={`/produto/${p.slug}`} className="group block">
      <div className={`relative ${grande ? "aspect-[4/3.4]" : "aspect-square"} rounded-[1.25rem] bg-l-card border border-l-line overflow-hidden grid place-items-center transition group-hover:border-l-line-2`}>
        <FotoProduto p={p} className="w-[66%] h-[66%] transition duration-500 group-hover:scale-[1.05]" />
        <div className="absolute left-3 top-3 flex gap-1.5 flex-wrap">
          <SeloCondicao p={p} />
          {esgotado && <span className="l-tag">Sob encomenda</span>}
        </div>
        {p.precoAntigo && (
          <span className="absolute right-3 top-3 l-tag !bg-white !text-black">
            -{Math.round((1 - (p.precoPix ?? p.preco) / p.precoAntigo) * 100)}%
          </span>
        )}
      </div>
      <div className="mt-3 px-1 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold leading-snug truncate">
            {p.nome}
            {p.armazenamento && <span className="text-l-mute font-normal"> {p.armazenamento}</span>}
          </h3>
          <p className="text-[13px] text-l-mute truncate">
            {p.cor ? p.cor : curtoCategoria(p.categoria)}
            {p.parcelas ? ` · até ${p.parcelas}x` : ""}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-l-card-2 border border-l-line px-3 py-1 text-sm font-semibold num">
          {brl(p.precoPix ?? p.preco)}
        </span>
      </div>
    </Link>
  );
}

export function Garantias() {
  const itens = [
    { t: "Originais com garantia", d: "Todo aparelho sai testado e com garantia por escrito." },
    { t: "Seminovos revisados", d: "Saúde da bateria informada e checagem peça por peça." },
    { t: "Atendimento humano", d: "Tire dúvidas e feche a compra direto no WhatsApp." },
    { t: "Pix ou até 12x", d: "Desconto no Pix e parcelamento no cartão." },
  ];
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {itens.map((x, i) => (
        <div key={x.t} className="l-card p-5">
          <span className="text-xs text-l-mute num">0{i + 1}</span>
          <p className="mt-6 font-semibold">{x.t}</p>
          <p className="mt-1 text-sm text-l-mute leading-relaxed">{x.d}</p>
        </div>
      ))}
    </div>
  );
}
