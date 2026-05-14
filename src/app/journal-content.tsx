"use client";

import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Play, Volume2 } from "lucide-react";
import Image from "next/image";

const pages = [
  {
    id: "cover",
    type: "cover",
    title: "ZORRO",
    subtitle: "Tras la huella del León",
    tag: "CRÓNICA PRINCIPAL // ED. 01",
    description: "48 horas con los centinelas de Los Alerces. Un seguimiento visual a la familia de pumas que domina la alta montaña.",
    image: "https://images.unsplash.com/photo-1482192505345-5655af888cc4?q=80&w=2070", // Cinematographic cabin in forest/mountain (Unsplash)
    bgClass: "bg-zorro-dark",
    textColor: "text-zorro-white"
  },
  {
    id: "photo",
    type: "photo",
    section: "PHOTO // FOTORREPORTAJE",
    title: "Gastre: Las grietas del origen",
    description: "La meseta de Chubut se quiebra. Exploramos las anomalías geológicas que sugieren el despertar de un nuevo gigante bajo la estepa.",
    image: "https://images.unsplash.com/photo-1473580044384-7ba9967e16a0?q=80&w=2070", // Desert cracks/plateau
    bgClass: "bg-zorro-dark",
    textColor: "text-zorro-white"
  },
  {
    id: "audio",
    type: "audio",
    section: "AUDIO // PIEZA EXPERIMENTAL",
    title: "Orquesta del Cielo",
    description: "Grabaciones de campo de Choiques, Cóndores y Teru-terus. Una sinfonía grabada a 2000 metros de altura.",
    image: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=2070", // Mountain sky
    bgClass: "bg-[#EAE6DA]", // Hueso
    textColor: "text-zorro-dark"
  },
  {
    id: "art",
    type: "art",
    section: "ART // PERFIL",
    title: "LUNAR",
    subtitle: "El color que reclama la estepa",
    description: "Perfil sobre la muralista Clara Boff. Su trazo orgánico redefine el paisaje urbano en la inmensidad patagónica.",
    image: "https://images.unsplash.com/photo-1541963463532-d68292c34b19?q=80&w=1976", // Artistic/Mural texture
    bgClass: "bg-zorro-dark",
    textColor: "text-zorro-white"
  }
];

export default function Home() {
  return (
    <main className="h-screen w-screen bg-zorro-dark overflow-x-auto overflow-y-hidden snap-x snap-mandatory flex selection:bg-accent selection:text-black scrollbar-hide">
      
      {pages.map((page, index) => (
        <section 
          key={page.id}
          className={`h-screen w-screen flex-shrink-0 snap-start relative overflow-hidden flex flex-col ${page.bgClass} ${page.textColor}`}
        >
          {/* Header */}
          <header className={`absolute top-0 w-full p-8 md:p-12 z-30 flex justify-between items-baseline mix-blend-difference`}>
            <h1 className="text-2xl md:text-3xl font-black tracking-[-0.05em] uppercase">
              ZORRO <span className="text-[10px] tracking-[0.3em] font-sans ml-4 opacity-50">ED. 01</span>
            </h1>
            <div className="text-[10px] tracking-[0.4em] uppercase font-bold opacity-50">
              {page.section || "PORTADA"} // PAG. {index + 1}
            </div>
          </header>

          {/* Media Layer */}
          <div className="absolute inset-0 z-0">
            {page.image && (
              <>
                <Image 
                  src={page.image}
                  alt={page.title}
                  fill
                  className={`object-cover transition-all duration-1000 ease-in-out ${page.type === 'audio' ? 'opacity-20' : 'opacity-60'} grayscale hover:grayscale-0`}
                  priority={index === 0}
                />
                <div className={`absolute inset-0 ${page.type === 'audio' ? 'bg-[#EAE6DA]/40' : 'bg-gradient-to-b from-transparent via-zorro-dark/20 to-zorro-dark'}`} />
              </>
            )}
            
            {/* Audio Visualizer Mockup */}
            {page.type === "audio" && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="flex items-end gap-1 h-32">
                  {[...Array(20)].map((_, i) => (
                    <motion.div
                      key={i}
                      animate={{ 
                        height: [20, Math.random() * 80 + 20, 20],
                      }}
                      transition={{ 
                        duration: 1.5, 
                        repeat: Infinity, 
                        delay: i * 0.05,
                        ease: "easeInOut"
                      }}
                      className="w-1 md:w-2 bg-zorro-dark opacity-20"
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Content Layer */}
          <div className="relative z-10 mt-auto p-8 md:p-24 w-full">
            
            {page.type === "cover" && (
              <motion.div
                initial={{ opacity: 0, x: -50 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ duration: 1 }}
                className="max-w-6xl"
              >
                <span className="text-xs tracking-[0.5em] text-accent font-bold uppercase block mb-4">{page.tag}</span>
                <h2 className="text-6xl md:text-[11rem] font-black tracking-[-0.08em] leading-[0.85] uppercase mb-12">
                  ZORRO
                </h2>
                <div className="flex flex-col md:flex-row md:items-end gap-12">
                  <h3 className="text-4xl md:text-7xl font-serif italic font-light leading-tight max-w-3xl">
                    {page.subtitle}
                  </h3>
                  <div className="space-y-6">
                    <p className="text-sm md:text-lg opacity-80 max-w-xs font-light leading-relaxed border-l-2 border-accent pl-6">
                      {page.description}
                    </p>
                    <div className="flex items-center gap-4 text-[10px] tracking-[0.5em] uppercase font-bold text-accent animate-pulse">
                      Deslizar <ArrowRight size={14} />
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {page.type === "photo" && (
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                className="max-w-4xl"
              >
                <h2 className="text-5xl md:text-[8rem] font-serif italic font-light tracking-tighter leading-[0.9] mb-8">
                  {page.title}
                </h2>
                <p className="text-lg md:text-2xl font-light leading-relaxed opacity-90 max-w-2xl border-l border-white/20 pl-8">
                  {page.description}
                </p>
              </motion.div>
            )}

            {page.type === "audio" && (
              <motion.div
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                className="flex flex-col items-center text-center mx-auto"
              >
                <div className="w-20 h-20 rounded-full border border-zorro-dark flex items-center justify-center mb-12 cursor-pointer hover:bg-zorro-dark hover:text-[#EAE6DA] transition-all">
                  <Play fill="currentColor" size={24} />
                </div>
                <h2 className="text-5xl md:text-9xl font-serif italic font-light tracking-tighter mb-6">
                  {page.title}
                </h2>
                <p className="text-xs md:text-sm tracking-[0.4em] uppercase opacity-60 mb-12">
                  {page.description}
                </p>
                <div className="flex items-center gap-4 opacity-40">
                  <Volume2 size={14} />
                  <div className="w-48 h-px bg-zorro-dark/20 relative">
                    <div className="absolute inset-0 w-1/3 bg-zorro-dark" />
                  </div>
                </div>
              </motion.div>
            )}

            {page.type === "art" && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-12 items-end">
                <motion.div 
                  initial={{ opacity: 0, x: -30 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  className="md:col-span-8 space-y-8"
                >
                  <h2 className="text-6xl md:text-[9rem] font-black tracking-[-0.08em] leading-none opacity-90">
                    {page.title}
                  </h2>
                  <h3 className="text-3xl md:text-5xl font-serif italic font-light opacity-80">
                    {page.subtitle}
                  </h3>
                </motion.div>
                <motion.div 
                  initial={{ opacity: 0, x: 30 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  className="md:col-span-4 space-y-6 pb-4"
                >
                  <p className="text-base md:text-lg font-light leading-relaxed opacity-70">
                    {page.description}
                  </p>
                  <button className="flex items-center gap-3 text-[10px] tracking-[0.5em] uppercase font-bold border-b border-white/20 pb-2 hover:border-accent transition-all">
                    Ver Perfil <ArrowUpRight size={14} />
                  </button>
                </motion.div>
              </div>
            )}
          </div>

          {/* Stamp/Footer Decoration */}
          <footer className="absolute bottom-10 right-10 z-20 hidden md:block mix-blend-difference">
            <div className="px-6 py-3 border border-white/10 backdrop-blur-sm flex flex-col items-end">
              <span className="text-[10px] tracking-[0.4em] uppercase font-bold text-accent">ZORRO EDITORIAL</span>
              <span className="text-[8px] tracking-[0.2em] uppercase opacity-40">Patagonia / Global Exploration</span>
            </div>
          </footer>
        </section>
      ))}

      {/* Page Progress Indicator */}
      <div className="fixed bottom-12 left-1/2 -translate-x-1/2 z-50 flex gap-3">
        {pages.map((_, i) => (
          <div key={i} className="h-1 w-12 bg-white/10 overflow-hidden rounded-full">
            <motion.div 
              className="h-full bg-accent"
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: false }}
              transition={{ duration: 0.5 }}
            />
          </div>
        ))}
      </div>
    </main>
  );
}
