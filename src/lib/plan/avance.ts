import { temaAprobado, type Dia } from './dia';

export type AvanceTema = { dias: number; nota: number | null; aprobado: boolean };

/** Días dedicados, mejor nota y estado de cada tema. */
export function avancePorTema(dias: Dia[]): Map<string, AvanceTema> {
  const m = new Map<string, AvanceTema>();
  for (const d of dias) {
    if (!d.leccionId) continue;
    const a = m.get(d.leccionId) ?? { dias: 0, nota: null, aprobado: false };
    m.set(d.leccionId, {
      dias: a.dias + 1,
      nota: d.notaTest === null ? a.nota : Math.max(d.notaTest, a.nota ?? 0),
      aprobado: a.aprobado || temaAprobado(d),
    });
  }
  return m;
}
