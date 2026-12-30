export function promijesaj(niz, rnd = Math.random) {
  const a = [...niz];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Očisti tekst igrača. Vraća '' ako nema ničega upotrebljivog. */
export function ocisti(tekst, najvise) {
  if (typeof tekst !== 'string') return '';
  const cist = tekst.normalize('NFC').replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim();
  return [...cist].slice(0, najvise).join('').trim();
}

export const imaKljuc = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
