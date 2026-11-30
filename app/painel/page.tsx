"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Plus } from "lucide-react";
import { BarrasRanking, ColunasDiarias } from "@/components/charts";
import { Cabecalho, Kpi, Secao, SeletorPeriodo, Status } from "@/components/ui";
import { useStore } from "@/lib/store";
import { DIA, brl, diasDesde, eventosNoPeriodo, infoEstoque, num, pct, rankingBuscas, rankingProdutos, resumoPeriodo, serieDiaria } from "@/lib/logic";

export default function VisaoGeral() {
  const { db } = useStore();
  const [dias, setDias] = useState(30);

  const dados = useMemo(() => {
    if (!db) return null;
    const agora = Date.now();
    const atual = eventosNoPeriodo(db.eventos, dias, agora);
    const anterior = db.eventos.filter((e) => {
      const t = new Date(e.em).getTime();
      return t < agora - dias * DIA && t >= agora - 2 * dias * DIA;
    });
    const r = resumoPeriodo(atual);
    const ra = resumoPeriodo(anterior);
    const delta = (a: number, b: number) => (b ? (a - b) / b : null);
    const vendas = db.vendas.filter((v) => diasDesde(v.em, agora) < dias);
    const custo = new Map(db.produtos.map((p) => [p.id, p.custo]));
    const receita = vendas.reduce((s, v) => s + v.valor * v.qtd, 0);
    const lucro = vendas.reduce((s, v) => s + (v.valor - (custo.get(v.produtoId) ?? 0)) * v.qtd, 0);
    const est = infoEstoque(db, agora).filter((i) => i.p.ativo);
    return {
      r,
      dVis: delta(r.visitantes, ra.visitantes),
      dWa: delta(r.wa, ra.wa),
      dViews: delta(r.views, ra.views),
      serieVis: serieDiaria(atual, dias, (e) => e.t === "visita", agora),
      serieWa: serieDiaria(atual, dias, (e) => e.t === "wa", agora),
      top: rankingProdutos(db, atual).slice(0, 6),
      buscas: rankingBuscas(atual).slice(0, 6),
      receita,
      lucro,
      qtdVendas: vendas.reduce((s, v) => s + v.qtd, 0),
      unidades: est.reduce((s, i) => s + i.p.estoque, 0),
      valorEstoque: est.reduce((s, i) => s + i.valorCusto, 0),
      parados: est.filter((i) => i.p.estoque > 0 && i.diasParado > db.config.diasParado).sort((a, b) => b.diasParado - a.diasParado),
      baixos: est.filter((i) => i.p.estoque <= i.p.estoqueMinimo).sort((a, b) => a.p.estoque - b.p.estoque),
    };
  }, [db, dias]);

  if (!db || !dados) return null;
  const valorParado = dados.parados.reduce((s, i) => s + i.valorCusto, 0);

  return (
    <div className="max-w-7xl">
      <Cabecalho titulo="Visão geral" desc={`Como o site e o estoque estão indo nos últimos ${dias} dias.`}>
        <SeletorPeriodo valor={dias} onChange={setDias} />
        <Link href="/painel/produtos/novo" className="btn btn-ink btn-sm"><Plus size={16} /> Novo produto</Link>
      </Cabecalho>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Kpi titulo="Visitantes no site" valor={num(dados.r.visitantes)} delta={dados.dVis} sub="vs. período anterior" />
        <Kpi titulo="Produtos vistos" valor={num(dados.r.views)} delta={dados.dViews} sub="aberturas de página" />
        <Kpi titulo="Cliques no WhatsApp" valor={num(dados.r.wa)} delta={dados.dWa} sub="vs. período anterior" />
        <Kpi titulo="Visitante → WhatsApp" valor={pct(dados.r.conversao)} sub="dos visitantes chamaram" />
        <Kpi titulo="Vendas registradas" valor={num(dados.qtdVendas)} sub={brl(dados.receita)} />
        <Kpi titulo="Lucro bruto" valor={brl(dados.lucro)} sub={dados.receita ? `margem ${pct(dados.lucro / dados.receita, 0)}` : undefined} />
        <Kpi titulo="Em estoque" valor={`${num(dados.unidades)} un.`} sub={`${brl(dados.valorEstoque)} a custo`} />
        <Kpi titulo={`Parado há +${db.config.diasParado} dias`} valor={brl(valorParado)} sub={`${dados.parados.length} produtos`} />
      </div>

      <div className="grid lg:grid-cols-2 gap-3 mt-3">
        <Secao titulo="Páginas abertas por dia" desc="Todas as páginas do site">
          <ColunasDiarias pontos={dados.serieVis} rotulo="páginas" cor="var(--blue)" />
        </Secao>
        <Secao titulo="Cliques no WhatsApp por dia" desc="Botões de produto, flutuante e rodapé">
          <ColunasDiarias pontos={dados.serieWa} rotulo="cliques" cor="var(--aqua)" />
        </Secao>
      </div>

      <div className="grid lg:grid-cols-3 gap-3 mt-3">
        <Secao titulo="Mais acessados" acao={<Link href="/painel/acessos" className="text-xs font-semibold inline-flex items-center gap-1 hover:underline">Tudo <ArrowRight size={13} /></Link>}>
          <BarrasRanking
            itens={dados.top.map((t) => ({
              id: t.p.id,
              rotulo: <Link href={`/painel/produtos/${t.p.id}`} className="hover:underline">{t.p.nome} {t.p.armazenamento}</Link>,
              v: t.views,
              extra: `${t.wa} no WhatsApp`,
            }))}
          />
        </Secao>
        <Secao titulo="Mais pesquisados" acao={<Link href="/painel/acessos" className="text-xs font-semibold inline-flex items-center gap-1 hover:underline">Tudo <ArrowRight size={13} /></Link>}>
          <BarrasRanking
            cor="#6250d6"
            itens={dados.buscas.map((b) => ({
              id: b.termo,
              rotulo: (
                <span>
                  {b.termo} {b.semResultado === b.vezes && <span className="chip bg-[#fbe3e1] text-[#9b2a22] ml-1">não temos</span>}
                </span>
              ),
              v: b.vezes,
            }))}
          />
        </Secao>
        <Secao titulo="Precisa de atenção" acao={<Link href="/painel/estoque" className="text-xs font-semibold inline-flex items-center gap-1 hover:underline">Estoque <ArrowRight size={13} /></Link>}>
          <ul className="space-y-2.5 text-sm">
            {dados.baixos.slice(0, 4).map((i) => (
              <li key={"b" + i.p.id} className="flex items-center justify-between gap-2">
                <Link href={`/painel/produtos/${i.p.id}`} className="truncate hover:underline">{i.p.nome} {i.p.armazenamento}</Link>
                <Status tipo={i.p.estoque === 0 ? "critico" : "atencao"}>{i.p.estoque === 0 ? "esgotado" : `${i.p.estoque} un.`}</Status>
              </li>
            ))}
            {dados.parados.slice(0, 4).map((i) => (
              <li key={"p" + i.p.id} className="flex items-center justify-between gap-2">
                <Link href={`/painel/produtos/${i.p.id}`} className="truncate hover:underline">{i.p.nome} {i.p.armazenamento}</Link>
                <Status tipo="critico">parado {i.diasParado}d</Status>
              </li>
            ))}
            {!dados.baixos.length && !dados.parados.length && <li className="text-mute">Tudo em ordem.</li>}
          </ul>
        </Secao>
      </div>
    </div>
  );
}
