/** Mali graditelj elemenata. Tekst uvijek ide kao tekst, nikad kao HTML. */
export function h(oznaka, osobine = {}, ...djeca) {
  const [ime, ...klase] = oznaka.split('.');
  const e = document.createElement(ime || 'div');
  if (klase.length) e.className = klase.join(' ');
  for (const [k, v] of Object.entries(osobine)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'svg') e.innerHTML = v; // samo naši crteži iz likovi.js
    else if (k in e && k !== 'list') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...djeca.flat().filter((d) => d !== null && d !== undefined && d !== false));
  return e;
}
export const cvaraka = (n) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'čvarak' : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? 'čvarka' : 'čvaraka'}`;

export function sat(naOtkucaj = () => {}) {
  let rok = null, stoji = false, ostalo = 0, zadnja = null;
  const sada = () => (stoji ? ostalo : Math.max(0, rok - performance.now()));
  setInterval(() => {
    if (rok === null) return;
    const s = Math.ceil(sada() / 1000);
    document.querySelectorAll('[data-sat]').forEach((e) => { if (e.textContent !== String(s)) e.textContent = s; e.classList.toggle('hitno', s <= 5); });
    if (s !== zadnja) { zadnja = s; if (!stoji) naOtkucaj(s); }
  }, 150);
  return { postavi(ms, pauza) { stoji = pauza; ostalo = ms ?? 0; rok = ms === null ? null : performance.now() + ms; }, preostalo: () => (rok === null ? Infinity : sada()) };
}
