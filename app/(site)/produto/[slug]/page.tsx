"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { Flame, ShieldCheck, Store, Truck } from "lucide-react";
import { Acordeao, AviseMe, Cabecalho, CardU, FotoP, Rv } from "@/components/uncover";
import { WaIcon } from "@/components/site";
import { useStore } from "@/lib/store";
import { brl, linkWhatsApp, visiveis } from "@/lib/logic";
import { nomeCategoria, nomeCondicao } from "@/lib/types";

const N_FOTOS = 5; // a galeria mostra 5 espaços (frente, verso, lateral, detalhe, caixa)

export default function ProdutoPage() {
  const { slug } = useParams<{ slug: string }>();
  const { db, track } = useStore();
  const [foto, setFoto] = useState(0);
  const p = db?.produtos.find((x) => x.slug === slug && x.ativo);

  const visto = useRef<string | null>(null);
  useEffect(() => {
    if (!p || visto.current === p.id) return;
    visto.current = p.id;
    track({ t: "view", p: p.id });
  }, [p, track]);

  if (!db) return null;
  if (!p)
    return (
      <section className="u-sec !pt-[140px] text-center grid justify-items-center gap-4">
        <p className="u-h2">Produto não encontrado</p>
        <p className="text-u-mute">Pode ter sido vendido ou saído do catálogo.</p>
        <Link href="/catalogo" className="u-btn u-btn-dark">Ver catálogo</Link>
      </section>
    );

  const url = typeof window !== "undefined" ? window.location.href : "";
  const wa = linkWhatsApp(db, p, url);
  const duvida = linkWhatsApp({ ...db, config: { ...db.config, mensagemGeral: `Olá! Tenho uma dúvida sobre o ${p.nome}${p.armazenamento ? " " + p.armazenamento : ""}: ${url}` } });
  const pronta = p.estoque > 0;
  const garantia = `${p.garantiaMeses} ${p.garantiaMeses === 1 ? "mês" : "meses"}`;
  const celular = p.categoria === "iphone" || p.categoria === "android";
  const parcela = p.parcelas > 1 ? `ou ${p.parcelas}x de ${brl(p.preco / p.parcelas)} sem juros` : null;

  // outras versões do mesmo modelo (memória / cor) viram seletores
  const versoes = visiveis(db).filter((x) => x.nome === p.nome);
  const memorias = [...new Map(versoes.filter((x) => x.armazenamento).map((x) => [x.armazenamento!, x])).values()];
  const cores = [...new Map(versoes.filter((x) => x.cor).map((x) => [x.cor!, x])).values()];

  const relacionados = visiveis(db).filter((x) => x.id !== p.id && x.categoria === p.categoria).slice(0, 4);
  const combina = celular ? visiveis(db).filter((x) => ["capas", "carregadores"].includes(x.categoria)).slice(0, 4) : [];

  const ficha = [
    ["Marca", p.marca],
    ["Categoria", nomeCategoria(p.categoria)],
    ["Condição", nomeCondicao(p.condicao)],
    p.armazenamento && ["Armazenamento", p.armazenamento],
    p.cor && ["Cor", p.cor],
    p.saudeBateria && ["Saúde da bateria", `${p.saudeBateria}%`],
    ["Garantia", garantia],
    ...p.specs.map((s) => [s.k, s.v]),
  ].filter(Boolean) as string[][];

  return (
    <>
      <section className="u-sec !pt-[90px] md:!pt-[100px]">
        <div className="u-wrap">
          <nav className="u-sm text-u-mute flex flex-wrap gap-1.5 mb-5">
            <Link href="/" className="hover:text-u-acc">Início</Link>/
            <Link href={`/catalogo?categoria=${p.categoria}`} className="hover:text-u-acc">{nomeCategoria(p.categoria)}</Link>/
            <span className="text-u-ink truncate">{p.nome}</span>
          </nav>

          <div className="grid lg:grid-cols-[1.1fr_1fr] gap-5 lg:gap-10">
            {/* galeria */}
            <Rv className="grid gap-2.5 content-start">
              <div className="bg-u-card aspect-square">
                <FotoP p={p} i={foto} className="!border-0" />
              </div>
              <div className="grid grid-cols-5 gap-2.5">
                {Array.from({ length: Math.max(N_FOTOS, p.imagens.length) }).slice(0, 5).map((_, i) => (
                  <button key={i} onClick={() => setFoto(i)} className={`bg-u-card !rounded-[var(--r-sm)] aspect-square border-2 ${i === foto ? "border-u-acc" : "border-transparent hover:border-u-line"}`} aria-label={`Foto ${i + 1}`}>
                    <FotoP p={p} i={i} mini className="!border-0" />
                  </button>
                ))}
              </div>
            </Rv>

            {/* informações */}
            <Rv delay={120} className="grid gap-8 lg:gap-7 content-start lg:sticky lg:top-[84px] self-start">
              <div className="flex flex-wrap gap-1">
                <span className="u-chip">{p.destaque ? "Mais procurado" : nomeCategoria(p.categoria)}</span>
                <span className="u-chip">{nomeCondicao(p.condicao)}</span>
              </div>

              <div className="grid gap-2">
                <h1 className="u-h4 md:!text-[28px] md:!leading-[1.1]">
                  {p.nome}
                  {p.armazenamento && <span className="text-u-mute"> {p.armazenamento}</span>}
                </h1>
                <p className="text-u-mute">{[p.marca, p.cor, p.saudeBateria ? `bateria ${p.saudeBateria}%` : null].filter(Boolean).join(" · ")}</p>
              </div>

              <div className="grid gap-1">
                {p.precoAntigo && <p className="u-sm text-u-mute line-through">{brl(p.precoAntigo)}</p>}
                <p className="text-[28px] leading-[1.2] tracking-[-0.02em] text-u-acc">{brl(p.precoPix ?? p.preco)} <span className="u-sm text-u-mute">no Pix</span></p>
                <p className="u-sm text-u-mute">
                  {p.precoPix && p.precoPix < p.preco ? `${brl(p.preco)} no cartão` : ""}
                  {parcela ? ` ${parcela}` : ""}
                </p>
              </div>

              {(memorias.length > 0 || cores.length > 0) && (
                <div className="grid gap-4">
                  {memorias.length > 0 && (
                    <Seletor titulo="Armazenamento" itens={memorias.map((x) => ({ rotulo: x.armazenamento!, href: `/produto/${x.slug}`, on: x.armazenamento === p.armazenamento }))} />
                  )}
                  {cores.length > 0 && (
                    <Seletor titulo={`Cor: ${p.cor}`} itens={cores.map((x) => ({ rotulo: x.cor!, href: `/produto/${x.slug}`, on: x.cor === p.cor, hex: x.corHex }))} />
                  )}
                </div>
              )}

              <div className="grid gap-2">
                <a href={wa} target="_blank" onClick={() => track({ t: "wa", p: p.id, origem: "produto" })} className="u-btn u-btn-dark w-full h-[49px] !py-0">
                  <WaIcon size={17} /> {pronta ? "Comprar pelo WhatsApp" : "Encomendar pelo WhatsApp"}
                </a>
                <a href={duvida} target="_blank" onClick={() => track({ t: "wa", p: p.id, origem: "produto-duvida" })} className="u-btn w-full h-[49px] !py-0">
                  Tirar uma dúvida
                </a>
                <div className="bg-u-card !rounded-[var(--r-md)] border-[.5px] border-u-line p-3 flex items-center gap-2 u-sm text-u-mute">
                  <Flame size={14} className="text-u-acc shrink-0" />
                  {pronta ? (
                    p.estoque <= 3 ? (
                      <span>Só <b>{p.estoque}</b> {p.estoque === 1 ? "unidade" : "unidades"} em estoque, corre!</span>
                    ) : (
                      <span>Em estoque, <b>pronta entrega</b>.</span>
                    )
                  ) : (
                    <span>Sob encomenda: <b>prazo e valor</b> pelo WhatsApp.</span>
                  )}
                </div>
              </div>

              <div className="grid gap-2">
                <Acordeao titulo="Descrição" aberto>
                  <p className="leading-[1.5]">{p.descricao}</p>
                </Acordeao>
                <Acordeao titulo="Ficha técnica">
                  <dl>
                    {ficha.map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-4 py-1.5 border-b border-u-line last:border-0">
                        <dt>{k}</dt>
                        <dd className="text-u-ink text-right">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </Acordeao>
                <Acordeao titulo="Garantia, retirada e entrega">
                  <ul className="grid gap-2">
                    <li className="flex gap-2"><ShieldCheck size={15} className="text-u-acc shrink-0 mt-0.5" /> Garantia de {garantia} por escrito.</li>
                    <li className="flex gap-2"><Store size={15} className="text-u-acc shrink-0 mt-0.5" /> Retire na loja: {db.config.endereco}.</li>
                    <li className="flex gap-2"><Truck size={15} className="text-u-acc shrink-0 mt-0.5" /> Entregamos na sua casa; combine pelo WhatsApp.</li>
                  </ul>
                </Acordeao>
              </div>
            </Rv>
          </div>
        </div>
      </section>

      {combina.length > 0 && <Vitrine chip="Leve junto" titulo="Combina com o [seu novo celular]." itens={combina} />}
      {relacionados.length > 0 && <Vitrine chip="Veja também" titulo={`Mais em [${nomeCategoria(p.categoria)}].`} itens={relacionados} />}
      <AviseMe />
    </>
  );
}

function Seletor({ titulo, itens }: { titulo: string; itens: { rotulo: string; href: string; on: boolean; hex?: string }[] }) {
  return (
    <div className="grid gap-2">
      <p className="u-sm text-u-mute">{titulo}</p>
      <div className="flex flex-wrap gap-1">
        {itens.map((i) => (
          <Link key={i.rotulo} href={i.href} data-on={i.on} className="u-tab border border-transparent data-[on=true]:!bg-u-card data-[on=true]:!text-u-ink data-[on=true]:!border-u-acc">
            {i.hex && <span className="size-3 rounded-full border border-black/10" style={{ background: i.hex }} />}
            {i.rotulo}
          </Link>
        ))}
      </div>
    </div>
  );
}

function Vitrine({ chip, titulo, itens }: { chip: string; titulo: string; itens: ReturnType<typeof visiveis> }) {
  return (
    <section className="u-sec !pt-0">
      <div className="u-wrap">
        <Cabecalho chip={chip} titulo={titulo} />
        <div className="mt-11 grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 md:gap-3">
          {itens.map((x) => (
            <CardU key={x.id} p={x} />
          ))}
        </div>
      </div>
    </section>
  );
}
