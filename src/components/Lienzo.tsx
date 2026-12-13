"use client";

import { BringToFront, Eraser, RectangleHorizontal, RectangleVertical, Globe, ImagePlus, Move, Pencil, Scissors, SendToBack, Trash2, Type, Undo2 } from "lucide-react";
import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { achicarImagen, cargarImagen, urlImagen, type Credito, type Escena, type ElementoEscena, type Orientacion } from "@/lib/zorro";
import BuscadorFotos from "./BuscadorFotos";

// Lienzo para dibujar y hacer collage. Todo se dibuja en una hoja fija de
// 1200 × 1500 (4:5) que se achica para entrar en la pantalla.

// Hoja vertical u horizontal (siempre 4:5)
const HOJAS: Record<Orientacion, { W: number; H: number }> = {
  vertical: { W: 1200, H: 1500 },
  horizontal: { W: 1500, H: 1200 },
};
const MANIJA = 44;

type Elemento = ElementoEscena;
type Img = Extract<Elemento, { t: "img" }>;
type Txt = Extract<Elemento, { t: "txt" }>;
type Herramienta = "lapiz" | "mover" | "goma" | "tijera";
type Gesto =
  | { modo: "trazo" }
  | { modo: "tijera" }
  | { modo: "arrastrar"; dx: number; dy: number; foto: Elemento[] | null }
  | { modo: "escalar"; foto: Elemento[] | null; cx: number; cy: number; d0: number; w0: number; h0: number; tam0: number }
  | { modo: "rotar"; foto: Elemento[] | null; cx: number; cy: number; a0: number; rot0: number };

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

/** Centro, tamaño y giro de una foto o texto. */
function marco(ctx: CanvasRenderingContext2D, e: Img | Txt) {
  const b = caja(ctx, e);
  return { ...b, cx: b.x + b.w / 2, cy: b.y + b.h / 2, rot: e.rot ?? 0 };
}
type Marco = ReturnType<typeof marco>;

/** Un punto de la hoja, visto desde el centro de un elemento (sin su giro). */
function aLocal(m: Marco, px: number, py: number) {
  const dx = px - m.cx, dy = py - m.cy;
  const c = Math.cos(-m.rot), s = Math.sin(-m.rot);
  return { x: dx * c - dy * s, y: dx * s + dy * c };
}
function aHoja(m: Marco, lx: number, ly: number) {
  const c = Math.cos(m.rot), s = Math.sin(m.rot);
  return { x: m.cx + lx * c - ly * s, y: m.cy + lx * s + ly * c };
}

/** Que nada se pierda afuera del papel: el centro siempre queda adentro. */
function limitar<T extends Img | Txt>(ctx: CanvasRenderingContext2D, e: T, W: number, H: number): T {
  const b = caja(ctx, e);
  const M = 60;
  const cx = Math.min(W - M, Math.max(M, b.x + b.w / 2));
  const cy = Math.min(H - M, Math.max(M, b.y + b.h / 2));
  return { ...e, x: cx - b.w / 2, y: cy - b.h / 2 };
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
  const [orientacion, setOrientacion] = useState<Orientacion>(inicial?.escena?.orientacion ?? "vertical");
  const { W, H } = HOJAS[orientacion];
  const [panel, setPanel] = useState<null | "web" | "texto">(modo === "collage" && !inicial ? "web" : null);
  const [textoNuevo, setTextoNuevo] = useState("");
  const [aviso, setAviso] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const [estadoUI, setEstadoUI] = useState({
    puedeDeshacer: false,
    haySeleccion: false,
    puedeAdelante: false,
    puedeAtras: false,
  });
  // Los dibujos viven en refs (para que sea rápido); esto avisa a los botones.
  const refrescar = () => {
    const i = sel.current;
    const n = elementos.current.length;
    setEstadoUI({
      puedeDeshacer: historial.current.length > 0,
      haySeleccion: i !== null && elementos.current[i]?.t !== "trazo",
      puedeAdelante: i !== null && i < n - 1,
      puedeAtras: i !== null && i > 0,
    });
  };

  const ctx = () => canvasRef.current!.getContext("2d")!;

  /** Las manijas se ven del mismo tamaño en el celu y en la compu. */
  const tamManija = useCallback(() => {
    const r = canvasRef.current?.getBoundingClientRect();
    const f = r && r.width ? W / r.width : 1;
    return Math.max(MANIJA, 30 * f);
  }, [W]);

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
        } else {
          const m = marco(g, e);
          g.save();
          g.translate(m.cx, m.cy);
          g.rotate(m.rot);
          if (e.t === "img") {
            const im = imagenes.current.get(e.src);
            if (im) g.drawImage(im, -m.w / 2, -m.h / 2, m.w, m.h);
          } else {
            g.font = fuente(e.tam);
            g.fillStyle = e.color;
            g.textBaseline = "top";
            e.texto.split("\n").forEach((l, i) => g.fillText(l, -m.w / 2, -m.h / 2 + i * e.tam * 1.15));
          }
          g.restore();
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
        const m = marco(g, s);
        const t = tamManija();
        const arriba = -m.h / 2 - 6 - t * 1.6;
        g.save();
        g.translate(m.cx, m.cy);
        g.rotate(m.rot);
        g.strokeStyle = "#00C853";
        g.lineWidth = 3;
        g.setLineDash([14, 10]);
        g.strokeRect(-m.w / 2 - 6, -m.h / 2 - 6, m.w + 12, m.h + 12);
        g.setLineDash([]);
        // Manija para agrandar (esquina) …
        g.fillStyle = "#00C853";
        g.fillRect(m.w / 2 + 6 - t / 2, m.h / 2 + 6 - t / 2, t, t);
        // … y para girar (círculo de arriba)
        g.beginPath();
        g.moveTo(0, -m.h / 2 - 6);
        g.lineTo(0, arriba);
        g.stroke();
        g.beginPath();
        g.arc(0, arriba, t / 2, 0, Math.PI * 2);
        g.fillStyle = "#FFFFFF";
        g.fill();
        g.lineWidth = 4;
        g.stroke();
        g.beginPath();
        g.arc(0, arriba, t / 4, -Math.PI * 0.9, Math.PI * 0.5);
        g.lineWidth = 3;
        g.stroke();
        g.restore();
      }
    },
    [fondo, tamManija, W, H],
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
          orientacion,
          elementos: elementos.current.map((e) => (e.t === "trazo" ? { ...e, pts: e.pts.map(redondo) } : { ...e })),
        };
        return { imagen: blob, escena };
      } finally {
        dibujar();
      }
    },
    [dibujar, fondo, orientacion],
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
    // Lo que haya quedado afuera del papel en otra versión, vuelve adentro
    const g = ctx();
    elementos.current = elementos.current.map((e) => (e.t === "trazo" ? e : limitar(g, e, W, H)));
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
      if (adentro(g, e, x, y)) return i;
    }
    return null;
  }

  function adentro(g: CanvasRenderingContext2D, e: Img | Txt, x: number, y: number) {
    const m = marco(g, e);
    const l = aLocal(m, x, y);
    return Math.abs(l.x) <= m.w / 2 + 10 && Math.abs(l.y) <= m.h / 2 + 10;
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

    // Mover: primero, ¿tocó una manija de lo que está elegido?
    const g = ctx();
    const actual = sel.current !== null ? elementos.current[sel.current] : null;
    if (actual && actual.t !== "trazo") {
      const m = marco(g, actual);
      const l = aLocal(m, p.x, p.y);
      const t = tamManija();
      if (Math.abs(l.x - (m.w / 2 + 6)) < t * 0.75 && Math.abs(l.y - (m.h / 2 + 6)) < t * 0.75) {
        gesto.current = {
          modo: "escalar",
          foto: copia(),
          cx: m.cx,
          cy: m.cy,
          d0: Math.max(1, Math.hypot(p.x - m.cx, p.y - m.cy)),
          w0: m.w,
          h0: m.h,
          tam0: actual.t === "txt" ? actual.tam : 0,
        };
        return;
      }
      if (Math.hypot(l.x, l.y - (-m.h / 2 - 6 - t * 1.6)) < t * 0.75) {
        gesto.current = {
          modo: "rotar",
          foto: copia(),
          cx: m.cx,
          cy: m.cy,
          a0: Math.atan2(p.y - m.cy, p.x - m.cx),
          rot0: m.rot,
        };
        return;
      }
    }

    // Si se toca lo que ya está elegido, sigue elegido aunque haya algo encima
    const i = actual && actual.t !== "trazo" && adentro(g, actual, p.x, p.y) ? sel.current : golpe(p.x, p.y, false);
    if (i === null) {
      sel.current = null;
      gesto.current = null;
      dibujar();
      refrescar();
      return;
    }
    const e = elementos.current[i];
    sel.current = i;
    if (e.t !== "trazo") gesto.current = { modo: "arrastrar", dx: p.x - e.x, dy: p.y - e.y, foto: copia() };
    dibujar();
    refrescar();
  }

  /** Cambia la hoja de vertical a horizontal (o al revés). Todo queda adentro. */
  function cambiarOrientacion(o: Orientacion) {
    if (o === orientacion) return;
    const d = HOJAS[o];
    const g = ctx();
    elementos.current = elementos.current.map((e) => (e.t === "trazo" ? e : limitar(g, e, d.W, d.H)));
    setOrientacion(o);
  }

  /** Lleva lo elegido un lugar más adelante (+1) o más atrás (-1). */
  function moverCapa(dir: 1 | -1) {
    const i = sel.current;
    const lista = elementos.current;
    if (i === null || i + dir < 0 || i + dir >= lista.length) return;
    guardarHistorial();
    [lista[i], lista[i + dir]] = [lista[i + dir], lista[i]];
    sel.current = i + dir;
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

    const c = ctx();
    let nuevo: Img | Txt;
    if (g.modo === "arrastrar") {
      nuevo = limitar(c, { ...e, x: p.x - g.dx, y: p.y - g.dy }, W, H);
    } else if (g.modo === "escalar") {
      const f = Math.hypot(p.x - g.cx, p.y - g.cy) / g.d0;
      if (e.t === "img") {
        const w = Math.max(60, Math.min(W * 3, g.w0 * f));
        const h = (w * g.h0) / g.w0;
        nuevo = { ...e, w, h, x: g.cx - w / 2, y: g.cy - h / 2 };
      } else {
        const tam = Math.max(18, Math.min(420, g.tam0 * f));
        const b = caja(c, { ...e, tam });
        nuevo = { ...e, tam, x: g.cx - b.w / 2, y: g.cy - b.h / 2 };
      }
    } else {
      // Girar, con un "imán" suave para que quede derecho
      let rot = g.rot0 + Math.atan2(p.y - g.cy, p.x - g.cx) - g.a0;
      const recto = Math.round(rot / (Math.PI / 2)) * (Math.PI / 2);
      if (Math.abs(rot - recto) < 0.07) rot = recto;
      nuevo = { ...e, rot };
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
    const c0 = ctx();
    let i: number | null = null;
    for (let k = elementos.current.length - 1; k >= 0; k--) {
      const e = elementos.current[k];
      if (e.t === "img" && adentro(c0, e, cx, cy)) {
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

    // Caja de la foto (girada) en la hoja
    const m = marco(c0, e);
    const esquinas = [
      aHoja(m, -m.w / 2, -m.h / 2), aHoja(m, m.w / 2, -m.h / 2),
      aHoja(m, m.w / 2, m.h / 2), aHoja(m, -m.w / 2, m.h / 2),
    ];
    const bx0 = Math.max(x0, Math.min(...esquinas.map((q) => q.x)));
    const by0 = Math.max(y0, Math.min(...esquinas.map((q) => q.y)));
    const bx1 = Math.min(x1, Math.max(...esquinas.map((q) => q.x)));
    const by1 = Math.min(y1, Math.max(...esquinas.map((q) => q.y)));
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
    g.translate(m.cx, m.cy);
    g.rotate(m.rot);
    g.drawImage(im, -m.w / 2, -m.h / 2, m.w, m.h);

    try {
      const src = c.toDataURL("image/png");
      const recorte = await cargarImagen(src);
      imagenes.current.set(src, recorte);
      guardarHistorial();
      // El recorte queda en el mismo lugar (y la misma capa) que la foto
      elementos.current[i] = { t: "img", src, x: bx0, y: by0, w: bx1 - bx0, h: by1 - by0 };
      sel.current = i;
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
    `flex flex-col items-center justify-center gap-1 min-w-14 h-14 px-2 rounded-xl text-[11px] transition-colors disabled:opacity-30 ${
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
          <>
            <button type="button" className={boton(false)} onClick={() => moverCapa(1)} disabled={!estadoUI.puedeAdelante}>
              <BringToFront size={20} /> Adelante
            </button>
            <button type="button" className={boton(false)} onClick={() => moverCapa(-1)} disabled={!estadoUI.puedeAtras}>
              <SendToBack size={20} /> Atrás
            </button>
            <button type="button" className={boton(false)} onClick={borrarSeleccion}>
              <Trash2 size={20} /> Quitar
            </button>
          </>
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
          hoja
          <button
            type="button"
            aria-label="Hoja vertical"
            onClick={() => cambiarOrientacion("vertical")}
            className={`w-9 h-9 rounded-lg flex items-center justify-center ${orientacion === "vertical" ? "bg-tinta text-papel" : "hover:bg-tinta/10 text-tinta"}`}
          >
            <RectangleVertical size={20} />
          </button>
          <button
            type="button"
            aria-label="Hoja horizontal"
            onClick={() => cambiarOrientacion("horizontal")}
            className={`w-9 h-9 rounded-lg flex items-center justify-center ${orientacion === "horizontal" ? "bg-tinta text-papel" : "hover:bg-tinta/10 text-tinta"}`}
          >
            <RectangleHorizontal size={20} />
          </button>
        </div>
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

      <div className="mx-auto" style={{ maxWidth: `min(100%, calc((100dvh - 220px) * ${W / H}))` }}>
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
            ? "Tocá algo para moverlo. El cuadradito verde de la esquina lo agranda o achica; el círculo de arriba lo gira."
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
