'use client';
import { useState, useTransition } from 'react';
import { MAX_TEXTO, type CampoTexto } from '@/lib/plan/textos';
import { palabrasDe, palabrasLargas } from '@/lib/plan/frases';
import { Boton } from '@/components/boton';
import { guardarTextoAction } from '../../actions';

const ETIQUETA: Record<CampoTexto, string> = { escena: 'Describe la escena en inglés', explicacion: 'Tu explicación en inglés', escritura: 'Tu texto en inglés' };

export function Editor({ campo, inicial, minimo }: { campo: CampoTexto; inicial: string; minimo: number }) {
  const [texto, setTexto] = useState(inicial);
  const [estado, setEstado] = useState('');
  const [guardando, iniciar] = useTransition();
  const n = palabrasDe(texto).length;
  const largas = campo === 'explicacion' ? palabrasLargas(texto) : [];

  const guardar = () => iniciar(async () => {
    try {
      const r = await guardarTextoAction({ campo, texto });
      setEstado(!r.ok ? 'No pudimos guardar. Copia tu texto y vuelve a Hoy.' : r.tachada ? 'Guardado y tachado en tu plan.' : `Guardado. Te faltan ${minimo - n} palabras para tacharlo.`);
    } catch {
      setEstado('No pudimos guardar. Revisa tu conexión e inténtalo de nuevo.');
    }
  });

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="texto" className="font-semibold">{ETIQUETA[campo]}</label>
      <textarea id="texto" lang="en" rows={10} maxLength={MAX_TEXTO} spellCheck value={texto} aria-describedby="cuenta"
        onChange={(e) => { setTexto(e.target.value); setEstado(''); }}
        className="rounded-md border border-borde bg-superficie px-3 py-2 text-texto" />
      <p id="cuenta" className="text-sm text-texto-suave">{n} de {minimo} palabras como mínimo</p>
      {largas.length > 0 && <p className="text-sm">¿Un niño entendería estas palabras? <span lang="en" className="font-mono">{largas.join(', ')}</span></p>}
      <Boton type="button" onClick={guardar} disabled={guardando || n === 0} className="self-start">Guardar</Boton>
      <p role="status" className="min-h-6 font-medium">{estado}</p>
    </div>
  );
}
