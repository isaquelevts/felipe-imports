import type { Metadata, Viewport } from "next";
import { Archivo, Geist, Inter, Manrope } from "next/font/google";
import { StoreProvider } from "@/lib/store";
import "./globals.css";

const display = Archivo({ variable: "--font-display", subsets: ["latin"], weight: ["600", "700", "800"] });
const body = Inter({ variable: "--font-body", subsets: ["latin"] });
const geist = Geist({ variable: "--font-geist", subsets: ["latin"], weight: ["400"] });
const loja = Manrope({ variable: "--font-loja", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] });

export const metadata: Metadata = {
  title: "Felipe Imports — iPhone, celulares importados e acessórios",
  description: "iPhone, Samsung, Xiaomi, AirPods, smartwatches e acessórios originais com garantia. Fale com a gente pelo WhatsApp.",
};

export const viewport: Viewport = { themeColor: "#f2f2f2" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning data-scroll-behavior="smooth" className={`${display.variable} ${body.variable} ${loja.variable} ${geist.variable} h-full antialiased`}>
      <head>
        {/* aplica o tema (claro/escuro) antes de pintar a página, pra não piscar */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("fi-tema");if(!t)t=matchMedia("(prefers-color-scheme: dark)").matches?"escuro":"claro";document.documentElement.dataset.tema=t}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
