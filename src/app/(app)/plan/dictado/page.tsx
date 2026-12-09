import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth/current-user';
import { getDb } from '@/lib/db/client';
import { cargarDia } from '@/lib/plan/contexto';
import { frasesDictado } from '@/lib/plan/cierre';
import { Cabecera } from '../cabecera';
import { Dictado } from './dictado';

export default async function DictadoPage() {
  const u = await requireUser();
  const d = await cargarDia(getDb(), u.userId, new Date());
  if (!d) redirect('/hoy');
  const frases = frasesDictado(d.temas, d.repaso, d.fecha);
  if (!frases.length) redirect('/hoy');
  return (
    <div className="flex flex-col gap-4">
      <Cabecera titulo="Dictado"><p className="text-texto-suave">Escucha, escribe lo que oyes y corrige. Usa auriculares si puedes.</p></Cabecera>
      <Dictado frases={frases.map((f) => ({ id: f.id, en: f.en, es: f.es }))} />
    </div>
  );
}
