"use client";

import { motion } from "framer-motion";
import { Eye } from "lucide-react";

export default function ComingSoon() {
  return (
    <main className="h-screen w-screen bg-[#050505] text-[#f9f9f9] flex flex-col items-center justify-center p-8 selection:bg-[#00FF41] selection:text-black overflow-hidden relative">
      
      {/* Grainy Texture Overlay (Optional for mystery) */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[url('https://grainy-gradients.vercel.app/noise.svg')]" />

      <div className="z-10 text-center space-y-12 max-w-3xl">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.5, ease: "easeOut" }}
        >
          <h1 className="text-7xl md:text-[12rem] font-black tracking-[-0.08em] leading-none uppercase mix-blend-difference">
            ZORRO
          </h1>
        </motion.div>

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
      </div>

      {/* Decorative Stamp */}
      <div className="absolute bottom-12 right-12 opacity-20 hidden md:block">
        <div className="flex items-center gap-4 border border-white/20 px-4 py-2">
          <Eye size={12} />
          <span className="text-[8px] uppercase tracking-[0.4em]">Digital Journal / No. 00</span>
        </div>
      </div>

    </main>
  );
}
