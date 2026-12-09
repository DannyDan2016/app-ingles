import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth/current-user';
import { NIVEL_POR_DEFECTO } from '@/lib/progreso/niveles';
import { METAS, etiquetaMeta } from '@/lib/progreso/metas';
import { Boton } from '@/components/boton';
import { salirAction } from '../salir/actions';
import { nivelInicialAction } from './actions';


export default async function NivelInicialPage() {
  const u = await requireUser();
  if (u.nivelInicial) redirect('/hoy');
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Antes de empezar</h1>
      <p className="mb-6">Empiezas en el nivel {NIVEL_POR_DEFECTO}.</p>
      <form action={nivelInicialAction} className="flex flex-col gap-4">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2">¿Cuánto tiempo al día?</legend>
          {METAS.map((m) => (
            <label key={m} className="flex min-h-11 items-center gap-3">
              <input type="radio" name="meta" value={m} defaultChecked={m === 10} className="size-5" />
              {etiquetaMeta(m)}
            </label>
          ))}
        </fieldset>
        <Boton type="submit" className="self-start">Guardar y empezar</Boton>
      </form>
      <form action={salirAction} className="mt-8">
        <Boton type="submit" variante="secundario">Salir</Boton>
      </form>
    </>
  );
}
