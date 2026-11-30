import type { Produto } from "@/lib/types";

// Quando o produto ainda não tem foto, desenha uma ilustração chapada na cor dele.
function claro(hex: string) {
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000 > 200;
}

export function Ilustracao({ p, className = "" }: { p: Pick<Produto, "categoria" | "corHex" | "nome">; className?: string }) {
  const c = p.corHex ?? "#d9d7d0";
  const borda = claro(c) ? "#c9c6bd" : "rgba(0,0,0,.25)";
  const vidro = "#121314";
  const s = { stroke: borda, strokeWidth: 1.5 };
  let desenho: React.ReactNode;
  switch (p.categoria) {
    case "iphone":
    case "android":
      desenho = (
        <g>
          <rect x="62" y="22" width="76" height="156" rx="16" fill={c} {...s} />
          {p.categoria === "iphone" ? (
            <>
              <rect x="70" y="30" width="34" height="34" rx="9" fill="rgba(0,0,0,.12)" />
              <circle cx="79" cy="39" r="6" fill={vidro} />
              <circle cx="95" cy="39" r="6" fill={vidro} />
              <circle cx="79" cy="55" r="6" fill={vidro} />
              <circle cx="96" cy="55" r="2.5" fill="#fff8" />
            </>
          ) : (
            <>
              <circle cx="78" cy="40" r="6.5" fill={vidro} />
              <circle cx="78" cy="57" r="6.5" fill={vidro} />
              <circle cx="78" cy="74" r="6.5" fill={vidro} />
            </>
          )}
        </g>
      );
      break;
    case "tablets":
      desenho = (
        <g>
          <rect x="40" y="34" width="120" height="140" rx="12" fill={c} {...s} />
          <rect x="49" y="43" width="102" height="122" rx="6" fill={vidro} />
        </g>
      );
      break;
    case "fones":
      desenho = (
        <g>
          <rect x="58" y="70" width="84" height="72" rx="26" fill={c} {...s} />
          <line x1="58" y1="96" x2="142" y2="96" stroke={borda} strokeWidth="1.5" />
          <circle cx="100" cy="118" r="2.5" fill={borda} />
        </g>
      );
      break;
    case "relogios":
      desenho = (
        <g>
          <rect x="78" y="18" width="44" height="164" rx="10" fill={claro(c) ? "#d7d4cb" : c} opacity=".8" />
          <rect x="62" y="58" width="76" height="86" rx="20" fill={c} {...s} />
          <rect x="69" y="65" width="62" height="72" rx="15" fill={vidro} />
          <rect x="138" y="80" width="5" height="16" rx="2" fill={borda} />
        </g>
      );
      break;
    case "carregadores":
      desenho = (
        <g>
          <rect x="68" y="58" width="64" height="70" rx="10" fill={c} {...s} />
          <rect x="94" y="86" width="12" height="5" rx="2" fill={borda} />
          <path d="M100 128 C100 160 140 150 150 176" stroke={c === "#f2f2f2" ? "#d0cdc4" : c} strokeWidth="6" fill="none" strokeLinecap="round" />
        </g>
      );
      break;
    case "capas":
      desenho = (
        <g>
          <rect x="60" y="20" width="80" height="160" rx="18" fill={c} opacity=".85" {...s} />
          <rect x="68" y="28" width="38" height="38" rx="10" fill="none" stroke={borda} strokeWidth="1.5" />
          <circle cx="100" cy="118" r="22" fill="none" stroke={borda} strokeWidth="1.5" />
        </g>
      );
      break;
    default:
      desenho = (
        <g>
          <rect x="56" y="56" width="88" height="88" rx="22" fill={c} {...s} />
          <circle cx="100" cy="100" r="16" fill="none" stroke={borda} strokeWidth="1.5" />
        </g>
      );
  }
  return (
    <svg viewBox="0 0 200 200" className={className} role="img" aria-label={p.nome}>
      {desenho}
    </svg>
  );
}

export function FotoProduto({ p, className = "", i = 0 }: { p: Produto; className?: string; i?: number }) {
  const src = p.imagens[i];
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={p.nome} className={`object-contain ${className}`} loading="lazy" />;
  }
  return <Ilustracao p={p} className={className} />;
}
