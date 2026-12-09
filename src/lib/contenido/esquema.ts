import { z } from 'zod';

export const NIVELES_CONTENIDO = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
export const TEMAS = ['ia', 'qa', 'backend', 'frontend'] as const;
const nivel = z.enum(NIVELES_CONTENIDO);
const tema = z.enum(TEMAS);
/** Forma base: minúsculas, letras/números, espacios, guion y apóstrofo recto (p. ej. «test case», «don't»). */
export const terminoSchema = z.string().regex(/^[a-z0-9][a-z0-9 '\-]{0,39}$/, 'término en minúsculas (máx. 40)');
const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)+$/, 'id en minúsculas con guiones');
const texto = z.string().trim().min(1);
export const BLOQUES = ['lectura', 'listening', 'vocabulario', 'gramatica'] as const;
const bloque = z.enum(BLOQUES);

export const videoSchema = z.object({
  youtubeId: z.string().regex(/^[A-Za-z0-9_-]{11}$/, 'youtubeId de 11 caracteres'),
  start: z.number().int().min(0),
  end: z.number().int().min(1),
  titulo: texto,
  canal: texto,
});

const comun = { id, enunciado: texto, explicacion: texto, terminos: z.array(terminoSchema).optional(), bloque: bloque.optional() };
export const ejercicioSchema = z.discriminatedUnion('tipo', [
  z.object({ ...comun, tipo: z.literal('opcion_multiple'), opciones: z.array(texto).min(2).max(4), correcta: z.number().int().min(0) }),
  z.object({ ...comun, tipo: z.literal('completar'), texto, respuesta: texto, aceptadas: z.array(texto).optional() }),
  z.object({ ...comun, tipo: z.literal('ordenar'), piezas: z.array(texto).min(2).max(8) }),
  z.object({ ...comun, tipo: z.literal('emparejar'), pares: z.array(z.object({ a: texto, b: texto })).min(3).max(5) }),
  z.object({ ...comun, tipo: z.literal('verdadero_falso'), afirmacion: texto, correcta: z.boolean() }),
]);

export const leccionSchema = z.object({
  tipo: z.literal('leccion'), id, nivel, tema, orden: z.number().int().min(0),
  titulo: texto, objetivo: texto, gramatica: texto, lectura: texto,
  video: videoSchema.optional(),
  terminos: z.array(terminoSchema).min(1),
  ejercicios: z.array(ejercicioSchema).min(5).max(8),
  revisado: z.boolean(),
});

export const tramoSchema = z.object({
  tipo: z.literal('tramo'), id, nivel, tema, orden: z.number().int().min(0),
  fuente: videoSchema.extend({ podcast: texto }),
  preguntaGuia: texto,
  palabrasClave: z.array(terminoSchema).min(1),
  preguntas: z.array(ejercicioSchema).min(3).max(5),
  revisado: z.boolean(),
});

export const entradaGlosarioSchema = z.object({
  termino: terminoSchema,
  categoria: z.enum(['noun', 'verb', 'adjective', 'adverb', 'phrase']),
  traduccion_es: texto, definicion_en: texto, ejemplo_en: texto, nivel, tema,
});
export const glosarioSchema = z.object({ tipo: z.literal('glosario'), nivel, tema, entradas: z.array(entradaGlosarioSchema).min(1) });

export const recursoSchema = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('lectura'), id, titulo: texto, texto }),
  z.object({ tipo: z.literal('video'), id, fuente: videoSchema }),
]);
export const preguntaSchema = z.intersection(ejercicioSchema, z.object({ bloque, recurso: id.optional() }));
export const evaluacionSchema = z.object({
  tipo: z.literal('evaluacion'), nivel, revisado: z.boolean(),
  recursos: z.array(recursoSchema),
  preguntas: z.array(preguntaSchema).min(20),
});

export const ROLES_ENTREVISTA = ['general', 'ia', 'qa', 'backend', 'frontend'] as const;
export const NIVELES_ENTREVISTA = ['A2', 'B1', 'B2'] as const;
const rolEntrevista = z.enum(ROLES_ENTREVISTA);
export const preguntaEntrevistaSchema = z.object({
  id, nivel: z.enum(NIVELES_ENTREVISTA), pregunta: texto, respuesta: texto,
  estructuras: z.array(texto).min(4).max(6),
  vocabulario: z.array(z.object({ termino: texto, traduccion: texto })).min(1).max(8),
});
export const bancoEntrevistasSchema = z.object({
  tipo: z.literal('entrevistas'), rol: rolEntrevista, revisado: z.boolean(),
  preguntas: z.array(preguntaEntrevistaSchema).min(1),
});
export const shadowingSchema = z.object({
  tipo: z.literal('shadowing'), id, rol: rolEntrevista, nivel: z.enum(['B1', 'B2']), titulo: texto, revisado: z.boolean(),
  video: videoSchema.pick({ youtubeId: true, titulo: true, canal: true }),
  frases: z.array(z.object({ texto, traduccion: texto, start: z.number().int().min(0), end: z.number().int().min(1) })).length(6),
});

export const CONTEXTOS = ['daily', 'equipo', 'negocio', 'entrevista'] as const;
/** Una situación real de trabajo por lección: escena para visualizar, frases con su gramática y papel para Claude. */
export const situacionSchema = z.object({
  leccion: id, contexto: z.enum(CONTEXTOS), titulo: texto, escena: texto,
  imagina: z.array(texto).length(3),
  frases: z.array(z.object({ en: texto, es: texto })).min(3).max(6),
  claude: texto, mision: texto,
});
export const situacionesSchema = z.object({ tipo: z.literal('situaciones'), nivel, revisado: z.boolean(), situaciones: z.array(situacionSchema).min(1) });

export const archivoSchema = z.discriminatedUnion('tipo', [leccionSchema, tramoSchema, glosarioSchema, evaluacionSchema, bancoEntrevistasSchema, shadowingSchema, situacionesSchema]);

export type Nivel = z.infer<typeof nivel>;
export type Tema = z.infer<typeof tema>;
export type Video = z.infer<typeof videoSchema>;
export type Ejercicio = z.infer<typeof ejercicioSchema>;
export type Leccion = z.infer<typeof leccionSchema>;
export type Tramo = z.infer<typeof tramoSchema>;
export type EntradaGlosario = z.infer<typeof entradaGlosarioSchema>;
export type Bloque = (typeof BLOQUES)[number];
export type Recurso = z.infer<typeof recursoSchema>;
export type Pregunta = z.infer<typeof preguntaSchema>;
export type Evaluacion = z.infer<typeof evaluacionSchema>;
export type RolEntrevista = (typeof ROLES_ENTREVISTA)[number];
export type NivelEntrevista = (typeof NIVELES_ENTREVISTA)[number];
export type PreguntaEntrevista = z.infer<typeof preguntaEntrevistaSchema> & { rol: RolEntrevista };
export type Shadowing = z.infer<typeof shadowingSchema>;
export type Catalogo = { lecciones: Leccion[]; tramos: Tramo[]; glosario: EntradaGlosario[]; evaluaciones: Evaluacion[]; entrevistas: PreguntaEntrevista[]; shadowing: Shadowing[]; situaciones: Situacion[] };
export type Contexto = (typeof CONTEXTOS)[number];
export type Situacion = z.infer<typeof situacionSchema>;
