import { tokenize } from './text';

// Common Spanish words that rarely appear in English sentences.
const SPANISH = new Set([
  'que', 'el', 'los', 'las', 'del', 'por', 'favor', 'gracias', 'donde', 'quiero', 'tengo', 'esta',
  'estoy', 'una', 'para', 'con', 'pero', 'muy', 'hola', 'buenos', 'buenas', 'dias', 'senor', 'senora',
  'como', 'cuando', 'porque', 'usted', 'necesito', 'puedo', 'hay', 'leche', 'tambien', 'gusta',
  'quisiera', 'cuanto', 'cuesta', 'vale', 'claro', 'bueno', 'vengo', 'tarjeta', 'aqui', 'ahora',
  'es', 'un', 'de', 'la', 'y', 'lo', 'le', 'se', 'mi', 'tu', 'su', 'yo', 'nosotros', 'pues', 'entonces',
]);

export type Language = 'en' | 'es';

/** A light heuristic: is this reply written in Spanish? */
export function detectLanguage(raw: string): Language {
  if (/[¿¡ñÑ]/.test(raw)) return 'es';
  const tokens = tokenize(raw);
  if (!tokens.length) return 'en';
  const accents = (raw.match(/[áéíóú]/gi) ?? []).length;
  const hits = tokens.filter((t) => SPANISH.has(t)).length + Math.min(accents, 2);
  if (tokens.length <= 2) return hits >= tokens.length ? 'es' : 'en';
  return hits >= 2 && hits / tokens.length >= 0.34 ? 'es' : 'en';
}
