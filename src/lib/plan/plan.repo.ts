import { and, desc, eq, lt } from 'drizzle-orm';
import type { Db } from '@/lib/db/client';
import { diasEstudio } from '@/lib/db/schema';
import type { Nivel } from '@/lib/progreso/niveles';
import { estaCompleto, type Dia, type Propuesta } from './dia';
import type { IdTarea } from './tareas';

export async function diaDe(db: Db, userId: string, fecha: string): Promise<Dia | null> {
  const [d] = await db.select().from(diasEstudio).where(and(eq(diasEstudio.userId, userId), eq(diasEstudio.fecha, fecha)));
  return d ?? null;
}

/** Días anteriores a `fecha`, del más reciente al más antiguo. */
export const diasPrevios = (db: Db, userId: string, fecha: string): Promise<Dia[]> =>
  db.select().from(diasEstudio).where(and(eq(diasEstudio.userId, userId), lt(diasEstudio.fecha, fecha))).orderBy(desc(diasEstudio.fecha));

export const todosLosDias = (db: Db, userId: string): Promise<Dia[]> =>
  db.select().from(diasEstudio).where(eq(diasEstudio.userId, userId)).orderBy(desc(diasEstudio.fecha));

/** Crea el día. Idempotente: un doble clic no lo reinicia. */
export async function iniciarDia(db: Db, userId: string, fecha: string, nivel: Nivel, p: Propuesta): Promise<void> {
  const d = p.desde;
  await db.insert(diasEstudio).values({
    userId, fecha, nivel, tipo: p.tipo, leccionId: p.leccionId,
    ...(d && {
      // Los repasos son diarios: no se heredan tachados.
      hechas: d.hechas.filter((t) => t !== 'palabras' && t !== 'temas'),
      escena: d.escena, explicacion: d.explicacion, escritura: d.escritura, correcciones: d.correcciones,
      notaTest: d.notaTest, notaDictado: d.notaDictado, notaClaude: d.notaClaude, fallos: d.fallos,
    }),
  }).onConflictDoNothing();
}

type Cambios = Partial<Pick<Dia, 'escena' | 'explicacion' | 'escritura' | 'correcciones' | 'notaTest' | 'notaDictado' | 'notaClaude' | 'fallos'>>;

/** Cambia el día bajo bloqueo de fila: aplica los cambios, tacha o destacha y lo cierra cuando está completo. */
export async function actualizarDia(
  db: Db, userId: string, fecha: string,
  cambio: (d: Dia) => { cambios?: Cambios; tachar?: IdTarea[]; destachar?: IdTarea[] },
  now = new Date(),
): Promise<Dia | null> {
  return db.transaction(async (tx) => {
    const clave = and(eq(diasEstudio.userId, userId), eq(diasEstudio.fecha, fecha));
    const [d] = await tx.select().from(diasEstudio).where(clave).for('update');
    if (!d) return null;
    const { cambios = {}, tachar = [], destachar = [] } = cambio(d);
    const nuevo = { ...d, ...cambios };
    const hechas = [...new Set([...d.hechas, ...tachar])].filter((t) => !(destachar as string[]).includes(t));
    const [r] = await tx.update(diasEstudio)
      .set({ ...cambios, hechas, cerradoAt: d.cerradoAt ?? (estaCompleto(nuevo) ? now : null) })
      .where(clave).returning();
    return r;
  });
}
