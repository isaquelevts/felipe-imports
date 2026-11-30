"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BarrasRanking, ColunasDiarias } from "@/components/charts";
import { Cabecalho, Kpi, Secao, SeletorPeriodo } from "@/components/ui";
import { useStore } from "@/lib/store";
import { dataCurta, eventosNoPeriodo, num, pct, rankingBuscas, rankingProdutos, resumoPeriodo, serieDiaria, viewsPorCategoria } from "@/lib/logic";
import { nomeCategoria, type Categoria } from "@/lib/types";

const ORIGENS: Record<string, string> = {
  produto: "Botão na página do produto",
  flutuante: "Botão flutuante",
  rodape: "Rodapé",
  "home-heroi": "Topo da página inicial",
  "home-encomenda": "“Não achou?” na inicial",
  "busca-vazia": "Busca sem resultado",
};

type Ordem = "views" | "wa" | "conversao";

export default function AcessosPage() {
  const { db } = useStore();
  const [dias, setDias] = useState(30);
  const [ordem, setOrdem] = useState<Ordem>("views");
  const [soVazias, setSoVazias] = useState(false);

  const d = useMemo(() => {
    if (!db) return null;
    const ev = eventosNoPeriodo(db.eventos, dias);
    const origens = new Map<string, number>();
    for (const e of ev) if (e.t === "wa") origens.set(e.origem, (origens.get(e.origem) ?? 0) + 1);
    return {
      r: resumoPeriodo(ev),
      serieViews: serieDiaria(ev, dias, (e) => e.t === "view"),
      serieBuscas: serieDiaria(ev, dias, (e) => e.t === "busca"),
      produtos: rankingProdutos(db, ev).filter((x) => x.views > 0 || x.wa > 0),
      buscas: rankingBuscas(ev),
      categorias: viewsPorCategoria(db, ev),
      origens: [...origens.entries()].sort((a, b) => b[1] - a[1]),
    };
  }, [db, dias]);

  if (!db || !d) return null;
  const produtos = [...d.produtos].sort((a, b) => b[ordem] - a[ordem] || b.views - a.views);
  const buscas = soVazias ? d.buscas.filter((b) => b.semResultado > 0) : d.buscas;

  return (
    <div className="max-w-7xl">
      <Cabecalho titulo="Acessos e buscas" desc="O que as pessoas olham, procuram e clicam no site.">
        <SeletorPeriodo valor={dias} onChange={setDias} />
      </Cabecalho>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Kpi titulo="Visitantes" valor={num(d.r.visitantes)} sub={`${num(d.r.views)} produtos vistos`} />
        <Kpi titulo="Cliques no WhatsApp" valor={num(d.r.wa)} sub={`${pct(d.r.conversao)} dos visitantes`} />
        <Kpi titulo="Pesquisas feitas" valor={num(d.r.buscas)} sub={`${d.buscas.length} termos diferentes`} />
        <Kpi titulo="Pesquisas sem resultado" valor={num(d.r.buscasVazias)} sub={d.r.buscas ? `${pct(d.r.buscasVazias / d.r.buscas, 0)} das pesquisas` : undefined} />
      </div>

      <div className="grid lg:grid-cols-2 gap-3 mt-3">
        <Secao titulo="Produtos vistos por dia">
          <ColunasDiarias pontos={d.serieViews} rotulo="produtos vistos" cor="var(--blue)" />
        </Secao>
        <Secao titulo="Pesquisas por dia">
          <ColunasDiarias pontos={d.serieBuscas} rotulo="pesquisas" cor="#6250d6" />
        </Secao>
      </div>

      <div className="grid lg:grid-cols-[1.6fr_1fr] gap-3 mt-3">
        <Secao
          titulo="Produtos mais acessados"
          desc="Muitos acessos e poucos cliques no WhatsApp costuma ser preço ou falta de foto."
          acao={
            <select value={ordem} onChange={(e) => setOrdem(e.target.value as Ordem)} className="input !w-auto !py-1.5 text-sm">
              <option value="views">Mais acessados</option>
              <option value="wa">Mais cliques no WhatsApp</option>
              <option value="conversao">Maior conversão</option>
            </select>
          }
        >
          <div className="overflow-x-auto -mx-4 md:-mx-5">
            <table className="tabela w-full min-w-[560px]">
              <thead>
                <tr><th className="!pl-4 md:!pl-5">#</th><th>Produto</th><th className="!text-right">Acessos</th><th className="!text-right">WhatsApp</th><th className="!text-right">Conversão</th><th className="!text-right !pr-4 md:!pr-5">Estoque</th></tr>
              </thead>
              <tbody>
                {produtos.slice(0, 25).map((x, i) => (
                  <tr key={x.p.id}>
                    <td className="!pl-4 md:!pl-5 text-mute num">{i + 1}</td>
                    <td><Link href={`/painel/produtos/${x.p.id}`} className="hover:underline font-medium">{x.p.nome} {x.p.armazenamento}</Link></td>
                    <td className="text-right num">{num(x.views)}</td>
                    <td className="text-right num">{num(x.wa)}</td>
                    <td className="text-right num">{pct(x.conversao)}</td>
                    <td className={`text-right num !pr-4 md:!pr-5 ${x.p.estoque <= 0 ? "text-red font-semibold" : ""}`}>{x.p.estoque}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Secao>

        <div className="space-y-3">
          <Secao titulo="Categorias mais vistas">
            <BarrasRanking itens={d.categorias.map((c) => ({ id: c.c, rotulo: nomeCategoria(c.c as Categoria), v: c.v }))} />
          </Secao>
          <Secao titulo="De onde vêm os cliques no WhatsApp">
            <BarrasRanking cor="var(--aqua)" itens={d.origens.map(([o, v]) => ({ id: o, rotulo: ORIGENS[o] ?? o, v }))} />
          </Secao>
        </div>
      </div>

      <Secao
        className="mt-3"
        titulo="O que as pessoas pesquisaram"
        desc="Termos sem resultado são produtos que o público quer e o site não tem — boa lista de compras."
        acao={
          <label className="flex items-center gap-2 text-sm cursor-pointer whitespace-nowrap">
            <input type="checkbox" checked={soVazias} onChange={(e) => setSoVazias(e.target.checked)} className="size-4 accent-[#121314]" />
            Só sem resultado
          </label>
        }
      >
        <div className="overflow-x-auto -mx-4 md:-mx-5">
          <table className="tabela w-full min-w-[520px]">
            <thead>
              <tr><th className="!pl-4 md:!pl-5">Termo</th><th className="!text-right">Vezes</th><th className="!text-right">Sem resultado</th><th>Última vez</th><th className="!pr-4 md:!pr-5" /></tr>
            </thead>
            <tbody>
              {buscas.slice(0, 40).map((b) => (
                <tr key={b.termo}>
                  <td className="!pl-4 md:!pl-5 font-medium">
                    {b.termo}
                    {b.semResultado === b.vezes && <span className="chip bg-[#fbe3e1] text-[#9b2a22] ml-2">não temos</span>}
                  </td>
                  <td className="text-right num">{b.vezes}</td>
                  <td className="text-right num">{b.semResultado || "—"}</td>
                  <td className="text-sm text-mute">{dataCurta(b.ultima)}</td>
                  <td className="text-right !pr-4 md:!pr-5">
                    {b.semResultado === b.vezes ? (
                      <Link href="/painel/produtos/novo" className="text-xs font-semibold hover:underline">Cadastrar</Link>
                    ) : (
                      <Link href={`/catalogo?q=${encodeURIComponent(b.termo)}`} target="_blank" className="text-xs text-mute hover:underline">ver no site</Link>
                    )}
                  </td>
                </tr>
              ))}
              {!buscas.length && <tr><td colSpan={5} className="text-center text-mute py-8">Nenhuma pesquisa no período.</td></tr>}
            </tbody>
          </table>
        </div>
      </Secao>
    </div>
  );
}
