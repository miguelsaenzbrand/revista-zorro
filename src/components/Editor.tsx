"use client";

import { Camera, Globe, X } from "lucide-react";
import { useRef, useState } from "react";
import {
  achicarImagen,
  NOMBRES_TIPO,
  SELECCION_PIEZA,
  BUCKET,
  subirImagen,
  supabase,
  urlImagen,
  type Credito,
  type Disparador,
  type Escena,
  type Perfil,
  type Pieza,
  type TipoPieza,
} from "@/lib/zorro";
import BuscadorFotos from "./BuscadorFotos";
import Lienzo, { type Exportar } from "./Lienzo";

type FotoElegida =
  | { de: "propia"; archivo: Blob; vista: string }
  | { de: "web"; url: string; credito: Credito }
  | { de: "guardada"; imagen: string; credito: Credito[] | null };

const esDelAlmacen = (imagen: string | null): imagen is string => Boolean(imagen && !/^https?:\/\//.test(imagen));

function mensajeDeError(e: unknown) {
  if (e instanceof DOMException && e.name === "SecurityError")
    return "Una de las fotos de la web no se deja guardar dentro del lienzo. Probá sacarla o usar otra.";
  if (e instanceof Error) return e.message;
  if (e && typeof e === "object" && "message" in e) return String((e as { message: unknown }).message);
  return "Algo salió mal al guardar.";
}

export default function Editor({
  tipo,
  disparador,
  perfil,
  pieza,
  onCerrar,
  onGuardada,
}: {
  tipo: TipoPieza;
  disparador: Disparador | null;
  perfil: Perfil;
  /** Si viene, se edita esta pieza en vez de crear una nueva. */
  pieza?: Pieza;
  onCerrar: () => void;
  onGuardada: (p: Pieza) => void;
}) {
  const [titulo, setTitulo] = useState(pieza?.titulo ?? "");
  const [texto, setTexto] = useState(pieza?.texto ?? "");
  const [foto, setFoto] = useState<FotoElegida | null>(
    pieza?.tipo === "foto" && pieza.imagen ? { de: "guardada", imagen: pieza.imagen, credito: pieza.credito } : null,
  );
  const [buscandoWeb, setBuscandoWeb] = useState(false);
  const [creditos, setCreditos] = useState<Credito[]>(pieza?.credito ?? []);
  const [conDisparador, setConDisparador] = useState(Boolean(disparador));
  const [publica, setPublica] = useState(pieza?.publica ?? false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saliendo, setSaliendo] = useState(false);
  const exportar = useRef<Exportar>(null);
  const archivoRef = useRef<HTMLInputElement>(null);

  const conLienzo = tipo === "dibujo" || tipo === "collage";
  const empezado = Boolean(pieza || titulo || texto || foto || conLienzo);

  /** Sube las fotos del collage que solo existen en esta compu, para poder reabrirlo después. */
  async function subirEscena(escena: Escena): Promise<Escena> {
    const elementos = await Promise.all(
      escena.elementos.map(async (e) => {
        if (e.t !== "img" || !/^(blob:|data:)/.test(e.src)) return e;
        const archivo = await (await fetch(e.src)).blob();
        return { ...e, src: urlImagen(await subirImagen(archivo, perfil.id))! };
      }),
    );
    return { ...escena, elementos };
  }

  async function guardar() {
    setGuardando(true);
    setError(null);
    try {
      let imagen: string | null = null;
      let credito: Credito[] | null = null;
      let escena: Escena | null = null;

      if (tipo === "texto" && !texto.trim()) throw new Error("Todavía no escribiste nada.");
      if (tipo === "foto") {
        if (!foto) throw new Error("Falta elegir la foto.");
        if (foto.de === "guardada") {
          imagen = foto.imagen;
          credito = foto.credito;
        } else if (foto.de === "web") {
          imagen = foto.url;
          credito = [foto.credito];
        } else {
          imagen = await subirImagen(foto.archivo, perfil.id);
        }
      }
      if (conLienzo) {
        if (!exportar.current) throw new Error("El lienzo no está listo.");
        const hecho = await exportar.current();
        escena = await subirEscena(hecho.escena);
        imagen = await subirImagen(hecho.imagen, perfil.id);
        credito = creditos.length ? creditos : null;
      }

      const campos = {
        titulo: titulo.trim() || null,
        texto: texto.trim() || null,
        imagen,
        credito,
        escena,
        publica,
      };
      const { data, error } = pieza
        ? await supabase.from("piezas").update(campos).eq("id", pieza.id).select(SELECCION_PIEZA).single()
        : await supabase
            .from("piezas")
            .insert({ ...campos, tipo, disparador: conDisparador && disparador ? disparador.id : null })
            .select(SELECCION_PIEZA)
            .single();
      if (error) throw error;

      // Si la imagen cambió, la vieja ya no hace falta
      if (pieza && esDelAlmacen(pieza.imagen) && pieza.imagen !== imagen) {
        await supabase.storage.from(BUCKET).remove([pieza.imagen]);
      }
      onGuardada(data as unknown as Pieza);
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setGuardando(false);
    }
  }

  async function elegirArchivo(f: File | undefined) {
    if (!f) return;
    setError(null);
    try {
      const archivo = await achicarImagen(f);
      setFoto({ de: "propia", archivo, vista: URL.createObjectURL(archivo) });
    } catch {
      setError("No se pudo abrir esa foto. ¿Es una imagen?");
    }
  }

  function cerrar() {
    if (empezado && !saliendo) {
      setSaliendo(true);
      return;
    }
    onCerrar();
  }

  return (
    <div className="fixed inset-0 z-50 bg-papel text-tinta overflow-y-auto">
      {/* Barra de arriba */}
      <div className="sticky top-0 z-10 bg-papel/90 backdrop-blur border-b border-tinta/10">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button type="button" onClick={cerrar} aria-label="Cerrar" className="w-10 h-10 rounded-full hover:bg-tinta/10 flex items-center justify-center shrink-0">
              <X size={22} />
            </button>
            {saliendo ? (
              <span className="text-sm">
                ¿Salir sin guardar?{" "}
                <button type="button" className="underline font-bold" onClick={onCerrar}>Sí, salir</button>{" · "}
                <button type="button" className="underline" onClick={() => setSaliendo(false)}>Seguir</button>
              </span>
            ) : (
              <span className="text-[11px] uppercase tracking-[0.35em] font-bold truncate">{pieza ? `Editando · ${NOMBRES_TIPO[tipo]}` : NOMBRES_TIPO[tipo]}</span>
            )}
          </div>
          <button
            type="button"
            onClick={guardar}
            disabled={guardando}
            className="rounded-full bg-tinta text-papel px-6 h-11 font-bold disabled:opacity-50 shrink-0"
          >
            {guardando ? "Guardando…" : "Guardar"}
          </button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6 space-y-6 pb-24">
        {pieza?.disparadores?.texto && (
          <p className="font-serif italic text-xl leading-snug text-tinta/60">{pieza.disparadores.texto}</p>
        )}

        {!pieza && disparador && (
          <label className="flex gap-3 items-start cursor-pointer select-none">
            <input
              type="checkbox"
              checked={conDisparador}
              onChange={(e) => setConDisparador(e.target.checked)}
              className="mt-2 w-5 h-5 accent-[#141414]"
            />
            <span className={`font-serif italic text-xl leading-snug ${conDisparador ? "" : "opacity-40 line-through"}`}>
              {disparador.texto}
            </span>
          </label>
        )}

        {error && <p className="rounded-xl bg-[#E91E8C]/10 text-[#B0106A] px-4 py-3 text-sm">{error}</p>}

        {/* Foto */}
        {tipo === "foto" && (
          <div className="space-y-4">
            {foto ? (
              <div className="space-y-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={foto.de === "web" ? foto.url : foto.de === "guardada" ? urlImagen(foto.imagen)! : foto.vista}
                  alt=""
                  className="w-full max-h-[60vh] object-contain rounded-sm bg-tinta/5"
                />
                <div className="flex justify-between text-xs text-tinta/50">
                  <span>{foto.de === "web"
                      ? `Foto de ${foto.credito.autor} en Unsplash`
                      : foto.de === "guardada" && foto.credito?.length
                        ? `Foto de ${foto.credito[0].autor} en Unsplash`
                        : "Tu foto"}</span>
                  <button type="button" className="underline" onClick={() => setFoto(null)}>Cambiar</button>
                </div>
              </div>
            ) : buscandoWeb ? (
              <div className="space-y-3">
                <BuscadorFotos
                  onElegir={(f) => {
                    setFoto({ de: "web", url: f.grande, credito: { autor: f.autor, url: f.autorUrl } });
                    setBuscandoWeb(false);
                  }}
                />
                <button type="button" className="text-sm underline text-tinta/60" onClick={() => setBuscandoWeb(false)}>
                  Mejor subo una mía
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => archivoRef.current?.click()}
                  className="aspect-[4/3] rounded-2xl bg-white border border-tinta/10 flex flex-col items-center justify-center gap-3 hover:border-tinta"
                >
                  <Camera size={32} />
                  <span className="font-bold">Subir una mía</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBuscandoWeb(true)}
                  className="aspect-[4/3] rounded-2xl bg-white border border-tinta/10 flex flex-col items-center justify-center gap-3 hover:border-tinta"
                >
                  <Globe size={32} />
                  <span className="font-bold">Buscar en la web</span>
                </button>
                <input
                  ref={archivoRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    elegirArchivo(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </div>
            )}
          </div>
        )}

        {/* Dibujo y collage */}
        {conLienzo && (
          <Lienzo
            modo={tipo}
            inicial={pieza ? { escena: pieza.escena, imagen: pieza.imagen } : undefined}
            exportar={exportar}
            onCredito={(c) => setCreditos((cs) => (cs.some((x) => x.url === c.url) ? cs : [...cs, c]))}
          />
        )}

        {/* Título y texto */}
        <input
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          placeholder={tipo === "texto" ? "Título (si querés)" : "Un título (opcional)"}
          className="w-full bg-transparent outline-none font-serif italic text-3xl md:text-4xl placeholder:text-tinta/25"
        />
        <textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          autoFocus={tipo === "texto"}
          placeholder={tipo === "texto" ? "Empezá por cualquier lado…" : "Unas palabras (opcional)"}
          rows={tipo === "texto" ? 14 : 3}
          className={`w-full bg-transparent outline-none resize-y font-serif leading-relaxed placeholder:text-tinta/25 ${
            tipo === "texto" ? "text-xl md:text-2xl min-h-[50vh]" : "text-lg"
          }`}
        />

        {/* Publicar */}
        <label className="flex items-center gap-4 rounded-2xl bg-white border border-tinta/10 px-5 py-4 cursor-pointer select-none">
          <span
            className={`relative w-12 h-7 rounded-full transition-colors shrink-0 ${publica ? "bg-[#00C853]" : "bg-tinta/20"}`}
          >
            <span className={`absolute top-1 w-5 h-5 rounded-full bg-white transition-all ${publica ? "left-6" : "left-1"}`} />
          </span>
          <input type="checkbox" className="sr-only" checked={publica} onChange={(e) => setPublica(e.target.checked)} />
          <span className="text-sm">
            <b>Publicar también en la portada</b>
            <br />
            <span className="text-tinta/50">
              {publica ? "Cualquiera que entre a la página lo va a ver." : "Por ahora solo lo vemos nosotros."}
            </span>
          </span>
        </label>
      </div>
    </div>
  );
}
