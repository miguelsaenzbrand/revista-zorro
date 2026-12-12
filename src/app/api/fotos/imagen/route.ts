// Trae una foto a través del sitio, para que el lienzo la pueda guardar dentro
// del collage. Solo acepta fotos de Unsplash y de nuestro propio almacenamiento.

function hostsPermitidos() {
  const hosts = ["images.unsplash.com"];
  try {
    hosts.push(new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").hostname);
  } catch {}
  return hosts;
}
export async function GET(req: Request) {
  const u = new URL(req.url).searchParams.get("u") ?? "";
  let destino: URL;
  try {
    destino = new URL(u);
  } catch {
    return new Response("Dirección inválida", { status: 400 });
  }
  if (destino.protocol !== "https:" || !hostsPermitidos().includes(destino.hostname)) {
    return new Response("Solo fotos de Unsplash o de la revista", { status: 400 });
  }
  const r = await fetch(destino);
  if (!r.ok || !r.body) return new Response("No se pudo traer la foto", { status: 502 });
  return new Response(r.body, {
    headers: {
      "Content-Type": r.headers.get("content-type") ?? "image/jpeg",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
