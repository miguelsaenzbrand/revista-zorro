"use client";

import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import Image from "next/image";

const pages = [
  {
    id: "cover",
    type: "cover",
    title: "ZORRO",
    subtitle: "Guardianes del Silencio",
    tag: "FEATURED // ED. 01",
    description: "El rastro del Puma en los confines de Los Alerces.",
    image: "https://images.unsplash.com/photo-1547407139-3c921a66005c?q=80&w=2070",
  },
  {
    id: "written",
    type: "article",
    section: "WRITTEN",
    title: "El Ojo del Guardián",
    content: "En la profundidad del bosque milenario, el silencio no es ausencia de sonido, es una presencia que se siente en la nuca. Acompañamos a quienes dedican su vida a observar lo invisible.",
    image: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?q=80&w=2071",
  },
  {
    id: "photo",
    type: "gallery",
    section: "PHOTO",
    title: "Luz de Estepa",
    description: "Una serie fotográfica sobre la soledad y la inmensidad del territorio chubutense.",
    image: "https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?q=80&w=1972",
  },
  {
    id: "climb",
    type: "article",
    section: "ALPINISMO",
    title: "Piedra Parada",
    content: "La verticalidad como estado mental. Escalada técnica en el corazón de la Patagonia volcánica.",
    image: "https://images.unsplash.com/photo-1522163182402-834f871fd851?q=80&w=2003",
  },
  {
    id: "grid",
    type: "index",
    section: "EXPLORATION GRID",
    categories: ["Audio", "Video", "Art", "Archive"],
  }
];

export default function Home() {
  return (
    <main className="h-screen w-screen bg-zorro-dark text-zorro-white overflow-x-auto overflow-y-hidden snap-x snap-mandatory flex selection:bg-accent selection:text-black scrollbar-hide">
      
      {pages.map((page, index) => (
        <section 
          key={page.id}
          className="h-screen w-screen flex-shrink-0 snap-start relative overflow-hidden flex flex-col"
        >
          {/* Header (Minimal for pages) */}
          <header className="absolute top-0 w-full p-8 md:p-12 z-20 flex justify-between items-baseline mix-blend-difference">
            <h1 className="text-2xl md:text-3xl font-black tracking-[-0.05em] uppercase">
              ZORRO <span className="text-[10px] tracking-[0.3em] font-sans ml-4 opacity-50">ED. 01</span>
            </h1>
            <div className="text-[10px] tracking-[0.4em] uppercase font-bold opacity-50">
              Page {index + 1} / {pages.length}
            </div>
          </header>

          {/* Background Image for most pages */}
          {page.image && (
            <div className="absolute inset-0 z-0">
              <Image 
                src={page.image}
                alt={page.title || ""}
                fill
                className="object-cover opacity-60 grayscale hover:grayscale-0 transition-all duration-1000 ease-in-out"
                priority={index === 0}
              />
              <div className="absolute inset-0 bg-gradient-to-b from-zorro-dark/40 via-transparent to-zorro-dark" />
            </div>
          )}

          {/* Content Overlays based on type */}
          <div className="relative z-10 mt-auto p-8 md:p-24 max-w-5xl">
            
            {page.type === "cover" && (
              <motion.div
                initial={{ opacity: 0, x: -50 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ duration: 1, delay: 0.2 }}
                className="space-y-6"
              >
                <span className="text-xs tracking-[0.5em] text-accent font-bold uppercase">{page.tag}</span>
                <h2 className="text-7xl md:text-[12rem] font-black tracking-[-0.08em] leading-[0.8] uppercase mb-8">
                  {page.title}
                </h2>
                <div className="flex flex-col md:flex-row md:items-end gap-8">
                  <h3 className="text-3xl md:text-5xl font-serif italic font-light max-w-xl">
                    {page.subtitle}
                  </h3>
                  <p className="text-sm md:text-base opacity-70 max-w-xs font-light leading-relaxed border-l border-accent/50 pl-6">
                    {page.description}
                  </p>
                </div>
                <div className="pt-12 flex items-center gap-4 text-[10px] tracking-[0.4em] uppercase font-bold text-accent">
                  Scroll to explore <ArrowRight size={14} className="animate-pulse" />
                </div>
              </motion.div>
            )}

            {page.type === "article" && (
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8 }}
                className="space-y-8"
              >
                <span className="text-xs tracking-[0.5em] text-accent font-bold uppercase">{page.section}</span>
                <h2 className="text-5xl md:text-8xl font-serif italic font-light tracking-tighter leading-none">
                  {page.title}
                </h2>
                <p className="text-lg md:text-2xl font-light leading-relaxed max-w-2xl opacity-90">
                  {page.content}
                </p>
                <button className="group flex items-center gap-4 text-[10px] tracking-[0.5em] uppercase font-bold border-b border-white/20 pb-2 hover:border-accent transition-all">
                  Read Full Chronicle <ArrowUpRight size={14} className="group-hover:text-accent transition-colors" />
                </button>
              </motion.div>
            )}

            {page.type === "gallery" && (
              <motion.div
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                className="space-y-8"
              >
                <span className="text-xs tracking-[0.5em] text-accent font-bold uppercase">{page.section}</span>
                <h2 className="text-5xl md:text-9xl font-black tracking-tighter uppercase leading-none">
                  {page.title}
                </h2>
                <p className="text-sm tracking-[0.3em] uppercase opacity-60">
                  {page.description}
                </p>
              </motion.div>
            )}

            {page.type === "index" && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full min-w-[80vw]">
                {page.categories?.map((cat, i) => (
                  <motion.div
                    key={cat}
                    initial={{ opacity: 0, scale: 0.9 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.1 }}
                    className="border border-white/10 p-8 aspect-square flex flex-col justify-between hover:bg-accent/10 transition-colors group cursor-pointer"
                  >
                    <span className="font-mono text-[10px] opacity-30">0{i+1}</span>
                    <h4 className="text-2xl font-serif italic">{cat}</h4>
                    <ArrowUpRight size={16} className="opacity-0 group-hover:opacity-100 text-accent transition-all" />
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          {/* Footer Decoration */}
          <footer className="absolute bottom-10 right-10 z-20 hidden md:block">
            <div className="px-4 py-2 border border-white/10 bg-black/20 backdrop-blur-sm">
              <span className="text-[9px] tracking-[0.3em] uppercase opacity-60">
                Patagonia Editorial © 2024
              </span>
            </div>
          </footer>
        </section>
      ))}

      {/* Persistent Navigation Hint */}
      <div className="fixed bottom-12 left-1/2 -translate-x-1/2 z-50 flex gap-2">
        {pages.map((_, i) => (
          <div key={i} className="h-1 w-8 bg-white/10 overflow-hidden">
            <motion.div 
              className="h-full bg-accent"
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: false }}
            />
          </div>
        ))}
      </div>
    </main>
  );
}
