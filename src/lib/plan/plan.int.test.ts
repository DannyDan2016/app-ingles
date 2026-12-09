import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { testDb, testPool, resetDb } from '@/lib/db/test-utils';
import { users } from '@/lib/db/schema';
import { setMetaDiaria } from '@/lib/progreso/repo';
import { MAX_SEGUNDOS_DIA, sumarActividad } from '@/lib/aprendizaje/actividad.repo';
import { actualizarDia, diaDe, diasPrevios, iniciarDia } from './plan.repo';

let ana: string;
let beto: string;
beforeEach(async () => {
  await resetDb();
  [{ id: ana }, { id: beto }] = await testDb.insert(users).values([{ alias: 'ana', passwordHash: 'x' }, { alias: 'beto', passwordHash: 'x' }]).returning({ id: users.id });
});
afterAll(() => testPool.end());

const nuevo = { motivo: 'nuevo', tipo: 'tema', leccionId: 'a2-qa-01' } as const;

describe('día de estudio', () => {
  it('empezar dos veces no borra lo tachado, y la prueba cierra el día', async () => {
    await iniciarDia(testDb, ana, '2026-12-09', 'A2', nuevo);
    await actualizarDia(testDb, ana, '2026-12-09', () => ({ tachar: ['leccion'], cambios: { explicacion: 'simple' } }));
    await iniciarDia(testDb, ana, '2026-12-09', 'A2', nuevo);
    expect(await diaDe(testDb, ana, '2026-12-09')).toMatchObject({ hechas: ['leccion'], explicacion: 'simple', cerradoAt: null });
    const d = await actualizarDia(testDb, ana, '2026-12-09', () => ({ cambios: { notaTest: 90 }, tachar: ['cierre'], destachar: ['leccion'] }));
    expect(d?.hechas).toEqual(['cierre']);
    expect(d?.cerradoAt).toBeInstanceOf(Date);
  });

  it('continuar un día sin cerrar conserva lo hecho, menos los repasos diarios', async () => {
    await iniciarDia(testDb, ana, '2026-12-08', 'A2', nuevo);
    await actualizarDia(testDb, ana, '2026-12-08', () => ({ tachar: ['palabras', 'temas', 'leccion'] }));
    const [desde] = await diasPrevios(testDb, ana, '2026-12-09');
    await iniciarDia(testDb, ana, '2026-12-09', 'A2', { motivo: 'continua', tipo: 'tema', leccionId: 'a2-qa-01', desde });
    expect((await diaDe(testDb, ana, '2026-12-09'))?.hechas).toEqual(['leccion']);
  });

  it('la semanal se cierra solo con las tres notas', async () => {
    await iniciarDia(testDb, ana, '2026-12-09', 'A2', { motivo: 'semanal', tipo: 'semanal', leccionId: null });
    expect((await actualizarDia(testDb, ana, '2026-12-09', () => ({ cambios: { notaTest: 80, notaDictado: 70 } })))?.cerradoAt).toBeNull();
    expect((await actualizarDia(testDb, ana, '2026-12-09', () => ({ cambios: { notaClaude: 75 } })))?.cerradoAt).toBeInstanceOf(Date);
  });

  it('seguridad: nadie ve ni cambia el día de otra persona', async () => {
    await iniciarDia(testDb, ana, '2026-12-09', 'A2', nuevo);
    expect(await diaDe(testDb, beto, '2026-12-09')).toBeNull();
    expect(await actualizarDia(testDb, beto, '2026-12-09', () => ({ tachar: ['leccion'] }))).toBeNull();
    expect((await diaDe(testDb, ana, '2026-12-09'))?.hechas).toEqual([]);
  });

  it('la base admite una meta de 8 h y el tope diario de actividad', async () => {
    await setMetaDiaria(testDb, ana, 480);
    expect(await sumarActividad(testDb, ana, '2026-12-09', MAX_SEGUNDOS_DIA + 1)).toBe(true);
  });
});
