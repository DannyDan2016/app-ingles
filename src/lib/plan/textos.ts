import type { IdTarea } from './tareas';

export const CAMPOS_TEXTO = ['escena', 'explicacion', 'escritura'] as const;
export type CampoTexto = (typeof CAMPOS_TEXTO)[number];
export const esCampoTexto = (x: string): x is CampoTexto => (CAMPOS_TEXTO as readonly string[]).includes(x);
export const MAX_TEXTO = 4000;
/** Palabras para que la tarea se tache sola al guardar. */
export const MIN_PALABRAS: Record<CampoTexto, number> = { escena: 30, explicacion: 40, escritura: 120 };
export const TAREA_DE_CAMPO: Record<CampoTexto, IdTarea> = { escena: 'escena', explicacion: 'explicar', escritura: 'escritura' };
