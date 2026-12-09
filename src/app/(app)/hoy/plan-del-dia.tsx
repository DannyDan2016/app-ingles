import Link from 'next/link';
import { CircleCheck, Circle, ClipboardCheck } from 'lucide-react';
import { getLeccion, getSituacion } from '@/lib/contenido/catalogo';
import { ETIQUETA_CONTEXTO } from '@/lib/plan/etiquetas';
import { NOTA_APROBADO, TEMAS_POR_SEMANA, temaAprobado, type Propuesta } from '@/lib/plan/dia';
import { enlacesDelDia, type DiaCargado } from '@/lib/plan/contexto';
import { resumenTareas, tareasDelDia, type Tarea } from '@/lib/plan/tareas';
import { METAS_PLAN, META_PLAN_POR_DEFECTO, etiquetaMeta, formatoMin } from '@/lib/progreso/metas';
import { Boton } from '@/components/boton';
import { BarraProgreso } from '@/components/barra-progreso';
import { Tarjeta } from '@/components/tarjeta';
import { iniciarDiaAction, tacharTareaAction } from '../plan/actions';

const MOTIVO: Record<Propuesta['motivo'], string> = {
  nuevo: 'Tema nuevo',
  continua: 'Continúas el día que dejaste sin cerrar',
  refuerzo: `Refuerzo: ayer no llegaste al ${NOTA_APROBADO} %`,
  semanal: `Evaluación semanal de tus últimos ${TEMAS_POR_SEMANA} temas`,
  repaso: 'Repaso del tema que estudiaste hace más tiempo',
};

function Tema({ leccionId }: { leccionId: string | null }) {
  const l = leccionId ? getLeccion(leccionId) : undefined;
  if (!l) return null;
  const s = getSituacion(l.id);
  return (
    <div className="mt-2">
      <p lang="en" className="text-lg font-semibold">{l.titulo}</p>
      <p className="text-texto-suave">{l.objetivo}</p>
      {s && <p className="mt-1 text-sm">Contexto: <span className="font-medium">{ETIQUETA_CONTEXTO[s.contexto]}</span></p>}
    </div>
  );
}

export function EmpezarDia({ propuesta, metaMin }: { propuesta: Propuesta; metaMin: number }) {
  const inicial = (METAS_PLAN as readonly number[]).includes(metaMin) ? metaMin : META_PLAN_POR_DEFECTO;
  return (
    <Tarjeta aria-labelledby="h-plan" className="border-2 border-primario">
      <h2 id="h-plan" className="text-lg font-semibold">Plan de estudio de hoy</h2>
      <p className="mt-1 text-sm text-texto-suave">{MOTIVO[propuesta.motivo]}</p>
      <Tema leccionId={propuesta.leccionId} />
      <form action={iniciarDiaAction} className="mt-3 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-sm text-texto-suave">¿Cuánto vas a estudiar hoy?</span>
          <select name="meta" defaultValue={inicial} className="min-h-11 rounded-md border border-borde bg-superficie px-3">
            {METAS_PLAN.map((m) => <option key={m} value={m}>{etiquetaMeta(m)}</option>)}
          </select>
        </label>
        <Boton type="submit">Iniciar mi día</Boton>
      </form>
    </Tarjeta>
  );
}

function FilaTarea({ t }: { t: Tarea }) {
  const Icono = t.id === 'cierre' ? ClipboardCheck : t.hecha ? CircleCheck : Circle;
  const icono = <Icono aria-hidden="true" className={`size-6 ${t.hecha ? 'text-exito' : 'text-texto-suave'}`} />;
  return (
    <li className="flex items-start gap-2 border-t border-borde/40 py-2 first:border-t-0">
      {t.id === 'cierre'
        ? <span className="flex size-11 shrink-0 items-center justify-center">{icono}</span>
        : (
          <form action={tacharTareaAction}>
            <input type="hidden" name="tarea" value={t.id} />
            <input type="hidden" name="hecha" value={t.hecha ? 'no' : 'si'} />
            <button type="submit" aria-pressed={t.hecha} aria-label={`Tachar: ${t.titulo}`} className="flex size-11 shrink-0 items-center justify-center rounded-md">{icono}</button>
          </form>
        )}
      <div className="min-w-0 flex-1">
        <Link href={t.href} className={`inline-flex min-h-11 items-center font-semibold ${t.hecha ? 'text-texto-suave line-through' : 'text-primario underline'}`}>{t.titulo}</Link>
        {t.hecha ? <span className="sr-only"> (hecha)</span> : <p className="text-sm text-texto-suave">{t.como}</p>}
      </div>
      <span className="shrink-0 pt-3 text-sm text-texto-suave">{formatoMin(t.minutos)}</span>
    </li>
  );
}

export function PlanDelDia({ d, metaMin }: { d: DiaCargado; metaMin: number }) {
  const { dia } = d;
  const tareas = tareasDelDia(dia, metaMin, enlacesDelDia(d), d.repaso.length > 0);
  const r = resumenTareas(tareas);
  const cerrado = dia.cerradoAt !== null;
  return (
    <Tarjeta aria-labelledby="h-plan" className="border-2 border-primario">
      <h2 id="h-plan" className="text-lg font-semibold">{dia.tipo === 'semanal' ? 'Evaluación semanal' : 'Plan de estudio de hoy'}</h2>
      <Tema leccionId={dia.leccionId} />
      {dia.tipo === 'semanal' && (
        <ul lang="en" className="mt-2 list-disc pl-5">{d.temas.map((t) => <li key={t.leccion.id}>{t.leccion.titulo}</li>)}</ul>
      )}
      <div className="mt-3"><BarraProgreso valor={r.pct} etiqueta="Avance del plan de hoy" /></div>
      <p className="mt-1 text-sm">{r.hechas}/{r.total} tareas · {formatoMin(r.minutosHechos)} de {formatoMin(r.minutosTotal)} del plan</p>
      {cerrado && dia.tipo === 'semanal' && (
        <p role="status" className="mt-2 font-semibold text-exito">Semana cerrada · escrita {dia.notaTest} % · dictado {dia.notaDictado} % · conversación {dia.notaClaude} %</p>
      )}
      {cerrado && dia.tipo === 'tema' && (temaAprobado(dia)
        ? <p role="status" className="mt-2 font-semibold text-exito">Tema aprobado con {dia.notaTest} %. Mañana lo retomas en el repaso.</p>
        : <p role="status" className="mt-2 font-semibold text-aviso">Llevas {dia.notaTest} %. Repite la evaluación hoy o refuerza el tema mañana.</p>)}
      <ul className="mt-3">{tareas.map((t) => <FilaTarea key={t.id} t={t} />)}</ul>
      <p className="mt-3 text-sm text-texto-suave">Trabaja en bloques de 50 minutos con 10 de descanso. Los minutos son tu objetivo por tarea; la app mide aparte el tiempo que pasas en ella.</p>
      <p className="mt-2"><Link href="/plan/temas" className="inline-flex min-h-11 items-center font-semibold text-primario underline">Ver mi avance por temas</Link></p>
    </Tarjeta>
  );
}
