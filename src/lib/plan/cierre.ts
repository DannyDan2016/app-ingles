import type { Ejercicio, Leccion, Situacion } from '@/lib/contenido/esquema';
import { aVista, type EjercicioVista } from '@/lib/contenido/vista';
import { corregir, type RespuestaUsuario } from '@/lib/aprendizaje/corregir';
import { barajar } from '@/lib/aprendizaje/barajar';
import { FRASE_CORRECTA, similitud } from './frases';

export type Tema = { leccion: Leccion; situacion?: Situacion };
export type Frase = { id: string; leccionId: string; en: string; es: string };
export type Pregunta = { id: string; leccionId: string } & ({ tipo: 'ejercicio'; ejercicio: Ejercicio } | { tipo: 'frase'; frase: Frase });
/** Lo que ve el navegador: sin solución. */
export type PreguntaVista = { tipo: 'ejercicio'; id: string; vista: EjercicioVista } | { tipo: 'frase'; id: string; es: string };
export type Fallo = { id: string; enunciado: string; solucion: string };

export const frasesDe = (t: Tema): Frase[] => (t.situacion?.frases ?? []).map((f, i) => ({ id: `${t.leccion.id}-f${i + 1}`, leccionId: t.leccion.id, ...f }));

/** Un tema: todos sus ejercicios y 3 frases. Semanal: 2 ejercicios y 1 frase de cada tema. Estable para la misma semilla. */
export function preguntasCierre(temas: Tema[], semilla: string): Pregunta[] {
  const semanal = temas.length > 1;
  return temas.flatMap((t): Pregunta[] => {
    const ejercicios = barajar(t.leccion.ejercicios, `${semilla}:${t.leccion.id}`).slice(0, semanal ? 2 : undefined);
    const frases = barajar(frasesDe(t), `${semilla}:f:${t.leccion.id}`).slice(0, semanal ? 1 : 3);
    return [
      ...ejercicios.map((ejercicio) => ({ id: ejercicio.id, leccionId: t.leccion.id, tipo: 'ejercicio' as const, ejercicio })),
      ...frases.map((frase) => ({ id: frase.id, leccionId: t.leccion.id, tipo: 'frase' as const, frase })),
    ];
  });
}

export const vistaCierre = (ps: Pregunta[]): PreguntaVista[] =>
  ps.map((p) => (p.tipo === 'ejercicio' ? { tipo: p.tipo, id: p.id, vista: aVista(p.ejercicio) } : { tipo: p.tipo, id: p.id, es: p.frase.es }));

export function corregirCierre(ps: Pregunta[], respuestas: Record<string, RespuestaUsuario>): { nota: number; fallos: Fallo[]; lecciones: string[] } {
  const mal = ps.filter((p) => {
    const r = respuestas[p.id];
    if (!r) return true;
    if (p.tipo === 'ejercicio') return !corregir(p.ejercicio, r);
    return r.tipo !== 'completar' || similitud(p.frase.en, r.texto) < FRASE_CORRECTA;
  });
  return {
    nota: ps.length ? Math.round(((ps.length - mal.length) * 100) / ps.length) : 0,
    fallos: mal.map((p) => (p.tipo === 'ejercicio'
      ? { id: p.id, enunciado: p.ejercicio.enunciado, solucion: p.ejercicio.explicacion }
      : { id: p.id, enunciado: p.frase.es, solucion: p.frase.en })),
    lecciones: [...new Set(mal.map((p) => p.leccionId))],
  };
}

/** Dictado: las frases del tema y 1 de cada tema a repasar; en la semanal, 2 de cada tema. */
export function frasesDictado(temas: Tema[], repaso: Tema[], semilla: string): Frase[] {
  const elegir = (t: Tema, n: number) => barajar(frasesDe(t), `${semilla}:d:${t.leccion.id}`).slice(0, n);
  return temas.length > 1 ? temas.flatMap((t) => elegir(t, 2)) : [...temas.flatMap(frasesDe), ...repaso.flatMap((t) => elegir(t, 1))];
}

export function notaDictado(frases: Frase[], respuestas: Record<string, string>): number {
  if (!frases.length) return 0;
  return Math.round((frases.reduce((s, f) => s + similitud(f.en, respuestas[f.id] ?? ''), 0) * 100) / frases.length);
}
