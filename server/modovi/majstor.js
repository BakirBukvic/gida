import { promijesaj } from "../pomocno.js";
import { dodajPotez } from "../crtez.js";
import { zadaci } from "../sadrzaj/majstor.js";

const cekaj = (tekst) => ({ vrsta: "cekaj", tekst });

/** Krug: svako je jednom majstor i jednom šegrt, nikad sam sebi. */
export const parovi = (ucesnici) =>
  ucesnici.map((majstor, i) => ({
    majstor,
    segrt: ucesnici[(i + 1) % ucesnici.length],
  }));

export function bodujCrtez({ majstor, segrt, tacan, odgovori }) {
  const bodovi = {};
  const dodaj = (id, n) => {
    bodovi[id] = (bodovi[id] ?? 0) + n;
  };
  for (const [id, izbor] of Object.entries(odgovori)) {
    if (izbor !== tacan) continue;
    dodaj(id, 200);
    dodaj(majstor, 100);
    if (id !== segrt) dodaj(segrt, 100);
  }
  return bodovi;
}

const mojCrtez = (soba, id) =>
  soba.stanje.crtezi.find(
    (c) => (soba.korak === "majstor" ? c.majstor : c.segrt) === id,
  );
const svi = (c) => [...c.potezi.majstor, ...c.potezi.segrt];

function pokazi(soba) {
  const s = soba.stanje;
  do s.redni++;
  while (s.redni < s.crtezi.length && !svi(s.crtezi[s.redni]).length); // prazne preskoči
  if (s.redni >= s.crtezi.length) return soba.kraj();
  soba.naKorak("pogadjanje", 30);
}

export default {
  pocni(soba) {
    const s = soba.stanje;
    const red = promijesaj(s.ucesnici, soba.rnd);
    const grupe = soba.izvuci(zadaci, red.length);
    s.redni = -1;
    s.gotovi = [];
    s.crtezi = parovi(red).map((par, i) => ({
      ...par,
      ponude: promijesaj(grupe[i], soba.rnd),
      tacan: Math.floor(soba.rnd() * 4),
      potezi: { majstor: [], segrt: [] },
      odgovori: {},
    }));
  },
  istekloVrijeme(soba) {
    const s = soba.stanje;
    s.gotovi = [];
    if (soba.korak === "uputstvo") return soba.naKorak("majstor", 45);
    if (soba.korak === "majstor") return soba.naKorak("segrt", 35);
    if (soba.korak === "pogadjanje") {
      const c = s.crtezi[s.redni];
      c.bodovi = bodujCrtez(c);
      Object.entries(c.bodovi).forEach(([id, n]) => soba.boduj(id, n));
      return soba.naKorak("otkrivanje", 10);
    }
    return pokazi(soba);
  },
  primi(soba, igrac, p) {
    const s = soba.stanje;
    const id = igrac.id;
    const crta = soba.korak === "majstor" || soba.korak === "segrt";
    if (crta && !s.gotovi.includes(id)) {
      const potezi = mojCrtez(soba, id).potezi[soba.korak];
      if (p.tip === "potez") {
        dodajPotez(potezi, p.potez);
        return false;
      }
      if (p.tip === "ponisti") {
        potezi.pop();
        return false;
      }
      if (p.tip === "gotovo") {
        s.gotovi.push(id);
        return true;
      }
    }
    if (p.tip === "pogodi" && soba.korak === "pogadjanje") {
      const c = s.crtezi[s.redni];
      if (id === c.majstor || c.odgovori[id] !== undefined) return;
      if (!Number.isInteger(p.izbor) || p.izbor < 0 || p.izbor > 3)
        return "Izaberi jedan odgovor.";
      c.odgovori[id] = p.izbor;
      return true;
    }
  },
  gotovi(soba) {
    const s = soba.stanje;
    return soba.korak === "pogadjanje"
      ? Object.keys(s.crtezi[s.redni].odgovori)
      : s.gotovi;
  },
  sviGotovi(soba) {
    const s = soba.stanje;
    if (soba.korak === "otkrivanje") return false;
    const a = soba
      .aktivni()
      .filter(
        (p) =>
          soba.korak !== "pogadjanje" || p.id !== s.crtezi[s.redni].majstor,
      );
    const g = this.gotovi(soba);
    return a.length > 0 && a.every((p) => g.includes(p.id));
  },
  prikazEkran(soba) {
    const s = soba.stanje;
    if (soba.korak === "majstor" || soba.korak === "segrt")
      return { vrsta: "crtanje", ko: soba.korak };
    const c = s.crtezi[s.redni];
    const z = {
      redni: s.redni + 1,
      ukupno: s.crtezi.length,
      potezi: svi(c),
      majstor: soba.igrac(c.majstor).ime,
      segrt: soba.igrac(c.segrt).ime,
      ponude: c.ponude,
    };
    if (soba.korak === "pogadjanje") return { vrsta: "pogadjanje", ...z };
    return {
      vrsta: "otkrivanje",
      ...z,
      tacan: c.tacan,
      birali: c.ponude.map((_, i) =>
        Object.keys(c.odgovori)
          .filter((id) => c.odgovori[id] === i)
          .map((id) => soba.igrac(id).ime),
      ),
    };
  },
  prikazIgrac(soba, igrac) {
    const s = soba.stanje;
    const id = igrac.id;
    if (soba.korak === "majstor" || soba.korak === "segrt") {
      if (s.gotovi.includes(id))
        return cekaj("Crtež je predat. Čekamo ostale.");
      const c = mojCrtez(soba, id);
      const v = {
        vrsta: "crtaj",
        ko: soba.korak,
        tudji: soba.korak === "segrt" ? c.potezi.majstor : [],
        potezi: c.potezi[soba.korak],
      };
      if (soba.korak === "majstor") v.zadatak = c.ponude[c.tacan];
      else v.majstor = soba.igrac(c.majstor).ime;
      return v;
    }
    const c = s.crtezi[s.redni];
    if (soba.korak === "pogadjanje") {
      if (c.majstor === id)
        return cekaj("Ovo je tvoj posao. Ćuti i gledaj kako pogađaju.");
      return c.odgovori[id] !== undefined
        ? cekaj("Odgovor je poslan.")
        : {
            vrsta: "pogodi",
            redni: s.redni,
            ponude: c.ponude,
            segrt: c.segrt === id,
          };
    }
    const tekst =
      id === c.majstor
        ? "Bodovi za tvoj majstorluk."
        : c.odgovori[id] === c.tacan
          ? "Tačno!"
          : `Bilo je: ${c.ponude[c.tacan]}`;
    return { vrsta: "ishod", bodovi: c.bodovi[id] ?? 0, tekst };
  },
};
