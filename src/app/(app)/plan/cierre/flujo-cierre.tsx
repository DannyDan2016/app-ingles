'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { RespuestaUsuario } from '@/lib/aprendizaje/corregir';
import type { Fallo, PreguntaVista } from '@/lib/plan/cierre';
import { CamposEjercicio } from '@/components/ejercicios/campos-ejercicio';
import { BarraProgreso } from '@/components/barra-progreso';
import { Boton } from '@/components/boton';
import { Tarjeta } from '@/components/tarjeta';
import { entregarCierreAction } from '../actions';

type Resultado = { nota: number; aprobado: boolean; fallos: Fallo[] };

export function FlujoCierre({ preguntas, semanal }: { preguntas: PreguntaVista[]; semanal: boolean }) {
  const [i, setI] = useState(0);
  const [respuestas, setRespuestas] = useState<Record<string, RespuestaUsuario>>({});
  const [actual, setActual] = useState<RespuestaUsuario | null>(null);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const titulo = useRef<HTMLHeadingElement>(null);
  const primera = useRef(true);
  useEffect(() => {
    if (primera.current) { primera.current = false; return; }
    titulo.current?.focus();
  }, [i, resultado]);

  async function seguir() {
    if (!actual) return;
    const todas = { ...respuestas, [preguntas[i].id]: actual };
    setRespuestas(todas);
    if (i + 1 < preguntas.length) { setActual(null); setI(i + 1); return; }
    setEnviando(true);
    setError('');
    try {
      const r = await entregarCierreAction({ respuestas: todas });
      if (r.ok) setResultado(r);
      else setError(r.motivo === 'leccion' ? 'Primero termina la lección de hoy.' : 'No encontramos tu día de estudio. Vuelve a Hoy.');
    } catch {
      setError('No pudimos enviar la evaluación. Revisa tu conexión e inténtalo de nuevo.');
    }
    setEnviando(false);
  }

  if (resultado) {
    return (
      <Tarjeta className="flex flex-col items-start gap-3">
        <h2 ref={titulo} tabIndex={-1} className={`text-xl font-semibold ${resultado.aprobado ? 'text-exito' : 'text-aviso'}`}>Tu nota: {resultado.nota} %</h2>
        <p>{semanal ? 'Prueba escrita guardada.' : resultado.aprobado ? 'Tema aprobado. Mañana lo retomas en el repaso.' : 'Aún no. Lee las correcciones, vuelve a la lección y repite la evaluación.'}</p>
        {resultado.fallos.length > 0 && (
          <>
            <h3 className="font-semibold">Para corregir</h3>
            <ul className="flex w-full flex-col gap-2">{resultado.fallos.map((f) => <li key={f.id} className="rounded-lg border border-borde p-3"><p className="font-medium">{f.enunciado}</p><p className="mt-1">{f.solucion}</p></li>)}</ul>
          </>
        )}
        {!resultado.aprobado && <Boton type="button" onClick={() => { setResultado(null); setRespuestas({}); setActual(null); setI(0); }}>Repetir la evaluación</Boton>}
        <Link href="/hoy" className="inline-flex min-h-11 items-center font-semibold text-primario underline">Volver al plan de hoy</Link>
      </Tarjeta>
    );
  }

  const p = preguntas[i];
  return (
    <Tarjeta className="flex flex-col gap-4">
      <BarraProgreso valor={(i * 100) / preguntas.length} etiqueta={`Pregunta ${i + 1} de ${preguntas.length}`} />
      <p className="text-sm text-texto-suave">Pregunta {i + 1} de {preguntas.length}</p>
      <form onSubmit={(e) => { e.preventDefault(); void seguir(); }} className="flex flex-col gap-4">
        <fieldset className="min-w-0 border-0 p-0" aria-labelledby="enunciado">
          <h2 id="enunciado" ref={titulo} tabIndex={-1} className="mb-3 text-lg font-semibold outline-offset-4">{p.tipo === 'frase' ? `Escribe en inglés: «${p.es}»` : p.vista.enunciado}</h2>
          {p.tipo === 'ejercicio'
            ? <CamposEjercicio key={p.id} vista={p.vista} onResponder={setActual} />
            : <input key={p.id} lang="en" aria-label="Tu frase en inglés" maxLength={200} autoComplete="off" spellCheck={false} onChange={(e) => setActual(e.target.value.trim() ? { tipo: 'completar', texto: e.target.value } : null)} className="min-h-11 w-full rounded-md border border-borde bg-superficie px-3 text-texto" />}
        </fieldset>
        <Boton type="submit" disabled={!actual || enviando} className="self-start">{i + 1 < preguntas.length ? 'Siguiente' : 'Entregar'}</Boton>
      </form>
      {error && <p role="alert" className="text-error">{error}</p>}
    </Tarjeta>
  );
}
