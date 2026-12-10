import type { diasEstudio } from '@/lib/db/schema';

export type Dia = typeof diasEstudio.$inferSelect;
export const NOTA_APROBADO = 80;
export const TEMAS_POR_SEMANA = 6;
/** Temas de hace 1, 3, 7 y 14 días de estudio (no de calendario: saltarse un día no pierde repasos). */
export const REPASO_HACE = [1, 3, 7, 14] as const;

export const temaAprobado = (d: Pick<Dia, 'tipo' | 'notaTest' | 'cerradoAt'>): boolean =>
  d.tipo === 'tema' && d.cerradoAt !== null && (d.notaTest ?? 0) >= NOTA_APROBADO;

/** Al cambiar de nivel, un tema sin aprobar del nivel anterior deja de arrastrarse. */
export function sinPendientesDeOtroNivel(previos: Dia[], nivel: Dia['nivel']): Dia[] {
  const i = previos.findIndex((d) => d.nivel === nivel || d.tipo !== 'tema' || temaAprobado(d));
  return i === -1 ? [] : previos.slice(i);
}

const unicos = (xs: (string | null)[]): string[] => [...new Set(xs.filter((x): x is string => x !== null))];

/** Temas aprobados desde la última semanal cerrada, del más reciente al más antiguo. `previos`: del más reciente al más antiguo. */
export function temasDeLaSemana(previos: Dia[]): string[] {
  const corte = previos.findIndex((d) => d.tipo === 'semanal' && d.cerradoAt !== null);
  return unicos((corte === -1 ? previos : previos.slice(0, corte)).filter(temaAprobado).map((d) => d.leccionId));
}

/** Temas que toca repasar hoy: hace 1, 3, 7 y 14 temas, más los fallados en la última semanal cerrada. */
export function temasARepasar(previos: Dia[], leccionDeHoy: string | null): string[] {
  const estudiados = unicos(previos.filter(temaAprobado).map((d) => d.leccionId)).filter((id) => id !== leccionDeHoy);
  const semanal = previos.find((d) => d.tipo === 'semanal' && d.cerradoAt !== null);
  return unicos([...REPASO_HACE.map((n) => estudiados[n - 1] ?? null), ...(semanal?.fallos ?? [])]).filter((id) => id !== leccionDeHoy);
}

export type Propuesta = {
  motivo: 'nuevo' | 'continua' | 'refuerzo' | 'semanal' | 'repaso';
  tipo: Dia['tipo'];
  leccionId: string | null;
  /** Día sin cerrar que se continúa (conserva lo tachado y lo escrito). */
  desde?: Dia;
};

/** Qué toca hoy. `siguiente`: primera lección sin completar del nivel. `respaldo`: lecciones para repasar si no hay nuevas. */
export function decidirDia(previos: Dia[], siguiente: string | null, respaldo: string[]): Propuesta | null {
  const ultimo = previos[0];
  if (ultimo && ultimo.cerradoAt === null) return { motivo: 'continua', tipo: ultimo.tipo, leccionId: ultimo.leccionId, desde: ultimo };
  if (ultimo?.tipo === 'tema' && !temaAprobado(ultimo)) return { motivo: 'refuerzo', tipo: 'tema', leccionId: ultimo.leccionId };
  if (temasDeLaSemana(previos).length >= TEMAS_POR_SEMANA) return { motivo: 'semanal', tipo: 'semanal', leccionId: null };
  if (siguiente) return { motivo: 'nuevo', tipo: 'tema', leccionId: siguiente };
  // Sin lecciones nuevas: el tema estudiado hace más tiempo (o nunca en el plan).
  const hace = (id: string) => { const i = previos.findIndex((d) => d.leccionId === id); return i === -1 ? Infinity : i; };
  const elegido = [...respaldo].sort((a, b) => { const x = hace(a); const y = hace(b); return x === y ? 0 : y > x ? 1 : -1; })[0];
  return elegido ? { motivo: 'repaso', tipo: 'tema', leccionId: elegido } : null;
}

/** Cerrado: el tema con su prueba; la semanal con las tres notas. */
export const estaCompleto = (d: Pick<Dia, 'tipo' | 'notaTest' | 'notaDictado' | 'notaClaude'>): boolean =>
  d.tipo === 'tema' ? d.notaTest !== null : d.notaTest !== null && d.notaDictado !== null && d.notaClaude !== null;
