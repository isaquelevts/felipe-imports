export type Categoria =
  | "iphone"
  | "android"
  | "tablets"
  | "fones"
  | "relogios"
  | "carregadores"
  | "capas"
  | "outros";

export type Condicao = "lacrado" | "seminovo" | "vitrine";

export type Produto = {
  id: string;
  slug: string;
  nome: string;
  marca: string;
  categoria: Categoria;
  condicao: Condicao;
  armazenamento?: string; // "256 GB"
  cor?: string; // nome da cor
  corHex?: string; // usado na ilustração quando não há foto
  saudeBateria?: number; // seminovos (%)
  preco: number; // preço cheio / cartão
  precoPix?: number; // preço à vista
  precoAntigo?: number; // riscado
  parcelas: number; // máx. de parcelas sem juros (0 = não informar)
  custo: number; // só o painel vê
  estoque: number;
  estoqueMinimo: number;
  garantiaMeses: number;
  descricao: string;
  specs: { k: string; v: string }[];
  imagens: string[]; // URLs ou data URLs
  destaque: boolean;
  ativo: boolean;
  criadoEm: string; // ISO
  ultimaEntradaEm: string; // ISO — última vez que chegou mercadoria
};

export type Venda = {
  id: string;
  produtoId: string;
  qtd: number;
  valor: number; // valor unitário de venda
  em: string; // ISO
  canal: "whatsapp" | "loja" | "instagram" | "outro";
};

export type Entrada = {
  id: string;
  produtoId: string;
  qtd: number;
  custo: number; // custo unitário do lote
  em: string;
};

export type Evento =
  | { t: "view"; p: string; s: string; em: string } // abriu a página do produto
  | { t: "wa"; p?: string; s: string; em: string; origem: string } // clicou p/ WhatsApp
  | { t: "busca"; q: string; n: number; s: string; em: string } // pesquisou (n = resultados)
  | { t: "visita"; s: string; em: string; pg: string }; // abriu qualquer página do site

export type Config = {
  nomeLoja: string;
  whatsapp: string; // só números, com DDI: 5511999999999
  mensagemProduto: string; // {produto} {preco} {link}
  mensagemGeral: string;
  instagram: string;
  endereco: string;
  horario: string;
  diasParado: number; // a partir de quantos dias sem venda o item é "parado"
};

export type DB = {
  produtos: Produto[];
  vendas: Venda[];
  entradas: Entrada[];
  eventos: Evento[];
  config: Config;
};

export const CATEGORIAS: { id: Categoria; nome: string; curto: string }[] = [
  { id: "iphone", nome: "iPhone", curto: "iPhone" },
  { id: "android", nome: "Samsung, Xiaomi e outros", curto: "Android" },
  { id: "tablets", nome: "iPad e tablets", curto: "Tablets" },
  { id: "fones", nome: "Fones e AirPods", curto: "Fones" },
  { id: "relogios", nome: "Smartwatches", curto: "Relógios" },
  { id: "carregadores", nome: "Carregadores e cabos", curto: "Carregadores" },
  { id: "capas", nome: "Capas e películas", curto: "Capas" },
  { id: "outros", nome: "Outros acessórios", curto: "Outros" },
];

export const CONDICOES: { id: Condicao; nome: string }[] = [
  { id: "lacrado", nome: "Novo lacrado" },
  { id: "vitrine", nome: "Vitrine (sem uso)" },
  { id: "seminovo", nome: "Seminovo" },
];

export const nomeCategoria = (c: Categoria) => CATEGORIAS.find((x) => x.id === c)?.nome ?? c;
export const curtoCategoria = (c: Categoria) => CATEGORIAS.find((x) => x.id === c)?.curto ?? c;
export const nomeCondicao = (c: Condicao) => CONDICOES.find((x) => x.id === c)?.nome ?? c;
