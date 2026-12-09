const CONTRACCIONES: [RegExp, string][] = [
  [/\bwon't\b/g, 'will not'], [/\bcan't\b/g, 'can not'], [/\bcannot\b/g, 'can not'],
  [/n't\b/g, ' not'], [/'re\b/g, ' are'], [/'ve\b/g, ' have'], [/'ll\b/g, ' will'], [/\bi'm\b/g, 'i am'],
];

/** Palabras comparables: sin puntuación ni mayúsculas y con las contracciones abiertas («don't» = «do not»). */
export function palabrasDe(s: string): string[] {
  let t = s.normalize('NFC').toLowerCase().replace(/[’‘`]/g, "'");
  for (const [de, a] of CONTRACCIONES) t = t.replace(de, a);
  return t.replace(/[^\p{L}\p{N}' ]+/gu, ' ').split(/\s+/).filter(Boolean);
}

/** Tabla LCS por palabras (subsecuencia común más larga). */
function lcs(a: string[], b: string[]): number[][] {
  const t = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  return t;
}

/** 0-1: palabras correctas y en orden sobre la frase más larga (penaliza lo que falta y lo que sobra). */
export function similitud(modelo: string, respuesta: string): number {
  const a = palabrasDe(modelo);
  const b = palabrasDe(respuesta);
  const max = Math.max(a.length, b.length);
  return max ? lcs(a, b)[0][0] / max : 0;
}

/** Palabras del modelo, marcando las que faltan o están mal en la respuesta. */
export function comparar(modelo: string, respuesta: string): { palabra: string; ok: boolean }[] {
  const a = palabrasDe(modelo);
  const b = palabrasDe(respuesta);
  const t = lcs(a, b);
  const out: { palabra: string; ok: boolean }[] = [];
  let i = 0; let j = 0;
  while (i < a.length) {
    if (j < b.length && a[i] === b[j]) { out.push({ palabra: a[i], ok: true }); i++; j++; }
    else if (j < b.length && t[i][j + 1] >= t[i + 1][j]) j++;
    else { out.push({ palabra: a[i], ok: false }); i++; }
  }
  return out;
}

/** Con 5 o más palabras admite un desliz; en frases cortas tiene que estar completa. */
export const FRASE_CORRECTA = 0.8;

/** Palabras largas de la explicación: candidatas a decirse de forma más simple. */
export const palabrasLargas = (texto: string): string[] => [...new Set(palabrasDe(texto).filter((p) => p.length >= 10))].slice(0, 8);
