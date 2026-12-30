import { h } from './dom.js';

export const BOJE_OLOVKE = [['#2a1330', 'Tinta'], ['#d7263d', 'Crvena'], ['#2447b0', 'Plava'], ['#2f9e5b', 'Zelena'], ['#ffb300', 'Žuta'], ['#ffffff', 'Bijela'], ['#f2c09a', 'Boja kože'], ['#7a4a24', 'Smeđa'], ['#7b3fb5', 'Ljubičasta'], ['#6cc7e8', 'Nebeska']];
export const GUMICA = 5;
export const NAJVISE_POTEZA = 300, NAJVISE_KANTI = 30; // isto kao na serveru
export const RUB = [500, 35];
const RGB = BOJE_OLOVKE.map(([b]) => [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16)));

/** Uvijek 1000 tačaka u širinu, da kanta na svakom ekranu popuni isto. */
export function pripremi(platno, visina = 1000) {
  platno.width = 1000;
  platno.height = visina;
  const c = platno.getContext('2d', { willReadFrequently: true });
  c.lineCap = c.lineJoin = 'round';
  c.fillStyle = '#fff';
  c.fillRect(0, 0, 1000, visina);
  return c;
}

function kanta(c, p) {
  const S = 1000, od = p.o ?? 0, V = p.v ?? c.canvas.height;
  const slika = c.getImageData(0, od, S, V), px = slika.data;
  const x0 = Math.min(S - 1, p.t[0]), y0 = Math.min(V - 1, p.t[1] - od);
  const k = (y0 * S + x0) * 4, [r, g, b] = [px[k], px[k + 1], px[k + 2]];
  const isto = (i) => Math.abs(px[i * 4] - r) <= 60 && Math.abs(px[i * 4 + 1] - g) <= 60 && Math.abs(px[i * 4 + 2] - b) <= 60;
  const puno = new Uint8Array(S * V), red = [y0 * S + x0];
  while (red.length) {
    let i = red.pop();
    if (puno[i] || !isto(i)) continue;
    const pocetak = i - (i % S), kraj = pocetak + S;
    while (i > pocetak && !puno[i - 1] && isto(i - 1)) i--;
    let gore = false, dolje = false;
    for (; i < kraj && !puno[i] && isto(i); i++) {
      puno[i] = 1;
      const g1 = i >= S && !puno[i - S] && isto(i - S), d1 = i + S < S * V && !puno[i + S] && isto(i + S);
      if (g1 && !gore) red.push(i - S);
      if (d1 && !dolje) red.push(i + S);
      gore = g1; dolje = d1;
    }
  }
  const [nr, ng, nb] = RGB[p.b];
  for (let i = 0; i < puno.length; i++) {
    const x = i % S; // jedna tačka preko ruba, da ne ostane bijeli obrub uz liniju
    if (puno[i] || (x && puno[i - 1]) || (x < S - 1 && puno[i + 1]) || puno[i - S] || puno[i + S]) { px[i * 4] = nr; px[i * 4 + 1] = ng; px[i * 4 + 2] = nb; }
  }
  c.putImageData(slika, 0, od);
}

export function potez(c, p, doTacke = Infinity) {
  if (p.a === 'kanta') return kanta(c, p);
  c.save();
  if (p.o !== undefined) { c.beginPath(); c.rect(0, p.o, 1000, p.v); c.clip(); } // svaki dio ostaje na svom papiru
  c.strokeStyle = BOJE_OLOVKE[p.b][0];
  c.lineWidth = p.d;
  c.beginPath();
  const [x, y, x2, y2] = p.t;
  if (p.a === 'kocka') c.rect(Math.min(x, x2), Math.min(y, y2), Math.abs(x2 - x), Math.abs(y2 - y));
  else if (p.a === 'krug') c.ellipse((x + x2) / 2, (y + y2) / 2, Math.abs(x2 - x) / 2, Math.abs(y2 - y) / 2, 0, 0, Math.PI * 2);
  else if (p.a === 'trougao') { c.moveTo((x + x2) / 2, y); c.lineTo(x2, y2); c.lineTo(x, y2); c.closePath(); } else {
    c.moveTo(x, y);
    if (p.t.length === 2) c.lineTo(x + 0.1, y);
    for (let i = 2; i < p.t.length && i / 2 < doTacke; i += 2) c.lineTo(p.t[i], p.t[i + 1]);
  }
  c.stroke();
  c.restore();
}

const tezina = (p) => (p.a ? 12 : p.t.length / 2);
/** Crtež se na TV-u iscrta potez po potez. */
export function odigraj(platno, potezi, trajanje = 2800, visina = 1000) {
  const c = pripremi(platno, visina);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden || !trajanje) return potezi.forEach((p) => potez(c, p));
  const ukupno = potezi.reduce((n, p) => n + tezina(p), 0);
  const start = performance.now();
  let gotovih = 0, prije = 0;
  const kadar = (t) => {
    if (!platno.isConnected) return;
    const cilj = Math.min(1, (t - start) / trajanje) * ukupno;
    while (gotovih < potezi.length && prije + tezina(potezi[gotovih]) <= cilj) { potez(c, potezi[gotovih]); prije += tezina(potezi[gotovih++]); }
    if (gotovih < potezi.length) { if (!potezi[gotovih].a) potez(c, potezi[gotovih], cilj - prije); requestAnimationFrame(kadar); }
  };
  requestAnimationFrame(kadar);
}

export const VISINA_LIKA = 2400;
let pomocno;
/** Cijeli lik iz „Sklepaj ga“. Mirne sličice se smanje, da telefon ne drži osam velikih platna. */
export function figura(l, trajanje = 0) {
  const platno = h('canvas.figura', { 'aria-label': l.ime ? `Crtež: ${l.ime}` : 'Crtež', width: 400, height: 960 });
  requestAnimationFrame(() => {
    if (trajanje) return odigraj(platno, l.potezi, trajanje, VISINA_LIKA);
    pomocno ??= document.createElement('canvas');
    odigraj(pomocno, l.potezi, 0, VISINA_LIKA);
    const c = platno.getContext('2d');
    c.imageSmoothingQuality = 'high';
    c.drawImage(pomocno, 0, 0, 400, 960);
  });
  return platno;
}

/** Dno (ili vrh) papira kao niz cifara; vidi server/modovi/sklepaj.js. */
export function uzmiRub(platno, visina, provirak, vrh = false) {
  const m = document.createElement('canvas');
  [m.width, m.height] = RUB;
  const c = m.getContext('2d', { willReadFrequently: true });
  c.imageSmoothingEnabled = false;
  c.drawImage(platno, 0, vrh ? 0 : visina - provirak, 1000, provirak, 0, 0, ...RUB);
  const px = c.getImageData(0, 0, ...RUB).data;
  let r = '';
  for (let i = 0; i < px.length; i += 4) {
    let naj = 0, min = Infinity;
    RGB.forEach(([a, b, d], j) => { const u = (a - px[i]) ** 2 + (b - px[i + 1]) ** 2 + (d - px[i + 2]) ** 2; if (u < min) { min = u; naj = j; } });
    r += naj;
  }
  return r;
}
export function pokaziRub(platno, rub) {
  [platno.width, platno.height] = RUB;
  const c = platno.getContext('2d'), slika = c.createImageData(...RUB);
  for (let i = 0; i < RUB[0] * RUB[1]; i++) slika.data.set([...RGB[rub ? +rub[i] : GUMICA], 255], i * 4);
  c.putImageData(slika, 0, 0);
}
