import { notFound, redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth/current-user';
import { getDb } from '@/lib/db/client';
import { cargarDia } from '@/lib/plan/contexto';
import { ETIQUETA_CONTEXTO } from '@/lib/plan/etiquetas';
import { esCampoTexto, MIN_PALABRAS } from '@/lib/plan/textos';
import { Tarjeta } from '@/components/tarjeta';
import { Cabecera } from '../../cabecera';
import { Editor } from './editor';

const TITULO = { escena: 'Visualiza la situación', explicacion: 'Explícalo como a un niño', escritura: 'Escribe sobre tu semana' } as const;

export default async function EscribirPage({ params }: PageProps<'/plan/escribir/[campo]'>) {
  const u = await requireUser();
  const { campo } = await params;
  if (!esCampoTexto(campo)) notFound();
  const d = await cargarDia(getDb(), u.userId, new Date());
  if (!d) redirect('/hoy');
  const [tema] = d.temas;
  const s = d.dia.tipo === 'tema' ? tema?.situacion : undefined;
  return (
    <div className="flex flex-col gap-4">
      <Cabecera titulo={TITULO[campo]} />
      {campo === 'escena' && s && (
        <>
          <Tarjeta>
            <p className="text-sm text-texto-suave">{ETIQUETA_CONTEXTO[s.contexto]}</p>
            <h2 lang="en" className="text-lg font-semibold">{s.titulo}</h2>
            <p lang="en" className="mt-2 rounded-xl bg-lectura-fondo p-4 text-[18px] leading-[1.7] text-lectura-texto">{s.escena}</p>
            <h3 className="mt-3 font-semibold">Imagínala y dibújala en papel</h3>
            <ol className="mt-1 list-decimal pl-5">{s.imagina.map((x) => <li key={x}>{x}</li>)}</ol>
          </Tarjeta>
          <Tarjeta>
            <h2 className="font-semibold">Frases para esta situación</h2>
            <p className="text-sm text-texto-suave">Dilas en voz alta mirando tu dibujo, no el texto.</p>
            <ul className="mt-2 flex flex-col gap-2">
              {s.frases.map((f) => <li key={f.en}><span lang="en" className="font-medium">{f.en}</span><br /><span className="text-sm text-texto-suave">{f.es}</span></li>)}
            </ul>
          </Tarjeta>
        </>
      )}
      {campo === 'explicacion' && (
        <Tarjeta>
          {d.dia.tipo === 'tema' && tema
            ? <p><span className="font-semibold">Tema:</span> <span lang="en">{tema.leccion.titulo}</span> · {tema.leccion.gramatica}</p>
            : <p>Elige el tema que más te costó esta semana.</p>}
          <ol className="mt-2 list-decimal pl-5">
            <li>Imagina a un niño de 8 años delante de ti. Nunca ha oído hablar de esto.</li>
            <li>Explícale en inglés qué significa y cuándo se usa, con palabras cortas.</li>
            <li>Compáralo con algo que él conozca: un juguete, una cocina, el colegio.</li>
            <li>Ponle un ejemplo de tu trabajo.</li>
            <li>¿Dónde te trabaste? Vuelve a la lección solo a esa parte y reescríbelo más simple.</li>
          </ol>
        </Tarjeta>
      )}
      {campo === 'escritura' && (
        <Tarjeta>
          <p>Cuenta tu semana en inglés: qué aprendiste, un problema que tuviste y qué vas a hacer la próxima semana. Usa la gramática de estos temas:</p>
          <ul className="mt-2 list-disc pl-5">{d.temas.map((t) => <li key={t.leccion.id}><span lang="en">{t.leccion.titulo}</span>: {t.leccion.gramatica}</li>)}</ul>
        </Tarjeta>
      )}
      <Editor campo={campo} inicial={d.dia[campo]} minimo={MIN_PALABRAS[campo]} />
    </div>
  );
}
