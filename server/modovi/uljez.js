import { ocisti, promijesaj } from '../pomocno.js';
import { rijeci } from '../sadrzaj/uljez.js';

const cekaj = (tekst) => ({ vrsta: 'cekaj', tekst });
export const brojRundi = (n) => Math.min(5, Math.max(3, n));
/** Po 15 sekundi po igraču i još pola minute za svađu: utroje 75 s, u osmoro 150 s. */
export const vrijemePrice = (n) => 30 + 15 * n;

/** Bez kvačica i velikih slova, a ijekavica i ekavica su isto. */
const golo = (x) => x.toLocaleLowerCase('bs').replaceAll('đ', 'dj').normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '').replace(/ije|je/g, 'e');
function razlika(a, b) {
  let red = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const novi = [i];
    for (let j = 1; j <= b.length; j++) novi[j] = Math.min(red[j] + 1, novi[j - 1] + 1, red[j - 1] + (a[i - 1] !== b[j - 1]));
    red = novi;
  }
  return red[b.length];
}
/** Kod riječi od pet i više slova prolazi jedna greška, zbog tipkanja i padeža. */
export const istaRijec = (pokusaj, [rijec, , druge = []]) => [rijec, ...druge].some((x) => { const a = golo(pokusaj), b = golo(x); return a !== '' && razlika(a, b) <= (b.length >= 5 ? 1 : 0); });

/** Tačan glas nosi 200, a bijeg 400. Uljez koji pogodi riječ uzima cijelu rundu. */
export function bodujUljeza({ glasovi, uljez, uhvacen, pogodio }) {
  if (pogodio) return { [uljez]: 600 };
  const b = Object.fromEntries(Object.entries(glasovi).filter(([, za]) => za === uljez).map(([id]) => [id, 200]));
  if (!uhvacen) b[uljez] = 400;
  return b;
}

/** Uljez je uhvaćen samo ako sam ima najviše glasova. */
export function prebroj(glasovi, uljez) {
  const broj = {};
  for (const za of Object.values(glasovi)) broj[za] = (broj[za] ?? 0) + 1;
  const vrh = Math.max(0, ...Object.values(broj));
  const prvi = Object.keys(broj).filter((k) => broj[k] === vrh);
  return { broj, uhvacen: prvi.length === 1 && prvi[0] === uljez };
}

function novaRunda(soba) {
  const s = soba.stanje;
  s.runda++;
  // izbačeni igrači ispadaju iz kruga
  const krug = promijesaj(s.ucesnici.filter((id) => soba.igraci.some((p) => p.id === id)), soba.rnd);
  if (krug.length < 2) return soba.kraj();
  s.krug = krug;
  s.uljez = krug[Math.floor(soba.rnd() * krug.length)];
  s.spremni = [];
  s.glasovi = {};
  s.pokusaj = null;
  soba.naKorak('prica', vrijemePrice(krug.length));
}
const lice = (soba, id) => { const p = soba.igrac(id); return { id, ime: p.ime, izgled: p.izgled }; };

export default {
  pocni(soba) {
    const s = soba.stanje;
    s.runda = 0;
    s.rundi = brojRundi(s.ucesnici.length);
    s.rijeci = soba.izvuci(rijeci, s.rundi);
  },
  istekloVrijeme(soba) {
    const s = soba.stanje;
    if (soba.korak === 'prica') return soba.naKorak('glasanje', 40);
    if (soba.korak === 'glasanje') {
      s.ishod = prebroj(s.glasovi, s.uljez);
      if (soba.igrac(s.uljez).veza) return soba.naKorak('pogadjanje', 30);
    }
    if (soba.korak === 'glasanje' || soba.korak === 'pogadjanje') {
      s.pogodio = s.pokusaj !== null && istaRijec(s.pokusaj, s.rijeci[s.runda - 1]);
      s.bodovi = bodujUljeza({ ...s.ishod, glasovi: s.glasovi, uljez: s.uljez, pogodio: s.pogodio });
      Object.entries(s.bodovi).forEach(([id, n]) => soba.boduj(id, n));
      return soba.naKorak('otkrivanje', 14);
    }
    return s.runda < s.rundi ? novaRunda(soba) : soba.kraj();
  },
  primi(soba, igrac, p) {
    const s = soba.stanje;
    const id = igrac.id;
    if (p.tip === 'spreman' && soba.korak === 'prica' && !s.spremni.includes(id)) { s.spremni.push(id); return true; }
    if (p.tip === 'glas' && soba.korak === 'glasanje' && !s.glasovi[id]) {
      if (!s.krug.includes(p.za)) return 'Izaberi igrača.';
      if (p.za === id) return 'Za sebe se ne glasa.';
      s.glasovi[id] = p.za;
      return true;
    }
    if (p.tip === 'rijec' && soba.korak === 'pogadjanje' && id === s.uljez && s.pokusaj === null) {
      const t = ocisti(p.tekst, 30);
      if (!t) return 'Upiši riječ.';
      s.pokusaj = t;
      return true;
    }
  },
  gotovi(soba) {
    const s = soba.stanje;
    return soba.korak === 'prica' ? s.spremni : soba.korak === 'glasanje' ? Object.keys(s.glasovi) : soba.korak === 'pogadjanje' && s.pokusaj !== null ? [s.uljez] : [];
  },
  sviGotovi(soba) {
    if (soba.korak === 'otkrivanje') return false;
    if (soba.korak === 'pogadjanje') return soba.stanje.pokusaj !== null || !soba.igrac(soba.stanje.uljez).veza;
    const a = soba.aktivni();
    const g = this.gotovi(soba);
    return a.length > 0 && a.every((p) => g.includes(p.id));
  },
  prikazEkran(soba) {
    const s = soba.stanje;
    const z = { runda: s.runda, rundi: s.rundi };
    if (soba.korak === 'prica') return { vrsta: 'prica', ...z, krug: s.krug.map((id) => lice(soba, id)) };
    if (soba.korak === 'glasanje') return { vrsta: 'glasanjeUljez', ...z };
    Object.assign(z, { uhvacen: s.ishod.uhvacen, uljez: lice(soba, s.uljez) });
    if (soba.korak === 'pogadjanje') return { vrsta: 'zadnjaSansa', ...z };
    return { vrsta: 'uljezOtkriven', ...z, rijec: s.rijeci[s.runda - 1][0], pokusaj: s.pokusaj, pogodio: s.pogodio, glasovi: Object.entries(s.ishod.broj).sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ ...lice(soba, id), n })) };
  },
  prikazIgrac(soba, igrac) {
    const s = soba.stanje;
    const id = igrac.id;
    const [rijec, trag] = s.rijeci[s.runda - 1];
    const ja = s.uljez === id;
    if (soba.korak === 'prica') return { vrsta: 'tajna', runda: s.runda, uljez: ja, ...(ja ? { trag } : { rijec }), prvi: s.krug[0] === id, spreman: s.spremni.includes(id) };
    if (soba.korak === 'glasanje') return s.glasovi[id] ? cekaj('Glas je predat.') : { vrsta: 'glas', runda: s.runda, pitanje: 'Ko je uljez?', lica: s.krug.filter((x) => x !== id).map((x) => lice(soba, x)) };
    if (soba.korak === 'pogadjanje') return ja ? { vrsta: 'pogodiRijec', runda: s.runda, trag, uhvacen: s.ishod.uhvacen } : cekaj(`Uljez: ${soba.igrac(s.uljez).ime}. Sad pogađa riječ. Ne pomaži!`);
    if (s.pogodio) return { vrsta: 'ishod', bodovi: s.bodovi[id] ?? 0, tekst: ja ? 'Pogodak! Uzimaš sve bodove runde.' : 'Uljez je pogodio riječ i uzeo sve bodove.' };
    const tekst = ja ? (s.ishod.uhvacen ? 'Provalili su te.' : 'Niko te nije provalio!') : s.glasovi[id] === s.uljez ? 'Tvoj glas je pogodio uljeza.' : `Uljez: ${soba.igrac(s.uljez).ime}`;
    return { vrsta: 'ishod', bodovi: s.bodovi[id] ?? 0, tekst };
  },
};
