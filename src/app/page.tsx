"use client";

import { motion } from "framer-motion";
import { Eye } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Tarjeta, Visor } from "@/components/Piezas";
import { configurado, SELECCION_PIEZA, supabase, type Pieza } from "@/lib/zorro";

// La portada pública: el manifiesto y lo que cada uno eligió publicar.
export default function Portada() {
  const [publicadas, setPublicadas] = useState<Pieza[] | null>(configurado ? null : []);
  const [abierta, setAbierta] = useState<Pieza | null>(null);

  useEffect(() => {
    if (!configurado) return;
    supabase
      .from("piezas")
      .select(SELECCION_PIEZA)
      .eq("publica", true)
      .order("creado", { ascending: false })
      .limit(120)
      .then(({ data }) => setPublicadas((data ?? []) as unknown as Pieza[]));
  }, []);

  const hayAlgo = (publicadas?.length ?? 0) > 0;

  return (
    <main className="min-h-screen bg-[#050505] text-[#f9f9f9] selection:bg-[#00FF41] selection:text-black relative overflow-x-hidden">
      <Link
        href="/entrar"
        className="fixed top-6 right-6 z-40 text-[10px] uppercase tracking-[0.5em] font-bold border border-white/20 hover:border-[#00FF41] hover:text-[#00FF41] px-4 py-2 transition-colors bg-[#050505]/70 backdrop-blur"
      >
        Entrar
      </Link>

      <section className={`flex flex-col items-center justify-center p-8 text-center ${hayAlgo ? "min-h-[85vh]" : "min-h-screen"}`}>
        <div className="space-y-12 max-w-3xl">
          <motion.h1
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.5, ease: "easeOut" }}
            className="text-7xl md:text-[12rem] font-black tracking-[-0.08em] leading-none uppercase"
          >
            ZORRO
          </motion.h1>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 1 }}
            className="space-y-6"
          >
            <p className="text-lg md:text-2xl font-serif italic font-light opacity-80 leading-relaxed">
              Caminar. Ser curiosos y astutos. <br />
              Observar sin ser vistos. Entender el territorio. <br />
              Ser naturaleza en un mundo cambiante.
            </p>
            <div className="h-px w-12 bg-[#00FF41] mx-auto opacity-50" />
            <p className="text-[10px] md:text-xs uppercase tracking-[0.6em] font-bold opacity-40">
              Una exploración visual sobre la inmensidad.
            </p>
          </motion.div>

          {publicadas !== null && !hayAlgo && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0.5, 1] }}
              transition={{ delay: 1.5, duration: 2, repeat: Infinity, repeatType: "reverse" }}
              className="pt-12 flex flex-col items-center gap-4"
            >
              <span className="text-xs font-bold text-[#00FF41] tracking-[0.5em] uppercase">PRONTO</span>
              <div className="flex gap-1">
                <div className="w-1 h-1 bg-[#00FF41] rounded-full" />
                <div className="w-1 h-1 bg-[#00FF41] rounded-full opacity-40" />
                <div className="w-1 h-1 bg-[#00FF41] rounded-full opacity-10" />
              </div>
            </motion.div>
          )}
        </div>
      </section>

      {hayAlgo && (
        <section className="max-w-6xl mx-auto px-5 md:px-8 pb-32">
          <p className="text-[10px] uppercase tracking-[0.6em] font-bold text-[#00FF41] mb-8">Del cuaderno</p>
          <div className="columns-2 md:columns-3 lg:columns-4 gap-4">
            {publicadas!.map((p) => (
              <Tarjeta key={p.id} pieza={p} onAbrir={() => setAbierta(p)} />
            ))}
          </div>
        </section>
      )}

      <div className="fixed bottom-6 right-6 opacity-20 hidden md:block pointer-events-none">
        <div className="flex items-center gap-4 border border-white/20 px-4 py-2 bg-[#050505]">
          <Eye size={12} />
          <span className="text-[8px] uppercase tracking-[0.4em]">Revista Patagónica / No. 00</span>
        </div>
      </div>

      {abierta && <Visor pieza={abierta} onCerrar={() => setAbierta(null)} />}
    </main>
  );
}
