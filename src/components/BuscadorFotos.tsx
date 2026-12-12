"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { supabase } from "@/lib/zorro";

export type FotoWeb = {
  id: string;
  chica: string;
  grande: string;
  alt: string;
  autor: string;
  autorUrl: string;
  descarga: string;
};

/** Busca fotos en Unsplash. Al elegir una, avisa a Unsplash (lo piden) y la devuelve. */
export default function BuscadorFotos({ onElegir }: { onElegir: (foto: FotoWeb) => void }) {
  const [q, setQ] = useState("");
  const [fotos, setFotos] = useState<FotoWeb[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cabecera() {
    const { data } = await supabase.auth.getSession();
    return { Authorization: `Bearer ${data.session?.access_token ?? ""}` };
  }

  async function buscar(e: React.FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    setBuscando(true);
    setError(null);
    try {
      const r = await fetch(`/api/fotos?q=${encodeURIComponent(q)}`, { headers: await cabecera() });
      const datos = (await r.json()) as { fotos?: FotoWeb[]; error?: string };
      if (datos.error) setError(datos.error);
      setFotos(datos.fotos ?? []);
      if (datos.fotos && datos.fotos.length === 0) setError("No apareció nada. Probá con otra palabra (en inglés suele encontrar más).");
    } catch {
      setError("No se pudo buscar. ¿Hay internet?");
    } finally {
      setBuscando(false);
    }
  }

  async function elegir(foto: FotoWeb) {
    onElegir(foto);
    fetch("/api/fotos", {
      method: "POST",
      headers: { ...(await cabecera()), "Content-Type": "application/json" },
      body: JSON.stringify({ descarga: foto.descarga }),
    }).catch(() => {});
  }

  return (
    <div className="space-y-4">
      <form onSubmit={buscar} className="flex gap-2">
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar fotos: agua, zorro, montaña…"
          className="flex-1 min-w-0 bg-white border border-tinta/15 rounded-full px-5 py-3 text-base outline-none focus:border-tinta"
        />
        <button
          type="submit"
          disabled={buscando}
          className="shrink-0 rounded-full bg-tinta text-papel px-5 flex items-center gap-2 disabled:opacity-50"
        >
          <Search size={18} />
          <span className="hidden sm:inline">{buscando ? "Buscando…" : "Buscar"}</span>
        </button>
      </form>

      {error && <p className="text-sm text-tinta/60">{error}</p>}

      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
        {fotos.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => elegir(f)}
            className="relative aspect-square overflow-hidden rounded-md bg-tinta/5 group"
            title={`Foto de ${f.autor}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={f.chica} alt={f.alt} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
            <span className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/60 to-transparent text-white text-[10px] px-2 py-1 text-left truncate">
              {f.autor}
            </span>
          </button>
        ))}
      </div>
      {fotos.length > 0 && <p className="text-[11px] text-tinta/40">Fotos de Unsplash</p>}
    </div>
  );
}
