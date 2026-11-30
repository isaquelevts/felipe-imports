"use client";

import { useState } from "react";
import { dataCurta, num } from "@/lib/logic";

/** Colunas por dia (uma série). Passe o mouse para ver o valor do dia. */
export function ColunasDiarias({
  pontos,
  cor = "var(--blue)",
  rotulo,
  altura = 160,
}: {
  pontos: { dia: string; v: number }[];
  cor?: string;
  rotulo: string;
  altura?: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...pontos.map((p) => p.v));
  const passoEixo = max > 40 ? 20 : max > 10 ? 10 : 2;
  const topo = Math.ceil(max / passoEixo) * passoEixo;
  const n = pontos.length;
  const W = 100;
  const passo = W / n;
  const larg = Math.max(0.4, passo - (n > 40 ? 0.35 : 0.8)); // 2px de respiro entre colunas
  const h = hover !== null ? pontos[hover] : null;

  return (
    <div className="relative">
      <div className="flex text-[11px] text-mute num">
        <div className="w-8 shrink-0 flex flex-col justify-between text-right pr-2" style={{ height: altura }}>
          <span>{num(topo)}</span>
          <span>{num(topo / 2)}</span>
          <span>0</span>
        </div>
        <div className="relative flex-1" style={{ height: altura }} onMouseLeave={() => setHover(null)}>
          <div className="absolute inset-x-0 top-0 border-t border-line" />
          <div className="absolute inset-x-0 top-1/2 border-t border-line" />
          <div className="absolute inset-x-0 bottom-0 border-t border-ink/30" />
          <svg viewBox={`0 0 ${W} 100`} preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
            {pontos.map((p, i) => {
              const hh = (p.v / topo) * 100;
              return (
                <g key={p.dia}>
                  <rect x={i * passo} y={0} width={passo} height={100} fill="transparent" onMouseEnter={() => setHover(i)} />
                  <rect
                    x={i * passo + (passo - larg) / 2}
                    y={100 - hh}
                    width={larg}
                    height={hh}
                    rx={0.6}
                    fill={cor}
                    opacity={hover === null || hover === i ? 1 : 0.45}
                    pointerEvents="none"
                  />
                </g>
              );
            })}
          </svg>
          {h && hover !== null && (
            <div
              className="absolute -top-2 z-10 -translate-y-full -translate-x-1/2 rounded-lg bg-ink text-white px-2.5 py-1.5 text-xs whitespace-nowrap pointer-events-none"
              style={{ left: `${((hover + 0.5) / n) * 100}%` }}
            >
              <span className="font-semibold num">{num(h.v)}</span> <span className="text-white/70">{rotulo} · {dataCurta(h.dia)}</span>
            </div>
          )}
        </div>
      </div>
      <div className="flex justify-between pl-8 mt-1.5 text-[11px] text-mute">
        <span>{dataCurta(pontos[0].dia)}</span>
        <span>{dataCurta(pontos[Math.floor(n / 2)].dia)}</span>
        <span>{dataCurta(pontos[n - 1].dia)}</span>
      </div>
    </div>
  );
}

/** Barras horizontais de ranking: rótulo à esquerda, valor à direita, barra no meio. */
export function BarrasRanking({
  itens,
  cor = "var(--blue)",
  formato = num,
}: {
  itens: { id: string; rotulo: React.ReactNode; v: number; extra?: React.ReactNode; titulo?: string }[];
  cor?: string;
  formato?: (v: number) => string;
}) {
  const max = Math.max(1, ...itens.map((i) => i.v));
  if (!itens.length) return <p className="text-sm text-mute py-6 text-center">Sem dados no período.</p>;
  return (
    <ul className="space-y-2.5">
      {itens.map((i) => (
        <li key={i.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 items-center group" title={i.titulo}>
          <div className="min-w-0">
            <div className="text-sm truncate">{i.rotulo}</div>
            <div className="mt-1 h-2 rounded-full bg-[#efeee9]">
              <div className="h-full rounded-full transition-[opacity] group-hover:opacity-80" style={{ width: `${Math.max(2, (i.v / max) * 100)}%`, background: cor }} />
            </div>
          </div>
          <div className="text-right">
            <div className="text-sm font-semibold num">{formato(i.v)}</div>
            {i.extra && <div className="text-[11px] text-mute num">{i.extra}</div>}
          </div>
        </li>
      ))}
    </ul>
  );
}
