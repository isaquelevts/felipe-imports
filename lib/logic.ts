import type { DB, Evento, Produto } from "./types";
import { curtoCategoria, nomeCategoria, nomeCondicao } from "./types";

export const DIA = 86_400_000;

export const brl = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: v % 1 ? 2 : 0 });

export const num = (v: number) => v.toLocaleString("pt-BR");
export const pct = (v: number, casas = 1) => `${(v * 100).toLocaleString("pt-BR", { maximumFractionDigits: casas })}%`;

export const diasDesde = (iso: string, agora = Date.now()) => Math.max(0, Math.floor((agora - new Date(iso).getTime()) / DIA));

export const dataCurta = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).replace(".", "");

export function normalizar(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function slugify(s: string) {
  return normalizar(s).replace(/ /g, "-");
}

function textoBusca(p: Produto) {
  return normalizar(
    [p.nome, p.marca, p.armazenamento, p.cor, nomeCategoria(p.categoria), curtoCategoria(p.categoria), nomeCondicao(p.condicao)]
      .filter(Boolean)
      .join(" ")
  ).replace(/(\d+) gb/g, "$1gb $1 gb");
}

/** Busca simples: todas as palavras precisam aparecer (ignora acento, caixa e "gb" colado ou separado). */
export function buscar(produtos: Produto[], q: string) {
  const termos = normalizar(q).replace(/(\d+)gb/g, "$1 gb").split(" ").filter((t) => t && t !== "de");
  if (!termos.length) return produtos;
  return produtos.filter((p) => {
    const t = textoBusca(p);
    return termos.every((x) => t.includes(x));
  });
}

export const visiveis = (db: DB) => db.produtos.filter((p) => p.ativo);

export function linkWhatsApp(db: DB, p?: Produto, url?: string) {
  const { config } = db;
  const texto = p
    ? config.mensagemProduto
        .replace("{produto}", `${p.nome}${p.armazenamento ? " " + p.armazenamento : ""}${p.cor ? " " + p.cor : ""} (${nomeCondicao(p.condicao)})`)
        .replace("{preco}", brl(p.precoPix ?? p.preco))
        .replace("{link}", url ?? "")
    : config.mensagemGeral;
  return `https://wa.me/${config.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(texto.trim())}`;
}

export const margem = (p: Produto) => (p.preco > 0 ? (p.preco - p.custo) / p.preco : 0);

/* ---------- estoque ---------- */

export type InfoEstoque = {
  p: Produto;
  ultimaVenda?: string;
  diasParado: number; // dias desde a última venda (ou desde a entrada, se a entrada for mais nova)
  vendidos30: number;
  vendidos90: number;
  coberturaDias: number | null; // quantos dias o estoque dura no ritmo atual
  valorCusto: number;
  valorVenda: number;
};

export function infoEstoque(db: DB, agora = Date.now()): InfoEstoque[] {
  const porProduto = new Map<string, { ultima?: string; v30: number; v90: number }>();
  for (const v of db.vendas) {
    const cur = porProduto.get(v.produtoId) ?? { v30: 0, v90: 0 };
    if (!cur.ultima || v.em > cur.ultima) cur.ultima = v.em;
    const d = diasDesde(v.em, agora);
    if (d <= 30) cur.v30 += v.qtd;
    if (d <= 90) cur.v90 += v.qtd;
    porProduto.set(v.produtoId, cur);
  }
  return db.produtos.map((p) => {
    const x = porProduto.get(p.id) ?? { v30: 0, v90: 0 };
    const ref = x.ultima && x.ultima > p.ultimaEntradaEm ? x.ultima : p.ultimaEntradaEm;
    const ritmoDia = x.v90 / 90;
    return {
      p,
      ultimaVenda: x.ultima,
      diasParado: diasDesde(ref, agora),
      vendidos30: x.v30,
      vendidos90: x.v90,
      coberturaDias: ritmoDia > 0 ? Math.round(p.estoque / ritmoDia) : null,
      valorCusto: p.estoque * p.custo,
      valorVenda: p.estoque * p.preco,
    };
  });
}

export const FAIXAS_PARADO = [
  { nome: "Até 30 dias", de: 0, ate: 30 },
  { nome: "31 a 60", de: 31, ate: 60 },
  { nome: "61 a 90", de: 61, ate: 90 },
  { nome: "Mais de 90", de: 91, ate: Infinity },
];

/* ---------- acessos e buscas ---------- */

export type Periodo = 7 | 30 | 60 | 90;

export function eventosNoPeriodo(eventos: Evento[], dias: number, agora = Date.now()) {
  const corte = new Date(agora - dias * DIA).toISOString();
  return eventos.filter((e) => e.em >= corte);
}

export function serieDiaria(eventos: Evento[], dias: number, filtro: (e: Evento) => boolean, agora = Date.now()) {
  const hoje = new Date(agora);
  hoje.setHours(0, 0, 0, 0);
  const pontos: { dia: string; v: number }[] = [];
  const idx = new Map<string, number>();
  for (let i = dias - 1; i >= 0; i--) {
    const d = new Date(hoje.getTime() - i * DIA);
    const k = d.toLocaleDateString("sv-SE");
    idx.set(k, pontos.length);
    pontos.push({ dia: d.toISOString(), v: 0 });
  }
  for (const e of eventos) {
    if (!filtro(e)) continue;
    const k = new Date(e.em).toLocaleDateString("sv-SE");
    const i = idx.get(k);
    if (i !== undefined) pontos[i].v++;
  }
  return pontos;
}

export type RankProduto = { p: Produto; views: number; wa: number; conversao: number };

export function rankingProdutos(db: DB, eventos: Evento[]): RankProduto[] {
  const views = new Map<string, number>();
  const wa = new Map<string, number>();
  for (const e of eventos) {
    if (e.t === "view") views.set(e.p, (views.get(e.p) ?? 0) + 1);
    if (e.t === "wa" && e.p) wa.set(e.p, (wa.get(e.p) ?? 0) + 1);
  }
  return db.produtos
    .map((p) => {
      const v = views.get(p.id) ?? 0;
      const w = wa.get(p.id) ?? 0;
      return { p, views: v, wa: w, conversao: v ? w / v : 0 };
    })
    .sort((a, b) => b.views - a.views);
}

export type RankBusca = { termo: string; vezes: number; semResultado: number; ultima: string };

export function rankingBuscas(eventos: Evento[]): RankBusca[] {
  const m = new Map<string, RankBusca & { exemplo: string }>();
  for (const e of eventos) {
    if (e.t !== "busca") continue;
    const k = normalizar(e.q);
    if (!k) continue;
    const cur = m.get(k) ?? { termo: e.q.trim(), exemplo: e.q, vezes: 0, semResultado: 0, ultima: e.em };
    cur.vezes++;
    if (e.n === 0) cur.semResultado++;
    if (e.em > cur.ultima) cur.ultima = e.em;
    m.set(k, cur);
  }
  return [...m.values()].sort((a, b) => b.vezes - a.vezes);
}

export function resumoPeriodo(eventos: Evento[]) {
  const sessoes = new Set<string>();
  let views = 0,
    wa = 0,
    buscas = 0,
    buscasVazias = 0;
  for (const e of eventos) {
    sessoes.add(e.s);
    if (e.t === "view") views++;
    else if (e.t === "wa") wa++;
    else if (e.t === "busca") {
      buscas++;
      if (e.n === 0) buscasVazias++;
    }
  }
  return { visitantes: sessoes.size, views, wa, buscas, buscasVazias, conversao: sessoes.size ? wa / sessoes.size : 0 };
}

export function viewsPorCategoria(db: DB, eventos: Evento[]) {
  const cat = new Map(db.produtos.map((p) => [p.id, p.categoria]));
  const m = new Map<string, number>();
  for (const e of eventos) if (e.t === "view") {
    const c = cat.get(e.p);
    if (c) m.set(c, (m.get(c) ?? 0) + 1);
  }
  return [...m.entries()].map(([c, v]) => ({ c, v })).sort((a, b) => b.v - a.v);
}
