import type { Dia } from './dia';

export const IDS_TAREA = ['palabras', 'temas', 'leccion', 'escena', 'explicar', 'escuchar', 'dictado', 'escritura', 'entrevista', 'claude', 'cierre'] as const;
export type IdTarea = (typeof IDS_TAREA)[number];
export const esTarea = (x: string): x is IdTarea => (IDS_TAREA as readonly string[]).includes(x);

export type Tarea = { id: IdTarea; titulo: string; como: string; href: string; minutos: number; hecha: boolean };
type Enlaces = { leccion: string | null; escuchar: string; entrevista: string };
type Definicion = Omit<Tarea, 'hecha' | 'minutos'> & { peso: number };

/** Pesos relativos: la meta del día se reparte entre las tareas presentes. */
function definiciones(tipo: Dia['tipo'], e: Enlaces): Definicion[] {
  const palabras: Definicion = { id: 'palabras', titulo: 'Repasa tus palabras', como: 'Di cada palabra en voz alta y úsala en una frase antes de girarla.', href: '/repaso', peso: 30 };
  if (tipo === 'semanal') {
    return [
      palabras,
      { id: 'temas', titulo: 'Repasa los temas de la semana', como: 'Antes de cada tema, escribe en un papel todo lo que recuerdas. Luego comprueba.', href: '/plan/repaso', peso: 90 },
      { id: 'explicar', titulo: 'Explica el tema más difícil como a un niño', como: 'Palabras simples, un dibujo y un ejemplo. Donde te trabes, vuelve a la lección.', href: '/plan/escribir/explicacion', peso: 60 },
      { id: 'cierre', titulo: 'Prueba escrita', como: 'Sin ayuda ni apuntes.', href: '/plan/cierre', peso: 45 },
      { id: 'dictado', titulo: 'Dictado de la semana', como: 'Escucha cada frase dos veces, escribe y corrige.', href: '/plan/dictado', peso: 45 },
      { id: 'escritura', titulo: 'Escribe sobre tu semana', como: 'Entre 120 y 150 palabras en inglés. Claude lo corrige en la conversación.', href: '/plan/escribir/escritura', peso: 60 },
      { id: 'claude', titulo: 'Conversación evaluada con Claude', como: 'Tres escenas: daily, equipo técnico y negocio o entrevista.', href: '/plan/claude', peso: 75 },
      { id: 'entrevista', titulo: 'Simula una entrevista', como: 'Responde en voz alta sin leer, compara con el modelo y repite hasta que salga fluida.', href: e.entrevista, peso: 75 },
    ];
  }
  return [
    palabras,
    { id: 'temas', titulo: 'Retoma los temas anteriores', como: 'Escribe en un papel lo que recuerdas de cada tema y después haz los ejercicios.', href: '/plan/repaso', peso: 45 },
    { id: 'leccion', titulo: 'Estudia el tema de hoy', como: 'Lee tres veces: para entender, en voz alta y contándolo sin mirar. Luego haz los ejercicios.', href: `/leccion/${e.leccion}`, peso: 90 },
    { id: 'escena', titulo: 'Visualiza la situación', como: 'Imagina la escena, dibújala en papel y descríbela en inglés.', href: '/plan/escribir/escena', peso: 45 },
    { id: 'explicar', titulo: 'Explícalo como a un niño', como: 'Palabras simples, un ejemplo y una comparación. Donde te trabes, vuelve a la lección.', href: '/plan/escribir/explicacion', peso: 60 },
    { id: 'escuchar', titulo: 'Escucha', como: 'Haz las tres pasadas y después repite en voz alta imitando el ritmo.', href: e.escuchar, peso: 45 },
    { id: 'dictado', titulo: 'Dictado', como: 'Escucha, escribe y corrige. Repite las frases falladas.', href: '/plan/dictado', peso: 45 },
    { id: 'entrevista', titulo: 'Pregunta de entrevista', como: 'Responde en voz alta sin leer, compara con el modelo y vuelve a intentarlo.', href: e.entrevista, peso: 45 },
    { id: 'claude', titulo: 'Conversa con Claude', como: 'Representa la situación de hoy y pide tu nota al final.', href: '/plan/claude', peso: 60 },
    { id: 'cierre', titulo: 'Cierra el día con la evaluación', como: 'Sin apuntes. Necesitas 80 % para aprobar el tema.', href: '/plan/cierre', peso: 15 },
  ];
}

export function tareasDelDia(dia: Pick<Dia, 'tipo' | 'hechas'>, metaMin: number, enlaces: Enlaces, hayTemasAnteriores: boolean): Tarea[] {
  const defs = definiciones(dia.tipo, enlaces).filter((t) => t.id !== 'temas' || hayTemasAnteriores);
  const total = defs.reduce((s, t) => s + t.peso, 0);
  return defs.map(({ peso, ...t }) => ({ ...t, minutos: Math.max(5, Math.round((peso * metaMin) / total / 5) * 5), hecha: dia.hechas.includes(t.id) }));
}

export function resumenTareas(tareas: Tarea[]) {
  const suma = (xs: Tarea[]) => xs.reduce((s, t) => s + t.minutos, 0);
  const hechas = tareas.filter((t) => t.hecha);
  const total = suma(tareas);
  return { hechas: hechas.length, total: tareas.length, minutosHechos: suma(hechas), minutosTotal: total, pct: total ? Math.round((suma(hechas) * 100) / total) : 0 };
}
