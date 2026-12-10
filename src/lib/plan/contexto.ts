import 'server-only';
import type { Db } from '@/lib/db/client';
import type { Nivel } from '@/lib/progreso/niveles';
import { nivelesDelUsuario } from '@/lib/progreso/nivel-actual';
import { itemsCompletados } from '@/lib/aprendizaje/progreso.repo';
import { barajar } from '@/lib/aprendizaje/barajar';
import { caminoDeNivel, getLeccion, getSituacion, leccionesDeNivel, preguntasEntrevista, todasLasLecciones, tramosDeNivel } from '@/lib/contenido/catalogo';
import { estadoCamino } from '@/lib/contenido/camino';
import { diaBogota } from '@/lib/tiempo/bogota';
import { decidirDia, sinPendientesDeOtroNivel, temasARepasar, temasDeLaSemana, type Dia, type Propuesta } from './dia';
import { diaDe, diasPrevios } from './plan.repo';
import type { Tema } from './cierre';

/** Ids del historial → temas del catálogo. Una lección retirada del contenido se ignora. */
const aTemas = (ids: string[]): Tema[] => ids.flatMap((id) => { const leccion = getLeccion(id); return leccion ? [{ leccion, situacion: getSituacion(id) }] : []; });

export type DiaCargado = { dia: Dia; fecha: string; temas: Tema[]; repaso: Tema[]; previos: Dia[] };

/** El día de hoy ya empezado, con sus temas. Null si aún no se ha empezado. */
export async function cargarDia(db: Db, userId: string, ahora: Date): Promise<DiaCargado | null> {
  const fecha = diaBogota(ahora);
  const [dia, previos] = await Promise.all([diaDe(db, userId, fecha), diasPrevios(db, userId, fecha)]);
  if (!dia) return null;
  const semana = temasDeLaSemana(previos);
  return {
    dia, fecha, previos,
    temas: aTemas(dia.leccionId ? [dia.leccionId] : semana),
    repaso: aTemas(dia.leccionId ? temasARepasar(previos, dia.leccionId) : semana),
  };
}

/** Qué tocaría hoy si se empezara ahora. */
export async function proponerDia(db: Db, u: { userId: string; nivelInicial: Nivel }, ahora: Date): Promise<{ propuesta: Propuesta | null; nivel: Nivel }> {
  const { actual: nivel } = await nivelesDelUsuario(db, u.userId, u.nivelInicial);
  const [completados, previos] = await Promise.all([itemsCompletados(db, u.userId, nivel), diasPrevios(db, u.userId, diaBogota(ahora))]);
  const siguiente = estadoCamino(caminoDeNivel(nivel), completados).siguiente?.id ?? null;
  const delNivel = leccionesDeNivel(nivel);
  // Nivel aún sin contenido (C1): se repasa lo ya estudiado en el plan.
  const estudiadas = new Set(previos.map((d) => d.leccionId));
  const respaldo = delNivel.length ? delNivel : todasLasLecciones().filter((l) => estudiadas.has(l.id));
  return { propuesta: decidirDia(sinPendientesDeOtroNivel(previos, nivel), siguiente, respaldo.map((l) => l.id)), nivel };
}

/** Enlaces de las tareas que dependen del tema. La pregunta de entrevista cambia cada día y es estable dentro del día. */
export function enlacesDelDia(d: DiaCargado) {
  const l = d.dia.leccionId ? getLeccion(d.dia.leccionId) : undefined;
  const tramo = l && tramosDeNivel(l.nivel).find((t) => t.tema === l.tema);
  const pregunta = barajar(preguntasEntrevista().filter((p) => p.rol === (l?.tema ?? 'general') && (!l || p.nivel === l.nivel)), d.fecha)[0];
  return {
    leccion: d.dia.leccionId,
    escuchar: tramo ? `/escuchar/${tramo.id}` : '/escuchar',
    entrevista: pregunta ? `/entrevistas/${pregunta.id}` : '/entrevistas',
  };
}
