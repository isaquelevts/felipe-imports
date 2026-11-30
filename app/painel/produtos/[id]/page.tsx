"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ExternalLink, ImagePlus, Trash2, X } from "lucide-react";
import { Ilustracao } from "@/components/produto-visual";
import { useStore, uid } from "@/lib/store";
import { brl, eventosNoPeriodo, infoEstoque, pct, rankingProdutos, slugify } from "@/lib/logic";
import { CATEGORIAS, CONDICOES, type Produto } from "@/lib/types";

function novoProduto(): Produto {
  const agora = new Date().toISOString();
  return {
    id: uid("p"),
    slug: "",
    nome: "",
    marca: "Apple",
    categoria: "iphone",
    condicao: "lacrado",
    armazenamento: "",
    cor: "",
    corHex: "#d9d7d0",
    preco: 0,
    precoPix: undefined,
    parcelas: 12,
    custo: 0,
    estoque: 1,
    estoqueMinimo: 1,
    garantiaMeses: 12,
    descricao: "",
    specs: [],
    imagens: [],
    destaque: false,
    ativo: true,
    criadoEm: agora,
    ultimaEntradaEm: agora,
  };
}

// reduz a foto antes de guardar (o protótipo salva tudo no navegador)
function reduzirImagem(file: File, max = 900): Promise<string> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      res(c.toDataURL("image/jpeg", 0.82));
      URL.revokeObjectURL(img.src);
    };
    img.onerror = rej;
    img.src = URL.createObjectURL(file);
  });
}

export default function EditarProduto() {
  const { id } = useParams<{ id: string }>();
  const { db } = useStore();
  if (!db) return null;
  const existente = db.produtos.find((p) => p.id === id);
  if (id !== "novo" && !existente)
    return (
      <div>
        <p>Produto não encontrado.</p>
        <Link href="/painel/produtos" className="btn btn-line btn-sm mt-4">Voltar</Link>
      </div>
    );
  return <Formulario key={id} inicial={existente ?? novoProduto()} novo={!existente} />;
}

function Formulario({ inicial, novo }: { inicial: Produto; novo: boolean }) {
  const { db, update } = useStore();
  const router = useRouter();
  const [p, setP] = useState<Produto>(inicial);
  const [urlFoto, setUrlFoto] = useState("");
  const [erro, setErro] = useState("");
  const set = <K extends keyof Produto>(k: K, v: Produto[K]) => setP((x) => ({ ...x, [k]: v }));

  const stats = useMemo(() => {
    if (!db || novo) return null;
    const r = rankingProdutos(db, eventosNoPeriodo(db.eventos, 30)).find((x) => x.p.id === p.id);
    const e = infoEstoque(db).find((x) => x.p.id === p.id);
    return { views: r?.views ?? 0, wa: r?.wa ?? 0, conv: r?.conversao ?? 0, vend30: e?.vendidos30 ?? 0, parado: e?.diasParado ?? 0, ultima: e?.ultimaVenda };
  }, [db, novo, p.id]);

  if (!db) return null;
  const marcas = [...new Set(db.produtos.map((x) => x.marca))].sort();

  const salvar = () => {
    if (!p.nome.trim()) return setErro("Dê um nome ao produto.");
    if (!p.preco) return setErro("Informe o preço.");
    const base = slugify([p.nome, p.armazenamento, p.cor, p.condicao === "seminovo" ? "seminovo" : ""].filter(Boolean).join(" "));
    let slug = base;
    let n = 2;
    while (db.produtos.some((x) => x.slug === slug && x.id !== p.id)) slug = `${base}-${n++}`;
    const final = { ...p, slug, nome: p.nome.trim(), specs: p.specs.filter((s) => s.k.trim() && s.v.trim()) };
    update((db) => {
      const i = db.produtos.findIndex((x) => x.id === final.id);
      if (i >= 0) {
        // estoque subiu pelo formulário = entrou mercadoria
        if (final.estoque > db.produtos[i].estoque) {
          final.ultimaEntradaEm = new Date().toISOString();
          db.entradas.push({ id: uid("e"), produtoId: final.id, qtd: final.estoque - db.produtos[i].estoque, custo: final.custo, em: final.ultimaEntradaEm });
        }
        db.produtos[i] = final;
      } else {
        db.produtos.unshift(final);
        if (final.estoque > 0) db.entradas.push({ id: uid("e"), produtoId: final.id, qtd: final.estoque, custo: final.custo, em: final.criadoEm });
      }
    });
    router.push("/painel/produtos");
  };

  const excluir = () => {
    if (!confirm(`Excluir “${p.nome}”? O histórico de acessos dele continua nos relatórios.`)) return;
    update((db) => {
      db.produtos = db.produtos.filter((x) => x.id !== p.id);
    });
    router.push("/painel/produtos");
  };

  const addFotos = async (files: FileList | null) => {
    if (!files) return;
    const novas = await Promise.all([...files].map((f) => reduzirImagem(f)));
    setP((x) => ({ ...x, imagens: [...x.imagens, ...novas] }));
  };

  const margemPix = p.preco ? ((p.precoPix || p.preco) - p.custo) / (p.precoPix || p.preco) : 0;
  const ehAparelho = ["iphone", "android", "tablets"].includes(p.categoria);

  return (
    <div className="max-w-6xl">
      <Link href="/painel/produtos" className="inline-flex items-center gap-1 text-sm text-mute hover:text-ink"><ArrowLeft size={15} /> Produtos</Link>
      <div className="flex flex-wrap items-end justify-between gap-4 mt-2 mb-6">
        <h1 className="font-display text-2xl md:text-3xl font-extrabold">{novo ? "Novo produto" : p.nome || "Produto"}</h1>
        <div className="flex gap-2">
          {!novo && p.ativo && (
            <Link href={`/produto/${inicial.slug}`} target="_blank" className="btn btn-line btn-sm"><ExternalLink size={15} /> Ver no site</Link>
          )}
          <button onClick={salvar} className="btn btn-ink btn-sm">Salvar</button>
        </div>
      </div>
      {erro && <p className="mb-4 rounded-xl bg-[#fbe3e1] text-[#9b2a22] px-4 py-2 text-sm">{erro}</p>}

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-px bg-line border border-line rounded-[1.25rem] overflow-hidden mb-4 text-sm">
          {[
            ["Acessos (30d)", stats.views],
            ["Cliques WhatsApp", stats.wa],
            ["Acesso → WhatsApp", pct(stats.conv)],
            ["Vendidos (30d)", stats.vend30],
            ["Sem vender há", `${stats.parado} dias`],
          ].map(([k, v]) => (
            <div key={k as string} className="bg-card px-4 py-3">
              <p className="text-xs text-mute">{k}</p>
              <p className="font-semibold num mt-0.5">{v}</p>
            </div>
          ))}
        </div>
      )}

      <div className="grid lg:grid-cols-[1fr_340px] gap-4">
        <div className="space-y-4">
          <div className="card p-5 grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="label">Nome do produto</label>
              <input className="input" value={p.nome} onChange={(e) => set("nome", e.target.value)} placeholder="Ex.: iPhone 17 Pro Max" />
            </div>
            <div>
              <label className="label">Categoria</label>
              <select className="input" value={p.categoria} onChange={(e) => set("categoria", e.target.value as Produto["categoria"])}>
                {CATEGORIAS.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Marca</label>
              <input className="input" list="marcas" value={p.marca} onChange={(e) => set("marca", e.target.value)} />
              <datalist id="marcas">{marcas.map((m) => <option key={m} value={m} />)}</datalist>
            </div>
            <div>
              <label className="label">Condição</label>
              <select className="input" value={p.condicao} onChange={(e) => set("condicao", e.target.value as Produto["condicao"])}>
                {CONDICOES.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
            </div>
            {p.condicao === "seminovo" && (
              <div>
                <label className="label">Saúde da bateria (%)</label>
                <input className="input" type="number" min={0} max={100} value={p.saudeBateria ?? ""} onChange={(e) => set("saudeBateria", e.target.value ? Number(e.target.value) : undefined)} />
              </div>
            )}
            {ehAparelho && (
              <div>
                <label className="label">Armazenamento</label>
                <input className="input" list="memorias" value={p.armazenamento ?? ""} onChange={(e) => set("armazenamento", e.target.value)} placeholder="256 GB" />
                <datalist id="memorias">{["64 GB", "128 GB", "256 GB", "512 GB", "1 TB", "2 TB"].map((m) => <option key={m} value={m} />)}</datalist>
              </div>
            )}
            <div>
              <label className="label">Cor</label>
              <div className="flex gap-2">
                <input type="color" value={p.corHex ?? "#d9d7d0"} onChange={(e) => set("corHex", e.target.value)} className="h-[42px] w-12 rounded-lg border border-line bg-card p-1" title="Cor usada na ilustração quando não há foto" />
                <input className="input" value={p.cor ?? ""} onChange={(e) => set("cor", e.target.value)} placeholder="Titânio Natural" />
              </div>
            </div>
            <div>
              <label className="label">Garantia (meses)</label>
              <input className="input" type="number" min={0} value={p.garantiaMeses} onChange={(e) => set("garantiaMeses", Number(e.target.value))} />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Descrição</label>
              <textarea className="input min-h-24" value={p.descricao} onChange={(e) => set("descricao", e.target.value)} placeholder="O que vem na caixa, estado, diferenciais…" />
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="font-semibold">Ficha técnica</p>
              <button className="btn btn-line btn-sm" onClick={() => set("specs", [...p.specs, { k: "", v: "" }])}>+ Linha</button>
            </div>
            {!p.specs.length && <p className="text-sm text-mute">Ex.: Tela 6,9", Chip A19 Pro, Câmera 48 MP…</p>}
            <div className="space-y-2">
              {p.specs.map((s, i) => (
                <div key={i} className="flex gap-2">
                  <input className="input !w-2/5" value={s.k} placeholder="Tela" onChange={(e) => set("specs", p.specs.map((x, j) => (j === i ? { ...x, k: e.target.value } : x)))} />
                  <input className="input" value={s.v} placeholder={'6,9" Super Retina XDR'} onChange={(e) => set("specs", p.specs.map((x, j) => (j === i ? { ...x, v: e.target.value } : x)))} />
                  <button className="text-mute hover:text-red px-1" onClick={() => set("specs", p.specs.filter((_, j) => j !== i))} aria-label="Remover"><X size={16} /></button>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <p className="font-semibold mb-3">Fotos</p>
            <div className="flex flex-wrap gap-3">
              {p.imagens.map((src, i) => (
                <div key={i} className="relative size-24 rounded-xl border border-line bg-[#efeee9] overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="w-full h-full object-contain" />
                  <button onClick={() => set("imagens", p.imagens.filter((_, j) => j !== i))} className="absolute top-1 right-1 size-6 grid place-items-center rounded-full bg-ink text-white" aria-label="Remover foto"><X size={12} /></button>
                  {i === 0 && <span className="absolute bottom-1 left-1 chip bg-white text-ink">capa</span>}
                </div>
              ))}
              <label className="size-24 rounded-xl border border-dashed border-mute/50 grid place-items-center text-mute text-xs text-center cursor-pointer hover:border-ink hover:text-ink">
                <span><ImagePlus size={20} className="mx-auto mb-1" />Enviar</span>
                <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => addFotos(e.target.files)} />
              </label>
            </div>
            <div className="flex gap-2 mt-3">
              <input className="input" value={urlFoto} onChange={(e) => setUrlFoto(e.target.value)} placeholder="ou cole o link de uma imagem" />
              <button className="btn btn-line btn-sm" onClick={() => { if (urlFoto.trim()) { set("imagens", [...p.imagens, urlFoto.trim()]); setUrlFoto(""); } }}>Adicionar</button>
            </div>
            {!p.imagens.length && (
              <div className="mt-4 flex items-center gap-3 text-xs text-mute">
                <Ilustracao p={p} className="size-14 shrink-0 rounded-lg bg-[#efeee9]" />
                Sem foto, o site mostra esta ilustração na cor escolhida.
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="card p-5 space-y-3">
            <p className="font-semibold">Preço</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Cartão (R$)</label>
                <input className="input num" type="number" min={0} value={p.preco || ""} onChange={(e) => set("preco", Number(e.target.value))} />
              </div>
              <div>
                <label className="label">Pix (R$)</label>
                <input className="input num" type="number" min={0} value={p.precoPix ?? ""} onChange={(e) => set("precoPix", e.target.value ? Number(e.target.value) : undefined)} />
              </div>
              <div>
                <label className="label">De (riscado)</label>
                <input className="input num" type="number" min={0} value={p.precoAntigo ?? ""} onChange={(e) => set("precoAntigo", e.target.value ? Number(e.target.value) : undefined)} />
              </div>
              <div>
                <label className="label">Parcelas s/ juros</label>
                <input className="input num" type="number" min={0} max={24} value={p.parcelas} onChange={(e) => set("parcelas", Number(e.target.value))} />
              </div>
            </div>
            <div className="border-t border-line pt-3">
              <label className="label">Custo unitário (só você vê)</label>
              <input className="input num" type="number" min={0} value={p.custo || ""} onChange={(e) => set("custo", Number(e.target.value))} />
              {p.preco > 0 && p.custo > 0 && (
                <p className={`text-xs mt-1.5 ${margemPix < 0.12 ? "text-red font-semibold" : "text-mute"}`}>
                  Lucro no Pix: {brl((p.precoPix || p.preco) - p.custo)} ({pct(margemPix, 0)})
                </p>
              )}
            </div>
          </div>

          <div className="card p-5 space-y-3">
            <p className="font-semibold">Estoque</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Unidades</label>
                <input className="input num" type="number" min={0} value={p.estoque} onChange={(e) => set("estoque", Math.max(0, Number(e.target.value)))} />
              </div>
              <div>
                <label className="label">Avisar com</label>
                <input className="input num" type="number" min={0} value={p.estoqueMinimo} onChange={(e) => set("estoqueMinimo", Math.max(0, Number(e.target.value)))} />
              </div>
            </div>
            <p className="text-xs text-mute">Com 0 unidades o site mostra “sob encomenda”. Vendas e chegadas de mercadoria ficam em <Link href="/painel/estoque" className="underline">Estoque</Link>.</p>
          </div>

          <div className="card p-5 space-y-3 text-sm">
            <label className="flex items-center justify-between gap-2 cursor-pointer">
              Aparecer no site
              <input type="checkbox" checked={p.ativo} onChange={(e) => set("ativo", e.target.checked)} className="size-4 accent-[#121314]" />
            </label>
            <label className="flex items-center justify-between gap-2 cursor-pointer">
              Destaque na página inicial
              <input type="checkbox" checked={p.destaque} onChange={(e) => set("destaque", e.target.checked)} className="size-4 accent-[#121314]" />
            </label>
          </div>

          <button onClick={salvar} className="btn btn-ink w-full">Salvar produto</button>
          {!novo && (
            <button onClick={excluir} className="btn w-full text-red hover:bg-[#fbe3e1]"><Trash2 size={15} /> Excluir produto</button>
          )}
        </div>
      </div>
    </div>
  );
}
