import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { cargarArchivos } from '../../../scripts/contenido/cargar';
import { validarCatalogo } from '@/lib/contenido/reglas';
import type { RespuestaUsuario } from '@/lib/aprendizaje/corregir';
import { decidirDia, sinPendientesDeOtroNivel, temasARepasar, temasDeLaSemana, type Dia } from './dia';
import { resumenTareas, tareasDelDia } from './tareas';
import { comparar, similitud } from './frases';
import { corregirCierre, frasesDictado, notaDictado, preguntasCierre, vistaCierre, type Tema } from './cierre';
import { mensajeClaude } from './mensaje-claude';
import { avancePorTema } from './avance';

const { catalogo, errores } = validarCatalogo(cargarArchivos({ incluirDemo: false, raiz: join(process.cwd()) }), { estricto: false });
const tema = (id: string): Tema => ({ leccion: catalogo.lecciones.find((l) => l.id === id)!, situacion: catalogo.situaciones.find((s) => s.leccion === id) });

const dia = (n: number, leccionId: string | null, x: Partial<Dia> = {}): Dia => ({
  userId: 'u', fecha: `2026-12-${String(n).padStart(2, '0')}`, tipo: leccionId ? 'tema' : 'semanal', nivel: 'A2', leccionId, hechas: [], escena: '', explicacion: '', escritura: '',
  correcciones: '', notaTest: 90, notaDictado: null, notaClaude: null, fallos: [], cerradoAt: new Date(), ...x,
});
/** Temas aprobados l1..ln, del más reciente al más antiguo. */
const aprobados = (n: number) => Array.from({ length: n }, (_, i) => dia(n - i, `l${n - i}`));

describe('contenido de situaciones', () => {
  it('es válido y cada lección tiene la suya, con los 4 contextos en cada nivel', () => {
    expect(errores).toEqual([]);
    expect(catalogo.situaciones.map((s) => s.leccion).sort()).toEqual(catalogo.lecciones.map((l) => l.id).sort());
    for (const nivel of ['a1', 'a2', 'b1', 'b2']) expect(new Set(catalogo.situaciones.filter((s) => s.leccion.startsWith(nivel)).map((s) => s.contexto)).size).toBe(4);
  });
});

describe('decidirDia', () => {
  it('primer día: tema nuevo', () => expect(decidirDia([], 'l1', ['l1'])).toMatchObject({ motivo: 'nuevo', leccionId: 'l1' }));
  it('tema aprobado ayer: hoy, tema nuevo', () => expect(decidirDia(aprobados(1), 'l2', [])).toMatchObject({ motivo: 'nuevo', leccionId: 'l2' }));
  it('día sin cerrar: continúa', () => expect(decidirDia([dia(1, 'l1', { notaTest: null, cerradoAt: null })], 'l2', [])).toMatchObject({ motivo: 'continua', leccionId: 'l1' }));
  it('menos de 80 %: refuerzo del mismo tema', () => expect(decidirDia([dia(1, 'l1', { notaTest: 79 })], 'l2', [])).toMatchObject({ motivo: 'refuerzo', leccionId: 'l1' }));
  it('tras 6 temas aprobados: semanal, y al cerrarla se vuelve a los temas', () => {
    expect(decidirDia(aprobados(6), 'l7', [])).toMatchObject({ motivo: 'semanal', tipo: 'semanal', leccionId: null });
    expect(decidirDia([dia(7, null), ...aprobados(6)], 'l7', [])).toMatchObject({ motivo: 'nuevo', leccionId: 'l7' });
  });
  it('al cambiar a A1, el tema A2 a medias no se arrastra', () => {
    const previos = [dia(2, 'l2', { notaTest: null, cerradoAt: null }), dia(1, 'l1')];
    expect(decidirDia(sinPendientesDeOtroNivel(previos, 'A1'), 'a1-qa-01', [])).toMatchObject({ motivo: 'nuevo', leccionId: 'a1-qa-01' });
    expect(sinPendientesDeOtroNivel(previos, 'A2')).toEqual(previos);
  });
  it('sin lecciones nuevas: repasa la estudiada hace más tiempo', () => expect(decidirDia(aprobados(3), null, ['l1', 'l2', 'l3'])).toMatchObject({ motivo: 'repaso', leccionId: 'l1' }));
});

describe('repaso de temas', () => {
  it('retoma los de hace 1, 3, 7 y 14 días de estudio', () => expect(temasARepasar(aprobados(14), 'l15')).toEqual(['l14', 'l12', 'l8', 'l1']));
  it('añade los fallados en la última semanal', () => expect(temasARepasar([dia(7, null, { fallos: ['l2'] }), ...aprobados(6)], 'l7')).toEqual(['l6', 'l4', 'l2']));
  it('la semana son los aprobados desde la última semanal', () => expect(temasDeLaSemana([dia(8, 'l8'), dia(7, null), ...aprobados(6)])).toEqual(['l8']));
});

describe('tareas', () => {
  const enlaces = { leccion: 'l1', escuchar: '/escuchar', entrevista: '/entrevistas' };
  it('una meta de 8 h reparte unas 8 h, también el primer día sin repaso', () => {
    for (const hay of [true, false]) expect(Math.abs(resumenTareas(tareasDelDia(dia(1, 'l1'), 480, enlaces, hay)).minutosTotal - 480)).toBeLessThanOrEqual(20);
    expect(resumenTareas(tareasDelDia(dia(1, null), 480, enlaces, true)).minutosTotal).toBe(480);
  });
  it('cuenta lo tachado', () => expect(resumenTareas(tareasDelDia(dia(1, 'l1', { hechas: ['leccion', 'claude'] }), 480, enlaces, true))).toMatchObject({ hechas: 2, total: 10, minutosHechos: 150 }));
});

describe('frases', () => {
  it('ignora mayúsculas, puntuación y contracciones', () => expect(similitud("Don't send any passwords, please.", 'do not send any passwords please')).toBe(1));
  it('marca la palabra que falta', () => expect(comparar('I found a bug', 'I found bug').filter((p) => !p.ok)).toEqual([{ palabra: 'a', ok: false }]));
});

describe('cierre', () => {
  const t = tema('a2-qa-01');
  const ps = preguntasCierre([t], '2026-12-09');
  const buenas = Object.fromEntries(ps.map((p): [string, RespuestaUsuario] => {
    if (p.tipo === 'frase') return [p.id, { tipo: 'completar', texto: p.frase.en }];
    const e = p.ejercicio;
    switch (e.tipo) {
      case 'opcion_multiple': return [p.id, { tipo: e.tipo, indice: e.correcta }];
      case 'completar': return [p.id, { tipo: e.tipo, texto: e.respuesta }];
      case 'ordenar': return [p.id, { tipo: e.tipo, orden: e.piezas }];
      case 'emparejar': return [p.id, { tipo: e.tipo, asignacion: Object.fromEntries(e.pares.map((x) => [x.a, x.b])) }];
      case 'verdadero_falso': return [p.id, { tipo: e.tipo, valor: e.correcta }];
    }
  }));
  it('todo bien = 100; vacío = 0 con todas las correcciones', () => {
    expect(corregirCierre(ps, buenas)).toEqual({ nota: 100, fallos: [], lecciones: [] });
    expect(corregirCierre(ps, {})).toMatchObject({ nota: 0, lecciones: ['a2-qa-01'] });
  });
  it('el navegador no recibe la solución', () => {
    const json = JSON.stringify(vistaCierre(ps));
    expect(json).not.toMatch(/"correcta"|"respuesta"|"explicacion"|"en"/);
  });
  it('la semanal pregunta por todos los temas', () => {
    const semana = ['a2-ia-01', 'a2-ia-02', 'a2-qa-01'].map(tema);
    expect(preguntasCierre(semana, 'x')).toHaveLength(9);
    expect(frasesDictado(semana, [], 'x')).toHaveLength(6);
  });
  it('dictado perfecto = 100', () => {
    const fs = frasesDictado([t], [tema('a2-ia-01')], 'x');
    expect(fs).toHaveLength(6);
    expect(notaDictado(fs, Object.fromEntries(fs.map((f) => [f.id, f.en])))).toBe(100);
  });
});

describe('mensaje para Claude', () => {
  it('en A1 pide frases cortas y explicación en español', () => {
    const m = mensajeClaude({ nivel: 'A1', temas: [tema('a1-qa-01')], repaso: [], explicacion: '', escritura: '', erroresAnteriores: '' });
    for (const x of ['my level is A1', '8 words maximum', 'explain it in Spanish']) expect(m).toContain(x);
  });

  it('lleva la situación, la gramática, el repaso y los textos del día', () => {
    const t = tema('a2-qa-01');
    const m = mensajeClaude({ nivel: 'A2', temas: [t], repaso: [tema('a2-ia-01')], explicacion: 'A bug is like a hole in a shoe.', escritura: '', erroresAnteriores: 'I goed → I went' });
    for (const x of [t.situacion!.claude, t.leccion.gramatica, 'My Assistant Is Working Now', 'hole in a shoe', 'I goed', 'NOTA:']) expect(m).toContain(x);
  });
});

it('avance por tema: suma días, guarda la mejor nota y el aprobado', () => {
  expect(avancePorTema([dia(2, 'l1', { notaTest: 85 }), dia(1, 'l1', { notaTest: 60 })]).get('l1')).toEqual({ dias: 2, nota: 85, aprobado: true });
});
