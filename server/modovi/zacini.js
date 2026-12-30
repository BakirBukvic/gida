import { ocisti, promijesaj, imaKljuc } from '../pomocno.js';
import { situacije, rezervneRijeci } from '../sadrzaj/zacini.js';

export const RUNDI = 3;
export const CVARAKA = 3;
const cekaj = (tekst) => ({ vrsta: 'cekaj', tekst });

/** Svakom igraču riječ koju nije sam ubacio, kad god je to moguće. */
export function podijeliRijeci(lonac, ucesnici) {
  const dodjela = {};
  for (const id of ucesnici) {
    let i = lonac.findIndex((r) => r.autor !== id);
    if (i < 0) i = 0;
    dodjela[id] = lonac.splice(i, 1)[0].rijec;
  }
  return dodjela;
}

/** odgovori: [{autor, cvarci}] -> bodovi po autoru */
export function bodujRundu(odgovori, faktor) {
  const vrh = Math.max(0, ...odgovori.map((o) => o.cvarci));
  return odgovori.map((o) => ({ ...o, najbolji: vrh > 0 && o.cvarci === vrh, bodovi: faktor * (o.cvarci * 100 + (vrh > 0 && o.cvarci === vrh ? 200 : 0)) }));
}

const tudji = (s, id) => s.odgovori.map((o, i) => ({ i, tekst: o.tekst, autor: o.autor })).filter((o) => o.autor !== id);

function novaRunda(soba) {
  const s = soba.stanje;
  s.runda++;
  s.rijeci = podijeliRijeci(s.lonac, s.ucesnici);
  s.tekstovi = {};
  s.glasovi = {};
  s.odgovori = [];
  soba.naKorak('pisanje', 80);
}

function zavrsiPisanje(soba) {
  const s = soba.stanje;
  s.odgovori = promijesaj(Object.entries(s.tekstovi).map(([autor, tekst]) => ({ autor, tekst, rijec: s.rijeci[autor], cvarci: 0 })), soba.rnd);
  if (s.odgovori.length < 2) rezultat(soba);
  else soba.naKorak('glasanje', 50 + 5 * Math.max(0, s.odgovori.length - 8));
}

function rezultat(soba) {
  const s = soba.stanje;
  for (const raspodjela of Object.values(s.glasovi)) for (const [i, n] of Object.entries(raspodjela)) s.odgovori[i].cvarci += n;
  s.odgovori = bodujRundu(s.odgovori, s.runda === RUNDI ? 2 : 1).sort((a, b) => b.cvarci - a.cvarci);
  s.odgovori.forEach((o) => soba.boduj(o.autor, o.bodovi));
  soba.naKorak('rezultat', 16);
}

export default {
  pocni(soba) {
    Object.assign(soba.stanje, { runda: 0, ubaceno: {}, situacije: soba.izvuci(situacije, RUNDI) });
  },
  istekloVrijeme(soba) {
    const s = soba.stanje;
    if (soba.korak === 'uputstvo') return soba.naKorak('lonac', 60);
    if (soba.korak === 'lonac') {
      const njihove = Object.entries(s.ubaceno).flatMap(([autor, r]) => r.map((rijec) => ({ autor, rijec })));
      const fali = Math.max(0, s.ucesnici.length * RUNDI - njihove.length);
      const nase = promijesaj(rezervneRijeci, soba.rnd).slice(0, fali).map((rijec) => ({ autor: null, rijec }));
      s.lonac = promijesaj([...njihove, ...nase], soba.rnd);
      return novaRunda(soba);
    }
    if (soba.korak === 'pisanje') return zavrsiPisanje(soba);
    if (soba.korak === 'glasanje') return rezultat(soba);
    return s.runda < RUNDI ? novaRunda(soba) : soba.kraj();
  },
  primi(soba, igrac, p) {
    const s = soba.stanje;
    if (p.tip === 'rijeci' && soba.korak === 'lonac' && !s.ubaceno[igrac.id]) {
      const r = Array.isArray(p.rijeci) ? p.rijeci.slice(0, 2).map((x) => ocisti(x, 18)) : [];
      if (r.length !== 2 || r.some((x) => !x)) return 'Upiši obje riječi.';
      if (r[0].toLocaleLowerCase('bs') === r[1].toLocaleLowerCase('bs')) return 'Upiši dvije različite riječi.';
      s.ubaceno[igrac.id] = r;
      return true;
    }
    if (p.tip === 'odgovor' && soba.korak === 'pisanje' && !s.tekstovi[igrac.id]) {
      const t = ocisti(p.tekst, 110);
      if (!t) return 'Napiši odgovor.';
      s.tekstovi[igrac.id] = t;
      return true;
    }
    if (p.tip === 'cvarci' && soba.korak === 'glasanje' && !s.glasovi[igrac.id]) {
      const dozvoljeni = tudji(s, igrac.id).map((o) => String(o.i));
      const r = p.raspodjela;
      if (!r || typeof r !== 'object' || Array.isArray(r)) return 'Podijeli čvarke.';
      const cisto = {};
      let zbir = 0;
      for (const k of Object.keys(r)) {
        if (!dozvoljeni.includes(k) || !Number.isInteger(r[k]) || r[k] < 0) return 'Čvarci idu samo na tuđe odgovore.';
        cisto[k] = r[k];
        zbir += r[k];
      }
      if (zbir !== CVARAKA) return `Podijeli tačno ${CVARAKA} čvarka.`;
      s.glasovi[igrac.id] = cisto;
      return true;
    }
  },
  gotovi(soba) {
    const s = soba.stanje;
    return Object.keys({ lonac: s.ubaceno, pisanje: s.tekstovi, glasanje: s.glasovi }[soba.korak] ?? {});
  },
  sviGotovi(soba) {
    if (soba.korak === 'rezultat') return false;
    const a = soba.aktivni();
    const g = this.gotovi(soba);
    return a.length > 0 && a.every((p) => g.includes(p.id));
  },
  prikazEkran(soba) {
    const s = soba.stanje;
    if (soba.korak === 'lonac') return { vrsta: 'lonac' };
    const z = { runda: s.runda, rundi: RUNDI, situacija: s.situacije[s.runda - 1] };
    if (soba.korak === 'pisanje') return { vrsta: 'pisanje', ...z };
    if (soba.korak === 'glasanje') return { vrsta: 'odgovori', ...z, odgovori: s.odgovori.map((o) => ({ tekst: o.tekst, rijec: o.rijec })) };
    return { vrsta: 'rezultat', ...z, odgovori: s.odgovori.map((o) => ({ tekst: o.tekst, rijec: o.rijec, cvarci: o.cvarci, bodovi: o.bodovi, najbolji: o.najbolji, ime: soba.igrac(o.autor).ime, izgled: soba.igrac(o.autor).izgled })) };
  },
  prikazIgrac(soba, igrac) {
    const s = soba.stanje;
    const id = igrac.id;
    if (soba.korak === 'lonac') return s.ubaceno[id] ? cekaj('Riječi su u loncu. Čekamo ostale.') : { vrsta: 'rijeci' };
    if (soba.korak === 'pisanje') return s.tekstovi[id] ? cekaj('Odgovor je poslan. Čekamo ostale.') : { vrsta: 'odgovor', runda: s.runda, situacija: s.situacije[s.runda - 1], rijec: s.rijeci[id] };
    if (soba.korak === 'glasanje') return s.glasovi[id] ? cekaj('Čvarci su podijeljeni.') : { vrsta: 'cvarci', runda: s.runda, ukupno: CVARAKA, odgovori: tudji(s, id).map(({ i, tekst }) => ({ i, tekst })) };
    const moj = s.odgovori.find((o) => o.autor === id);
    return { vrsta: 'ishod', bodovi: moj?.bodovi ?? 0, tekst: moj ? `Čvaraka: ${moj.cvarci}${moj.najbolji ? '. Najbolji odgovor runde!' : ''}` : 'Ove runde nema tvog odgovora.' };
  },
};
