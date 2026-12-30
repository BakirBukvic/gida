import { ocisti, promijesaj } from '../pomocno.js';
import { likovi } from '../sadrzaj/kosamja.js';

export const NA_REDU_S = 120;
const cekaj = (tekst) => ({ vrsta: 'cekaj', tekst });

/** Nasumičan krug: svako smišlja lika nekom drugom i svako dobija tačno jednog. */
export function dodijeli(ucesnici, rnd) {
  const k = promijesaj(ucesnici, rnd);
  return Object.fromEntries(k.map((autor, i) => [autor, k[(i + 1) % k.length]]));
}
/** 200 za pogodak i još 1 bod za svaku preostalu sekundu. */
export const bodoviZaPogodak = (ms) => 200 + Math.max(0, Math.round(ms / 1000));

const uSobi = (soba, id) => soba.igraci.some((p) => p.id === id);
/** Red se vrti dok ima neko ko nije pogodio. Ko ne pogodi, ide na začelje. */
function sljedeci(soba) {
  const s = soba.stanje;
  if (s.naRedu && !s.pogodili.includes(s.naRedu)) s.red.push(s.naRedu);
  s.red = s.red.filter((id) => uSobi(soba, id));
  s.naRedu = s.red.shift() ?? null;
  if (!s.naRedu) return soba.kraj();
  s.redni++;
  s.pogodak = false;
  s.dalje = false;
  s.bodovi = {};
  soba.naKorak('pitanja', NA_REDU_S);
}
const naRedu = (s) => s.naRedu;
const autor = (s) => Object.keys(s.meta).find((a) => s.meta[a] === naRedu(s));
/** Pogodak potvrđuje autor lika, a ako nije na vezi, bilo ko drugi. */
const smijePotvrditi = (soba, id) => { const s = soba.stanje; return id !== naRedu(s) && (id === autor(s) || !soba.igrac(autor(s)).veza); };

export default {
  pocni(soba) {
    const s = soba.stanje;
    Object.assign(s, { meta: dodijeli(s.ucesnici, soba.rnd), napisano: {}, red: promijesaj(s.ucesnici, soba.rnd), naRedu: null, pogodili: [], redni: -1 });
  },
  beskrajna: true, // domaćin je može završiti kad hoće, a bodovi ostaju
  /** Na kraju svako sazna svog lika, i ko nije pogodio. */
  naKraju(soba, id) { return soba.stanje.likovi?.[id]; },
  istekloVrijeme(soba) {
    const s = soba.stanje;
    if (soba.korak === 'uputstvo') return soba.naKorak('smisljanje', 60);
    if (soba.korak === 'smisljanje') {
      const fale = s.ucesnici.filter((id) => !s.napisano[id]);
      soba.izvuci(likovi, fale.length).forEach((ime, i) => { s.napisano[fale[i]] = ime; });
      s.likovi = Object.fromEntries(Object.entries(s.meta).map(([a, m]) => [m, s.napisano[a]]));
      return sljedeci(soba);
    }
    if (soba.korak === 'pitanja') {
      if (s.pogodak) {
        s.pogodili.push(naRedu(s));
        s.bodovi = { [naRedu(s)]: bodoviZaPogodak(s.ostaloMs), [autor(s)]: 100 };
        Object.entries(s.bodovi).forEach(([id, n]) => soba.boduj(id, n));
      }
      return soba.naKorak('otkrivanje', s.pogodak ? 8 : 4);
    }
    return sljedeci(soba);
  },
  primi(soba, igrac, p) {
    const s = soba.stanje;
    const id = igrac.id;
    if (p.tip === 'lik' && soba.korak === 'smisljanje' && !s.napisano[id]) {
      const t = ocisti(p.tekst, 40);
      if (!t) return 'Upiši ime lika ili osobe.';
      s.napisano[id] = t;
      return true;
    }
    if (soba.korak !== 'pitanja' || s.dalje || s.pogodak || p.redni !== s.redni) return;
    if (p.tip === 'dalje' && id === naRedu(s)) { s.dalje = true; return true; }
    if (p.tip === 'pogodak' && smijePotvrditi(soba, id)) { s.ostaloMs = soba.preostalo(); s.pogodak = true; return true; }
  },
  gotovi(soba) { return soba.korak === 'smisljanje' ? Object.keys(soba.stanje.napisano) : []; },
  sviGotovi(soba) {
    const s = soba.stanje;
    // Telefoni se u ovoj igri često zaključaju, pa prekid veze ne oduzima red.
    if (soba.korak === 'pitanja') return s.dalje || s.pogodak || !uSobi(soba, naRedu(s));
    if (soba.korak !== 'smisljanje') return false;
    const a = soba.aktivni();
    return a.length > 0 && a.every((p) => s.napisano[p.id]);
  },
  prikazEkran(soba) {
    const s = soba.stanje;
    if (soba.korak === 'smisljanje') return { vrsta: 'smisljanje' };
    const p = soba.igrac(naRedu(s));
    const z = { red: s.redni, pogodilo: s.pogodili.length, ukupno: s.ucesnici.filter((id) => uSobi(soba, id) || s.pogodili.includes(id)).length, ime: p.ime, izgled: p.izgled, autor: soba.igrac(autor(s)).ime };
    if (soba.korak === 'pitanja') return { vrsta: 'celo', ...z };
    return { vrsta: 'celoOtkriveno', ...z, pogodak: s.pogodak, ...(s.pogodak && { lik: s.likovi[p.id] }) }; // ko nije pogodio, igra dalje
  },
  prikazIgrac(soba, igrac) {
    const s = soba.stanje;
    const id = igrac.id;
    if (soba.korak === 'smisljanje') return s.napisano[id] ? cekaj(`Zapisano je. ${soba.igrac(s.meta[id]).ime} nema pojma.`) : { vrsta: 'smisli', za: soba.igrac(s.meta[id]).ime };
    const p = soba.igrac(naRedu(s));
    if (soba.korak === 'pitanja') return id === p.id ? { vrsta: 'pitaj', redni: s.redni, autor: soba.igrac(autor(s)).ime } : { vrsta: 'znam', redni: s.redni, ime: p.ime, lik: s.likovi[p.id], autor: soba.igrac(autor(s)).ime, mojLik: autor(s) === id, potvrda: smijePotvrditi(soba, id) };
    if (!s.pogodak) return cekaj(id === p.id ? 'Još ne znaš ko si. Vraćaš se na red.' : `${p.ime} još ne zna. Igra ide dalje.`);
    if (id === p.id || s.bodovi[id]) return { vrsta: 'ishod', bodovi: s.bodovi[id] ?? 0, tekst: id === p.id ? `Tvoj lik: ${s.likovi[id]}` : 'Tvoj lik je pogođen.' };
    return cekaj(`${p.ime}: ${s.likovi[p.id]}`);
  },
};
