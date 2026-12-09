import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth/current-user';
import { getDb } from '@/lib/db/client';
import { cargarDia } from '@/lib/plan/contexto';
import { barajar } from '@/lib/aprendizaje/barajar';
import { Cabecera } from '../cabecera';
import { FlujoRepaso } from './flujo-repaso';

export default async function RepasoTemasPage() {
  const u = await requireUser();
  const d = await cargarDia(getDb(), u.userId, new Date());
  if (!d || d.repaso.length === 0) redirect('/hoy');
  const temas = d.repaso.map(({ leccion, situacion }) => ({
    id: leccion.id, titulo: leccion.titulo, gramatica: leccion.gramatica, objetivo: leccion.objetivo,
    frases: situacion?.frases ?? [],
    ejercicios: barajar(leccion.ejercicios, `${d.fecha}:r:${leccion.id}`).slice(0, 4),
  }));
  return (
    <div className="flex flex-col gap-4">
      <Cabecera titulo="Retoma los temas anteriores">
        <p className="text-texto-suave">Primero recuerda sin mirar. Ese esfuerzo es lo que fija el tema.</p>
      </Cabecera>
      <FlujoRepaso temas={temas} />
    </div>
  );
}
