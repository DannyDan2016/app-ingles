import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth/current-user';
import { getDb } from '@/lib/db/client';
import { itemsCompletados } from '@/lib/aprendizaje/progreso.repo';
import { cargarDia } from '@/lib/plan/contexto';
import { preguntasCierre, vistaCierre } from '@/lib/plan/cierre';
import { Tarjeta } from '@/components/tarjeta';
import { Cabecera } from '../cabecera';
import { FlujoCierre } from './flujo-cierre';

export default async function CierrePage() {
  const u = await requireUser();
  const db = getDb();
  const d = await cargarDia(db, u.userId, new Date());
  if (!d) redirect('/hoy');
  const { leccionId, nivel, tipo } = d.dia;
  const pendiente = leccionId !== null && !(await itemsCompletados(db, u.userId, nivel)).has(leccionId);
  return (
    <div className="flex flex-col gap-4">
      <Cabecera titulo={tipo === 'semanal' ? 'Prueba escrita de la semana' : 'Evaluación del día'}>
        <p className="text-texto-suave">Sin apuntes ni traductor. {tipo === 'semanal' ? 'Los temas que falles volverán a tu repaso.' : 'Con 80 % apruebas el tema.'}</p>
      </Cabecera>
      {pendiente
        ? <Tarjeta><p>Primero termina la lección de hoy.</p><Link href={`/leccion/${leccionId}`} className="mt-2 inline-flex min-h-11 items-center font-semibold text-primario underline">Ir a la lección</Link></Tarjeta>
        : <FlujoCierre preguntas={vistaCierre(preguntasCierre(d.temas, d.fecha))} semanal={tipo === 'semanal'} />}
    </div>
  );
}
