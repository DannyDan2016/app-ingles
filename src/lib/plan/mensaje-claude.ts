import { segmentarLectura } from '@/lib/contenido/lectura';
import type { Tema } from './cierre';

type Datos = {
  nivel: string;
  temas: Tema[];
  repaso: Tema[];
  explicacion: string;
  escritura: string;
  /** Correcciones de la última conversación. */
  erroresAnteriores: string;
};

const bloque = (titulo: string, texto: string) => (texto.trim() ? [`${titulo}\n"""\n${texto.trim()}\n"""`] : []);
const lista = (xs: string[]) => xs.map((x) => `- ${x}`).join('\n');

/** Mensaje para pegar en claude.ai. Solo lleva material de estudio: nunca alias ni datos de la cuenta. */
export function mensajeClaude(d: Datos): string {
  const semanal = d.temas.length > 1;
  const [t] = d.temas;
  const s = t?.situacion;
  const partes: string[] = [];
  partes.push(`I am a Spanish speaker who works in software development. I am learning English and my level is ${d.nivel}. Let's have a role-play in English.`);
  if (semanal) {
    partes.push(`This is my WEEKLY EVALUATION. These are the topics I studied this week:\n${lista(d.temas.map((x) => `${x.leccion.titulo} — grammar: ${x.leccion.gramatica}`))}`);
    partes.push('Play three short scenes, one after the other (about 5 questions each):\n1. A daily stand-up with my team.\n2. A discussion with the technical team about a problem.\n3. A conversation with a business stakeholder or an interviewer.\nMake me use the grammar of every topic.');
  } else if (t) {
    partes.push(s ? `You are ${s.claude}.\nScene: ${s.escena}\nMy mission: ${s.mision}` : `Talk with me about this text:\n${segmentarLectura(t.leccion.lectura).map((x) => (x.tipo === 'texto' ? x.valor : x.visible)).join('')}`);
    partes.push(`Today's topic: ${t.leccion.titulo}\nGrammar I must practise: ${t.leccion.gramatica}\nWords I must use: ${t.leccion.terminos.join(', ')}`);
    if (d.repaso.length) partes.push(`Also ask me one question about each of these older topics, so I do not forget them:\n${lista(d.repaso.map((x) => `${x.leccion.titulo} — ${x.leccion.gramatica}`))}`);
  }
  partes.push(...bloque('Mistakes from my last conversation. Check if I repeat them:', d.erroresAnteriores));
  partes.push(...bloque('My explanation of the topic, as if I were talking to a child. Correct it at the end and tell me what is missing:', d.explicacion));
  if (semanal) partes.push(...bloque('My text about this week. Correct it at the end:', d.escritura));
  partes.push(`Rules:
1. Ask only ONE question at a time and wait for my answer. ${d.nivel === 'A1' ? 'I am a beginner: use short and slow sentences (8 words maximum) and only present simple.' : 'Use simple English for my level.'}
2. If I make an important mistake, show me the correct sentence in one line${d.nivel === 'A1' ? ', explain it in Spanish in one short sentence,' : ''} and continue the role-play.
3. If I get stuck, give me a hint, not the answer.
4. Ask at least ${semanal ? 15 : 10} questions.
5. When I write STOP, finish and write the evaluation IN SPANISH with this format:
NOTA: (0-100, strict: 25 task, 25 grammar, 25 vocabulary, 25 clarity)
CORRECCIONES: my 5 most important mistakes (what I wrote → correct sentence → why)
REPASAR MAÑANA: 2 concrete things

Start now with your first question.`);
  return partes.join('\n\n');
}
