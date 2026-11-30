"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Copy, Eye, EyeOff, Minus, Plus, Search, Star } from "lucide-react";
import { Cabecalho, Status } from "@/components/ui";
import { FotoProduto } from "@/components/produto-visual";
import { useStore, uid } from "@/lib/store";
import { brl, buscar, eventosNoPeriodo, infoEstoque, margem, pct, rankingProdutos } from "@/lib/logic";
import { CATEGORIAS, curtoCategoria, nomeCondicao } from "@/lib/types";

export default function ProdutosPage() {
  const { db, update } = useStore();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [situacao, setSituacao] = useState("");

  const stats = useMemo(() => {
    if (!db) return new Map<string, { views: number; wa: number; parado: number }>();
    const est = new Map(infoEstoque(db).map((i) => [i.p.id, i.diasParado]));
    return new Map(rankingProdutos(db, eventosNoPeriodo(db.eventos, 30)).map((r) => [r.p.id, { views: r.views, wa: r.wa, parado: est.get(r.p.id) ?? 0 }]));
  }, [db]);

  if (!db) return null;

  const lista = buscar(db.produtos, q)
    .filter((p) => !cat || p.categoria === cat)
    .filter((p) =>
      situacao === "ativos" ? p.ativo : situacao === "ocultos" ? !p.ativo : situacao === "esgotados" ? p.estoque <= 0 : situacao === "baixo" ? p.estoque <= p.estoqueMinimo : true
    );

  const ajustar = (id: string, d: number) =>
    update((db) => {
      const p = db.produtos.find((x) => x.id === id);
      if (p) p.estoque = Math.max(0, p.estoque + d);
    });

  const duplicar = (id: string) =>
    update((db) => {
      const p = db.produtos.find((x) => x.id === id);
      if (!p) return;
      const novo = structuredClone(p);
      novo.id = uid("p");
      novo.slug = `${p.slug}-${novo.id.slice(-4)}`;
      novo.nome = `${p.nome} (cópia)`;
      novo.ativo = false;
      novo.estoque = 0;
      novo.criadoEm = novo.ultimaEntradaEm = new Date().toISOString();
      db.produtos.unshift(novo);
    });

  return (
    <div className="max-w-7xl">
      <Cabecalho titulo="Produtos" desc={`${db.produtos.length} cadastrados · ${db.produtos.filter((p) => p.ativo).length} aparecendo no site`}>
        <Link href="/painel/produtos/novo" className="btn btn-ink btn-sm"><Plus size={16} /> Novo produto</Link>
      </Cabecalho>

      <div className="flex flex-wrap gap-2 mb-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nome, marca, memória, cor…" className="input !pl-9" />
        </div>
        <select value={cat} onChange={(e) => setCat(e.target.value)} className="input !w-auto">
          <option value="">Todas as categorias</option>
          {CATEGORIAS.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </select>
        <select value={situacao} onChange={(e) => setSituacao(e.target.value)} className="input !w-auto">
          <option value="">Todas as situações</option>
          <option value="ativos">Aparecendo no site</option>
          <option value="ocultos">Ocultos</option>
          <option value="baixo">Estoque baixo</option>
          <option value="esgotados">Esgotados</option>
        </select>
      </div>

      <div className="card overflow-x-auto">
        <table className="tabela w-full min-w-[920px]">
          <thead>
            <tr>
              <th>Produto</th>
              <th>Condição</th>
              <th className="!text-right">Preço Pix</th>
              <th className="!text-right">Margem</th>
              <th className="!text-center">Estoque</th>
              <th className="!text-right">Acessos 30d</th>
              <th className="!text-right">WhatsApp</th>
              <th>Situação</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {lista.map((p) => {
              const s = stats.get(p.id);
              const m = margem({ ...p, preco: p.precoPix ?? p.preco });
              return (
                <tr key={p.id} className={p.ativo ? "" : "opacity-55"}>
                  <td>
                    <Link href={`/painel/produtos/${p.id}`} className="flex items-center gap-3 group">
                      <span className="size-11 shrink-0 rounded-lg bg-[#efeee9] grid place-items-center">
                        <FotoProduto p={p} className="w-9 h-9" />
                      </span>
                      <span className="min-w-0">
                        <span className="block font-medium group-hover:underline truncate max-w-[280px]">
                          {p.nome} {p.armazenamento}
                        </span>
                        <span className="block text-xs text-mute">{p.marca} · {curtoCategoria(p.categoria)}{p.cor ? ` · ${p.cor}` : ""}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="text-xs">{nomeCondicao(p.condicao)}{p.saudeBateria ? ` · ${p.saudeBateria}%` : ""}</td>
                  <td className="text-right num font-medium">{brl(p.precoPix ?? p.preco)}</td>
                  <td className={`text-right num text-xs ${m < 0.12 ? "text-red font-semibold" : "text-mute"}`}>{pct(m, 0)}</td>
                  <td>
                    <div className="flex items-center justify-center gap-1">
                      <button onClick={() => ajustar(p.id, -1)} className="size-7 grid place-items-center rounded-full border border-line hover:border-ink" aria-label="Tirar 1"><Minus size={13} /></button>
                      <span className={`w-8 text-center num font-semibold ${p.estoque <= p.estoqueMinimo ? "text-red" : ""}`}>{p.estoque}</span>
                      <button onClick={() => ajustar(p.id, 1)} className="size-7 grid place-items-center rounded-full border border-line hover:border-ink" aria-label="Somar 1"><Plus size={13} /></button>
                    </div>
                  </td>
                  <td className="text-right num">{s?.views ?? 0}</td>
                  <td className="text-right num">{s?.wa ?? 0}</td>
                  <td>
                    {p.estoque <= 0 ? (
                      <Status tipo="critico">esgotado</Status>
                    ) : s && s.parado > db.config.diasParado ? (
                      <Status tipo="atencao">parado {s.parado}d</Status>
                    ) : (
                      <Status tipo="ok">ok</Status>
                    )}
                  </td>
                  <td>
                    <div className="flex items-center justify-end gap-1 text-mute">
                      <button
                        title={p.destaque ? "Tirar dos destaques" : "Colocar nos destaques"}
                        onClick={() => update((db) => { const x = db.produtos.find((y) => y.id === p.id); if (x) x.destaque = !x.destaque; })}
                        className={`size-8 grid place-items-center rounded-full hover:bg-bg ${p.destaque ? "text-amber" : ""}`}
                      >
                        <Star size={16} fill={p.destaque ? "currentColor" : "none"} />
                      </button>
                      <button
                        title={p.ativo ? "Ocultar do site" : "Mostrar no site"}
                        onClick={() => update((db) => { const x = db.produtos.find((y) => y.id === p.id); if (x) x.ativo = !x.ativo; })}
                        className="size-8 grid place-items-center rounded-full hover:bg-bg"
                      >
                        {p.ativo ? <Eye size={16} /> : <EyeOff size={16} />}
                      </button>
                      <button title="Duplicar (ex.: mesma linha, outra cor)" onClick={() => duplicar(p.id)} className="size-8 grid place-items-center rounded-full hover:bg-bg">
                        <Copy size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {!lista.length && (
              <tr>
                <td colSpan={9} className="text-center text-mute py-10">Nenhum produto encontrado.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
