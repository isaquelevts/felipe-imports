"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BarrasRanking } from "@/components/charts";
import { Cabecalho, Kpi, Secao, Status } from "@/components/ui";
import { useStore, uid } from "@/lib/store";
import { FAIXAS_PARADO, brl, dataCurta, eventosNoPeriodo, infoEstoque, num, rankingProdutos } from "@/lib/logic";
import type { Venda } from "@/lib/types";

export default function EstoquePage() {
  const { db, update } = useStore();
  const [aba, setAba] = useState<"parados" | "giro" | "movimentos">("parados");

  const dados = useMemo(() => {
    if (!db) return null;
    const info = infoEstoque(db).filter((i) => i.p.ativo || i.p.estoque > 0);
    const views = new Map(rankingProdutos(db, eventosNoPeriodo(db.eventos, 30)).map((r) => [r.p.id, r.views]));
    const comEstoque = info.filter((i) => i.p.estoque > 0);
    const faixas = FAIXAS_PARADO.map((f) => {
      const itens = comEstoque.filter((i) => i.diasParado >= f.de && i.diasParado <= f.ate);
      return { ...f, valor: itens.reduce((s, i) => s + i.valorCusto, 0), un: itens.reduce((s, i) => s + i.p.estoque, 0), n: itens.length };
    });
    return { info, comEstoque, views, faixas };
  }, [db]);

  if (!db || !dados) return null;
  const { info, comEstoque, views, faixas } = dados;
  const limite = db.config.diasParado;
  const parados = comEstoque.filter((i) => i.diasParado > limite).sort((a, b) => b.diasParado - a.diasParado);
  const valorCusto = comEstoque.reduce((s, i) => s + i.valorCusto, 0);
  const valorVenda = comEstoque.reduce((s, i) => s + i.valorVenda, 0);
  const valorParado = parados.reduce((s, i) => s + i.valorCusto, 0);
  const esgotados = info.filter((i) => i.p.ativo && i.p.estoque <= 0).length;

  const sugestao = (dias: number, v: number) => {
    if (v >= 20) return "Muita gente vê e não compra: reveja o preço.";
    if (v >= 5) return "Procura média: tente destaque ou condição no Pix.";
    return "Quase ninguém procura: divulgue ou faça promoção.";
  };

  return (
    <div className="max-w-7xl">
      <Cabecalho titulo="Estoque" desc={`Considera “parado” o produto sem vender há mais de ${limite} dias (muda em Configurações).`} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Kpi titulo="Valor em estoque (custo)" valor={brl(valorCusto)} sub={`${brl(valorVenda)} a preço de venda`} />
        <Kpi titulo="Unidades" valor={num(comEstoque.reduce((s, i) => s + i.p.estoque, 0))} sub={`${comEstoque.length} produtos`} />
        <Kpi titulo={`Parado há +${limite} dias`} valor={brl(valorParado)} sub={valorCusto ? `${Math.round((valorParado / valorCusto) * 100)}% do estoque` : undefined} />
        <Kpi titulo="Esgotados no site" valor={num(esgotados)} sub="aparecem como sob encomenda" />
      </div>

      <div className="grid lg:grid-cols-[1fr_1.3fr] gap-3 mt-3">
        <Secao titulo="Dinheiro parado por tempo sem vender" desc="Valor a custo das unidades em estoque">
          <BarrasRanking
            cor="#2a78d6"
            formato={brl}
            itens={faixas.map((f) => ({ id: f.nome, rotulo: f.nome === "Até 30 dias" ? "Vendeu nos últimos 30 dias" : `${f.nome} dias sem vender`, v: f.valor, extra: `${f.un} un. · ${f.n} produtos` }))}
          />
        </Secao>
        <RegistrarMovimento />
      </div>

      <div className="mt-6 inline-flex rounded-full border border-line bg-card p-1 text-sm">
        {([
          ["parados", `Mais tempo parados (${parados.length})`],
          ["giro", "Giro e reposição"],
          ["movimentos", "Últimos movimentos"],
        ] as const).map(([id, nome]) => (
          <button key={id} onClick={() => setAba(id)} className={`px-3.5 py-1.5 rounded-full font-medium ${aba === id ? "bg-ink text-white" : "text-mute hover:text-ink"}`}>
            {nome}
          </button>
        ))}
      </div>

      {aba === "parados" && (
        <div className="card overflow-x-auto mt-3">
          <table className="tabela w-full min-w-[860px]">
            <thead>
              <tr>
                <th>Produto</th>
                <th className="!text-right">Sem vender há</th>
                <th>Última venda</th>
                <th className="!text-right">Un.</th>
                <th className="!text-right">Valor a custo</th>
                <th className="!text-right">Acessos 30d</th>
                <th>O que fazer</th>
              </tr>
            </thead>
            <tbody>
              {comEstoque
                .slice()
                .sort((a, b) => b.diasParado - a.diasParado)
                .map((i) => {
                  const v = views.get(i.p.id) ?? 0;
                  const parado = i.diasParado > limite;
                  return (
                    <tr key={i.p.id}>
                      <td><Link href={`/painel/produtos/${i.p.id}`} className="font-medium hover:underline">{i.p.nome} {i.p.armazenamento}</Link><span className="block text-xs text-mute">{i.p.cor}</span></td>
                      <td className="text-right">
                        <Status tipo={parado ? "critico" : i.diasParado > limite / 2 ? "atencao" : "ok"}>{i.diasParado} dias</Status>
                      </td>
                      <td className="text-sm text-mute">{i.ultimaVenda ? dataCurta(i.ultimaVenda) : "nunca"}</td>
                      <td className="text-right num">{i.p.estoque}</td>
                      <td className="text-right num">{brl(i.valorCusto)}</td>
                      <td className="text-right num">{v}</td>
                      <td className="text-xs text-mute max-w-[240px]">{parado ? sugestao(i.diasParado, v) : "—"}</td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      )}

      {aba === "giro" && (
        <div className="card overflow-x-auto mt-3">
          <table className="tabela w-full min-w-[760px]">
            <thead>
              <tr>
                <th>Produto</th>
                <th className="!text-right">Vendidos 30d</th>
                <th className="!text-right">Vendidos 90d</th>
                <th className="!text-right">Em estoque</th>
                <th className="!text-right">Dura mais</th>
                <th>Reposição</th>
              </tr>
            </thead>
            <tbody>
              {info
                .filter((i) => i.vendidos90 > 0)
                .sort((a, b) => b.vendidos30 - a.vendidos30)
                .map((i) => {
                  const c = i.coberturaDias;
                  return (
                    <tr key={i.p.id}>
                      <td><Link href={`/painel/produtos/${i.p.id}`} className="font-medium hover:underline">{i.p.nome} {i.p.armazenamento}</Link></td>
                      <td className="text-right num">{i.vendidos30}</td>
                      <td className="text-right num">{i.vendidos90}</td>
                      <td className="text-right num">{i.p.estoque}</td>
                      <td className="text-right num">{c === null ? "—" : `~${c} dias`}</td>
                      <td>
                        {i.p.estoque === 0 ? (
                          <Status tipo="critico">repor já</Status>
                        ) : c !== null && c <= 10 ? (
                          <Status tipo="atencao">repor em breve</Status>
                        ) : (
                          <Status tipo="ok">ok</Status>
                        )}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      )}

      {aba === "movimentos" && <Movimentos />}
    </div>
  );

  function Movimentos() {
    const nome = new Map(db!.produtos.map((p) => [p.id, `${p.nome} ${p.armazenamento ?? ""}`]));
    const movs = [
      ...db!.vendas.map((v) => ({ id: v.id, tipo: "Venda" as const, p: v.produtoId, qtd: -v.qtd, valor: v.valor * v.qtd, em: v.em, canal: v.canal })),
      ...db!.entradas.map((e) => ({ id: e.id, tipo: "Entrada" as const, p: e.produtoId, qtd: e.qtd, valor: e.custo * e.qtd, em: e.em, canal: "" })),
    ]
      .sort((a, b) => b.em.localeCompare(a.em))
      .slice(0, 60);
    return (
      <div className="card overflow-x-auto mt-3">
        <table className="tabela w-full min-w-[700px]">
          <thead>
            <tr><th>Data</th><th>Tipo</th><th>Produto</th><th className="!text-right">Qtd</th><th className="!text-right">Valor</th><th>Canal</th><th /></tr>
          </thead>
          <tbody>
            {movs.map((m) => (
              <tr key={m.id}>
                <td className="text-mute text-sm">{dataCurta(m.em)}</td>
                <td>{m.tipo === "Venda" ? <span className="chip bg-[#e7f4e4] text-[#2c6a2c]">Venda</span> : <span className="chip bg-[#e6f0fb] text-[#1d4f8f]">Entrada</span>}</td>
                <td>{nome.get(m.p) ?? "(excluído)"}</td>
                <td className="text-right num">{m.qtd > 0 ? `+${m.qtd}` : m.qtd}</td>
                <td className="text-right num">{brl(m.valor)}</td>
                <td className="text-sm text-mute capitalize">{m.canal}</td>
                <td className="text-right">
                  <button
                    className="text-xs text-mute hover:text-red"
                    onClick={() =>
                      confirm("Desfazer este movimento? O estoque volta ao que era.") &&
                      update((db) => {
                        const p = db.produtos.find((x) => x.id === m.p);
                        if (p) p.estoque = Math.max(0, p.estoque - m.qtd);
                        if (m.tipo === "Venda") db.vendas = db.vendas.filter((v) => v.id !== m.id);
                        else db.entradas = db.entradas.filter((e) => e.id !== m.id);
                      })
                    }
                  >
                    desfazer
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
}

function RegistrarMovimento() {
  const { db, update } = useStore();
  const [tipo, setTipo] = useState<"venda" | "entrada">("venda");
  const [pid, setPid] = useState("");
  const [qtd, setQtd] = useState(1);
  const [valor, setValor] = useState("");
  const [canal, setCanal] = useState<Venda["canal"]>("whatsapp");
  const [ok, setOk] = useState("");
  if (!db) return null;
  const p = db.produtos.find((x) => x.id === pid);
  const produtos = [...db.produtos].sort((a, b) => a.nome.localeCompare(b.nome));

  const registrar = () => {
    if (!p || qtd < 1) return;
    const em = new Date().toISOString();
    const v = Number(valor) || (tipo === "venda" ? (p.precoPix ?? p.preco) : p.custo);
    update((db) => {
      const x = db.produtos.find((y) => y.id === p.id)!;
      if (tipo === "venda") {
        db.vendas.push({ id: uid("v"), produtoId: x.id, qtd, valor: v, em, canal });
        x.estoque = Math.max(0, x.estoque - qtd);
      } else {
        db.entradas.push({ id: uid("e"), produtoId: x.id, qtd, custo: v, em });
        x.estoque += qtd;
        x.custo = v;
        x.ultimaEntradaEm = em;
      }
    });
    setOk(`${tipo === "venda" ? "Venda" : "Entrada"} registrada: ${qtd}× ${p.nome}.`);
    setQtd(1);
    setValor("");
  };

  return (
    <Secao titulo="Registrar movimento" desc="Venda baixa o estoque; entrada soma e atualiza o custo.">
      <div className="inline-flex rounded-full border border-line p-1 text-sm mb-3">
        {(["venda", "entrada"] as const).map((t) => (
          <button key={t} onClick={() => { setTipo(t); setOk(""); }} className={`px-3 py-1 rounded-full font-medium ${tipo === t ? "bg-ink text-white" : "text-mute"}`}>
            {t === "venda" ? "Vendi" : "Chegou mercadoria"}
          </button>
        ))}
      </div>
      <div className="grid sm:grid-cols-[1fr_80px_130px] gap-2">
        <select className="input" value={pid} onChange={(e) => { setPid(e.target.value); setOk(""); }}>
          <option value="">Escolha o produto…</option>
          {produtos.map((x) => (
            <option key={x.id} value={x.id}>{x.nome} {x.armazenamento ?? ""} {x.cor ? `· ${x.cor}` : ""} ({x.estoque} un.)</option>
          ))}
        </select>
        <input className="input num" type="number" min={1} value={qtd} onChange={(e) => setQtd(Number(e.target.value))} aria-label="Quantidade" />
        <input className="input num" type="number" min={0} value={valor} onChange={(e) => setValor(e.target.value)} placeholder={p ? String(tipo === "venda" ? (p.precoPix ?? p.preco) : p.custo) : tipo === "venda" ? "Valor un." : "Custo un."} aria-label="Valor unitário" />
      </div>
      {tipo === "venda" && (
        <div className="flex flex-wrap gap-1.5 mt-2 text-xs">
          {(["whatsapp", "loja", "instagram", "outro"] as const).map((c) => (
            <button key={c} onClick={() => setCanal(c)} className={`chip !py-1 !px-2.5 border capitalize ${canal === c ? "bg-ink text-white border-ink" : "border-line text-mute"}`}>{c}</button>
          ))}
        </div>
      )}
      <div className="flex items-center gap-3 mt-3">
        <button onClick={registrar} disabled={!p} className="btn btn-ink btn-sm disabled:opacity-40">Registrar</button>
        {ok && <p className="text-sm text-[#2c6a2c]">{ok}</p>}
      </div>
    </Secao>
  );
}
