"use client";

import { Brush, Camera, LogOut, PenLine, Plus, Scissors, Shuffle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Editor from "@/components/Editor";
import { Tarjeta, Visor } from "@/components/Piezas";
import {
  SELECCION_PIEZA,
  supabase,
  useSesion,
  type Disparador,
  type Perfil,
  type Pieza,
  type TipoPieza,
} from "@/lib/zorro";

const JUEGOS: { tipo: TipoPieza; nombre: string; icono: typeof PenLine; afin: string }[] = [
  { tipo: "texto", nombre: "Escribir", icono: PenLine, afin: "escribir" },
  { tipo: "foto", nombre: "Foto", icono: Camera, afin: "foto" },
  { tipo: "dibujo", nombre: "Dibujar", icono: Brush, afin: "dibujo" },
  { tipo: "collage", nombre: "Collage", icono: Scissors, afin: "collage" },
];

export default function Juego() {
  const { cargando, sesion, perfil } = useSesion();
  const router = useRouter();

  const [disparadores, setDisparadores] = useState<Disparador[]>([]);
  const [actual, setActual] = useState<Disparador | null>(null);
  const [piezas, setPiezas] = useState<Pieza[]>([]);
  const [perfiles, setPerfiles] = useState<Perfil[]>([]);
  const [filtro, setFiltro] = useState<string>("todos");
  const [creando, setCreando] = useState<TipoPieza | null>(null);
  const [abierta, setAbierta] = useState<Pieza | null>(null);
  const [editando, setEditando] = useState<Pieza | null>(null);
  const [proponiendo, setProponiendo] = useState(false);
  const [propuesta, setPropuesta] = useState("");
  const [listo, setListo] = useState(false);

  useEffect(() => {
    if (!cargando && !sesion) router.replace("/entrar");
  }, [cargando, sesion, router]);

  useEffect(() => {
    if (!sesion) return;
    (async () => {
      const [d, p, g] = await Promise.all([
        supabase.from("disparadores").select("*").order("id"),
        supabase.from("piezas").select(SELECCION_PIEZA).order("creado", { ascending: false }).limit(300),
        supabase.from("perfiles").select("*").order("nombre"),
      ]);
      const lista = (d.data ?? []) as Disparador[];
      setDisparadores(lista);
      // El disparador del día: el mismo para todos, cambia cada día.
      if (lista.length) setActual(lista[Math.floor(Date.now() / 86_400_000) % lista.length]);
      setPiezas((p.data ?? []) as unknown as Pieza[]);
      setPerfiles((g.data ?? []) as Perfil[]);
      setListo(true);
    })();
  }, [sesion]);

  function otroDisparador() {
    if (disparadores.length < 2) return;
    let siguiente = actual;
    while (siguiente?.id === actual?.id) siguiente = disparadores[Math.floor(Math.random() * disparadores.length)];
    setActual(siguiente);
  }

  async function proponer(e: React.FormEvent) {
    e.preventDefault();
    const texto = propuesta.trim();
    if (!texto) return;
    const { data, error } = await supabase.from("disparadores").insert({ texto }).select().single();
    if (!error && data) {
      setDisparadores((ds) => [...ds, data as Disparador]);
      setActual(data as Disparador);
      setPropuesta("");
      setProponiendo(false);
    }
  }

  async function salir() {
    await supabase.auth.signOut();
    router.replace("/");
  }

  if (cargando || !sesion) {
    return <main className="min-h-screen bg-papel" />;
  }

  if (!perfil) {
    return (
      <main className="min-h-screen bg-papel text-tinta flex items-center justify-center p-8 text-center">
        <p>Tu usuario no tiene perfil todavía. Revisá que el esquema de Supabase esté cargado.</p>
      </main>
    );
  }

  const visibles = filtro === "todos" ? piezas : piezas.filter((p) => p.autor === filtro);

  return (
    <main className="min-h-screen bg-papel text-tinta">
      {/* Arriba */}
      <header className="max-w-6xl mx-auto px-5 md:px-8 h-20 flex items-center justify-between">
        <Link href="/" className="text-2xl font-black tracking-[-0.06em] uppercase">
          Zorro
        </Link>
        <div className="flex items-center gap-4 text-sm">
          <span className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full" style={{ background: perfil.color }} />
            Hola, <b>{perfil.nombre}</b>
          </span>
          <button type="button" onClick={salir} aria-label="Salir" className="w-9 h-9 rounded-full hover:bg-tinta/10 flex items-center justify-center">
            <LogOut size={17} />
          </button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-5 md:px-8 pb-24">
        {/* Disparador */}
        <section className="py-10 md:py-16 border-y border-tinta/10">
          <p className="text-[11px] uppercase tracking-[0.45em] font-bold text-tinta/40 mb-6">Disparador</p>
          <p className="font-serif italic text-3xl md:text-6xl leading-[1.1] max-w-4xl min-h-[2.2em]">
            {actual?.texto ?? (listo ? "Hoja en blanco. Hacé lo que quieras." : "")}
          </p>
          <div className="flex flex-wrap items-center gap-3 mt-8">
            <button
              type="button"
              onClick={otroDisparador}
              className="rounded-full border border-tinta/20 hover:border-tinta px-5 h-11 text-sm flex items-center gap-2"
            >
              <Shuffle size={16} /> Otro
            </button>
            {proponiendo ? (
              <form onSubmit={proponer} className="flex gap-2 flex-1 min-w-[260px]">
                <input
                  autoFocus
                  value={propuesta}
                  onChange={(e) => setPropuesta(e.target.value)}
                  placeholder="Escribí un disparador para el grupo…"
                  className="flex-1 min-w-0 bg-white border border-tinta/15 rounded-full px-5 h-11 outline-none focus:border-tinta"
                />
                <button type="submit" className="rounded-full bg-tinta text-papel px-5 h-11 text-sm font-bold">Sumar</button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setProponiendo(true)}
                className="rounded-full px-5 h-11 text-sm flex items-center gap-2 text-tinta/60 hover:text-tinta"
              >
                <Plus size={16} /> Proponer uno
              </button>
            )}
          </div>
        </section>

        {/* Jugar */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 py-8">
          {JUEGOS.map(({ tipo, nombre, icono: Icono, afin }) => {
            const sugerido = actual?.tipo === afin;
            return (
              <button
                key={tipo}
                type="button"
                onClick={() => setCreando(tipo)}
                className={`group aspect-[5/4] md:aspect-square rounded-2xl flex flex-col items-start justify-between p-5 md:p-6 transition-all hover:-translate-y-1 ${
                  sugerido ? "bg-tinta text-papel" : "bg-white text-tinta shadow-[0_8px_30px_-15px_rgba(0,0,0,0.3)]"
                }`}
              >
                <Icono size={30} strokeWidth={1.5} />
                <span className="text-left">
                  <span className="block font-serif italic text-3xl md:text-4xl">{nombre}</span>
                  {sugerido && <span className="block text-[10px] uppercase tracking-[0.3em] mt-1 text-[#00C853]">va con el disparador</span>}
                </span>
              </button>
            );
          })}
        </section>

        {/* Mural */}
        <section className="pt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-4 mb-6">
            <h2 className="text-[11px] uppercase tracking-[0.45em] font-bold text-tinta/40">El mural</h2>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setFiltro("todos")}
                className={`rounded-full px-4 h-9 text-sm ${filtro === "todos" ? "bg-tinta text-papel" : "bg-white"}`}
              >
                Todos
              </button>
              {perfiles.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setFiltro(p.id)}
                  className={`rounded-full px-4 h-9 text-sm flex items-center gap-2 ${filtro === p.id ? "bg-tinta text-papel" : "bg-white"}`}
                >
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: p.color }} />
                  {p.id === perfil.id ? "Yo" : p.nombre}
                </button>
              ))}
            </div>
          </div>

          {listo && visibles.length === 0 ? (
            <p className="font-serif italic text-2xl text-tinta/40 py-16 text-center">
              {filtro === "todos" ? "Todavía no hay nada. Alguien tiene que empezar." : "Por acá todavía no hay nada."}
            </p>
          ) : (
            <div className="columns-2 md:columns-3 lg:columns-4 gap-4">
              {visibles.map((p) => (
                <Tarjeta key={p.id} pieza={p} onAbrir={() => setAbierta(p)} />
              ))}
            </div>
          )}
        </section>
      </div>

      {creando && (
        <Editor
          tipo={creando}
          disparador={actual}
          perfil={perfil}
          onCerrar={() => setCreando(null)}
          onGuardada={(p) => {
            setPiezas((ps) => [p, ...ps]);
            setCreando(null);
            setFiltro("todos");
          }}
        />
      )}

      {editando && (
        <Editor
          tipo={editando.tipo}
          pieza={editando}
          disparador={null}
          perfil={perfil}
          onCerrar={() => setEditando(null)}
          onGuardada={(p) => {
            setPiezas((ps) => ps.map((x) => (x.id === p.id ? p : x)));
            setEditando(null);
            setAbierta(p);
          }}
        />
      )}

      {abierta && !editando && (
        <Visor
          pieza={abierta}
          miId={perfil.id}
          onCerrar={() => setAbierta(null)}
          onCambio={(p) => {
            setPiezas((ps) => ps.map((x) => (x.id === p.id ? p : x)));
            setAbierta(p);
          }}
          onEditar={(p) => setEditando(p)}
          onBorrada={(id) => {
            setPiezas((ps) => ps.filter((x) => x.id !== id));
            setAbierta(null);
          }}
        />
      )}
    </main>
  );
}
