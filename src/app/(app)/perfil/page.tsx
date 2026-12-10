import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { requireUser } from '@/lib/auth/current-user';
import { getDb } from '@/lib/db/client';
import { datosSemana, tarjetasPorCaja } from '@/lib/avance/avance.repo';
import { resumenSemana } from '@/lib/avance/semana';
import { nivelesDelUsuario } from '@/lib/progreso/nivel-actual';
import { historial } from '@/lib/evaluacion/evaluacion.repo';
import { caducado } from '@/lib/evaluacion/elegibilidad';
import { formatoFechaHora } from '@/lib/tiempo/bogota';
import { COOKIE_TEMA, temaDesdeCookie, type TemaUI } from '@/lib/tema';
import { NIVELES_DE_INICIO } from '@/lib/progreso/niveles';
import { METAS, etiquetaMeta } from '@/lib/progreso/metas';
import { Boton } from '@/components/boton';
import { Tarjeta } from '@/components/tarjeta';
import { MetricasSemana, SemanaActiva } from '@/components/metricas-semana';
import { salirAction } from '../salir/actions';
import { EnlaceAdmin } from './enlace-admin';
import { Recordatorio } from './recordatorio';
import { InstalarApp } from './instalar-app';
import { cambiarMetaAction, cambiarNivelAction, cambiarTemaAction } from './actions';

const CAJAS = [
  { caja: 1, texto: 'mañana' },
  { caja: 2, texto: 'en 3 días' },
  { caja: 3, texto: 'en 7 días' },
  { caja: 4, texto: 'en 14 días' },
  { caja: 5, texto: 'en 30 días' },
] as const;
const TEMAS: { valor: TemaUI; etiqueta: string }[] = [
  { valor: 'claro', etiqueta: 'Claro' },
  { valor: 'oscuro', etiqueta: 'Oscuro' },
  { valor: 'sistema', etiqueta: 'Sistema' },
];

function etiquetaEvaluacion(e: { estado: string; nota: number | null; iniciadoAt: Date }, ahora: Date) {
  if (e.estado === 'aprobado') return `Aprobada (${e.nota} %)`;
  if (e.estado === 'suspendido') return `No aprobada (${e.nota} %)`;
  if (e.estado === 'caducado' || (e.estado === 'en_curso' && caducado(e, ahora))) return 'Caducada';
  return 'En curso';
}

export default async function PerfilPage() {
  const u = await requireUser();
  if (!u.nivelInicial) redirect('/nivel-inicial');
  const db = getDb();
  const [datos, porCaja, temaActual, { actual }, evaluaciones] = await Promise.all([
    datosSemana(db, u.userId, new Date()),
    tarjetasPorCaja(db, u.userId),
    cookies().then((c) => temaDesdeCookie(c.get(COOKIE_TEMA)?.value)),
    nivelesDelUsuario(db, u.userId, u.nivelInicial),
    historial(db, u.userId),
  ]);
  const ahora = new Date();
  const r = resumenSemana(datos);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">Perfil</h1>
      <p className="text-texto-suave">Usuario: <span className="font-medium text-texto">{u.alias}</span> · Nivel: {actual}</p>

      <Tarjeta aria-labelledby="p-semana">
        <h2 id="p-semana" className="mb-3 text-lg font-semibold">Tu avance semanal</h2>
        <SemanaActiva r={r} />
        <div className="mt-4">
          <MetricasSemana r={r} />
        </div>
        <p className="mt-3">Lecciones completadas esta semana: <span className="font-semibold">{r.leccionesSemana}</span></p>
      </Tarjeta>

      <Tarjeta aria-labelledby="p-vocab">
        <h2 id="p-vocab" className="mb-2 text-lg font-semibold">Mi vocabulario</h2>
        <ul className="grid gap-1">
          {CAJAS.map(({ caja, texto }) => (
            <li key={caja}>Caja {caja} ({texto}): <span className="font-semibold">{porCaja[caja]}</span></li>
          ))}
        </ul>
        <p className="mt-2 font-medium">Consolidadas (caja ≥ 4): {porCaja[4] + porCaja[5]}</p>
      </Tarjeta>

      <Tarjeta aria-labelledby="p-meta">
        <h2 id="p-meta" className="mb-2 text-lg font-semibold">Meta diaria</h2>
        <form action={cambiarMetaAction} className="flex flex-col gap-2">
          <fieldset className="flex flex-col gap-1">
            <legend className="mb-1 text-texto-suave">Minutos de práctica al día</legend>
            {METAS.map((m) => (
              <label key={m} className="flex min-h-11 items-center gap-3">
                <input type="radio" name="meta" value={m} defaultChecked={m === datos.metaDiariaMin} className="size-5" />
                {etiquetaMeta(m)}
              </label>
            ))}
          </fieldset>
          <Boton type="submit" className="self-start">Guardar meta</Boton>
        </form>
      </Tarjeta>

      <Tarjeta aria-labelledby="p-nivel">
        <h2 id="p-nivel" className="mb-2 text-lg font-semibold">Nivel de inicio</h2>
        <form action={cambiarNivelAction} className="flex flex-col gap-2">
          <fieldset className="flex flex-col gap-1">
            <legend className="mb-1 text-texto-suave">Tu avance se conserva. Si ya empezaste el día de hoy, el cambio se nota en el siguiente.</legend>
            {NIVELES_DE_INICIO.map((n) => (
              <label key={n} className="flex min-h-11 items-center gap-3">
                <input type="radio" name="nivel" value={n} defaultChecked={n === u.nivelInicial} className="size-5" />
                {n === 'A1' ? 'A1: empezar por la base' : 'A2: ya tengo la base'}
              </label>
            ))}
          </fieldset>
          <Boton type="submit" className="self-start">Guardar nivel</Boton>
        </form>
      </Tarjeta>

      <Tarjeta aria-labelledby="p-tema">
        <h2 id="p-tema" className="mb-2 text-lg font-semibold">Tema</h2>
        <form action={cambiarTemaAction} className="flex flex-col gap-2">
          <fieldset className="flex flex-col gap-1">
            <legend className="mb-1 text-texto-suave">Apariencia de la aplicación</legend>
            {TEMAS.map((t) => (
              <label key={t.valor} className="flex min-h-11 items-center gap-3">
                <input type="radio" name="tema" value={t.valor} defaultChecked={t.valor === temaActual} className="size-5" />
                {t.etiqueta}
              </label>
            ))}
          </fieldset>
          <Boton type="submit" className="self-start">Guardar tema</Boton>
        </form>
      </Tarjeta>

      <Tarjeta aria-labelledby="h-evaluaciones">
        <h2 id="h-evaluaciones" className="text-lg font-semibold">Evaluaciones</h2>
        {evaluaciones.length === 0
          ? <p className="mt-1 text-texto-suave">Aún no has presentado ninguna.</p>
          : (
            <ul className="mt-2 flex flex-col gap-1">
              {evaluaciones.map((e) => (
                <li key={e.id}>{e.nivel} · {formatoFechaHora(e.iniciadoAt)} · {etiquetaEvaluacion(e, ahora)}</li>
              ))}
            </ul>
          )}
      </Tarjeta>

      <Tarjeta aria-labelledby="p-recordatorio">
        <h2 id="p-recordatorio" className="mb-2 text-lg font-semibold">Recordatorio</h2>
        <Recordatorio metaMin={datos.metaDiariaMin} />
      </Tarjeta>

      <InstalarApp />

      <Tarjeta aria-labelledby="p-datos">
        <h2 id="p-datos" className="mb-2 text-lg font-semibold">Mis datos</h2>
        <p className="mb-3 text-texto-suave">Guarda una copia de tu avance en un archivo JSON, para no perderlo.</p>
        {/* Descarga directa (GET); es un enlace, no un botón, pero con el mismo tamaño táctil (≥ 44 px). */}
        <a
          href="/api/exportar"
          download
          className="inline-flex min-h-11 min-w-11 items-center rounded-md border border-borde bg-superficie px-4 font-semibold text-texto"
        >
          Descargar mi progreso
        </a>
      </Tarjeta>

      <div className="flex flex-wrap items-center gap-4">
        <Suspense fallback={null}>
          <EnlaceAdmin />
        </Suspense>
        <form action={salirAction}>
          <Boton type="submit" variante="secundario">Salir</Boton>
        </form>
      </div>
    </div>
  );
}
