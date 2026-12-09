import { redirect } from 'next/navigation';
import { CircleCheck, Circle, CircleDashed } from 'lucide-react';
import { requireUser } from '@/lib/auth/current-user';
import { getDb } from '@/lib/db/client';
import { getSituacion, leccionesDeNivel } from '@/lib/contenido/catalogo';
import { NIVELES } from '@/lib/progreso/niveles';
import { todosLosDias } from '@/lib/plan/plan.repo';
import { ETIQUETA_CONTEXTO } from '@/lib/plan/etiquetas';
import { avancePorTema } from '@/lib/plan/avance';
import { BarraProgreso } from '@/components/barra-progreso';
import { Tarjeta } from '@/components/tarjeta';
import { Cabecera } from '../cabecera';

export default async function TemasPage() {
  const u = await requireUser();
  if (!u.nivelInicial) redirect('/nivel-inicial');
  const dias = await todosLosDias(getDb(), u.userId);
  const avance = avancePorTema(dias);
  const semanales = dias.filter((d) => d.tipo === 'semanal' && d.cerradoAt);
  return (
    <div className="flex flex-col gap-4">
      <Cabecera titulo="Mi avance por temas"><p className="text-texto-suave">Un tema se tacha cuando apruebas su evaluación del día.</p></Cabecera>
      {NIVELES.map((nivel) => ({ nivel, lecciones: leccionesDeNivel(nivel) })).filter((n) => n.lecciones.length).map(({ nivel, lecciones }) => {
        const hechos = lecciones.filter((l) => avance.get(l.id)?.aprobado).length;
        return (
          <Tarjeta key={nivel} aria-labelledby={`t-${nivel}`}>
            <h2 id={`t-${nivel}`} className="text-lg font-semibold">{nivel}: {hechos} de {lecciones.length} temas</h2>
            <div className="mt-2"><BarraProgreso valor={(hechos * 100) / lecciones.length} etiqueta={`Temas aprobados de ${nivel}`} /></div>
            <ul className="mt-2">
              {lecciones.map((l) => {
                const a = avance.get(l.id);
                const s = getSituacion(l.id);
                const Icono = a?.aprobado ? CircleCheck : a ? CircleDashed : Circle;
                return (
                  <li key={l.id} className="flex gap-3 border-t border-borde/40 py-2 first:border-t-0">
                    <Icono aria-hidden="true" className={`mt-0.5 size-5 shrink-0 ${a?.aprobado ? 'text-exito' : 'text-texto-suave'}`} />
                    <div className="min-w-0 flex-1">
                      <p lang="en" className={`font-medium ${a?.aprobado ? 'text-texto-suave line-through' : ''}`}>{l.titulo}</p>
                      <p className="text-sm text-texto-suave">{s ? `${ETIQUETA_CONTEXTO[s.contexto]} · ` : ''}{a ? `${a.dias} ${a.dias === 1 ? 'día' : 'días'} de estudio` : 'Sin empezar'}</p>
                    </div>
                    {a && <span className="shrink-0 text-sm font-semibold">{a.nota === null ? 'En curso' : `${a.nota} %`}<span className="sr-only">{a.aprobado ? ' aprobado' : ''}</span></span>}
                  </li>
                );
              })}
            </ul>
          </Tarjeta>
        );
      })}
      <Tarjeta aria-labelledby="t-semanales">
        <h2 id="t-semanales" className="text-lg font-semibold">Evaluaciones semanales</h2>
        {semanales.length === 0
          ? <p className="mt-1 text-texto-suave">La primera llega cuando apruebes 6 temas.</p>
          : <ul className="mt-2 flex flex-col gap-1">{semanales.map((d) => <li key={d.fecha}>{d.fecha} · escrita {d.notaTest} % · dictado {d.notaDictado} % · conversación {d.notaClaude} %</li>)}</ul>}
      </Tarjeta>
    </div>
  );
}
