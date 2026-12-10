'use server';
import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getDb } from '@/lib/db/client';
import { requireUser } from '@/lib/auth/current-user';
import { cambiarNivelInicial, setMetaDiaria } from '@/lib/progreso/repo';
import { metaSchema } from '@/lib/progreso/metas';
import { NIVELES_DE_INICIO } from '@/lib/progreso/niveles';
import { COOKIE_TEMA, TEMAS_UI } from '@/lib/tema';


export async function cambiarMetaAction(form: FormData) {
  const u = await requireUser();
  const meta = metaSchema.safeParse(form.get('meta'));
  if (!meta.success) redirect('/perfil');
  await setMetaDiaria(getDb(), u.userId, meta.data);
  revalidatePath('/perfil');
  revalidatePath('/hoy');
}

export async function cambiarNivelAction(form: FormData) {
  const u = await requireUser();
  const nivel = z.enum(NIVELES_DE_INICIO).safeParse(form.get('nivel'));
  if (!nivel.success) redirect('/perfil');
  await cambiarNivelInicial(getDb(), u.userId, nivel.data);
  revalidatePath('/', 'layout');
}

export async function cambiarTemaAction(form: FormData) {
  await requireUser();
  const tema = z.enum(TEMAS_UI).safeParse(form.get('tema'));
  if (!tema.success) redirect('/perfil');
  (await cookies()).set(COOKIE_TEMA, tema.data, {
    path: '/',
    sameSite: 'lax',
    secure: process.env.COOKIE_INSECURE !== 'true',
    httpOnly: true,
    maxAge: 31536000,
  });
  revalidatePath('/', 'layout');
}
