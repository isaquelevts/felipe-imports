"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { RodapeU, TopoU, WhatsU } from "@/components/uncover";
import { useStore } from "@/lib/store";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { db, track } = useStore();
  const ultimo = useRef<string | null>(null);

  // registra cada página aberta (visitantes únicos = sessões)
  useEffect(() => {
    if (!db || ultimo.current === path) return;
    ultimo.current = path;
    track({ t: "visita", pg: path });
  }, [db, path, track]);

  return (
    <div className="uc">
      <TopoU />
      <main className="flex-1">{db ? children : <div className="h-[70vh]" />}</main>
      <RodapeU />
      <WhatsU />
    </div>
  );
}
