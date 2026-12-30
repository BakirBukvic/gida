import { ocisti } from '../pomocno.js';
import { dodajPotez } from '../crtez.js';
import { teme } from '../sadrzaj/sklepaj.js';

export const RUNDI = 2;
export const VISINA = 800; // jedan dio papira je 1000 x 800
export const PROVIRAK = 70; // koliko prethodnog crteža viri preko pregiba
export const DIJELOVI = ['glava', 'trup', 'noge'];
const cekaj = (tekst) => ({ vrsta: 'cekaj', tekst });

/** Svaki lik ima tri različita crtača. Kum je četvrti igrač, a utroje onaj ko je crtao glavu. */
export const podjela = (u) => u.map((_, i) => ({ glava: u[i], trup: u[(i + 1) % u.length], noge: u[(i + 2) % u.length], kum: u[(i + 3) % u.length] }));

/**
 * Rub koji viri: slika 500 x 35, jedna cifra (boja) po tački. Pravi je crtačev telefon,
 * pa sljedeći igrač nikad ne dobija poteze, nego samo ono što se smije vidjeti.
 */
export const ispravanRub = (r) => typeof r === 'string' && r.length === 500 * 35 && /^\d+$/.test(r);

export const spoji = (dijelovi) => DIJELOVI.flatMap((d, i) => dijelovi[d].map((p) => ({ ...p, o: i * VISINA, v: VISINA, t: p.t.map((n, j) => (j % 2 ? n + i * VISINA : n)) })));

/** Glas nosi po 100 svakom crtaču i 200 kumu. */
export function bodujLika(lik, glasova) {
  const b = {};
  if (glasova) for (const [id, n] of [[lik.glava, 100], [lik.trup, 100], [lik.noge, 100], [lik.kum, 200]]) b[id] = (b[id] ?? 0) + n * glasova;
  return b;
}

function novaRunda(soba) {
  const s = soba.stanje;
  s.runda++;
  // druga runda okreće krug, pa niko ne nastavlja istog čovjeka
  const red = s.runda % 2 ? s.ucesnici : [...s.ucesnici].reverse();
  s.likovi = podjela(red).map((p) => ({ ...p, crtez: { glava: [], trup: [], noge: [] }, rub: {}, ime: null, glasova: 0 }));
  s.gotovi = [];
  s.glasovi = {};
  s.redni = -1;
  soba.naKorak(redDijelova(s)[0], 60);
}
/** Domaćin bira da li se crta od glave ili od nogu. */
const redDijelova = (s) => (s.odozdo ? [...DIJELOVI].reverse() : DIJELOVI);
const crta = (soba) => DIJELOVI.includes(soba.korak);
const moj = (soba, id) => soba.stanje.likovi.find((l) => l[crta(soba) ? soba.korak : 'kum'] === id);
const slika = (l, i) => ({ i, ime: l.ime, potezi: spoji(l.crtez) });

export default {
  pocni(soba) { Object.assign(soba.stanje, { runda: 0, teme: soba.izvuci(teme, RUNDI) }); },
  istekloVrijeme(soba) {
    const s = soba.stanje;
    s.gotovi = [];
    if (crta(soba)) {
      const sljedeci = redDijelova(s)[redDijelova(s).indexOf(soba.korak) + 1];
      return sljedeci ? soba.naKorak(sljedeci, 60) : soba.naKorak('kumovanje', 40);
    }
    switch (soba.korak) {
      case 'uputstvo': return novaRunda(soba);
      case 'kumovanje': s.likovi.forEach((l) => { l.ime ??= 'Bezimeni'; }); // pa pravo na izložbu
      // falls through
      case 'izlozba':
        s.redni++;
        return s.redni < s.likovi.length ? soba.naKorak('izlozba', s.likovi.length > 8 ? 10 : 12) : soba.naKorak('glasanje', s.likovi.length > 8 ? 50 : 35);
      case 'glasanje':
        Object.values(s.glasovi).forEach((i) => { s.likovi[i].glasova++; });
        s.bodovi = {};
        s.likovi.forEach((l) => Object.entries(bodujLika(l, l.glasova)).forEach(([id, n]) => { s.bodovi[id] = (s.bodovi[id] ?? 0) + n; }));
        Object.entries(s.bodovi).forEach(([id, n]) => soba.boduj(id, n));
        return soba.naKorak('rezultat', 20);
      default: return s.runda < RUNDI ? novaRunda(soba) : soba.kraj();
    }
  },
  primi(soba, igrac, p) {
    const s = soba.stanje;
    const id = igrac.id;
    if (crta(soba) && !s.gotovi.includes(id)) {
      const potezi = moj(soba, id).crtez[soba.korak];
      if (p.tip === 'potez') {
        dodajPotez(potezi, p.potez, VISINA);
        return false;
      }
      if (p.tip === 'ponisti') { potezi.pop(); return false; }
      if (p.tip === 'rub') { if (ispravanRub(p.rub)) moj(soba, id).rub[soba.korak] = p.rub; return false; }
      if (p.tip === 'gotovo') { if (soba.trajanje - soba.preostalo() < soba.predajaPoslije) return 'Polako, tek je počelo. Crtaj još malo.'; s.gotovi.push(id); return true; }
    }
    if (p.tip === 'ime' && soba.korak === 'kumovanje' && !moj(soba, id).ime) {
      const t = ocisti(p.tekst, 32);
      if (!t) return 'Upiši ime.';
      moj(soba, id).ime = t;
      return true;
    }
    if (p.tip === 'lik' && soba.korak === 'glasanje' && s.glasovi[id] === undefined) {
      if (!Number.isInteger(p.izbor) || !s.likovi[p.izbor]) return 'Izaberi lika.';
      if (s.likovi[p.izbor].kum === id) return 'Za svoje kumče se ne glasa.';
      s.glasovi[id] = p.izbor;
      return true;
    }
  },
  gotovi(soba) {
    const s = soba.stanje;
    if (soba.korak === 'kumovanje') return s.likovi.filter((l) => l.ime).map((l) => l.kum);
    return soba.korak === 'glasanje' ? Object.keys(s.glasovi) : s.gotovi;
  },
  sviGotovi(soba) {
    if (soba.korak === 'izlozba' || soba.korak === 'rezultat') return false;
    const a = soba.aktivni();
    const g = this.gotovi(soba);
    return a.length > 0 && a.every((p) => g.includes(p.id));
  },
  prikazEkran(soba) {
    const s = soba.stanje;
    const z = { runda: s.runda, rundi: RUNDI, tema: s.teme[s.runda - 1] };
    if (crta(soba)) return { vrsta: 'dio', ...z, dio: soba.korak, koji: redDijelova(s).indexOf(soba.korak) };
    if (soba.korak === 'kumovanje') return { vrsta: 'kumovanje', ...z };
    const ime = (id) => soba.igrac(id).ime;
    if (soba.korak === 'izlozba') { const l = s.likovi[s.redni]; return { vrsta: 'izlozba', ...z, lik: slika(l, s.redni), glava: ime(l.glava), trup: ime(l.trup), noge: ime(l.noge), kum: ime(l.kum) }; }
    if (soba.korak === 'glasanje') return { vrsta: 'galerija', ...z, likovi: s.likovi.map(slika) };
    return { vrsta: 'galerija', ...z, likovi: s.likovi.map((l, i) => ({ ...slika(l, i), glasova: l.glasova })).sort((a, b) => b.glasova - a.glasova) };
  },
  prikazIgrac(soba, igrac) {
    const s = soba.stanje;
    const id = igrac.id;
    if (crta(soba)) {
      if (s.gotovi.includes(id)) return cekaj('Predato. Čekamo ostale.');
      const l = moj(soba, id);
      const prije = redDijelova(s)[redDijelova(s).indexOf(soba.korak) - 1];
      return { vrsta: 'crtajDio', runda: s.runda, dio: soba.korak, odozdo: s.odozdo, predajaPoslije: soba.predajaPoslije, tema: s.teme[s.runda - 1], visina: VISINA, provirak: PROVIRAK, viri: prije ? (l.rub[prije] ?? '') : null, tudji: [], potezi: l.crtez[soba.korak] };
    }
    if (soba.korak === 'kumovanje') return moj(soba, id).ime ? cekaj('Kumče je dobilo ime.') : { vrsta: 'kumuj', runda: s.runda, lik: slika(moj(soba, id), 0) };
    if (soba.korak === 'izlozba') return cekaj('Izložba je na velikom ekranu.');
    if (soba.korak === 'glasanje') return s.glasovi[id] !== undefined ? cekaj('Glas je predat.') : { vrsta: 'birajLika', runda: s.runda, likovi: s.likovi.map(slika).filter((l) => s.likovi[l.i].kum !== id) };
    return { vrsta: 'ishod', bodovi: s.bodovi[id] ?? 0, tekst: `Tvoje kumče: ${moj(soba, id).ime}, glasova: ${moj(soba, id).glasova}` };
  },
};
