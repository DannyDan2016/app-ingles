import type { Contexto } from '@/lib/contenido/esquema';

export const ETIQUETA_CONTEXTO: Record<Contexto, string> = {
  daily: 'Daily con tu equipo',
  equipo: 'Conversación con el equipo técnico',
  negocio: 'Conversación con negocio',
  entrevista: 'Entrevista de trabajo',
};
