import { and, eq, isNull } from 'drizzle-orm';
import type { Db } from '@/lib/db/client';
import { users } from '@/lib/db/schema';
import type { Nivel, NivelDeInicio } from './niveles';
import type { MetaDiaria } from './metas';

export async function setNivelInicial(db: Db, userId: string, nivel: Nivel): Promise<'ok' | 'ya_elegido'> {
  const r = await db
    .update(users)
    .set({ nivelInicial: nivel })
    .where(and(eq(users.id, userId), isNull(users.nivelInicial)))
    .returning({ id: users.id });
  return r.length ? 'ok' : 'ya_elegido';
}

/** Cambia el nivel de inicio. El avance, las tarjetas y las evaluaciones no se tocan. */
export async function cambiarNivelInicial(db: Db, userId: string, nivel: NivelDeInicio): Promise<void> {
  await db.update(users).set({ nivelInicial: nivel }).where(eq(users.id, userId));
}

export async function setMetaDiaria(db: Db, userId: string, meta: MetaDiaria): Promise<void> {
  await db.update(users).set({ metaDiariaMin: meta }).where(eq(users.id, userId));
}
