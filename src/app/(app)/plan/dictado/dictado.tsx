'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Volume2, Snail } from 'lucide-react';
import { comparar } from '@/lib/plan/frases';
import { Boton } from '@/components/boton';
import { BarraProgreso } from '@/components/barra-progreso';
import { Tarjeta } from '@/components/tarjeta';
import { entregarDictadoAction } from '../actions';

type F = { id: string; en: string; es: string };

/** Voz en inglés; se prefiere una instalada en el equipo, que funciona sin conexión. */
function vozInglesa(): SpeechSynthesisVoice | undefined {
  const en = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en'));
  return en.find((v) => v.localService && v.lang === 'en-US') ?? en.find((v) => v.localService) ?? en[0];
}

export function Dictado({ frases }: { frases: F[] }) {
  const [i, setI] = useState(0);
  const [respuestas, setRespuestas] = useState<Record<string, string>>({});
  const [corregida, setCorregida] = useState(false);
  const [avisoVoz, setAvisoVoz] = useState('');
  const [resultado, setResultado] = useState<number | 'guardando' | 'error' | null>(null);
  const campo = useRef<HTMLInputElement>(null);
  const f = frases[i];

  useEffect(() => {
    // Chrome carga las voces de forma asíncrona: pedirlas ya las deja listas para el primer clic.
    if ('speechSynthesis' in window) speechSynthesis.getVoices();
    return () => { if ('speechSynthesis' in window) speechSynthesis.cancel(); };
  }, []);

  function decir(velocidad: number) {
    if (!('speechSynthesis' in window)) { setAvisoVoz('Tu navegador no tiene voz. Prueba con Chrome, Edge o Safari.'); return; }
    speechSynthesis.cancel();
    const x = new SpeechSynthesisUtterance(f.en);
    const voz = vozInglesa();
    if (voz) x.voice = voz;
    x.lang = voz?.lang ?? 'en-US';
    x.rate = velocidad;
    x.onstart = () => setAvisoVoz('');
    x.onerror = (e) => { if (e.error !== 'canceled' && e.error !== 'interrupted') setAvisoVoz('No se pudo reproducir la voz. Instala una voz en inglés en tu sistema o prueba otro navegador.'); };
    speechSynthesis.speak(x);
    campo.current?.focus();
  }

  async function entregar() {
    setResultado('guardando');
    try {
      const r = await entregarDictadoAction({ respuestas });
      setResultado(r.ok ? r.nota : 'error');
    } catch {
      setResultado('error');
    }
  }

  function siguiente() {
    if (i + 1 < frases.length) { setI(i + 1); setCorregida(false); requestAnimationFrame(() => campo.current?.focus()); return; }
    void entregar();
  }

  if (typeof resultado === 'number') {
    return (
      <Tarjeta className="flex flex-col items-start gap-3">
        <p role="status" className="text-lg font-semibold">Dictado: {resultado} %</p>
        <p>{resultado >= 80 ? 'Muy bien. Ahora di las frases en voz alta sin mirar.' : 'Repite el dictado: la segunda vez el oído ya reconoce los sonidos. Cuenta tu mejor nota.'}</p>
        <Boton type="button" variante="secundario" onClick={() => { setResultado(null); setRespuestas({}); setI(0); setCorregida(false); }}>Repetir el dictado</Boton>
        <Link href="/hoy" className="inline-flex min-h-11 items-center font-semibold text-primario underline">Volver al plan de hoy</Link>
      </Tarjeta>
    );
  }

  const texto = respuestas[f.id] ?? '';
  return (
    <Tarjeta className="flex flex-col gap-3">
      <BarraProgreso valor={(i * 100) / frases.length} etiqueta={`Frase ${i + 1} de ${frases.length}`} />
      <p className="text-sm text-texto-suave">Frase {i + 1} de {frases.length}</p>
      <div className="flex flex-wrap gap-3">
        <Boton type="button" onClick={() => decir(0.95)} className="inline-flex items-center gap-2"><Volume2 aria-hidden="true" className="size-5" /> Escuchar</Boton>
        <Boton type="button" variante="secundario" onClick={() => decir(0.6)} className="inline-flex items-center gap-2"><Snail aria-hidden="true" className="size-5" /> Más lento</Boton>
      </div>
      <p role="status" className="text-sm text-aviso">{avisoVoz}</p>
      <form onSubmit={(e) => { e.preventDefault(); if (corregida) siguiente(); else setCorregida(true); }} className="flex flex-col gap-3">
        <label htmlFor="dictado" className="font-semibold">Escribe lo que oyes</label>
        <input id="dictado" ref={campo} lang="en" value={texto} readOnly={corregida} maxLength={300} autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false}
          onChange={(e) => setRespuestas({ ...respuestas, [f.id]: e.target.value })}
          className="min-h-11 rounded-md border border-borde bg-superficie px-3 text-texto" />
        {corregida && (
          <div role="status" className="rounded-lg border-2 border-borde p-3">
            <p lang="en" className="text-lg">
              {comparar(f.en, texto).map((p, k) => <span key={k}>{p.ok ? p.palabra : <mark className="bg-transparent font-bold text-error underline">{p.palabra}<span className="sr-only" lang="es"> (falló)</span></mark>} </span>)}
            </p>
            <p className="mt-1 text-texto-suave">{f.es}</p>
          </div>
        )}
        <Boton type="submit" disabled={(!corregida && !texto.trim()) || resultado === 'guardando'} className="self-start">{!corregida ? 'Corregir' : i + 1 < frases.length ? 'Siguiente frase' : 'Terminar dictado'}</Boton>
      </form>
      {resultado === 'error' && <p role="alert" className="text-error">No pudimos guardar el dictado. Pulsa «Terminar dictado» otra vez.</p>}
    </Tarjeta>
  );
}
