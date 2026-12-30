import { ocisti, promijesaj } from '../pomocno.js';
import { pitanja } from '../sadrzaj/selo.js';

/** Do četvoro ljudi svako piše dva pitanja, inače po jedno. Uvijek bar šest rundi. */
export const pitanjaPoIgracu = (n) => (n <= 4 ? 2 : 1);
export const brojRundi = (n) => Math.max(6, n * pitanjaPoIgracu(n));
const cekaj = (tekst) => ({ vrsta: 'cekaj', tekst });

/** glasovi: {glasač: meta}. Vraća id optuženog ili null. Neriješeno se rješava nasumično. */
export function izaberiOptuzenog(glasovi, rnd = Math.random) {
  const broj = {};
  for (const meta of Object.values(glasovi)) broj[meta] = (broj[meta] ?? 0) + 1;
  const vrh = Math.max(0, ...Object.values(broj));
  if (!vrh) return null;
  const izjednaceni = Object.keys(broj).filter((k) => broj[k] === vrh);
  return izjednaceni[Math.floor(rnd() * izjednaceni.length)];
}

/** Neriješeno ide u korist optuženog, ali bez ijednog glasa nema nagrade. */
export function presudi(presude) {
  const v = Object.values(presude);
  const za = v.filter((x) => x === 'slobodan').length;
  return { za, protiv: v.length - za, slobodan: v.length > 0 && za >= v.length - za };
}

function novaRunda(soba) {
  Object.assign(soba.stanje, { runda: soba.stanje.runda + 1, glasovi: {}, optuzeni: null, odbrana: null, presude: {}, ishod: null });
  soba.naKorak('glasanje', 30);
}

const lice = (soba, id) => { const p = soba.igrac(id); return { id, ime: p.ime, izgled: p.izgled }; };

export default {
  pocni(soba) { const n = soba.stanje.ucesnici.length; Object.assign(soba.stanje, { runda: 0, rundi: brojRundi(n), poIgracu: pitanjaPoIgracu(n), napisana: {} }); },
  istekloVrijeme(soba) {
    const s = soba.stanje;
    if (soba.korak === 'uputstvo') return soba.naKorak('pitanja', 45 * s.poIgracu);
    if (soba.korak === 'pitanja') {
      const njihova = Object.values(s.napisana).flat();
      s.pitanja = promijesaj([...njihova, ...soba.izvuci(pitanja, s.rundi - njihova.length)], soba.rnd);
      return novaRunda(soba);
    }
    if (soba.korak === 'glasanje') {
      s.optuzeni = izaberiOptuzenog(s.glasovi, soba.rnd);
      if (s.optuzeni) return soba.naKorak('odbrana', 35);
    } else if (soba.korak === 'odbrana') {
      return soba.naKorak('presuda', 25);
    } else if (soba.korak === 'presuda') {
      s.ishod = presudi(s.presude);
      // Slobodan: 300 optuženom. Kriv: po 100 svima koji su ga prijavili.
      s.bodovi = s.ishod.slobodan ? { [s.optuzeni]: 300 } : Object.fromEntries(Object.keys(s.glasovi).filter((id) => s.glasovi[id] === s.optuzeni).map((id) => [id, 100]));
      Object.entries(s.bodovi).forEach(([id, n]) => soba.boduj(id, n));
      return soba.naKorak('ishod', 12);
    }
    return s.runda < s.rundi ? novaRunda(soba) : soba.kraj();
  },
  primi(soba, igrac, p) {
    const s = soba.stanje;
    const id = igrac.id;
    if (p.tip === 'pitanja' && soba.korak === 'pitanja' && !s.napisana[id]) {
      if (!Array.isArray(p.pitanja)) return;
      s.napisana[id] = p.pitanja.slice(0, s.poIgracu).map((x) => ocisti(x, 100)).filter(Boolean); // prazno je u redu
      return true;
    }
    if (p.tip === 'glas' && soba.korak === 'glasanje' && !s.glasovi[id]) {
      if (!s.ucesnici.includes(p.za)) return 'Izaberi igrača.';
      if (p.za === id) return 'Za sebe se ne glasa.';
      s.glasovi[id] = p.za;
      return true;
    }
    if (p.tip === 'odbrana' && soba.korak === 'odbrana' && s.optuzeni === id && !s.odbrana) {
      const t = ocisti(p.tekst, 120);
      if (!t) return 'Napiši odbranu.';
      s.odbrana = t;
      return true;
    }
    if (p.tip === 'presuda' && soba.korak === 'presuda' && s.optuzeni !== id && !s.presude[id]) {
      if (p.presuda !== 'slobodan' && p.presuda !== 'kriv') return;
      s.presude[id] = p.presuda;
      return true;
    }
  },
  gotovi(soba) {
    const s = soba.stanje;
    if (soba.korak === 'pitanja') return Object.keys(s.napisana);
    if (soba.korak === 'glasanje') return Object.keys(s.glasovi);
    if (soba.korak === 'odbrana') return s.odbrana ? [s.optuzeni] : [];
    if (soba.korak === 'presuda') return Object.keys(s.presude);
    return [];
  },
  sviGotovi(soba) {
    const s = soba.stanje;
    if (soba.korak === 'ishod') return false;
    if (soba.korak === 'odbrana') return !!s.odbrana || !soba.igrac(s.optuzeni).veza;
    const a = soba.aktivni().filter((p) => soba.korak !== 'presuda' || p.id !== s.optuzeni);
    const g = this.gotovi(soba);
    return a.length > 0 && a.every((p) => g.includes(p.id));
  },
  prikazEkran(soba) {
    const s = soba.stanje;
    if (soba.korak === 'pitanja') return { vrsta: 'pisanjePitanja', poIgracu: s.poIgracu };
    const z = { runda: s.runda, rundi: s.rundi, pitanje: s.pitanja[s.runda - 1] };
    if (soba.korak === 'glasanje') return { vrsta: 'pitanje', ...z };
    z.optuzeni = lice(soba, s.optuzeni);
    if (soba.korak === 'odbrana') {
      const broj = {};
      Object.values(s.glasovi).forEach((m) => { broj[m] = (broj[m] ?? 0) + 1; });
      return { vrsta: 'optuzba', ...z, glasovi: Object.entries(broj).sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ ...lice(soba, id), n })) };
    }
    z.odbrana = s.odbrana;
    if (soba.korak === 'presuda') return { vrsta: 'presuda', ...z };
    return { vrsta: 'ishod', ...z, ...s.ishod };
  },
  prikazIgrac(soba, igrac) {
    const s = soba.stanje;
    const id = igrac.id;
    if (soba.korak === 'pitanja') return s.napisana[id] ? cekaj('Predato. Čekamo ostale.') : { vrsta: 'napisiPitanja', koliko: s.poIgracu };
    const pitanje = s.pitanja[s.runda - 1];
    if (soba.korak === 'glasanje') return s.glasovi[id] ? cekaj('Glas je predat. Čekamo ostatak sela.') : { vrsta: 'glas', runda: s.runda, pitanje, lica: s.ucesnici.filter((x) => x !== id && soba.igraci.some((p) => p.id === x)).map((x) => lice(soba, x)) };
    const ja = s.optuzeni === id;
    const ime = soba.igrac(s.optuzeni).ime;
    if (soba.korak === 'odbrana') return ja ? { vrsta: 'odbrana', runda: s.runda, pitanje } : cekaj(`Selo kaže: ${ime}. Slijedi odbrana.`);
    if (soba.korak === 'presuda') {
      if (ja) return cekaj('Selo odlučuje o tebi. Gledaj nevino.');
      return s.presude[id] ? cekaj('Presuda je predata.') : { vrsta: 'presuda', runda: s.runda, pitanje, ime, odbrana: s.odbrana };
    }
    const bodovi = s.bodovi[id] ?? 0;
    const tekst = ja ? (s.ishod.slobodan ? 'Selo ti vjeruje.' : 'Selo ti ne vjeruje.') : s.ishod.slobodan ? `${ime} je na slobodi.` : bodovi ? 'Tvoja prijava se isplatila.' : `${ime} je na stubu srama.`;
    return { vrsta: 'ishod', bodovi, tekst };
  },
};
