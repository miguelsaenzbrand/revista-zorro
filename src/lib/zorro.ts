"use client";

import { createClient, type Session } from "@supabase/supabase-js";
import { useEffect, useState } from "react";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const clave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** false mientras no estén cargadas las claves de Supabase en .env.local */
export const configurado = Boolean(url && clave);

export const supabase = createClient(url || "http://localhost:54321", clave || "falta-clave");

/** Los usuarios entran con su nombre; por dentro es un email de este dominio. */
export const DOMINIO = "revistazorro.ar";
export const emailDe = (usuario: string) => `${usuario.trim().toLowerCase()}@${DOMINIO}`;

export type TipoPieza = "texto" | "foto" | "dibujo" | "collage";
export type TipoDisparador = "escribir" | "foto" | "dibujo" | "collage" | "libre";

export type Perfil = { id: string; usuario: string; nombre: string; color: string };
export type Disparador = { id: number; texto: string; tipo: TipoDisparador; autor: string | null };
export type Credito = { autor: string; url: string };

/** Las partes de un dibujo o collage, para poder reabrirlo y seguir editándolo. */
export type ElementoEscena =
  | { t: "trazo"; color: string; ancho: number; pts: number[] }
  | { t: "img"; src: string; x: number; y: number; w: number; h: number; rot?: number }
  | { t: "txt"; texto: string; x: number; y: number; tam: number; color: string; rot?: number };
export type Orientacion = "vertical" | "horizontal";
export type Escena = { fondo: string; elementos: ElementoEscena[]; orientacion?: Orientacion };

export type Pieza = {
  id: string;
  autor: string;
  disparador: number | null;
  tipo: TipoPieza;
  titulo: string | null;
  texto: string | null;
  imagen: string | null;
  credito: Credito[] | null;
  escena: Escena | null;
  publica: boolean;
  creado: string;
  perfiles: Pick<Perfil, "nombre" | "color" | "usuario"> | null;
  disparadores: Pick<Disparador, "texto"> | null;
};

export const SELECCION_PIEZA = "*, perfiles(nombre, color, usuario), disparadores(texto)";

export const BUCKET = "piezas";

/** Devuelve la URL de una imagen guardada (o la misma URL si ya es de la web). */
export function urlImagen(imagen: string | null): string | null {
  if (!imagen) return null;
  if (/^https?:\/\//.test(imagen)) return imagen;
  return supabase.storage.from(BUCKET).getPublicUrl(imagen).data.publicUrl;
}

export async function subirImagen(archivo: Blob, autor: string): Promise<string> {
  const ext = archivo.type === "image/png" ? "png" : "jpg";
  const ruta = `${autor}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(ruta, archivo, { contentType: archivo.type || "image/jpeg" });
  if (error) throw error;
  return ruta;
}

/** Achica fotos grandes (las del celular pesan mucho) antes de subirlas. */
export async function achicarImagen(archivo: File, maximo = 2000): Promise<Blob> {
  const urlLocal = URL.createObjectURL(archivo);
  try {
    const img = await cargarImagen(urlLocal);
    const escala = Math.min(1, maximo / Math.max(img.naturalWidth, img.naturalHeight));
    const lienzo = document.createElement("canvas");
    lienzo.width = Math.round(img.naturalWidth * escala);
    lienzo.height = Math.round(img.naturalHeight * escala);
    lienzo.getContext("2d")!.drawImage(img, 0, 0, lienzo.width, lienzo.height);
    return await new Promise<Blob>((ok, mal) =>
      lienzo.toBlob(
        (b) => (b ? ok(b) : mal(new Error("No se pudo preparar la foto"))),
        archivo.type === "image/png" ? "image/png" : "image/jpeg", // los PNG conservan la transparencia
        0.86,
      ),
    );
  } finally {
    URL.revokeObjectURL(urlLocal);
  }
}

export function cargarImagen(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, mal) => {
    const img = new Image();
    if (/^https?:\/\//.test(src)) img.crossOrigin = "anonymous";
    img.onload = () => ok(img);
    img.onerror = () => mal(new Error("No se pudo cargar la imagen"));
    img.src = src;
  });
}

/** Sesión actual y perfil de quien está adentro. */
export function useSesion() {
  const [estado, setEstado] = useState<{ cargando: boolean; sesion: Session | null; perfil: Perfil | null }>({
    cargando: true,
    sesion: null,
    perfil: null,
  });

  useEffect(() => {
    let vivo = true;
    async function actualizar(sesion: Session | null) {
      let perfil: Perfil | null = null;
      if (sesion) {
        const { data } = await supabase.from("perfiles").select("*").eq("id", sesion.user.id).maybeSingle();
        perfil = (data as Perfil | null) ?? null;
      }
      if (vivo) setEstado({ cargando: false, sesion, perfil });
    }
    supabase.auth.getSession().then(({ data }) => actualizar(data.session));
    const { data } = supabase.auth.onAuthStateChange((evento, sesion) => {
      if (evento === "SIGNED_IN" || evento === "SIGNED_OUT") actualizar(sesion);
    });
    return () => {
      vivo = false;
      data.subscription.unsubscribe();
    };
  }, []);

  return estado;
}

export const NOMBRES_TIPO: Record<TipoPieza, string> = {
  texto: "Escritura",
  foto: "Foto",
  dibujo: "Dibujo",
  collage: "Collage",
};

export function fechaCorta(iso: string) {
  return new Date(iso).toLocaleDateString("es-AR", { day: "numeric", month: "short" });
}
