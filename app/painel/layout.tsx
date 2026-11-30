"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Boxes, ExternalLink, LayoutDashboard, RotateCcw, Settings, Smartphone } from "lucide-react";
import { Logo } from "@/components/site";
import { useStore } from "@/lib/store";
import { infoEstoque } from "@/lib/logic";

const NAV = [
  { href: "/painel", nome: "Visão geral", icon: LayoutDashboard },
  { href: "/painel/produtos", nome: "Produtos", icon: Smartphone },
  { href: "/painel/estoque", nome: "Estoque", icon: Boxes },
  { href: "/painel/acessos", nome: "Acessos e buscas", icon: BarChart3 },
  { href: "/painel/configuracoes", nome: "Configurações", icon: Settings },
];

export default function PainelLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { db, reset } = useStore();
  const alertas = db
    ? infoEstoque(db).filter((i) => i.p.ativo && (i.p.estoque <= i.p.estoqueMinimo || (i.p.estoque > 0 && i.diasParado > db.config.diasParado))).length
    : 0;
  const ativo = (href: string) => (href === "/painel" ? path === href : path.startsWith(href));

  return (
    <div className="min-h-screen md:grid md:grid-cols-[232px_1fr]">
      <aside className="hidden md:flex flex-col sticky top-0 h-screen bg-ink text-white">
        <div className="px-5 pt-6 pb-6">
          <Logo className="text-lg" claro />
          <p className="text-[11px] text-white/40 mt-1 ml-10">Painel da loja</p>
        </div>
        <nav className="flex-1 px-3 space-y-0.5">
          {NAV.map(({ href, nome, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${ativo(href) ? "bg-white text-ink" : "text-white/70 hover:text-white hover:bg-white/5"}`}
            >
              <Icon size={18} />
              <span className="flex-1">{nome}</span>
              {href.endsWith("estoque") && alertas > 0 && <span className="chip bg-lime text-ink">{alertas}</span>}
            </Link>
          ))}
        </nav>
        <div className="p-3 space-y-0.5 text-sm text-white/60">
          <Link href="/" target="_blank" className="flex items-center gap-2 rounded-xl px-3 py-2 hover:text-white">
            <ExternalLink size={15} /> Ver site
          </Link>
          <button
            onClick={() => confirm("Voltar ao catálogo de exemplo? Tudo que você mudou será perdido.") && reset()}
            className="w-full flex items-center gap-2 rounded-xl px-3 py-2 hover:text-white"
          >
            <RotateCcw size={15} /> Restaurar exemplo
          </button>
        </div>
      </aside>

      {/* topo no celular */}
      <header className="md:hidden sticky top-0 z-30 bg-ink text-white">
        <div className="flex items-center justify-between px-4 h-14">
          <Logo className="text-base" claro />
          <Link href="/" className="text-sm inline-flex items-center gap-1 text-white/70">Site <ExternalLink size={13} /></Link>
        </div>
        <nav className="flex gap-1 overflow-x-auto no-scrollbar px-2 pb-2">
          {NAV.map(({ href, nome }) => (
            <Link key={href} href={href} className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ${ativo(href) ? "bg-white text-ink" : "text-white/70"}`}>
              {nome}
            </Link>
          ))}
        </nav>
      </header>

      <main className="min-w-0 px-4 md:px-8 py-6 md:py-8">{db ? children : null}</main>
    </div>
  );
}
