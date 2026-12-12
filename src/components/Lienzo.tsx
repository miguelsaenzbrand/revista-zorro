"use client";

import { Eraser, Globe, ImagePlus, Move, Pencil, Scissors, Trash2, Type, Undo2 } from "lucide-react";
import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { achicarImagen, cargarImagen, urlImagen, type Credito, type Escena, type ElementoEscena } from "@/lib/zorro";
import BuscadorFotos from "./BuscadorFotos";

// Lienzo para dibujar y hacer collage. Todo se dibuja en una hoja fija de
// 1200 × 1500 (4:5) que se achica para entrar en la pantalla.

const W = 1200;
const H = 1500;
const MANIJA = 44;

type Elemento = ElementoEscena;
type Img = Extract<Elemento, { t: "img" }>;
type Txt = Extract<Elemento, { t: "txt" }>;
type Herramienta = "lapiz" | "mover" | "goma" | "tijera";
type Gesto =
  | { modo: "trazo" }
  | { modo: "tijera" }
  | { modo: "arrastrar"; dx: number; dy: number; foto: Elemento[] | null }
  | { modo: "escalar"; foto: Elemento[] | null };

export type Exportar = () => Promise<{ imagen: Blob; escena: Escena }>;

const COLORES = ["#141414", "#F4F1EA", "#00C853", "#E91E8C", "#00A8C6", "#FF6D00", "#FFD600", "#7C4DFF"];
const FONDOS = ["#F4F1EA", "#FFFFFF", "#E9DCC4", "#141414"];
const ANCHOS = [5, 14, 36];
const fuente = (tam: number) => `italic ${tam}px "Times New Roman", Georgia, serif`;

/** Carga una foto. Si la de la web no deja usarse en el lienzo, la pide a través del sitio. */
async function traerImagen(src: string): Promise<{ src: string; im: HTMLImageElement }> {
  try {
    return { src, im: await cargarImagen(src) };
  } catch (e) {
    if (!/^https?:\/\//.test(src)) throw e;
    const local = `/api/fotos/imagen?u=${encodeURIComponent(src)}`;
    return { src: local, im: await cargarImagen(local) };
  }
}

function caja(ctx: CanvasRenderingContext2D, e: Elemento) {
  if (e.t === "img") return { x: e.x, y: e.y, w: e.w, h: e.h };
  if (e.t === "txt") {
    ctx.font = fuente(e.tam);
    const lineas = e.texto.split("\n");
    const w = Math.max(...lineas.map((l) => ctx.measureText(l).width));
    return { x: e.x, y: e.y, w, h: lineas.length * e.tam * 1.15 };
  }
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < e.pts.length; i += 2) {
    x0 = Math.min(x0, e.pts[i]); x1 = Math.max(x1, e.pts[i]);
    y0 = Math.min(y0, e.pts[i + 1]); y1 = Math.max(y1, e.pts[i + 1]);
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

export default function Lienzo({
  modo,
  exportar,
  onCredito,
  inicial,
}: {
  modo: "dibujo" | "collage";
  exportar: Ref<Exportar>;
  onCredito: (c: Credito) => void;
  /** Para editar: lo que ya estaba guardado. */
  inicial?: { escena: Escena | null; imagen: string | null };
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const archivoRef = useRef<HTMLInputElement>(null);
  const elementos = useRef<Elemento[]>(inicial?.escena?.elementos.map((e) => ({ ...e })) ?? []);
  const historial = useRef<Elemento[][]>([]);
  const imagenes = useRef(new Map<string, HTMLImageElement>());
  const sel = useRef<number | null>(null);
  const gesto = useRef<Gesto | null>(null);
  const lazo = useRef<number[] | null>(null);

  const [herr, setHerr] = useState<Herramienta>(modo === "dibujo" ? "lapiz" : "mover");
  const [color, setColor] = useState(COLORES[0]);
  const [ancho, setAncho] = useState(ANCHOS[1]);
  const [fondo, setFondo] = useState(inicial?.escena?.fondo ?? FONDOS[0]);
  const [panel, setPanel] = useState<null | "web" | "texto">(modo === "collage" && !inicial ? "web" : null);
  const [textoNuevo, setTextoNuevo] = useState("");
  const [aviso, setAviso] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const [estadoUI, setEstadoUI] = useState({ puedeDeshacer: false, haySeleccion: false });
  // Los dibujos viven en refs (para que sea rápido); esto avisa a los botones.
  const refrescar = () =>
    setEstadoUI({
      puedeDeshacer: historial.current.length > 0,
      haySeleccion: sel.current !== null && elementos.current[sel.current]?.t !== "trazo",
    });

  const ctx = () => canvasRef.current!.getContext("2d")!;

  const dibujar = useCallback(
    (conSeleccion = true) => {
      const c = canvasRef.current;
      if (!c) return;
      const g = c.getContext("2d")!;
      g.fillStyle = fondo;
      g.fillRect(0, 0, W, H);

      for (const e of elementos.current) {
        if (e.t === "trazo") {
          g.strokeStyle = e.color;
          g.fillStyle = e.color;
          g.lineWidth = e.ancho;
          g.lineCap = "round";
          g.lineJoin = "round";
          const p = e.pts;
          if (p.length <= 2) {
            g.beginPath();
            g.arc(p[0], p[1], e.ancho / 2, 0, Math.PI * 2);
            g.fill();
            continue;
          }
          g.beginPath();
          g.moveTo(p[0], p[1]);
          for (let i = 2; i < p.length - 2; i += 2) {
            const mx = (p[i] + p[i + 2]) / 2;
            const my = (p[i + 1] + p[i + 3]) / 2;
            g.quadraticCurveTo(p[i], p[i + 1], mx, my);
          }
          g.lineTo(p[p.length - 2], p[p.length - 1]);
          g.stroke();
        } else if (e.t === "img") {
          const im = imagenes.current.get(e.src);
          if (im) g.drawImage(im, e.x, e.y, e.w, e.h);
        } else {
          g.font = fuente(e.tam);
          g.fillStyle = e.color;
          g.textBaseline = "top";
          e.texto.split("\n").forEach((l, i) => g.fillText(l, e.x, e.y + i * e.tam * 1.15));
        }
      }

      // La línea de la tijera mientras se recorta
      const l = lazo.current;
      if (conSeleccion && l && l.length >= 4) {
        g.save();
        g.beginPath();
        g.moveTo(l[0], l[1]);
        for (let k = 2; k < l.length; k += 2) g.lineTo(l[k], l[k + 1]);
        g.closePath();
        g.fillStyle = "rgba(0, 200, 83, 0.12)";
        g.fill();
        g.strokeStyle = "#00C853";
        g.lineWidth = 4;
        g.setLineDash([12, 8]);
        g.stroke();
        g.restore();
      }

      const s = sel.current !== null ? elementos.current[sel.current] : null;
      if (conSeleccion && s && s.t !== "trazo") {
        const b = caja(g, s);
        g.save();
        g.strokeStyle = "#00C853";
        g.lineWidth = 3;
        g.setLineDash([14, 10]);
        g.strokeRect(b.x - 6, b.y - 6, b.w + 12, b.h + 12);
        g.setLineDash([]);
        g.fillStyle = "#00C853";
        g.fillRect(b.x + b.w + 6 - MANIJA / 2, b.y + b.h + 6 - MANIJA / 2, MANIJA, MANIJA);
        g.restore();
      }
    },
    [fondo],
  );

  useEffect(() => {
    dibujar();
  }, [dibujar]);

  useImperativeHandle(
    exportar,
    () => async () => {
      if (elementos.current.length === 0) throw new Error("El lienzo está vacío.");
      dibujar(false);
      try {
        const blob = await new Promise<Blob | null>((ok) => canvasRef.current!.toBlob(ok, "image/jpeg", 0.9));
        if (!blob) throw new Error("No se pudo guardar el lienzo.");
        const redondo = (n: number) => Math.round(n * 10) / 10;
        const escena: Escena = {
          fondo,
          elementos: elementos.current.map((e) => (e.t === "trazo" ? { ...e, pts: e.pts.map(redondo) } : { ...e })),
        };
        return { imagen: blob, escena };
      } finally {
        dibujar();
      }
    },
    [dibujar, fondo],
  );

  // Al editar: cargar las fotos de lo guardado. Si no se guardaron sus partes
  // (piezas viejas), la imagen entera queda como base.
  useEffect(() => {
    if (!inicial) return;
    let vivo = true;
    if (!inicial.escena && inicial.imagen) {
      const url = urlImagen(inicial.imagen)!;
      elementos.current = [{ t: "img", src: url, x: 0, y: 0, w: W, h: H }];
    }
    elementos.current.forEach((e, i) => {
      if (e.t !== "img") return;
      traerImagen(e.src)
        .then(({ src, im }) => {
          if (!vivo) return;
          imagenes.current.set(src, im);
          const actual = elementos.current[i];
          if (actual?.t === "img" && actual.src === e.src) elementos.current[i] = { ...actual, src };
          dibujar();
        })
        .catch(() => vivo && setAviso("Una de las fotos guardadas no se pudo cargar."));
    });
    dibujar();
    return () => {
      vivo = false;
    };
    // Solo al abrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const copia = () => elementos.current.map((e) => ({ ...e }));
  function guardarHistorial(foto: Elemento[] = copia()) {
    historial.current.push(foto);
    if (historial.current.length > 60) historial.current.shift();
  }

  function punto(ev: React.PointerEvent) {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: ((ev.clientX - r.left) * W) / r.width, y: ((ev.clientY - r.top) * H) / r.height };
  }

  function golpe(x: number, y: number, conTrazos: boolean): number | null {
    const g = ctx();
    for (let i = elementos.current.length - 1; i >= 0; i--) {
      const e = elementos.current[i];
      if (e.t === "trazo") {
        if (!conTrazos) continue;
        for (let k = 0; k < e.pts.length; k += 2) {
          if (Math.hypot(e.pts[k] - x, e.pts[k + 1] - y) < e.ancho / 2 + 18) return i;
        }
        continue;
      }
      const b = caja(g, e);
      if (x >= b.x - 10 && x <= b.x + b.w + 10 && y >= b.y - 10 && y <= b.y + b.h + 10) return i;
    }
    return null;
  }

  function alApoyar(ev: React.PointerEvent<HTMLCanvasElement>) {
    ev.currentTarget.setPointerCapture(ev.pointerId);
    const p = punto(ev);

    if (herr === "tijera") {
      lazo.current = [p.x, p.y];
      sel.current = null;
      gesto.current = { modo: "tijera" };
      dibujar();
      return;
    }

    if (herr === "lapiz") {
      guardarHistorial();
      elementos.current.push({ t: "trazo", color, ancho, pts: [p.x, p.y] });
      sel.current = null;
      gesto.current = { modo: "trazo" };
      dibujar();
      return;
    }

    if (herr === "goma") {
      const i = golpe(p.x, p.y, true);
      if (i !== null) {
        guardarHistorial();
        elementos.current.splice(i, 1);
        sel.current = null;
        dibujar();
        refrescar();
      }
      return;
    }

    // Mover: primero, ¿tocó la manija para agrandar/achicar?
    const actual = sel.current !== null ? elementos.current[sel.current] : null;
    if (actual && actual.t !== "trazo") {
      const b = caja(ctx(), actual);
      if (Math.abs(p.x - (b.x + b.w + 6)) < MANIJA && Math.abs(p.y - (b.y + b.h + 6)) < MANIJA) {
        gesto.current = { modo: "escalar", foto: copia() };
        return;
      }
    }

    const i = golpe(p.x, p.y, false);
    if (i === null) {
      sel.current = null;
      gesto.current = null;
      dibujar();
      refrescar();
      return;
    }
    const foto = copia();
    const [e] = elementos.current.splice(i, 1);
    elementos.current.push(e); // lo que se toca pasa adelante
    sel.current = elementos.current.length - 1;
    if (e.t !== "trazo") gesto.current = { modo: "arrastrar", dx: p.x - e.x, dy: p.y - e.y, foto };
    dibujar();
    refrescar();
  }

  function alMover(ev: React.PointerEvent<HTMLCanvasElement>) {
    const g = gesto.current;
    if (!g) return;
    const p = punto(ev);

    if (g.modo === "trazo") {
      const t = elementos.current[elementos.current.length - 1];
      if (t?.t === "trazo") t.pts.push(p.x, p.y);
      dibujar();
      return;
    }

    if (g.modo === "tijera") {
      lazo.current?.push(p.x, p.y);
      dibujar();
      return;
    }

    if (g.foto) {
      guardarHistorial(g.foto);
      gesto.current = { ...g, foto: null };
    }
    const i = sel.current;
    const e = i !== null ? elementos.current[i] : null;
    if (i === null || !e || e.t === "trazo") return;

    let nuevo: Img | Txt;
    if (g.modo === "arrastrar") {
      nuevo = { ...e, x: p.x - g.dx, y: p.y - g.dy };
    } else if (e.t === "img") {
      const w = Math.max(60, p.x - e.x);
      nuevo = { ...e, w, h: (w * e.h) / e.w };
    } else {
      const lineas = e.texto.split("\n").length;
      nuevo = { ...e, tam: Math.max(18, Math.min(420, (p.y - e.y) / (lineas * 1.15))) };
    }
    elementos.current[i] = nuevo;
    dibujar();
  }

  function alSoltar() {
    const eraTijera = gesto.current?.modo === "tijera";
    gesto.current = null;
    if (eraTijera) {
      const pts = lazo.current;
      lazo.current = null;
      recortar(pts);
      return;
    }
    refrescar();
  }

  /** Recorta la foto que quedó dentro de la vuelta dibujada con la tijera. */
  async function recortar(pts: number[] | null) {
    dibujar();
    setAviso(null);
    if (!pts || pts.length < 12) {
      setAviso("Dibujá una vuelta entera alrededor de lo que te querés quedar.");
      return;
    }
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, cx = 0, cy = 0;
    for (let k = 0; k < pts.length; k += 2) {
      x0 = Math.min(x0, pts[k]); x1 = Math.max(x1, pts[k]);
      y0 = Math.min(y0, pts[k + 1]); y1 = Math.max(y1, pts[k + 1]);
      cx += pts[k]; cy += pts[k + 1];
    }
    cx /= pts.length / 2;
    cy /= pts.length / 2;

    // La foto a recortar: la que está debajo del centro de la vuelta (la de más arriba)
    const dentro = (e: Img) => cx >= e.x && cx <= e.x + e.w && cy >= e.y && cy <= e.y + e.h;
    let i: number | null = null;
    for (let k = elementos.current.length - 1; k >= 0; k--) {
      const e = elementos.current[k];
      if (e.t === "img" && dentro(e)) {
        i = k;
        break;
      }
    }
    const e = i !== null ? elementos.current[i] : null;
    const im = e?.t === "img" ? imagenes.current.get(e.src) : undefined;
    if (i === null || !e || e.t !== "img" || !im) {
      setAviso("La tijera corta fotos: dibujá la vuelta encima de una.");
      return;
    }

    const bx0 = Math.max(x0, e.x), by0 = Math.max(y0, e.y);
    const bx1 = Math.min(x1, e.x + e.w), by1 = Math.min(y1, e.y + e.h);
    if (bx1 - bx0 < 12 || by1 - by0 < 12) {
      setAviso("El recorte quedó muy chiquito. Probá con una vuelta más grande.");
      return;
    }

    // Se recorta con la resolución original de la foto (con un tope, para que no pese tanto)
    const escala = Math.min(im.naturalWidth / e.w, 2000 / Math.max(bx1 - bx0, by1 - by0));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round((bx1 - bx0) * escala));
    c.height = Math.max(1, Math.round((by1 - by0) * escala));
    const g = c.getContext("2d")!;
    g.scale(escala, escala);
    g.translate(-bx0, -by0);
    g.beginPath();
    g.moveTo(pts[0], pts[1]);
    for (let k = 2; k < pts.length; k += 2) g.lineTo(pts[k], pts[k + 1]);
    g.closePath();
    g.clip();
    g.drawImage(im, e.x, e.y, e.w, e.h);

    try {
      const src = c.toDataURL("image/png");
      const recorte = await cargarImagen(src);
      imagenes.current.set(src, recorte);
      guardarHistorial();
      elementos.current.splice(i, 1);
      elementos.current.push({ t: "img", src, x: bx0, y: by0, w: bx1 - bx0, h: by1 - by0 });
      sel.current = elementos.current.length - 1;
      setHerr("mover");
      dibujar();
      refrescar();
    } catch {
      setAviso("Esta foto no se deja recortar. Probá con otra.");
    }
  }

  async function agregarImagen(original: string) {
    setAviso(null);
    setCargando(true);
    try {
      const { src, im } = await traerImagen(original);
      imagenes.current.set(src, im);
      const escala = Math.min(1, 760 / Math.max(im.naturalWidth, im.naturalHeight));
      const w = im.naturalWidth * escala;
      const h = im.naturalHeight * escala;
      const corrimiento = (elementos.current.length % 5) * 40;
      guardarHistorial();
      elementos.current.push({ t: "img", src, x: (W - w) / 2 + corrimiento, y: (H - h) / 2 + corrimiento, w, h });
      sel.current = elementos.current.length - 1;
      setHerr("mover");
      dibujar();
      refrescar();
      canvasRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch {
      setAviso("No se pudo cargar esa imagen. Probá con otra.");
    } finally {
      setCargando(false);
    }
  }

  function agregarTexto(ev: React.FormEvent) {
    ev.preventDefault();
    const texto = textoNuevo.trim();
    if (!texto) return;
    guardarHistorial();
    elementos.current.push({ t: "txt", texto, x: 120, y: H / 2 - 60, tam: 84, color });
    sel.current = elementos.current.length - 1;
    setTextoNuevo("");
    setPanel(null);
    setHerr("mover");
    dibujar();
    refrescar();
  }

  function deshacer() {
    const previo = historial.current.pop();
    if (!previo) return;
    elementos.current = previo;
    sel.current = null;
    dibujar();
    refrescar();
  }

  function borrarSeleccion() {
    if (sel.current === null) return;
    guardarHistorial();
    elementos.current.splice(sel.current, 1);
    sel.current = null;
    dibujar();
    refrescar();
  }

  const boton = (activo: boolean) =>
    `flex flex-col items-center justify-center gap-1 min-w-14 h-14 px-2 rounded-xl text-[11px] transition-colors ${
      activo ? "bg-tinta text-papel" : "bg-white text-tinta hover:bg-tinta/10"
    }`;

  function elegirHerramienta(h: Herramienta) {
    setHerr(h);
    if (h !== "mover") {
      sel.current = null;
      dibujar();
      refrescar();
    }
  }

  return (
    <div className="space-y-3">
      {/* Herramientas */}
      <div className="flex flex-wrap gap-2 items-center">
        <button type="button" className={boton(herr === "lapiz")} onClick={() => elegirHerramienta("lapiz")}>
          <Pencil size={20} /> Lápiz
        </button>
        <button type="button" className={boton(herr === "mover")} onClick={() => elegirHerramienta("mover")}>
          <Move size={20} /> Mover
        </button>
        <button type="button" className={boton(herr === "goma")} onClick={() => elegirHerramienta("goma")}>
          <Eraser size={20} /> Borrar
        </button>
        <button type="button" className={boton(herr === "tijera")} onClick={() => elegirHerramienta("tijera")}>
          <Scissors size={20} /> Recortar
        </button>
        <span className="w-px h-10 bg-tinta/10 mx-1" />
        <button type="button" className={boton(false)} onClick={() => archivoRef.current?.click()}>
          <ImagePlus size={20} /> Subir
        </button>
        <button type="button" className={boton(panel === "web")} onClick={() => setPanel(panel === "web" ? null : "web")}>
          <Globe size={20} /> Web
        </button>
        <button type="button" className={boton(panel === "texto")} onClick={() => setPanel(panel === "texto" ? null : "texto")}>
          <Type size={20} /> Texto
        </button>
        <span className="w-px h-10 bg-tinta/10 mx-1" />
        <button type="button" className={boton(false)} onClick={deshacer} disabled={!estadoUI.puedeDeshacer}>
          <Undo2 size={20} /> Deshacer
        </button>
        {estadoUI.haySeleccion && (
          <button type="button" className={boton(false)} onClick={borrarSeleccion}>
            <Trash2 size={20} /> Quitar
          </button>
        )}
        <input
          ref={archivoRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) achicarImagen(f).then((b) => agregarImagen(URL.createObjectURL(b)), () => setAviso("No se pudo abrir esa foto."));
            e.target.value = "";
          }}
        />
      </div>

      {/* Colores, grosor y fondo */}
      <div className="flex flex-wrap gap-x-6 gap-y-2 items-center text-[11px] text-tinta/50">
        <div className="flex gap-1.5 items-center">
          {COLORES.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Color ${c}`}
              onClick={() => setColor(c)}
              className={`w-7 h-7 rounded-full border ${color === c ? "ring-2 ring-offset-2 ring-tinta" : "border-tinta/20"}`}
              style={{ background: c }}
            />
          ))}
        </div>
        {herr === "lapiz" && (
          <div className="flex gap-2 items-center">
            {ANCHOS.map((a) => (
              <button
                key={a}
                type="button"
                aria-label={`Grosor ${a}`}
                onClick={() => setAncho(a)}
                className={`w-9 h-9 rounded-full flex items-center justify-center ${ancho === a ? "bg-tinta/10" : ""}`}
              >
                <span className="rounded-full bg-tinta" style={{ width: Math.max(3, a / 2), height: Math.max(3, a / 2) }} />
              </button>
            ))}
          </div>
        )}
        <div className="flex gap-1.5 items-center">
          fondo
          {FONDOS.map((f) => (
            <button
              key={f}
              type="button"
              aria-label={`Fondo ${f}`}
              onClick={() => setFondo(f)}
              className={`w-6 h-6 rounded border ${fondo === f ? "ring-2 ring-offset-1 ring-tinta" : "border-tinta/20"}`}
              style={{ background: f }}
            />
          ))}
        </div>
      </div>

      {panel === "texto" && (
        <form onSubmit={agregarTexto} className="flex gap-2">
          <input
            autoFocus
            value={textoNuevo}
            onChange={(e) => setTextoNuevo(e.target.value)}
            placeholder="Una palabra, una frase…"
            className="flex-1 min-w-0 bg-white border border-tinta/15 rounded-full px-5 py-3 outline-none focus:border-tinta font-serif italic text-lg"
          />
          <button type="submit" className="rounded-full bg-tinta text-papel px-5">Poner</button>
        </form>
      )}

      {panel === "web" && (
        <div className="bg-white/60 rounded-2xl p-3 max-h-80 overflow-y-auto">
          <BuscadorFotos
            onElegir={(f) => {
              setPanel(null);
              agregarImagen(f.grande);
              onCredito({ autor: f.autor, url: f.autorUrl });
            }}
          />
        </div>
      )}

      {cargando && <p className="text-sm text-tinta/60">Pegando la foto en la hoja…</p>}
      {aviso && <p className="text-sm text-[#E91E8C]">{aviso}</p>}

      <div className="mx-auto max-w-[min(100%,calc((100dvh-220px)*0.8))]">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerDown={alApoyar}
          onPointerMove={alMover}
          onPointerUp={alSoltar}
          onPointerCancel={alSoltar}
          className={`w-full h-auto rounded-sm shadow-[0_1px_0_rgba(0,0,0,0.05),0_10px_40px_-10px_rgba(0,0,0,0.25)] ${
            herr === "lapiz" || herr === "tijera" ? "cursor-crosshair" : herr === "goma" ? "cursor-pointer" : "cursor-move"
          }`}
          style={{ touchAction: "none" }}
        />
        <p className="mt-2 text-[11px] text-tinta/40 text-center">
          {herr === "mover"
            ? "Tocá algo para moverlo. El cuadradito verde de la esquina lo agranda o achica."
            : herr === "goma"
              ? "Tocá un trazo, una foto o un texto para sacarlo."
              : herr === "tijera"
                ? "Dibujá una vuelta alrededor de la parte de la foto que te querés quedar. Lo de afuera se va (Deshacer lo trae de vuelta)."
                : "Dibujá con el dedo, el lápiz o el mouse."}
        </p>
      </div>
    </div>
  );
}
