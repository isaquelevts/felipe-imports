"use client";

import { useState } from "react";
import { Cabecalho, Secao } from "@/components/ui";
import { WaIcon } from "@/components/site";
import { useStore } from "@/lib/store";
import { linkWhatsApp } from "@/lib/logic";
import type { Config } from "@/lib/types";

export default function ConfiguracoesPage() {
  const { db, update, reset } = useStore();
  const [c, setC] = useState<Config | null>(db?.config ?? null);
  const [salvo, setSalvo] = useState(false);
  if (!db || !c) return null;
  const set = <K extends keyof Config>(k: K, v: Config[K]) => {
    setC({ ...c, [k]: v });
    setSalvo(false);
  };
  const exemplo = db.produtos.find((p) => p.ativo);
  const teste = exemplo ? linkWhatsApp({ ...db, config: c }, exemplo, `${typeof window !== "undefined" ? location.origin : ""}/produto/${exemplo.slug}`) : "";
  const textoTeste = teste ? decodeURIComponent(teste.split("text=")[1]) : "";

  return (
    <div className="max-w-3xl">
      <Cabecalho titulo="Configurações">
        <button
          className="btn btn-ink btn-sm"
          onClick={() => {
            update((db) => {
              db.config = { ...c, whatsapp: c.whatsapp.replace(/\D/g, "") };
            });
            setSalvo(true);
          }}
        >
          Salvar
        </button>
      </Cabecalho>
      {salvo && <p className="mb-4 rounded-xl bg-[#e7f4e4] text-[#2c6a2c] px-4 py-2 text-sm">Configurações salvas.</p>}

      <div className="space-y-3">
        <Secao titulo="WhatsApp" desc="Todos os botões do site abrem conversa com este número.">
          <div className="space-y-4">
            <div>
              <label className="label">Número com DDI e DDD (só números)</label>
              <input className="input num" value={c.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} placeholder="5511999999999" />
            </div>
            <div>
              <label className="label">Mensagem quando o cliente vem de um produto</label>
              <textarea className="input min-h-20" value={c.mensagemProduto} onChange={(e) => set("mensagemProduto", e.target.value)} />
              <p className="text-xs text-mute mt-1">Use {"{produto}"}, {"{preco}"} e {"{link}"} — o site troca pelo produto que a pessoa estava vendo.</p>
            </div>
            <div>
              <label className="label">Mensagem dos outros botões</label>
              <textarea className="input min-h-16" value={c.mensagemGeral} onChange={(e) => set("mensagemGeral", e.target.value)} />
            </div>
            {textoTeste && (
              <div className="rounded-xl bg-[#e7f4e4] p-4 text-sm">
                <p className="text-xs font-semibold text-[#2c6a2c] mb-1">Prévia da mensagem</p>
                <p className="whitespace-pre-wrap break-words">{textoTeste}</p>
                <a href={teste} target="_blank" className="btn btn-wa btn-sm mt-3"><WaIcon size={15} /> Testar</a>
              </div>
            )}
          </div>
        </Secao>

        <Secao titulo="Loja">
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className="label">Nome</label><input className="input" value={c.nomeLoja} onChange={(e) => set("nomeLoja", e.target.value)} /></div>
            <div><label className="label">Instagram</label><input className="input" value={c.instagram} onChange={(e) => set("instagram", e.target.value)} /></div>
            <div className="sm:col-span-2"><label className="label">Endereço</label><input className="input" value={c.endereco} onChange={(e) => set("endereco", e.target.value)} /></div>
            <div className="sm:col-span-2"><label className="label">Horário</label><input className="input" value={c.horario} onChange={(e) => set("horario", e.target.value)} /></div>
          </div>
        </Secao>

        <Secao titulo="Relatório de estoque">
          <label className="label">Considerar produto parado depois de quantos dias sem vender?</label>
          <input className="input num !w-32" type="number" min={7} value={c.diasParado} onChange={(e) => set("diasParado", Number(e.target.value))} />
        </Secao>

        <Secao titulo="Dados do protótipo" desc="Nesta versão os dados ficam salvos só neste navegador.">
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-line btn-sm" onClick={() => confirm("Voltar ao catálogo de exemplo?") && (reset(), setTimeout(() => location.reload(), 400))}>Restaurar exemplo</button>
            <button className="btn btn-line btn-sm text-red" onClick={() => confirm("Apagar tudo e começar com o catálogo vazio?") && (reset(true), setTimeout(() => location.reload(), 400))}>Começar do zero</button>
          </div>
        </Secao>
      </div>
    </div>
  );
}
