'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Ejercicio } from '@/lib/contenido/esquema';
import { SecuenciaEjercicios } from '@/components/ejercicios/secuencia-ejercicios';
import { Boton } from '@/components/boton';
import { Tarjeta } from '@/components/tarjeta';
import { tacharTareaAction } from '../actions';

type TemaRepaso = { id: string; titulo: string; gramatica: string; objetivo: string; frases: { en: string; es: string }[]; ejercicios: Ejercicio[] };

export function FlujoRepaso({ temas }: { temas: TemaRepaso[] }) {
  const router = useRouter();
  const [i, setI] = useState(0);
  const [paso, setPaso] = useState<'recordar' | 'comprobar' | 'ejercicios'>('recordar');
  const titulo = useRef<HTMLHeadingElement>(null);
  const primera = useRef(true);
  useEffect(() => {
    if (primera.current) { primera.current = false; return; }
    titulo.current?.focus();
  }, [i, paso]);

  if (i >= temas.length) {
    return (
      <Tarjeta>
        <h2 ref={titulo} tabIndex={-1} className="text-lg font-semibold text-exito">Temas repasados</h2>
        <p className="mt-1">Las palabras que fallaste ya están en tu repaso.</p>
        <form action={async (f) => { await tacharTareaAction(f); router.push('/hoy'); }} className="mt-3">
          <input type="hidden" name="tarea" value="temas" />
          <input type="hidden" name="hecha" value="si" />
          <Boton type="submit">Tachar y volver al plan</Boton>
        </form>
      </Tarjeta>
    );
  }
  const t = temas[i];
  return (
    <Tarjeta className="flex flex-col gap-3">
      <p className="text-sm text-texto-suave">Tema {i + 1} de {temas.length}</p>
      <h2 ref={titulo} tabIndex={-1} lang="en" className="text-xl font-semibold outline-offset-4">{t.titulo}</h2>
      {paso === 'recordar' && (
        <>
          <p>{t.objetivo}</p>
          <p>En un papel: escribe la regla de gramática, 3 palabras y 2 frases de este tema. Sin mirar.</p>
          <Boton type="button" onClick={() => setPaso('comprobar')} className="self-start">Ya lo escribí, comprobar</Boton>
        </>
      )}
      {paso === 'comprobar' && (
        <>
          <p><span className="font-semibold">Gramática:</span> {t.gramatica}</p>
          <ul className="flex flex-col gap-2">
            {t.frases.map((f) => <li key={f.en}><span lang="en" className="font-medium">{f.en}</span><br /><span className="text-sm text-texto-suave">{f.es}</span></li>)}
          </ul>
          <Boton type="button" onClick={() => setPaso('ejercicios')} className="self-start">Hacer los ejercicios</Boton>
        </>
      )}
      {paso === 'ejercicios' && <SecuenciaEjercicios key={t.id} ejercicios={t.ejercicios} onCompletada={() => { setPaso('recordar'); setI(i + 1); }} />}
    </Tarjeta>
  );
}
