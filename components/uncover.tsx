"use client";

// Site público v2 — estilo "Uncover" (blocos brancos sobre cinza, cantos arredondados, vermelho da marca nos destaques).
// Imagens: enquanto não houver foto, aparece um espaço reservado (<Imagem>) dizendo o que vai ali.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ImageIcon, Moon, Sun } from "lucide-react";
import { useStore } from "@/lib/store";
import { brl, linkWhatsApp } from "@/lib/logic";
import { nomeCondicao, type Produto } from "@/lib/types";
import { WaIcon } from "./site";

/* ───────────── espaço reservado de imagem ───────────── */

export function Imagem({ src, rotulo, medida, className = "", imgClass = "", mini = false }: { src?: string; rotulo: string; medida?: string; className?: string; imgClass?: string; mini?: boolean }) {
  if (src)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={rotulo} className={`w-full h-full object-cover ${imgClass} ${className}`} loading="lazy" />
    );
  if (mini)
    return (
      <div className={`u-ph !p-1 ${className}`}>
        <ImageIcon size={16} strokeWidth={1.25} />
      </div>
    );
  return (
    <div className={`u-ph ${className}`}>
      <div className="grid justify-items-center gap-1.5">
        <ImageIcon size={20} strokeWidth={1.25} />
        <span className="uppercase tracking-[0.08em] text-[10px]">Imagem</span>
        <span className="text-u-mute">{rotulo}</span>
        {medida && <span className="text-[10px]">{medida}</span>}
      </div>
    </div>
  );
}

export function FotoP({ p, i = 0, className = "", mini = false }: { p: Produto; i?: number; className?: string; mini?: boolean }) {
  return <Imagem mini={mini} src={p.imagens[i]} rotulo={`${p.nome}${i ? ` — foto ${i + 1}` : ""}`} medida="fundo branco, produto centralizado" className={className} imgClass="!object-contain" />;
}

/* ───────────── animação de entrada ───────────── */

function useVisivel<T extends Element>() {
  const ref = useRef<T>(null);
  const [vis, setVis] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setVis(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, vis] as const;
}

export function Rv({ children, className = "", delay = 0, as: Tag = "div" }: { children: React.ReactNode; className?: string; delay?: number; as?: "div" | "p" | "section" }) {
  const [ref, vis] = useVisivel<HTMLDivElement>();
  return (
    <Tag ref={ref as never} className={`u-rv ${vis ? "in" : ""} ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </Tag>
  );
}

/** Título com entrada palavra por palavra. Trechos entre [colchetes] ficam na cor de destaque. */
export function Titulo({ texto, nivel = 2, className = "" }: { texto: string; nivel?: 1 | 2; className?: string }) {
  const [ref, vis] = useVisivel<HTMLHeadingElement>();
  const partes = texto.split(/(\[[^\]]+\])/).filter(Boolean);
  let n = 0;
  const palavras = partes.flatMap((parte) => {
    const acc = parte.startsWith("[");
    return parte
      .replace(/[[\]]/g, "")
      .split(" ")
      .filter(Boolean)
      .map((w) => ({ w, acc, i: n++ }));
  });
  const Tag = nivel === 1 ? "h1" : "h2";
  return (
    <Tag ref={ref} className={`${nivel === 1 ? "u-h1" : "u-h2"} ${className}`}>
      {palavras.map(({ w, acc, i }) => (
        <span key={i} className={`u-rv inline-block ${vis ? "in" : ""} ${acc ? "text-u-acc" : ""}`} style={{ transitionDelay: `${i * 45}ms` }}>
          {w}
          {" "}
        </span>
      ))}
    </Tag>
  );
}

/** Bloco de cabeçalho de seção: chip → título → texto, centralizado. */
export function Cabecalho({ chip, titulo, texto, nivel = 2, className = "" }: { chip?: string; titulo: string; texto?: string; nivel?: 1 | 2; className?: string }) {
  return (
    <div className={`mx-auto max-w-[800px] grid justify-items-center gap-4 text-center ${className}`}>
      {chip && (
        <Rv>
          <span className="u-chip">{chip}</span>
        </Rv>
      )}
      <Titulo texto={titulo} nivel={nivel} className="max-w-[720px]" />
      {texto && (
        <Rv as="p" delay={150} className="text-u-mute-2 max-w-[560px] leading-[1.3]">
          {texto}
        </Rv>
      )}
    </div>
  );
}

/* ───────────── topo: faixa rolando + nav ───────────── */

const NAV = [
  { href: "/", nome: "Início" },
  { href: "/catalogo", nome: "Catálogo" },
  { href: "/catalogo?categoria=iphone", nome: "iPhone" },
  { href: "/catalogo?acessorios=1", nome: "Acessórios" },
  { href: "/catalogo?condicao=seminovo", nome: "Seminovos" },
];

export function TopoU() {
  const { db, track } = useStore();
  const path = usePathname();
  const [aberto, setAberto] = useState(false);
  useEffect(() => setAberto(false), [path]);
  const wa = db ? linkWhatsApp(db) : "#";

  return (
    <>
      <header className="fixed top-0 inset-x-0 z-10 bg-u-nav backdrop-blur-[8px]">
        <div className="relative flex items-center justify-between px-3 md:px-10 xl:px-20 h-[60px]">
          <Link href="/" className="flex items-center gap-2.5 shrink-0" aria-label="Felipe Imports — início">
            <span className="size-8 rounded-[9px] bg-u-ink text-u-inv grid place-items-center text-[13px] tracking-[-0.04em]">FI</span>
            <span className="hidden sm:block text-[17px] tracking-[-0.02em]">Felipe Imports</span>
          </Link>

          <nav className="hidden lg:flex absolute left-1/2 -translate-x-1/2 gap-1">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="u-pill u-pill-sm">
                {n.nome}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1">
            <a href={linkInstagram(db?.config.instagram)} target="_blank" rel="noopener" className="u-pill u-pill-sm !px-2 size-[31px] grid place-items-center" aria-label="Instagram da Felipe Imports" title="Instagram">
              <IgIcon size={15} />
            </a>
            <BotaoTema />
            <Link href="/catalogo?buscar=1" className="u-pill u-pill-sm !px-3 hidden sm:block">Buscar</Link>
            <a href={wa} target="_blank" onClick={() => track({ t: "wa", origem: "topo" })} className="u-btn u-btn-sm hidden sm:inline-flex">
              <WaIcon size={14} /> Chamar no WhatsApp
            </a>
            <button onClick={() => setAberto((v) => !v)} className="lg:hidden size-10 grid place-content-center gap-[6px]" aria-label={aberto ? "Fechar menu" : "Abrir menu"}>
              <span className={`block w-5 h-[2px] bg-u-acc transition ${aberto ? "translate-y-[4px]" : ""}`} />
              <span className={`block w-5 h-[2px] bg-u-acc transition ${aberto ? "-translate-y-[4px]" : ""}`} />
            </button>
          </div>
        </div>

        {aberto && (
          <div className="lg:hidden grid gap-1 px-3 pb-4">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="bg-u-card !rounded-[var(--r-md)] py-3 text-center">
                {n.nome}
              </Link>
            ))}
            <a href={wa} target="_blank" onClick={() => track({ t: "wa", origem: "menu" })} className="u-btn u-btn-dark">
              <WaIcon size={16} /> Chamar no WhatsApp
            </a>
          </div>
        )}
      </header>
    </>
  );
}

/* ───────────── Instagram ───────────── */

export const INSTAGRAM_PADRAO = "@felipeimportsoficial";
export const linkInstagram = (arroba?: string) => `https://www.instagram.com/${(arroba || INSTAGRAM_PADRAO).replace("@", "").trim()}/`;

export function IgIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5.5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

/* ───────────── modo noturno ───────────── */

export function BotaoTema({ className = "" }: { className?: string }) {
  const [escuro, setEscuro] = useState<boolean | null>(null);
  useEffect(() => {
    const raiz = document.documentElement;
    setEscuro(raiz.dataset.tema === "escuro");
    // sem escolha salva, acompanha o sistema
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const seguir = (e: MediaQueryListEvent) => {
      try {
        if (localStorage.getItem("fi-tema")) return;
      } catch {}
      raiz.dataset.tema = e.matches ? "escuro" : "claro";
      setEscuro(e.matches);
    };
    mq.addEventListener("change", seguir);
    return () => mq.removeEventListener("change", seguir);
  }, []);
  const alternar = () => {
    const novo = !escuro;
    document.documentElement.dataset.tema = novo ? "escuro" : "claro";
    try {
      localStorage.setItem("fi-tema", novo ? "escuro" : "claro");
    } catch {}
    setEscuro(novo);
  };
  return (
    <button onClick={alternar} className={`u-pill u-pill-sm !px-2 size-[31px] grid place-items-center ${className}`} aria-label={escuro ? "Usar modo claro" : "Usar modo noturno"} title={escuro ? "Modo claro" : "Modo noturno"}>
      {escuro ? <Sun size={15} strokeWidth={1.5} /> : <Moon size={15} strokeWidth={1.5} />}
    </button>
  );
}

/* ───────────── card de produto ───────────── */

export function CardU({ p, novo = false }: { p: Produto; novo?: boolean }) {
  const selo = p.precoAntigo ? "Oferta" : novo ? "Novo" : p.condicao === "seminovo" ? "Seminovo" : null;
  return (
    <Link href={`/produto/${p.slug}`} className="u-card relative bg-u-card p-4 h-[340px] md:h-[360px] flex flex-col justify-end overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-[270px] md:h-[290px] grid place-items-center overflow-hidden">
        <div className="u-card-img w-full h-[230px] md:h-[250px]">
          <FotoP p={p} className="!border-0 !bg-u-card" />
        </div>
      </div>
      {selo && <span className={`absolute top-4 left-4 rounded-full px-2.5 py-1 text-[12px] leading-[1.5] ${selo === "Seminovo" ? "bg-u-ink text-u-inv" : "bg-u-acc text-white"}`}>{selo}</span>}
      <div className="relative flex items-end justify-between gap-4">
        <div className="grid gap-1 min-w-0">
          <p className="text-[17px] leading-[1.2] tracking-[-0.02em] text-u-ink-2 truncate">
            {p.nome}
            {p.armazenamento && <span className="text-u-mute"> {p.armazenamento}</span>}
          </p>
          <p className="u-sm text-u-mute">{p.estoque > 0 ? (p.estoque <= 2 ? `Últimas ${p.estoque} unidades` : "Pronta entrega") : "Sob encomenda"}</p>
        </div>
        <div className="text-right shrink-0">
          {p.precoAntigo && <p className="u-sm text-u-mute line-through">{brl(p.precoAntigo)}</p>}
          <p className="u-sm text-u-ink">{brl(p.precoPix ?? p.preco)}</p>
        </div>
      </div>
    </Link>
  );
}

export const legendaCondicao = (p: Produto) => nomeCondicao(p.condicao);

/* ───────────── depoimentos (2 faixas em sentidos opostos) ───────────── */

const DEPOIMENTOS = [
  { nome: "Mariana S.", papel: "Comprou um iPhone 17 Pro", txt: "Chegou lacrado, nota e garantia certinhas. Tirei todas as dúvidas pelo WhatsApp antes de fechar." },
  { nome: "Rafael T.", papel: "Comprou um iPhone 15 seminovo", txt: "Bateria em 89% como prometido, aparelho impecável. Melhor preço que achei na cidade." },
  { nome: "Juliana P.", papel: "Comprou AirPods Pro 3", txt: "Atendimento rápido demais. Pedi de manhã e à tarde já estava com o fone." },
  { nome: "Carlos M.", papel: "Comprou um Galaxy S25 Ultra", txt: "Me ajudaram a passar tudo do celular antigo pro novo. Sem enrolação." },
  { nome: "Bianca R.", papel: "Comprou capa + película", txt: "Película aplicada na hora, sem bolha. Virei cliente." },
  { nome: "Pedro H.", papel: "Comprou um Apple Watch", txt: "Preço no Pix muito bom e parcelaram o resto no cartão. Recomendo." },
];

function CardDepo({ d }: { d: (typeof DEPOIMENTOS)[number] }) {
  return (
    <div className="bg-u-card p-6 w-[290px] md:w-[380px] h-[260px] md:h-[300px] shrink-0 flex flex-col justify-between">
      <div>
        <div className="flex gap-1 text-u-acc text-[18px] leading-none">★★★★★</div>
        <p className="mt-6 leading-[1.2] tracking-[-0.02em]">“{d.txt}”</p>
      </div>
      <div className="flex items-center gap-3">
        <div className="size-[50px] shrink-0 rounded-full overflow-hidden">
          <Imagem rotulo="" mini className="!border-0 !bg-u-bg" />
        </div>
        <div>
          <p className="u-h5">{d.nome}</p>
          <p className="u-sm text-u-mute">{d.papel}</p>
        </div>
      </div>
    </div>
  );
}

export function Depoimentos() {
  const linha = (lista: typeof DEPOIMENTOS, dir: boolean) => (
    <div className="u-marq-pausa overflow-hidden">
      <div className={`u-marq u-marq-lento gap-2 pr-2 ${dir ? "u-marq-dir" : ""}`}>
        {[...lista, ...lista].map((d, i) => (
          <CardDepo key={i} d={d} />
        ))}
      </div>
    </div>
  );
  return (
    <section className="py-[50px] md:py-[100px]">
      <div className="px-3">
        <Cabecalho chip="Depoimentos" titulo="Quem compra, [volta] e indica." texto="Avaliações de clientes que já levaram o seu com a Felipe Imports." />
      </div>
      <div className="mt-12 grid gap-2">
        {linha(DEPOIMENTOS.slice(0, 3).concat(DEPOIMENTOS.slice(3)), false)}
        {linha(DEPOIMENTOS.slice(3).concat(DEPOIMENTOS.slice(0, 3)), true)}
      </div>
    </section>
  );
}

/* ───────────── "avise-me" (no lugar da newsletter) ───────────── */

export function AviseMe() {
  const { db, track } = useStore();
  const [modelo, setModelo] = useState("");
  return (
    <section className="u-sec !pt-[50px]">
      <Cabecalho chip="Não achou?" titulo="A gente [encontra] pra você." texto="Diga o modelo que você procura e a gente responde no WhatsApp com preço e prazo." />
      <Rv className="mt-11 mx-auto max-w-[550px]">
        <form
          className="bg-u-card p-6 grid gap-2.5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!db || !modelo.trim()) return;
            track({ t: "wa", origem: "encomenda" });
            window.open(linkWhatsApp({ ...db, config: { ...db.config, mensagemGeral: `Olá! Estou procurando: ${modelo.trim()}. Vocês têm ou conseguem?` } }), "_blank");
          }}
        >
          <label htmlFor="modelo" className="text-u-mute">Qual modelo?</label>
          <input id="modelo" value={modelo} onChange={(e) => setModelo(e.target.value)} placeholder="ex.: iPhone 16 Pro 256 GB preto" className="u-input h-11" />
          <button className="u-btn u-btn-dark !bg-u-ink-2 h-11 !py-0 mt-1">Enviar no WhatsApp</button>
        </form>
      </Rv>
    </section>
  );
}

/* ───────────── rodapé ───────────── */

export function RodapeU() {
  const { db, track } = useStore();
  const c = db?.config;
  const wa = db ? linkWhatsApp(db) : "#";
  const col = (titulo: string, links: { href: string; nome: string; ext?: boolean }[]) => (
    <div>
      <p className="u-h5 text-u-mute mb-5">{titulo}</p>
      <ul>
        {links.map((l) => (
          <li key={l.nome}>
            {l.ext ? (
              <a href={l.href} target="_blank" className="block py-2 hover:text-u-acc transition-colors">{l.nome}</a>
            ) : (
              <Link href={l.href} className="block py-2 hover:text-u-acc transition-colors">{l.nome}</Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <footer className="bg-u-card px-3 md:px-10 xl:px-20 pt-[50px] pb-[100px]">
      <div className="flex flex-col lg:flex-row justify-between gap-12">
        <div className="grid gap-5 content-start max-w-[340px]">
          <div className="flex items-center gap-2.5">
            <span className="size-10 rounded-[11px] bg-u-ink text-u-inv grid place-items-center text-[15px] tracking-[-0.04em]">FI</span>
            <span className="u-h5">{c?.nomeLoja ?? "Felipe Imports"}</span>
          </div>
          <p className="u-sm text-u-mute leading-[1.3]">iPhone, celulares importados e acessórios originais, com garantia e atendimento de verdade.</p>
          {c && (
            <p className="u-sm text-u-mute leading-[1.3]">
              {c.endereco}
              <br />
              {c.horario}
            </p>
          )}
          <a href={wa} target="_blank" onClick={() => track({ t: "wa", origem: "rodape" })} className="u-btn u-btn-dark justify-self-start">
            <WaIcon size={16} /> Falar com a loja
          </a>
          <p className="font-[family-name:var(--font-body)] font-light text-[12px] text-u-mute">© {new Date().getFullYear()} Felipe Imports. Todos os direitos reservados.</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-12">
          {col("Páginas", [
            { href: "/", nome: "Início" },
            { href: "/catalogo", nome: "Catálogo" },
            { href: "/catalogo?condicao=seminovo", nome: "Seminovos" },
          ])}
          {col("Categorias", [
            { href: "/catalogo?categoria=iphone", nome: "iPhone" },
            { href: "/catalogo?categoria=android", nome: "Android" },
            { href: "/catalogo?categoria=fones", nome: "Fones" },
            { href: "/catalogo?categoria=carregadores", nome: "Carregadores" },
            { href: "/catalogo?categoria=capas", nome: "Capas" },
          ])}
          {col("Contato", [
            { href: wa, nome: "WhatsApp", ext: true },
            { href: linkInstagram(c?.instagram), nome: `Instagram ${c?.instagram || INSTAGRAM_PADRAO}`, ext: true },
          ])}
        </div>
      </div>
    </footer>
  );
}

/* botão flutuante do WhatsApp (quadrado, como o resto do site) */
export function WhatsU() {
  const { db, track } = useStore();
  if (!db) return null;
  return (
    <a
      href={linkWhatsApp(db)}
      target="_blank"
      onClick={() => track({ t: "wa", origem: "flutuante" })}
      className="fixed bottom-4 right-4 z-30 size-14 rounded-full bg-u-ink text-u-inv grid place-items-center hover:bg-u-acc transition-colors"
      aria-label="Chamar no WhatsApp"
    >
      <WaIcon size={24} />
    </a>
  );
}

/* ───────────── acordeão (página de produto) ───────────── */

export function Acordeao({ titulo, children, aberto: inicial = false }: { titulo: string; children: React.ReactNode; aberto?: boolean }) {
  const [aberto, setAberto] = useState(inicial);
  return (
    <div className="bg-u-card !rounded-[var(--r-md)] border border-u-line">
      <button onClick={() => setAberto((v) => !v)} className="w-full flex items-center justify-between p-3 text-left" aria-expanded={aberto}>
        {titulo}
        <span className={`text-u-acc text-[22px] leading-none transition-transform duration-300 ${aberto ? "-rotate-45" : ""}`}>+</span>
      </button>
      <div className={`grid transition-[grid-template-rows,opacity] duration-300 ${aberto ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
        <div className="overflow-hidden">
          <div className="px-3 pb-3 u-sm text-u-mute">{children}</div>
        </div>
      </div>
    </div>
  );
}

/* números que sobem ao aparecer */
export function Contador({ ate, sufixo = "+" }: { ate: number; sufixo?: string }) {
  const [ref, vis] = useVisivel<HTMLSpanElement>();
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!vis) return;
    const t0 = performance.now();
    let raf = 0;
    const passo = (t: number) => {
      const k = Math.min(1, (t - t0) / 1400);
      setV(Math.round(ate * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(passo);
    };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [vis, ate]);
  return (
    <span ref={ref}>
      {v.toLocaleString("pt-BR")}
      {sufixo}
    </span>
  );
}
