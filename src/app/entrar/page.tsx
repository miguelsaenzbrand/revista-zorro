"use client";

import { ArrowLeft, Lock } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { configurado, emailDe, supabase, useSesion, type Perfil } from "@/lib/zorro";

export default function Entrar() {
  const router = useRouter();
  const { sesion } = useSesion();
  const [perfiles, setPerfiles] = useState<Perfil[] | null>(null);
  const [elegido, setElegido] = useState<Perfil | null>(null);
  const [clave, setClave] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [entrando, setEntrando] = useState(false);

  useEffect(() => {
    if (sesion) router.replace("/juego");
  }, [sesion, router]);

  useEffect(() => {
    if (!configurado) return;
    supabase
      .from("perfiles")
      .select("*")
      .order("nombre")
      .then(({ data }) => setPerfiles((data ?? []) as Perfil[]));
  }, []);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    if (!elegido) return;
    setEntrando(true);
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email: emailDe(elegido.usuario), password: clave });
    setEntrando(false);
    if (error) {
      setError("Esa no es la clave. Probá de nuevo.");
      setClave("");
      return;
    }
    router.replace("/juego");
  }

  return (
    <main className="min-h-screen bg-[#050505] text-[#f9f9f9] flex flex-col items-center justify-center p-6 selection:bg-[#00FF41] selection:text-black">
      <Link href="/" className="absolute top-6 left-6 text-xs uppercase tracking-[0.4em] opacity-40 hover:opacity-100">
        Zorro
      </Link>

      <div className="w-full max-w-md space-y-10">
        {!configurado ? (
          <p className="text-center opacity-70">
            Falta conectar Supabase: completá <code>.env.local</code> (mirá el archivo LEEME.md).
          </p>
        ) : !elegido ? (
          <>
            <h1 className="font-serif italic text-5xl md:text-6xl text-center">¿Quién sos?</h1>
            <div className="grid gap-3">
              {perfiles === null && <p className="text-center opacity-40">…</p>}
              {perfiles?.length === 0 && (
                <p className="text-center opacity-60 text-sm">Todavía no hay usuarios creados.</p>
              )}
              {perfiles?.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setElegido(p)}
                  className="group h-16 rounded-full border border-white/15 hover:border-white flex items-center gap-4 px-6 text-xl transition-colors"
                >
                  <span className="w-4 h-4 rounded-full" style={{ background: p.color }} />
                  <span className="font-serif italic text-2xl">{p.nombre}</span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <form onSubmit={entrar} className="space-y-8">
            <button
              type="button"
              onClick={() => {
                setElegido(null);
                setClave("");
                setError(null);
              }}
              className="flex items-center gap-2 text-sm opacity-50 hover:opacity-100"
            >
              <ArrowLeft size={16} /> No soy {elegido.nombre}
            </button>
            <h1 className="font-serif italic text-5xl md:text-6xl flex items-center gap-4">
              <span className="w-5 h-5 rounded-full shrink-0" style={{ background: elegido.color }} />
              Hola, {elegido.nombre}
            </h1>
            <label className="block">
              <span className="text-[11px] uppercase tracking-[0.4em] opacity-50 flex items-center gap-2 mb-3">
                <Lock size={12} /> Tu clave
              </span>
              <input
                type="password"
                autoFocus
                autoComplete="current-password"
                value={clave}
                onChange={(e) => setClave(e.target.value)}
                className="w-full h-14 bg-transparent border-b-2 border-white/20 focus:border-[#00FF41] outline-none text-2xl"
              />
            </label>
            {error && <p className="text-[#FF4FA3] text-sm">{error}</p>}
            <button
              type="submit"
              disabled={entrando || !clave}
              className="w-full h-14 rounded-full bg-[#00FF41] text-black font-bold uppercase tracking-[0.3em] text-sm disabled:opacity-40"
            >
              {entrando ? "Entrando…" : "Entrar a jugar"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
