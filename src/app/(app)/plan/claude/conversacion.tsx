'use client';
import { useRef, useState, useTransition } from 'react';
import { Boton } from '@/components/boton';
import { Tarjeta } from '@/components/tarjeta';
import { MAX_TEXTO } from '@/lib/plan/textos';
import { guardarClaudeAction } from '../actions';

const CAMPO = 'rounded-md border border-borde bg-superficie px-3 py-2 text-texto';

export function Conversacion({ mensaje, nota: notaInicial, correcciones: inicial }: { mensaje: string; nota: number | null; correcciones: string }) {
  const [copiado, setCopiado] = useState('');
  const [nota, setNota] = useState(notaInicial === null ? '' : String(notaInicial));
  const [correcciones, setCorrecciones] = useState(inicial);
  const [estado, setEstado] = useState('');
  const [guardando, iniciar] = useTransition();
  const area = useRef<HTMLTextAreaElement>(null);
  const n = Number(nota);
  const valida = nota.trim() !== '' && Number.isInteger(n) && n >= 0 && n <= 100;

  async function copiar() {
    try {
      await navigator.clipboard.writeText(mensaje);
      setCopiado('Mensaje copiado. Pégalo en Claude.');
    } catch {
      area.current?.select();
      setCopiado('Selecciona el mensaje y cópialo a mano.');
    }
  }
  const guardar = () => iniciar(async () => {
    try {
      const r = await guardarClaudeAction({ nota: n, correcciones });
      setEstado(r.ok ? 'Guardado y tachado en tu plan.' : 'No pudimos guardar. Vuelve a Hoy y comprueba que empezaste el día.');
    } catch {
      setEstado('No pudimos guardar. Revisa tu conexión e inténtalo de nuevo.');
    }
  });

  return (
    <>
      <Tarjeta className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">1. Copia y pega</h2>
        <textarea ref={area} readOnly rows={8} lang="en" value={mensaje} aria-label="Mensaje para Claude" className={`${CAMPO} text-sm`} />
        <div className="flex flex-wrap items-center gap-3">
          <Boton type="button" onClick={copiar}>Copiar mensaje</Boton>
          <a href="https://claude.ai/new" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-md border border-borde bg-superficie px-4 font-semibold">Abrir Claude<span className="sr-only"> (pestaña nueva)</span></a>
        </div>
        <p role="status" className="min-h-5 text-sm">{copiado}</p>
      </Tarjeta>
      <Tarjeta>
        <h2 className="text-lg font-semibold">2. Conversa</h2>
        <p className="mt-1">Responde con frases completas y di cada una en voz alta antes de escribirla. Cuando acabes, escribe <span lang="en" className="font-mono font-semibold">STOP</span> y Claude te dará la nota.</p>
      </Tarjeta>
      <Tarjeta className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">3. Anota el resultado</h2>
        <label className="flex flex-col gap-1">
          <span className="font-medium">Nota que te dio Claude (0 a 100)</span>
          <input inputMode="numeric" value={nota} onChange={(e) => { setNota(e.target.value); setEstado(''); }} className={`${CAMPO} min-h-11 w-28`} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-medium">Correcciones</span>
          <textarea rows={6} maxLength={MAX_TEXTO} value={correcciones} onChange={(e) => { setCorrecciones(e.target.value); setEstado(''); }} className={CAMPO} />
          <span className="text-sm text-texto-suave">Pégalas aquí: la próxima conversación comprobará si repites los mismos errores.</span>
        </label>
        <Boton type="button" onClick={guardar} disabled={!valida || guardando} className="self-start">Guardar resultado</Boton>
        <p role="status" className="min-h-6 font-medium">{estado}</p>
      </Tarjeta>
    </>
  );
}
