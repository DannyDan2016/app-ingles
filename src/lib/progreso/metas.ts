import { z } from 'zod';

/** Minutos al día. Debe coincidir con el check `users_meta_diaria` de la BD. */
export const METAS = [5, 10, 15, 30, 60, 120, 240, 360, 480] as const;
export type MetaDiaria = (typeof METAS)[number];
export const metaSchema = z.coerce.number().pipe(z.literal(METAS));

/** Las que tienen sentido para el plan del día. */
export const METAS_PLAN = [60, 120, 240, 360, 480] as const;
export const META_PLAN_POR_DEFECTO = 480;

export const etiquetaMeta = (min: number): string => (min < 60 ? `${min} minutos` : min === 60 ? '1 hora' : `${min / 60} horas`);

/** 190 → «3 h 10 min». */
export function formatoMin(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}
