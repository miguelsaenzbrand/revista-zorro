"use client";

import { Globe, Pencil, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { BUCKET, fechaCorta, NOMBRES_TIPO, supabase, urlImagen, type Pieza } from "@/lib/zorro";

function Firma({ pieza, clara }: { pieza: Pieza; clara?: boolean }) {
  return (
    <div className={`flex items-center gap-2 text-[11px] ${clara ? "text-papel/60" : "text-tinta/50"}`}>
      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: pieza.perfiles?.color ?? "#999" }} />
      <span className="font-bold truncate">{pieza.perfiles?.nombre ?? "Alguien"}</span>
      <span>·</span>
      <span className="truncate">{NOMBRES_TIPO[pieza.tipo]}</span>
      <span>·</span>
      <span className="shrink-0">{fechaCorta(pieza.creado)}</span>
      {pieza.publica && <Globe size={11} className="shrink-0 ml-auto" aria-label="Publicada" />}
    </div>
  );
}

/** Tarjeta chica para el mural. */
export function Tarjeta({ pieza, onAbrir }: { pieza: Pieza; onAbrir: () => void }) {
  const img = urlImagen(pieza.imagen);
  return (
    <button
      type="button"
      onClick={onAbrir}
      className="block w-full text-left break-inside-avoid mb-4 bg-white rounded-sm p-3 shadow-[0_1px_0_rgba(0,0,0,0.04),0_8px_30px_-12px_rgba(0,0,0,0.25)] hover:-translate-y-0.5 transition-transform text-tinta"
    >
      {img && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={img} alt={pieza.titulo ?? ""} loading="lazy" className="w-full h-auto rounded-[2px] bg-tinta/5" />
      )}
      <div className={img ? "pt-3 space-y-1" : "space-y-2 py-2"}>
        {pieza.titulo && <h3 className="font-serif italic text-xl leading-tight">{pieza.titulo}</h3>}
        {pieza.texto && (
          <p className={`font-serif leading-snug whitespace-pre-line ${img ? "text-sm line-clamp-3 text-tinta/70" : "text-base line-clamp-[9]"}`}>
            {pieza.texto}
          </p>
        )}
      </div>
      <div className="pt-3">
        <Firma pieza={pieza} />
      </div>
    </button>
  );
}

/** La pieza abierta, grande. Si es tuya, la podés publicar o borrar. */
export function Visor({
  pieza,
  miId,
  onCerrar,
  onCambio,
  onBorrada,
  onEditar,
}: {
  pieza: Pieza;
  miId?: string | null;
  onCerrar: () => void;
  onCambio?: (p: Pieza) => void;
  onBorrada?: (id: string) => void;
  onEditar?: (p: Pieza) => void;
}) {
  const img = urlImagen(pieza.imagen);
  const mia = miId === pieza.autor;
  const [confirmando, setConfirmando] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    const alTeclado = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", alTeclado);
    return () => window.removeEventListener("keydown", alTeclado);
  }, [onCerrar]);

  async function alternarPublica() {
    setOcupado(true);
    const { error } = await supabase.from("piezas").update({ publica: !pieza.publica }).eq("id", pieza.id);
    setOcupado(false);
    if (!error) onCambio?.({ ...pieza, publica: !pieza.publica });
  }

  async function borrar() {
    setOcupado(true);
    const { error } = await supabase.from("piezas").delete().eq("id", pieza.id);
    if (!error && pieza.imagen && !/^https?:/.test(pieza.imagen)) {
      await supabase.storage.from(BUCKET).remove([pieza.imagen]);
    }
    setOcupado(false);
    if (!error) onBorrada?.(pieza.id);
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm overflow-y-auto" onClick={onCerrar}>
      <div className="min-h-full flex items-start md:items-center justify-center p-3 md:p-10">
        <article
          className="relative w-full max-w-3xl bg-papel text-tinta rounded-sm shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar"
            className="absolute top-3 right-3 z-10 w-10 h-10 rounded-full bg-papel/90 hover:bg-white flex items-center justify-center"
          >
            <X size={20} />
          </button>

          {img && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={img} alt={pieza.titulo ?? ""} className="w-full max-h-[80vh] object-contain bg-tinta/5" />
          )}

          <div className="p-6 md:p-10 space-y-5">
            {pieza.disparadores?.texto && (
              <p className="text-[11px] uppercase tracking-[0.3em] text-tinta/40 leading-relaxed">
                Disparador · <span className="normal-case tracking-normal italic font-serif text-sm">{pieza.disparadores.texto}</span>
              </p>
            )}
            {pieza.titulo && <h2 className="font-serif italic text-4xl md:text-5xl leading-tight">{pieza.titulo}</h2>}
            {pieza.texto && (
              <p className={`font-serif whitespace-pre-line leading-relaxed ${img ? "text-lg" : "text-xl md:text-2xl"}`}>
                {pieza.texto}
              </p>
            )}
            <Firma pieza={pieza} />
            {pieza.credito && pieza.credito.length > 0 && (
              <p className="text-[11px] text-tinta/40">
                {pieza.credito.map((c, i) => (
                  <span key={c.url}>
                    {i > 0 && ", "}
                    Foto de{" "}
                    <a className="underline" href={c.url} target="_blank" rel="noreferrer">{c.autor}</a>
                  </span>
                ))}{" "}
                en{" "}
                <a className="underline" href="https://unsplash.com/?utm_source=revista_zorro&utm_medium=referral" target="_blank" rel="noreferrer">
                  Unsplash
                </a>
              </p>
            )}

            {mia && (
              <div className="flex flex-wrap gap-3 pt-4 border-t border-tinta/10">
                {onEditar && (
                  <button
                    type="button"
                    onClick={() => onEditar(pieza)}
                    className="rounded-full px-5 h-11 text-sm font-bold flex items-center gap-2 bg-white border border-tinta/15 hover:border-tinta"
                  >
                    <Pencil size={16} /> Editar
                  </button>
                )}
                <button
                  type="button"
                  disabled={ocupado}
                  onClick={alternarPublica}
                  className={`rounded-full px-5 h-11 text-sm font-bold flex items-center gap-2 disabled:opacity-50 ${
                    pieza.publica ? "bg-[#00C853] text-tinta" : "bg-tinta text-papel"
                  }`}
                >
                  <Globe size={16} />
                  {pieza.publica ? "Publicada · sacar de la portada" : "Publicar en la portada"}
                </button>
                {confirmando ? (
                  <span className="flex items-center gap-3 text-sm">
                    ¿Borrarla para siempre?
                    <button type="button" disabled={ocupado} onClick={borrar} className="font-bold underline text-[#B0106A]">Sí, borrar</button>
                    <button type="button" onClick={() => setConfirmando(false)} className="underline">No</button>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmando(true)}
                    className="rounded-full px-5 h-11 text-sm border border-tinta/15 flex items-center gap-2 hover:border-tinta"
                  >
                    <Trash2 size={16} /> Borrar
                  </button>
                )}
              </div>
            )}
          </div>
        </article>
      </div>
    </div>
  );
}
