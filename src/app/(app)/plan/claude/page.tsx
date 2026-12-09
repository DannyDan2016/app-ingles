import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth/current-user';
import { getDb } from '@/lib/db/client';
import { cargarDia } from '@/lib/plan/contexto';
import { mensajeClaude } from '@/lib/plan/mensaje-claude';
import { Cabecera } from '../cabecera';
import { Conversacion } from './conversacion';

export default async function ClaudePage() {
  const u = await requireUser();
  const d = await cargarDia(getDb(), u.userId, new Date());
  if (!d) redirect('/hoy');
  const mensaje = mensajeClaude({
    nivel: d.dia.nivel, temas: d.temas, repaso: d.repaso, explicacion: d.dia.explicacion, escritura: d.dia.escritura,
    erroresAnteriores: d.previos.find((p) => p.correcciones.trim())?.correcciones ?? '',
  });
  return (
    <div className="flex flex-col gap-4">
      <Cabecera titulo="Conversa con Claude">
        <p className="text-texto-suave">La app prepara la conversación y tú la tienes en claude.ai con tu cuenta. El mensaje solo lleva material de estudio y los textos que escribiste hoy.</p>
      </Cabecera>
      <Conversacion mensaje={mensaje} nota={d.dia.notaClaude} correcciones={d.dia.correcciones} />
    </div>
  );
}
