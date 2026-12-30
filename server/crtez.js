// Pravila za poteze, ista za sve igre sa crtanjem.
export const BOJA = 10;
export const NAJVISE_POTEZA = 300;
export const NAJVISE_KANTI = 30; // punjenje je najskuplje za iscrtavanje
const NAJVISE_BROJEVA = 2000; // x,y po potezu
const DUZINA = { kanta: 2, kocka: 4, krug: 4, trougao: 4 };

/** Provjeren potez ili null. Bez "a" je slobodna linija. */
export function ocistiPotez(p, visina = 1000) {
  if (!p || typeof p !== 'object') return null;
  const { a, b, d, t } = p;
  if (a !== undefined && !(typeof a === 'string' && Object.hasOwn(DUZINA, a))) return null;
  if (!Number.isInteger(b) || b < 0 || b >= BOJA || !Number.isInteger(d) || d < 4 || d > 90) return null;
  if (!Array.isArray(t) || t.length < 2 || t.length % 2 || t.length > NAJVISE_BROJEVA || (a && t.length !== DUZINA[a])) return null;
  if (!t.every((n, i) => Number.isInteger(n) && n >= 0 && n <= (i % 2 ? visina : 1000))) return null;
  return a ? { a, b, d, t } : { b, d, t };
}

export function dodajPotez(potezi, sirov, visina) {
  const p = ocistiPotez(sirov, visina);
  if (!p || potezi.length >= NAJVISE_POTEZA) return;
  if (p.a === 'kanta' && potezi.filter((x) => x.a === 'kanta').length >= NAJVISE_KANTI) return;
  potezi.push(p);
}
