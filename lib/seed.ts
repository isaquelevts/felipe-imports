import type { Categoria, Condicao, DB, Entrada, Evento, Produto, Venda } from "./types";
import { DIA, buscar, slugify } from "./logic";

// Catálogo de exemplo + 60 dias de acessos/vendas simulados, só para o protótipo
// mostrar os relatórios funcionando. No painel dá pra "Restaurar exemplo" ou começar do zero.

type Base = {
  nome: string;
  marca: string;
  cat: Categoria;
  cond?: Condicao;
  gb?: string;
  cor?: string;
  hex?: string;
  bat?: number;
  preco: number;
  pix?: number;
  antigo?: number;
  custo: number;
  est: number;
  pop: number; // popularidade relativa (acessos)
  venda: number; // vendas/mês aproximadas
  entrada: number; // dias desde a última entrada
  destaque?: boolean;
  specs?: [string, string][];
  desc?: string;
};

const BASE: Base[] = [
  { nome: "iPhone 17 Pro Max", marca: "Apple", cat: "iphone", gb: "256 GB", cor: "Laranja Cósmico", hex: "#d9773a", preco: 10499, pix: 9899, custo: 8350, est: 4, pop: 10, venda: 7, entrada: 6, destaque: true, specs: [["Tela", "6,9\" Super Retina XDR, 120 Hz"], ["Chip", "A19 Pro"], ["Câmeras", "48 MP + 48 MP + 48 MP (zoom 8x)"], ["Bateria", "Até 37 h de vídeo"], ["Conector", "USB-C"]] },
  { nome: "iPhone 17 Pro", marca: "Apple", cat: "iphone", gb: "256 GB", cor: "Azul Intenso", hex: "#2e4a6b", preco: 9399, pix: 8899, custo: 7480, est: 3, pop: 7, venda: 5, entrada: 6, destaque: true, specs: [["Tela", "6,3\" Super Retina XDR, 120 Hz"], ["Chip", "A19 Pro"], ["Câmeras", "48 MP triplas"], ["Conector", "USB-C"]] },
  { nome: "iPhone 17", marca: "Apple", cat: "iphone", gb: "256 GB", cor: "Sálvia", hex: "#a7b59a", preco: 6999, pix: 6599, custo: 5520, est: 6, pop: 8, venda: 8, entrada: 12, destaque: true, specs: [["Tela", "6,3\" ProMotion 120 Hz"], ["Chip", "A19"], ["Câmeras", "48 MP + 48 MP"]] },
  { nome: "iPhone Air", marca: "Apple", cat: "iphone", gb: "256 GB", cor: "Azul Céu", hex: "#bcd3e6", preco: 8299, pix: 7799, custo: 6650, est: 3, pop: 5, venda: 1, entrada: 48, specs: [["Tela", "6,5\" ProMotion"], ["Espessura", "5,6 mm"], ["Chip", "A19 Pro"]] },
  { nome: "iPhone 16", marca: "Apple", cat: "iphone", gb: "128 GB", cor: "Ultramarino", hex: "#5465c9", preco: 4999, pix: 4699, antigo: 5499, custo: 3950, est: 7, pop: 9, venda: 9, entrada: 20, destaque: true },
  { nome: "iPhone 16 Pro Max", marca: "Apple", cat: "iphone", cond: "seminovo", gb: "256 GB", cor: "Titânio Deserto", hex: "#c6ae8f", bat: 92, preco: 6799, pix: 6399, custo: 5300, est: 2, pop: 8, venda: 4, entrada: 15 },
  { nome: "iPhone 15", marca: "Apple", cat: "iphone", gb: "128 GB", cor: "Rosa", hex: "#efd0d6", preco: 4199, pix: 3949, custo: 3300, est: 5, pop: 7, venda: 6, entrada: 25 },
  { nome: "iPhone 15 Pro", marca: "Apple", cat: "iphone", cond: "seminovo", gb: "128 GB", cor: "Titânio Natural", hex: "#b4aea4", bat: 88, preco: 4599, pix: 4299, custo: 3600, est: 2, pop: 6, venda: 3, entrada: 30 },
  { nome: "iPhone 14", marca: "Apple", cat: "iphone", cond: "seminovo", gb: "128 GB", cor: "Meia-noite", hex: "#2b2f36", bat: 86, preco: 2999, pix: 2799, custo: 2280, est: 3, pop: 6, venda: 4, entrada: 40 },
  { nome: "iPhone 13", marca: "Apple", cat: "iphone", cond: "seminovo", gb: "128 GB", cor: "Estelar", hex: "#ece4d8", bat: 84, preco: 2299, pix: 2149, custo: 1850, est: 4, pop: 5, venda: 0, entrada: 112 },
  { nome: "Galaxy S25 Ultra", marca: "Samsung", cat: "android", gb: "256 GB", cor: "Titânio Cinza", hex: "#6d6f73", preco: 6999, pix: 6599, custo: 5450, est: 3, pop: 6, venda: 3, entrada: 18, destaque: true, specs: [["Tela", "6,9\" Dynamic AMOLED 2X"], ["Processador", "Snapdragon 8 Elite"], ["Câmera", "200 MP"], ["S Pen", "Inclusa"]] },
  { nome: "Galaxy S25", marca: "Samsung", cat: "android", gb: "256 GB", cor: "Azul Gelo", hex: "#a9c3d6", preco: 4299, pix: 3999, custo: 3350, est: 2, pop: 3, venda: 1, entrada: 74 },
  { nome: "Galaxy A56 5G", marca: "Samsung", cat: "android", gb: "256 GB", cor: "Grafite", hex: "#3c3c3f", preco: 2199, pix: 2049, custo: 1640, est: 5, pop: 4, venda: 3, entrada: 35 },
  { nome: "Xiaomi Redmi Note 14 Pro", marca: "Xiaomi", cat: "android", gb: "256 GB", cor: "Roxo Lavanda", hex: "#9b8ac4", preco: 1899, pix: 1749, custo: 1320, est: 8, pop: 7, venda: 7, entrada: 10 },
  { nome: "Poco X7 Pro", marca: "Xiaomi", cat: "android", gb: "512 GB", cor: "Amarelo", hex: "#e2c13b", preco: 2299, pix: 2149, custo: 1690, est: 4, pop: 6, venda: 4, entrada: 22 },
  { nome: "Xiaomi 15", marca: "Xiaomi", cat: "android", gb: "512 GB", cor: "Verde", hex: "#5d7d66", preco: 4999, pix: 4699, custo: 3900, est: 2, pop: 2, venda: 0, entrada: 96 },
  { nome: "iPad 11ª geração (A16)", marca: "Apple", cat: "tablets", gb: "128 GB", cor: "Azul", hex: "#8fb1d6", preco: 3299, pix: 3099, custo: 2550, est: 3, pop: 4, venda: 2, entrada: 28 },
  { nome: "iPad Air M3 11\"", marca: "Apple", cat: "tablets", gb: "128 GB", cor: "Roxo", hex: "#b7a7cf", preco: 5299, pix: 4999, custo: 4150, est: 2, pop: 3, venda: 1, entrada: 55 },
  { nome: "Galaxy Tab S10 FE", marca: "Samsung", cat: "tablets", gb: "128 GB", cor: "Cinza", hex: "#8a8d91", preco: 2899, pix: 2699, custo: 2250, est: 3, pop: 1, venda: 0, entrada: 133 },
  { nome: "AirPods Pro 3", marca: "Apple", cat: "fones", cor: "Branco", hex: "#f2f2f2", preco: 2299, pix: 2149, custo: 1700, est: 9, pop: 8, venda: 10, entrada: 9, destaque: true },
  { nome: "AirPods 4 com cancelamento de ruído", marca: "Apple", cat: "fones", cor: "Branco", hex: "#f2f2f2", preco: 1499, pix: 1399, custo: 1080, est: 7, pop: 6, venda: 7, entrada: 14 },
  { nome: "Galaxy Buds3 Pro", marca: "Samsung", cat: "fones", cor: "Prata", hex: "#c9cacc", preco: 1299, pix: 1199, custo: 920, est: 4, pop: 2, venda: 1, entrada: 67 },
  { nome: "JBL Tune 520BT", marca: "JBL", cat: "fones", cor: "Preto", hex: "#1d1d1f", preco: 299, pix: 279, custo: 175, est: 12, pop: 3, venda: 6, entrada: 19 },
  { nome: "Apple Watch Series 11 46 mm", marca: "Apple", cat: "relogios", cor: "Preto Brilhante", hex: "#1f1f22", preco: 3999, pix: 3749, custo: 3050, est: 3, pop: 5, venda: 3, entrada: 21, destaque: true },
  { nome: "Apple Watch SE 3 44 mm", marca: "Apple", cat: "relogios", cor: "Meia-noite", hex: "#2b2f36", preco: 2399, pix: 2249, custo: 1800, est: 4, pop: 4, venda: 3, entrada: 26 },
  { nome: "Galaxy Watch8 44 mm", marca: "Samsung", cat: "relogios", cor: "Grafite", hex: "#3c3c3f", preco: 2199, pix: 2049, custo: 1700, est: 2, pop: 2, venda: 0, entrada: 88 },
  { nome: "Redmi Watch 5", marca: "Xiaomi", cat: "relogios", cor: "Preto", hex: "#1d1d1f", preco: 599, pix: 549, custo: 380, est: 6, pop: 3, venda: 3, entrada: 33 },
  { nome: "Fonte Apple 20 W USB-C", marca: "Apple", cat: "carregadores", cor: "Branco", hex: "#f2f2f2", preco: 179, pix: 159, custo: 85, est: 30, pop: 5, venda: 22, entrada: 7 },
  { nome: "Cabo USB-C para USB-C 1 m", marca: "Apple", cat: "carregadores", cor: "Branco", hex: "#f2f2f2", preco: 149, pix: 129, custo: 60, est: 35, pop: 4, venda: 18, entrada: 7 },
  { nome: "Carregador MagSafe 25 W", marca: "Apple", cat: "carregadores", cor: "Branco", hex: "#f2f2f2", preco: 399, pix: 369, custo: 230, est: 8, pop: 3, venda: 5, entrada: 16 },
  { nome: "Bateria portátil MagSafe 5.000 mAh", marca: "Baseus", cat: "carregadores", cor: "Branco", hex: "#efefef", preco: 249, pix: 229, custo: 120, est: 10, pop: 3, venda: 6, entrada: 13 },
  { nome: "Fonte Samsung 25 W", marca: "Samsung", cat: "carregadores", cor: "Preto", hex: "#1d1d1f", preco: 129, pix: 119, custo: 55, est: 14, pop: 2, venda: 6, entrada: 24 },
  { nome: "Capa de silicone MagSafe iPhone 17 Pro Max", marca: "Apple", cat: "capas", cor: "Laranja", hex: "#e58a52", preco: 199, pix: 179, custo: 70, est: 15, pop: 4, venda: 12, entrada: 6 },
  { nome: "Capa transparente MagSafe iPhone 17", marca: "Apple", cat: "capas", cor: "Transparente", hex: "#e6eef2", preco: 149, pix: 129, custo: 45, est: 18, pop: 3, venda: 10, entrada: 6 },
  { nome: "Película de vidro 3D iPhone (todos os modelos)", marca: "Genérica", cat: "capas", preco: 59, pix: 49, custo: 9, est: 80, pop: 4, venda: 40, entrada: 11 },
  { nome: "Capa anti-impacto Galaxy S24", marca: "Genérica", cat: "capas", cor: "Preto", hex: "#1d1d1f", preco: 79, pix: 69, custo: 18, est: 20, pop: 1, venda: 0, entrada: 140 },
  { nome: "AirTag (pacote com 4)", marca: "Apple", cat: "outros", cor: "Branco", hex: "#f2f2f2", preco: 799, pix: 749, custo: 560, est: 5, pop: 3, venda: 3, entrada: 27 },
  { nome: "Apple Pencil USB-C", marca: "Apple", cat: "outros", cor: "Branco", hex: "#f2f2f2", preco: 699, pix: 649, custo: 520, est: 4, pop: 1, venda: 0, entrada: 102 },
  { nome: "Suporte veicular MagSafe", marca: "Baseus", cat: "outros", cor: "Preto", hex: "#1d1d1f", preco: 149, pix: 129, custo: 55, est: 9, pop: 2, venda: 4, entrada: 30 },
  { nome: "JBL Go 4", marca: "JBL", cat: "outros", cor: "Azul", hex: "#3f6fb3", preco: 349, pix: 319, custo: 210, est: 6, pop: 2, venda: 3, entrada: 38 },
];

const BUSCAS: [string, number][] = [
  ["iphone 17 pro max", 14], ["iphone 17", 10], ["iphone 16", 9], ["airpods", 8], ["iphone 15", 7],
  ["iphone 13", 6], ["seminovo", 5], ["redmi note 14", 5], ["s25 ultra", 4], ["apple watch", 4],
  ["carregador", 4], ["capa 17 pro max", 3], ["película", 3], ["ipad", 3], ["poco", 2],
  // procurados que a loja não tem — o relatório "buscas sem resultado" mostra isso
  ["iphone 12", 6], ["airpods max", 4], ["ps5", 3], ["pixel 9", 2], ["iphone 11", 4], ["s24 fe", 2], ["macbook", 3],
];

// gerador previsível, pra o exemplo ser sempre igual
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

function sorteio<T>(r: () => number, itens: T[], peso: (x: T) => number) {
  const total = itens.reduce((s, x) => s + peso(x), 0);
  let alvo = r() * total;
  for (const x of itens) {
    alvo -= peso(x);
    if (alvo <= 0) return x;
  }
  return itens[itens.length - 1];
}

export const CONFIG_PADRAO: DB["config"] = {
  nomeLoja: "Felipe Imports",
  whatsapp: "5511999999999",
  mensagemProduto: "Olá! Vi no site e tenho interesse no {produto} por {preco}. Ainda está disponível? {link}",
  mensagemGeral: "Olá! Vim pelo site da Felipe Imports e queria tirar uma dúvida.",
  instagram: "@felipeimportsoficial",
  endereco: "Rua Exemplo, 123 — Centro, São Paulo/SP",
  horario: "Seg a sáb, das 9h às 19h",
  diasParado: 60,
};

export function seed(agora = Date.now()): DB {
  const r = rng(42);
  const iso = (diasAtras: number) => new Date(agora - diasAtras * DIA - Math.floor(r() * 10 * 3600_000)).toISOString();

  const produtos: Produto[] = BASE.map((b, i) => {
    const cond = b.cond ?? "lacrado";
    const nomeSlug = [b.nome, b.gb, b.cor, cond === "seminovo" ? "seminovo" : ""].filter(Boolean).join(" ");
    return {
      id: "p" + (i + 1),
      slug: slugify(nomeSlug),
      nome: b.nome,
      marca: b.marca,
      categoria: b.cat,
      condicao: cond,
      armazenamento: b.gb,
      cor: b.cor,
      corHex: b.hex,
      saudeBateria: b.bat,
      preco: b.preco,
      precoPix: b.pix,
      precoAntigo: b.antigo,
      parcelas: b.preco >= 500 ? 12 : b.preco >= 150 ? 3 : 0,
      custo: b.custo,
      estoque: b.est,
      estoqueMinimo: b.preco > 1000 ? 1 : 5,
      garantiaMeses: cond === "seminovo" ? 3 : b.marca === "Genérica" ? 1 : 12,
      descricao:
        b.desc ??
        (cond === "seminovo"
          ? `${b.nome} seminovo revisado, sem marcas de uso relevantes, com saúde de bateria de ${b.bat}%. Acompanha cabo. Testado peça por peça antes da venda.`
          : `${b.nome} ${cond === "lacrado" ? "novo, lacrado na caixa" : ""}, original, com nota e garantia Felipe Imports. Pronta entrega.`),
      specs: (b.specs ?? []).map(([k, v]) => ({ k, v })),
      imagens: [],
      destaque: !!b.destaque,
      ativo: true,
      criadoEm: iso(Math.max(b.entrada, 150)),
      ultimaEntradaEm: iso(b.entrada),
    };
  });

  const vendas: Venda[] = [];
  const entradas: Entrada[] = [];
  const canais: Venda["canal"][] = ["whatsapp", "whatsapp", "whatsapp", "loja", "instagram"];
  produtos.forEach((p, i) => {
    const b = BASE[i];
    entradas.push({ id: "e" + p.id, produtoId: p.id, qtd: b.est + Math.round(b.venda * 1.5), custo: p.custo, em: p.ultimaEntradaEm });
    // vendas espalhadas nos últimos 90 dias (itens "parados" não vendem desde a entrada)
    const total = Math.round((b.venda * 90) / 30);
    for (let k = 0; k < total; k++) {
      const d = Math.floor(r() * 90);
      if (b.venda <= 1 && d < b.entrada) continue;
      vendas.push({
        id: `v${p.id}-${k}`,
        produtoId: p.id,
        qtd: 1,
        valor: r() < 0.7 ? (p.precoPix ?? p.preco) : p.preco,
        em: iso(d),
        canal: canais[Math.floor(r() * canais.length)],
      });
    }
  });

  // acessos simulados (60 dias)
  const eventos: Evento[] = [];
  for (let d = 59; d >= 0; d--) {
    const dia = new Date(agora - d * DIA);
    const fds = dia.getDay() === 0 ? 0.6 : dia.getDay() === 6 ? 1.2 : 1;
    const tendencia = 0.75 + (0.5 * (59 - d)) / 59; // site crescendo
    const sessoes = Math.round((45 + r() * 30) * fds * tendencia);
    for (let s = 0; s < sessoes; s++) {
      const sid = `s${d}-${s}`;
      const base = agora - d * DIA - Math.floor(r() * 14 * 3600_000);
      let t = base;
      const em = () => new Date((t += 20_000 + r() * 90_000)).toISOString();
      eventos.push({ t: "visita", s: sid, em: em(), pg: "/" });
      if (r() < 0.32) {
        const [q] = sorteio(r, BUSCAS, (x) => x[1]);
        eventos.push({ t: "busca", q, n: buscar(produtos, q).length, s: sid, em: em() });
      }
      const nViews = 1 + Math.floor(r() * 3);
      for (let v = 0; v < nViews; v++) {
        const p = sorteio(r, produtos, (x) => BASE[produtos.indexOf(x)].pop);
        eventos.push({ t: "view", p: p.id, s: sid, em: em() });
        const chance = 0.05 + Math.min(0.08, BASE[produtos.indexOf(p)].venda / 150);
        if (r() < chance) eventos.push({ t: "wa", p: p.id, s: sid, em: em(), origem: "produto" });
      }
      if (r() < 0.015) eventos.push({ t: "wa", s: sid, em: em(), origem: "flutuante" });
    }
  }
  eventos.sort((a, b) => (a.em < b.em ? -1 : 1));

  return { produtos, vendas, entradas, eventos, config: { ...CONFIG_PADRAO } };
}

export function bancoVazio(): DB {
  return { produtos: [], vendas: [], entradas: [], eventos: [], config: { ...CONFIG_PADRAO } };
}
