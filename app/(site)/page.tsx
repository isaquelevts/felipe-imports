"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BadgeCheck, Cable, Headphones, ShieldCheck, Smartphone, Sparkles, Star, Truck } from "lucide-react";
import { AviseMe, Cabecalho, CardU, Contador, Depoimentos, Imagem, Rv } from "@/components/uncover";
import { useStore } from "@/lib/store";
import { diasDesde, eventosNoPeriodo, rankingProdutos, visiveis } from "@/lib/logic";
import type { Categoria } from "@/lib/types";

const CATS: { nome: string; href: string; cats: Categoria[]; img: string }[] = [
  { nome: "iPhone", href: "/catalogo?categoria=iphone", cats: ["iphone"], img: "Foto de categoria — iPhone" },
  { nome: "Samsung, Xiaomi e outros", href: "/catalogo?categoria=android", cats: ["android"], img: "Foto de categoria — Android" },
  { nome: "Fones, relógios e tablets", href: "/catalogo?categoria=fones", cats: ["fones", "relogios", "tablets"], img: "Foto de categoria — fones / Apple Watch" },
  { nome: "Carregadores, capas e acessórios", href: "/catalogo?acessorios=1", cats: ["carregadores", "capas", "outros"], img: "Foto de categoria — carregador, cabo e capinha" },
];

const ABAS = [
  { id: "todos", nome: "Todos", icon: Sparkles },
  { id: "novos", nome: "Lançamentos", icon: Star },
  { id: "celulares", nome: "Celulares", icon: Smartphone },
  { id: "acessorios", nome: "Acessórios", icon: Cable },
  { id: "fones", nome: "Fones", icon: Headphones },
] as const;

export default function Home() {
  const { db } = useStore();
  const [aba, setAba] = useState<(typeof ABAS)[number]["id"]>("todos");

  const ativos = useMemo(() => (db ? visiveis(db) : []), [db]);
  const pop = useMemo(() => {
    if (!db) return new Map<string, number>();
    return new Map(rankingProdutos(db, eventosNoPeriodo(db.eventos, 30)).map((r) => [r.p.id, r.views]));
  }, [db]);

  if (!db) return null;

  const porPop = [...ativos].sort((a, b) => Number(b.destaque) - Number(a.destaque) || (pop.get(b.id) ?? 0) - (pop.get(a.id) ?? 0));
  const lista = porPop
    .filter((p) => {
      if (aba === "novos") return p.condicao === "lacrado" && diasDesde(p.ultimaEntradaEm) <= 14;
      if (aba === "celulares") return p.categoria === "iphone" || p.categoria === "android";
      if (aba === "acessorios") return ["carregadores", "capas", "outros"].includes(p.categoria);
      if (aba === "fones") return p.categoria === "fones";
      return true;
    })
    .slice(0, 8);

  return (
    <>
      {/* herói + categorias */}
      <section className="u-sec !pt-[110px] md:!pt-[130px]">
        <Cabecalho nivel={1} titulo="Os importados [mais desejados] com garantia de verdade." texto="iPhone, Samsung, Xiaomi, fones, relógios, carregadores e capinhas. Originais, com nota e preço especial no Pix." />
        <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5 md:gap-3">
          {CATS.map((c, i) => {
            const n = ativos.filter((p) => c.cats.includes(p.categoria)).length;
            return (
              <Rv key={c.nome} delay={i * 80}>
                <Link href={c.href} className="u-card block bg-u-card">
                  <div className="aspect-square overflow-hidden">
                    <div className="u-card-img w-full h-full">
                      <Imagem rotulo={c.img} medida="quadrada · fundo claro" className="!border-0 !bg-u-ph" />
                    </div>
                  </div>
                  <div className="p-5 grid gap-1">
                    <p className="u-h5">{c.nome}</p>
                    <p className="u-sm text-u-mute">{n} {n === 1 ? "produto" : "produtos"}</p>
                  </div>
                </Link>
              </Rv>
            );
          })}
        </div>
      </section>

      {/* mais procurados */}
      <section id="mais-procurados" className="u-sec">
        <div className="u-wrap">
          <Cabecalho chip="Mais procurados" titulo="Os [queridinhos] da loja nesta semana." texto="Os modelos que mais gente está olhando e pedindo no WhatsApp." />
          <div className="mt-10 -mx-3 px-3 flex md:justify-center gap-1 overflow-x-auto no-scrollbar">
            {ABAS.map((a) => (
              <button key={a.id} onClick={() => setAba(a.id)} data-on={aba === a.id} className="u-tab">
                <a.icon size={14} strokeWidth={1.5} /> {a.nome}
              </button>
            ))}
          </div>
          <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 md:gap-3">
            {lista.map((p) => (
              <CardU key={p.id} p={p} novo={p.condicao === "lacrado" && diasDesde(p.ultimaEntradaEm) <= 10} />
            ))}
          </div>
          <div className="mt-6 flex justify-center">
            <Link href="/catalogo" className="u-btn">Ver catálogo completo</Link>
          </div>
        </div>
      </section>

      <Depoimentos />

      {/* sobre */}
      <section className="u-sec">
        <div className="u-wrap">
          <Cabecalho chip="Sobre a loja" titulo="Importado [sem dor de cabeça]." texto="Procedência conferida, aparelho testado na sua frente e alguém de verdade pra te atender antes e depois da compra." />
          <div className="mt-12 grid lg:grid-cols-2 gap-3">
            <Rv className="h-[260px] md:h-[340px] rounded-[var(--r-lg)] overflow-hidden">
              <Imagem rotulo="Foto da loja / do Felipe atendendo" medida="628 × 400" className="!border-0 !bg-u-card" />
            </Rv>
            <div className="grid gap-3">
              {[
                { icon: ShieldCheck, t: "Garantia por escrito", d: "Lacrados com garantia de 12 meses e seminovos com 3 meses, tudo no papel." },
                { icon: BadgeCheck, t: "Originais com procedência", d: "Aparelhos conferidos pelo IMEI e testados antes de sair da loja." },
              ].map((f, i) => (
                <Rv key={f.t} delay={i * 100} className="bg-u-card p-6 grid content-start gap-2">
                  <f.icon size={27} strokeWidth={1.25} className="text-u-acc" />
                  <p className="u-h4 mt-1">{f.t}</p>
                  <p className="text-u-mute leading-[1.3]">{f.d}</p>
                </Rv>
              ))}
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { n: 5, s: "+", t: "anos no mercado" },
              { n: 3000, s: "+", t: "clientes atendidos" },
              { n: ativos.length, s: "", t: "produtos no catálogo" },
              { n: 12, s: " meses", t: "de garantia nos lacrados" },
            ].map((x, i) => (
              <Rv key={x.t} delay={i * 80} className="bg-u-card p-6 grid gap-4">
                <p className="text-[28px] leading-[1.2] text-u-acc tracking-[-0.02em]">
                  <Contador ate={x.n} sufixo={x.s} />
                </p>
                <p className="u-h5 text-u-mute">{x.t}</p>
              </Rv>
            ))}
          </div>
        </div>
      </section>

      {/* como comprar (no lugar do blog) */}
      <section className="u-sec">
        <div className="u-wrap">
          <Cabecalho chip="Como comprar" titulo="Do site pro seu bolso em [3 passos]." texto="Sem carrinho, sem cadastro. Você escolhe aqui e fecha com a gente no WhatsApp." />
          <div className="mt-11 grid md:grid-cols-3 gap-3">
            {[
              { t: "1. Escolha o modelo", d: "Navegue pelo catálogo, filtre por marca, memória e preço.", img: "Print do catálogo no celular" },
              { t: "2. Chame no WhatsApp", d: "A mensagem já vai com o modelo e o preço. A gente confirma estoque na hora.", img: "Print da conversa no WhatsApp" },
              { t: "3. Retire ou receba", d: "Pague no Pix ou parcele no cartão. Retire na loja ou receba em casa.", img: "Foto de entrega / sacola da loja" },
            ].map((c, i) => (
              <Rv key={c.t} delay={i * 100} className="bg-u-card">
                <div className="aspect-[1.38/1]">
                  <Imagem rotulo={c.img} medida="414 × 300" className="!border-0 !border-b !border-dashed" />
                </div>
                <div className="p-4 grid gap-1">
                  <p className="u-h5">{c.t}</p>
                  <p className="text-u-mute leading-[1.3]">{c.d}</p>
                </div>
              </Rv>
            ))}
          </div>
          <div className="mt-6 flex justify-center">
            <Link href="/catalogo" className="u-btn">
              <Truck size={16} strokeWidth={1.5} /> Começar pelo catálogo
            </Link>
          </div>
        </div>
      </section>

      <AviseMe />
    </>
  );
}
