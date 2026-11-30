import { ArrowDownRight, ArrowUpRight } from "lucide-react";

export function Kpi({ titulo, valor, sub, delta }: { titulo: string; valor: React.ReactNode; sub?: React.ReactNode; delta?: number | null }) {
  return (
    <div className="card p-4 md:p-5">
      <p className="text-xs font-semibold text-mute">{titulo}</p>
      <p className="font-display text-[26px] md:text-3xl font-extrabold mt-1 num leading-tight">{valor}</p>
      <div className="mt-1 flex items-center gap-2 text-xs text-mute">
        {delta !== undefined && delta !== null && isFinite(delta) && (
          <span className={`inline-flex items-center font-semibold ${delta >= 0 ? "text-[#2c7a2c]" : "text-red"}`}>
            {delta >= 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
            {Math.abs(Math.round(delta * 100))}%
          </span>
        )}
        {sub}
      </div>
    </div>
  );
}

export function Secao({ titulo, desc, acao, children, className = "" }: { titulo: string; desc?: string; acao?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`card p-4 md:p-5 ${className}`}>
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="font-semibold">{titulo}</h2>
          {desc && <p className="text-xs text-mute mt-0.5">{desc}</p>}
        </div>
        {acao}
      </div>
      {children}
    </section>
  );
}

export function Cabecalho({ titulo, desc, children }: { titulo: string; desc?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-extrabold">{titulo}</h1>
        {desc && <p className="text-sm text-mute mt-1">{desc}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function SeletorPeriodo({ valor, onChange, opcoes = [7, 30, 60] }: { valor: number; onChange: (v: number) => void; opcoes?: number[] }) {
  return (
    <div className="inline-flex rounded-full border border-line bg-card p-1 text-sm">
      {opcoes.map((o) => (
        <button key={o} onClick={() => onChange(o)} className={`px-3 py-1 rounded-full font-medium ${valor === o ? "bg-ink text-white" : "text-mute hover:text-ink"}`}>
          {o} dias
        </button>
      ))}
    </div>
  );
}

export function Status({ tipo, children }: { tipo: "ok" | "atencao" | "critico"; children: React.ReactNode }) {
  const cls = tipo === "ok" ? "bg-[#e7f4e4] text-[#2c6a2c]" : tipo === "atencao" ? "bg-[#fff1d6] text-[#7a5200]" : "bg-[#fbe3e1] text-[#9b2a22]";
  const icon = tipo === "ok" ? "●" : tipo === "atencao" ? "▲" : "■";
  return (
    <span className={`chip ${cls}`}>
      <span aria-hidden className="text-[8px]">{icon}</span> {children}
    </span>
  );
}
