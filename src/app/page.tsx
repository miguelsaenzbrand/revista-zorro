"use client";

import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";

export default function Home() {
  const categories = [
    { name: "Written", class: "md:col-span-2 md:row-span-1", count: "01" },
    { name: "Photo", class: "md:col-span-1 md:row-span-2", count: "02" },
    { name: "Video", class: "md:col-span-1 md:row-span-1", count: "03" },
    { name: "Audio", class: "md:col-span-1 md:row-span-1", count: "04" },
    { name: "Art", class: "md:col-span-1 md:row-span-1", count: "05" },
  ];

  return (
    <main className="max-w-[1440px] mx-auto px-8 md:px-16 py-12 flex flex-col min-h-screen selection:bg-buey-orange selection:text-white">
      
      {/* Header Editorial */}
      <header className="flex justify-between items-center mb-32 border-b border-black/5 pb-12">
        <motion.h1 
          initial={{ opacity: 0, letterSpacing: "0.2em" }}
          animate={{ opacity: 1, letterSpacing: "0.5em" }}
          transition={{ duration: 1.5 }}
          className="text-3xl md:text-4xl font-serif font-light tracking-[0.5em] uppercase"
        >
          ZORRO
        </motion.h1>
        <div className="hidden md:block text-[10px] uppercase tracking-[0.4em] opacity-40">
          Digital Journal // No. 01
        </div>
      </header>

      {/* Manifesto Section (Hero) */}
      <section className="mb-48 max-w-5xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, ease: "easeOut" }}
          className="space-y-8"
        >
          <span className="text-xs tracking-[0.5em] text-buey-orange font-bold uppercase">The Spirit</span>
          <h2 className="text-4xl md:text-6xl font-serif leading-[1.2] italic font-light text-zorro-text">
            Caminar. Ser curiosos y astutos. Observar sin ser vistos. Entender el territorio. 
            Ser naturaleza en un mundo cambiante. <br />
            <span className="not-italic opacity-40 font-sans block mt-6 text-2xl md:text-4xl">Ese es el espíritu de ZORRO.</span>
          </h2>
        </motion.div>
      </section>

      {/* Patagonia Architecture: The Exploration Grid */}
      <section className="mb-48 space-y-16">
        <div className="flex justify-between items-end">
          <h4 className="text-xs tracking-[0.5em] uppercase opacity-40 font-bold">The Exploration Grid</h4>
          <span className="text-[10px] opacity-20 font-mono tracking-widest">A S Y M M E T R I C</span>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {categories.map((cat, i) => (
            <motion.div
              key={cat.name}
              whileHover={{ scale: 0.995, backgroundColor: "#ffffff" }}
              className={`${cat.class} border border-black/5 p-12 flex flex-col justify-between min-h-[350px] transition-all relative group shadow-[0_4px_20px_rgba(0,0,0,0.02)]`}
            >
              <div className="flex justify-between items-start">
                <span className="font-mono text-[10px] tracking-widest opacity-30">{cat.count}</span>
                <div className="opacity-0 group-hover:opacity-100 transition-all transform translate-x-2 group-hover:translate-x-0">
                  <ArrowUpRight size={20} strokeWidth={1} />
                </div>
              </div>
              
              <div className="space-y-4">
                <h5 className="text-3xl md:text-4xl font-serif italic tracking-tight">{cat.name}</h5>
                <p className="text-[10px] tracking-[0.3em] uppercase opacity-40 font-bold group-hover:text-buey-orange transition-colors">
                  Explore Archive
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Footer / Identity Stamp */}
      <footer className="mt-auto pt-24 border-t border-black/5 flex flex-col md:flex-row justify-between items-center gap-12">
        <div className="flex flex-col items-center md:items-start gap-2">
          <p className="font-serif italic text-lg opacity-80 tracking-tight">
            Zorro Editorial
          </p>
          <div className="px-3 py-1 border border-black/10 rounded-full">
            <span className="text-[9px] font-sans font-bold opacity-60 tracking-[0.2em] uppercase">
              Set in Patagonia — Global Exploration
            </span>
          </div>
        </div>
        
        <div className="flex gap-16 font-sans text-[10px] tracking-[0.4em] opacity-30 uppercase font-bold">
          <span className="hover:opacity-100 cursor-pointer transition-opacity">Archive</span>
          <span className="hover:opacity-100 cursor-pointer transition-opacity">Contact</span>
          <span className="hover:opacity-100 cursor-pointer transition-opacity">Newsletter</span>
        </div>
      </footer>

    </main>
  );
}
