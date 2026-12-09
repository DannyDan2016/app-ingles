'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getDb } from '@/lib/db/client';
import { requireUser } from '@/lib/auth/current-user';
import { diaBogota } from '@/lib/tiempo/bogota';
import { metaSchema } from '@/lib/progreso/metas';
import { setMetaDiaria } from '@/lib/progreso/repo';
import { itemsCompletados } from '@/lib/aprendizaje/progreso.repo';
import { respuestaSchema } from '@/lib/evaluacion/respuesta';
import { cargarDia, proponerDia } from '@/lib/plan/contexto';
import { actualizarDia, iniciarDia } from '@/lib/plan/plan.repo';
import { corregirCierre, frasesDictado, notaDictado, preguntasCierre, type Fallo } from '@/lib/plan/cierre';
import { IDS_TAREA } from '@/lib/plan/tareas';
import { NOTA_APROBADO } from '@/lib/plan/dia';
import { CAMPOS_TEXTO, MAX_TEXTO, MIN_PALABRAS, TAREA_DE_CAMPO } from '@/lib/plan/textos';
import { palabrasDe } from '@/lib/plan/frases';

const idSchema = z.string().max(80);

export async function iniciarDiaAction(form: FormData) {
  const u = await requireUser();
  if (!u.nivelInicial) redirect('/nivel-inicial');
  const meta = metaSchema.safeParse(form.get('meta'));
  const db = getDb();
  const ahora = new Date();
  const { propuesta, nivel } = await proponerDia(db, { userId: u.userId, nivelInicial: u.nivelInicial }, ahora);
  if (propuesta) {
    if (meta.success) await setMetaDiaria(db, u.userId, meta.data);
    await iniciarDia(db, u.userId, diaBogota(ahora), nivel, propuesta);
  }
  revalidatePath('/hoy');
}

export async function tacharTareaAction(form: FormData) {
  const u = await requireUser();
  // El cierre solo se tacha con su prueba.
  const p = z.object({ tarea: z.enum(IDS_TAREA).exclude(['cierre']), hecha: z.enum(['si', 'no']) }).safeParse({ tarea: form.get('tarea'), hecha: form.get('hecha') });
  if (!p.success) return;
  const { tarea, hecha } = p.data;
  await actualizarDia(getDb(), u.userId, diaBogota(new Date()), () => (hecha === 'si' ? { tachar: [tarea] } : { destachar: [tarea] }));
  revalidatePath('/hoy');
}

export async function guardarTextoAction(input: { campo: string; texto: string }): Promise<{ ok: boolean; tachada: boolean }> {
  const u = await requireUser();
  const p = z.object({ campo: z.enum(CAMPOS_TEXTO), texto: z.string().max(MAX_TEXTO) }).safeParse(input);
  if (!p.success) return { ok: false, tachada: false };
  const { campo, texto } = p.data;
  const tachada = palabrasDe(texto).length >= MIN_PALABRAS[campo];
  const d = await actualizarDia(getDb(), u.userId, diaBogota(new Date()), () => ({ cambios: { [campo]: texto }, tachar: tachada ? [TAREA_DE_CAMPO[campo]] : [] }));
  revalidatePath('/hoy');
  return { ok: d !== null, tachada };
}

export async function entregarDictadoAction(input: { respuestas: Record<string, string> }): Promise<{ ok: false } | { ok: true; nota: number }> {
  const u = await requireUser();
  const p = z.object({ respuestas: z.record(idSchema, z.string().max(300)) }).safeParse(input);
  if (!p.success) return { ok: false };
  const db = getDb();
  const c = await cargarDia(db, u.userId, new Date());
  if (!c) return { ok: false };
  const nota = notaDictado(frasesDictado(c.temas, c.repaso, c.fecha), p.data.respuestas);
  await actualizarDia(db, u.userId, c.fecha, (d) => ({ cambios: { notaDictado: Math.max(nota, d.notaDictado ?? 0) }, tachar: ['dictado'] }));
  revalidatePath('/hoy');
  return { ok: true, nota };
}

export async function guardarClaudeAction(input: { nota: number; correcciones: string }): Promise<{ ok: boolean }> {
  const u = await requireUser();
  const p = z.object({ nota: z.number().int().min(0).max(100), correcciones: z.string().max(MAX_TEXTO) }).safeParse(input);
  if (!p.success) return { ok: false };
  const d = await actualizarDia(getDb(), u.userId, diaBogota(new Date()), () => ({ cambios: { notaClaude: p.data.nota, correcciones: p.data.correcciones }, tachar: ['claude'] }));
  revalidatePath('/hoy');
  return { ok: d !== null };
}

export async function entregarCierreAction(input: { respuestas: Record<string, unknown> }): Promise<{ ok: false; motivo: 'datos' | 'sin_dia' | 'leccion' } | { ok: true; nota: number; aprobado: boolean; fallos: Fallo[] }> {
  const u = await requireUser();
  const p = z.object({ respuestas: z.record(idSchema, respuestaSchema) }).safeParse(input);
  if (!p.success) return { ok: false, motivo: 'datos' };
  const db = getDb();
  const c = await cargarDia(db, u.userId, new Date());
  if (!c) return { ok: false, motivo: 'sin_dia' };
  const { dia } = c;
  if (dia.leccionId && !(await itemsCompletados(db, u.userId, dia.nivel)).has(dia.leccionId)) return { ok: false, motivo: 'leccion' };
  const r = corregirCierre(preguntasCierre(c.temas, c.fecha), p.data.respuestas);
  const aprobado = r.nota >= NOTA_APROBADO;
  await actualizarDia(db, u.userId, c.fecha, (d) => {
    const mejora = r.nota >= (d.notaTest ?? 0);
    const superada = aprobado || (d.notaTest ?? 0) >= NOTA_APROBADO;
    return { cambios: mejora ? { notaTest: r.nota, fallos: r.lecciones } : {}, tachar: superada || dia.tipo === 'semanal' ? ['cierre'] : [] };
  });
  revalidatePath('/hoy');
  return { ok: true, nota: r.nota, aprobado, fallos: r.fallos };
}
