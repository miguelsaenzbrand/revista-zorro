import { createClient } from "@supabase/supabase-js";

// Buscador de fotos de Unsplash. Solo responde a gente del grupo (con sesión),
// así nadie de afuera gasta el cupo de búsquedas.

type FotoUnsplash = {
  id: string;
  alt_description: string | null;
  urls: { small: string; regular: string };
  user: { name: string; links: { html: string } };
  links: { download_location: string };
};

async function esDelGrupo(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const clave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!token || !url || !clave) return false;
  const { data, error } = await createClient(url, clave).auth.getUser(token);
  return !error && Boolean(data.user);
}

const UTM = "utm_source=revista_zorro&utm_medium=referral";

export async function GET(req: Request) {
  const clave = process.env.UNSPLASH_ACCESS_KEY;
  if (!clave) {
    return Response.json({ error: "Falta la clave de Unsplash (UNSPLASH_ACCESS_KEY)." }, { status: 503 });
  }
  if (!(await esDelGrupo(req))) return Response.json({ error: "Hay que entrar primero." }, { status: 401 });

  const q = new URL(req.url).searchParams.get("q")?.trim();
  if (!q) return Response.json({ fotos: [] });

  const r = await fetch(
    `https://api.unsplash.com/search/photos?query=${encodeURIComponent(q)}&per_page=24&lang=es`,
    { headers: { Authorization: `Client-ID ${clave}`, "Accept-Version": "v1" } },
  );
  if (!r.ok) {
    const error = r.status === 403 ? "Se llegó al límite de búsquedas por esta hora." : "Unsplash no respondió.";
    return Response.json({ error }, { status: 502 });
  }
  const datos = (await r.json()) as { results: FotoUnsplash[] };
  const fotos = datos.results.map((f) => ({
    id: f.id,
    chica: f.urls.small,
    grande: f.urls.regular,
    alt: f.alt_description ?? "",
    autor: f.user.name,
    autorUrl: `${f.user.links.html}?${UTM}`,
    descarga: f.links.download_location,
  }));
  return Response.json({ fotos });
}

// Unsplash pide avisarle cuando alguien usa una foto.
export async function POST(req: Request) {
  const clave = process.env.UNSPLASH_ACCESS_KEY;
  if (!clave || !(await esDelGrupo(req))) return new Response(null, { status: 204 });
  const { descarga } = (await req.json().catch(() => ({}))) as { descarga?: string };
  if (typeof descarga === "string" && descarga.startsWith("https://api.unsplash.com/")) {
    await fetch(descarga, { headers: { Authorization: `Client-ID ${clave}` } }).catch(() => {});
  }
  return new Response(null, { status: 204 });
}
