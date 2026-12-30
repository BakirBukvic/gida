// Svi crteži su naši, rađeni za Gidu.
const T = '#2a1330', B = '#fffdf7';
export const BOJE = ['#ffc531', '#ff9db0', '#7fd1e0', '#a8d86e', '#ff8a4c', '#c9a7f5', '#f4e3c1', '#5fd0a5', '#8fb4ff', '#ffb0e6', '#d3dc4a', '#ffbe98', '#b9c6cf', '#ff7f7f', '#b5ecd9'];
const oci = (x, y, r = 11) => `<circle cx="${x - r}" cy="${y}" r="3.6" fill="${T}"/><circle cx="${x + r}" cy="${y}" r="3.6" fill="${T}"/><path d="M${x - 6} ${y + 8}q6 6 12 0" fill="none" stroke="${T}" stroke-width="3" stroke-linecap="round"/>`;
const LIKOVI = [
  ['Džezva', `<path d="M66 42 94 26" stroke="${T}" stroke-width="7" stroke-linecap="round"/><path d="M32 34h36l-5 13q11 10 9 24-2 13-22 13T28 71q-2-14 9-24z" fill="#b8602a" stroke="${T}" stroke-width="4" stroke-linejoin="round"/>${oci(50, 62)}`],
  ['Paprika', `<path d="M50 27q-2-12 9-15" fill="none" stroke="#1b6b43" stroke-width="7" stroke-linecap="round"/><path d="M29 33q21-14 42 0 10 12 1 32-9 22-22 24-13-2-22-24-9-20 1-32z" fill="#d7263d" stroke="${T}" stroke-width="4"/>${oci(50, 50)}`],
  ['Papuča', `<path d="M14 66q2-34 34-34 14 0 18 16 22 4 22 18 0 12-16 12H26q-12 0-12-12z" fill="#7a4fc0" stroke="${T}" stroke-width="4"/><path d="M16 74h70" stroke="${B}" stroke-width="4"/>${oci(42, 52)}`],
  ['Šljiva', `<path d="M52 24q4-12 18-12-2 14-18 12z" fill="#4c9a4a" stroke="${T}" stroke-width="3"/><path d="M50 24q30 0 30 32T50 88 20 56t30-32z" fill="#4a3fa8" stroke="${T}" stroke-width="4"/><g>${oci(50, 54).replaceAll(T, B)}</g>`],
  ['Bojler', `<path d="M38 82v10M62 82v10" stroke="${T}" stroke-width="6"/><rect x="26" y="12" width="48" height="70" rx="17" fill="${B}" stroke="${T}" stroke-width="4"/><circle cx="50" cy="68" r="5" fill="#d7263d"/>${oci(50, 40)}`],
  ['Luk', `<path d="M50 30Q42 16 46 8M50 30q2-14 10-20" fill="none" stroke="#4c9a4a" stroke-width="6" stroke-linecap="round"/><path d="M50 26q34 20 30 42-4 20-30 20T20 68q-4-22 30-42z" fill="#e39a3b" stroke="${T}" stroke-width="4"/>${oci(50, 60)}<path d="M37 65q-5 8 0 11 5-3 0-11z" fill="#2447b0"/>`],
  ['Tegla', `<rect x="28" y="12" width="44" height="15" rx="4" fill="#d7263d" stroke="${T}" stroke-width="4"/><path d="M30 27h40q8 6 8 16v32q0 12-12 12H34q-12 0-12-12V43q0-10 8-16z" fill="#f07b3f" stroke="${T}" stroke-width="4"/><rect x="29" y="42" width="42" height="29" fill="${B}"/>${oci(50, 53)}`],
  ['Kišobran', `<path d="M50 50v30q0 9 9 9t9-9" fill="none" stroke="${T}" stroke-width="5" stroke-linecap="round"/><path d="M10 54q4-40 40-40t40 40q-10-9-20 0-10-9-20 0-10-9-20 0-10-9-20 0z" fill="#138a9c" stroke="${T}" stroke-width="4" stroke-linejoin="round"/>${oci(50, 33)}`],
  ['Lubenica', `<path d="M8 38h84q-4 44-42 44T8 38z" fill="#1b6b43" stroke="${T}" stroke-width="4" stroke-linejoin="round"/><path d="M18 40h64q-4 32-32 32T18 40z" fill="#e8384f"/><path d="M28 47v5M72 47v5M36 62v4M64 62v4" stroke="${T}" stroke-width="4" stroke-linecap="round"/>${oci(50, 51)}`],
  ['Televizor', `<path d="M50 28 34 8M50 28 68 8M30 82v9M70 82v9" stroke="${T}" stroke-width="5" stroke-linecap="round"/><rect x="12" y="27" width="76" height="55" rx="9" fill="#8a4b24" stroke="${T}" stroke-width="4"/><rect x="20" y="35" width="47" height="39" rx="7" fill="${B}"/><circle cx="77" cy="45" r="4" fill="#ffc531"/><circle cx="77" cy="59" r="4" fill="#ffc531"/>${oci(43, 52)}`],
  ['Harmonika', `<path d="M30 26h40v48H30z" fill="${B}" stroke="${T}" stroke-width="4"/><path d="M12 22h20v56H12zM68 22h20v56H68z" fill="#d7263d" stroke="${T}" stroke-width="4" stroke-linejoin="round"/><path d="M39 28v9M50 28v9M61 28v9M39 63v9M50 63v9M61 63v9" stroke="${T}" stroke-width="3"/><path d="M22 32v36" stroke="${B}" stroke-width="6" stroke-dasharray="6 4"/><path d="M78 32v36" stroke="#ffc531" stroke-width="6" stroke-dasharray="6 4"/>${oci(50, 47, 9)}`],
  ['Čarapa', `<path d="M34 10h34v42q0 10-10 18L42 84q-12 8-22-2-9-11 4-21l10-9z" fill="#2f8f5b" stroke="${T}" stroke-width="4" stroke-linejoin="round"/><path d="M34 10h34v14H34z" fill="#ffc531" stroke="${T}" stroke-width="4"/><path d="M22 66q12 2 17 18" fill="none" stroke="#ffc531" stroke-width="6"/>${oci(51, 41, 9)}`],
  ['Kokoška', `<path d="M40 84v9M58 84v9" stroke="#ff8a1f" stroke-width="5" stroke-linecap="round"/><path d="M36 24q-4-14 6-12 2-9 9-3 9-5 9 5 8 1 3 11z" fill="#d7263d" stroke="${T}" stroke-width="3"/><path d="M50 20q20 0 22 24 14 2 18-10 6 50-40 52-38-2-32-34 6-32 32-32z" fill="${B}" stroke="${T}" stroke-width="4" stroke-linejoin="round"/><circle cx="38" cy="42" r="4" fill="${T}"/><circle cx="58" cy="42" r="4" fill="${T}"/><path d="M41 48h14l-7 11z" fill="#ff8a1f" stroke="${T}" stroke-width="3" stroke-linejoin="round"/>`],
  ['Fotelja', `<path d="M24 80v11M76 80v11" stroke="${T}" stroke-width="6" stroke-linecap="round"/><path d="M24 58V28q0-16 16-16h20q16 0 16 16v30z" fill="#2447b0" stroke="${T}" stroke-width="4"/><path d="M10 52q0-10 9-10t9 10v10h44V52q0-10 9-10t9 10v30H10z" fill="#3f68e0" stroke="${T}" stroke-width="4" stroke-linejoin="round"/><g>${oci(50, 36).replaceAll(T, B)}</g>`],
  ['Šerpa', `<path d="M20 48H8v14h12M80 48h12v14H80" fill="none" stroke="${T}" stroke-width="5" stroke-linejoin="round"/><path d="M18 36h64v36q0 12-12 12H30q-12 0-12-12z" fill="#d7263d" stroke="${T}" stroke-width="4"/><path d="M14 36q4-18 36-18t36 18z" fill="${B}" stroke="${T}" stroke-width="4" stroke-linejoin="round"/><circle cx="50" cy="14" r="5" fill="${T}"/><g>${oci(50, 57).replaceAll(T, B)}</g>`],
];
/** Broj je crtež iz spiska, a tekst je oznaka slike koju je igrač sam napravio. */
export const lik = (n) => typeof n === 'string' ? `<img src="/slika/${n.replace(/[^0-9a-f]/g, '')}.jpg" alt="Slika igrača" decoding="sync" draggable="false">` : `<svg viewBox="0 0 100 100" role="img" aria-label="${LIKOVI[n][0]}"><circle cx="50" cy="50" r="50" fill="${BOJE[n]}"/><g transform="translate(11 11) scale(.78)">${LIKOVI[n][1]}</g></svg>`;

// Gida: brkata bakrena džezva na tacni, uz nju fildžan sa šarom sa ćilima.
export const gida = `<svg viewBox="0 0 300 330" role="img" aria-label="Gida, brkata bosanska džezva sa fildžanom">
<path d="M112 58q-16-14 0-28t0-26M150 52q-16-14 0-26t0-24M188 58q-16-14 0-28t0-26" fill="none" stroke="${B}" stroke-width="8" stroke-linecap="round"/>
<path d="M206 112 280 46" stroke="${T}" stroke-width="30" stroke-linecap="round"/><path d="M206 112 280 46" stroke="#ffc531" stroke-width="16" stroke-linecap="round"/>
<ellipse cx="150" cy="304" rx="143" ry="21" fill="#ffc531" stroke="${T}" stroke-width="7"/><ellipse cx="150" cy="300" rx="116" ry="11" fill="#e39a1c"/>
<path d="M66 72 90 84h126l-20 46q48 34 48 92 0 78-98 78T48 222q0-58 48-92z" fill="#cf6f33" stroke="${T}" stroke-width="7" stroke-linejoin="round"/>
<path d="M62 204q6-34 32-54" fill="none" stroke="#f0a468" stroke-width="9" stroke-linecap="round"/>
<ellipse cx="150" cy="84" rx="63" ry="14" fill="#4d2413" stroke="${T}" stroke-width="6"/><path d="M112 82q18-8 34 0t40-2" fill="none" stroke="#c98d5a" stroke-width="5" stroke-linecap="round"/>
<path d="M97 126q50 12 98 0" fill="none" stroke="#ffc531" stroke-width="9"/>
<path d="M58 258q88 24 176 0" fill="none" stroke="#8c3d16" stroke-width="5"/><path d="M66 273l14-7 14 13 14-10 14 13 14-11 14 12 14-12 14 11 14-13 14 10 14-13 12 7" fill="none" stroke="#ffc531" stroke-width="6" stroke-linejoin="round"/>
<path d="M88 158q16-13 32-3M174 155q17-10 32 3" fill="none" stroke="${T}" stroke-width="9" stroke-linecap="round"/>
<circle cx="106" cy="180" r="9" fill="${T}"/><path d="M178 181q11 9 22 0" fill="none" stroke="${T}" stroke-width="7" stroke-linecap="round"/>
<ellipse cx="148" cy="196" rx="16" ry="12" fill="#f0a468" stroke="${T}" stroke-width="6"/>
<path d="M148 210q-19-8-39 5-19 11-35-4 6 29 35 26 28-4 39-19 11 15 39 19 29 3 35-26-16 15-35 4-20-13-39-5z" fill="${T}"/>
<path d="M136 238q12 10 24 0" fill="none" stroke="${T}" stroke-width="6" stroke-linecap="round"/>
<path d="M214 250h72q0 52-26 54h-20q-26-2-26-54z" fill="${B}" stroke="${T}" stroke-width="7" stroke-linejoin="round"/><ellipse cx="250" cy="250" rx="36" ry="9" fill="#4d2413" stroke="${T}" stroke-width="6"/>
<path d="M234 268l8 10-8 10-7-10zM250 268l8 10-8 10-8-10zM266 268l7 10-7 10-8-10z" fill="#d7263d"/></svg>`;

/** Heklani milje koji visi preko gornje ivice ekrana. redova = dubina vrha. */
export function milje(redova = 5) {
  const S = 1920, r = 34, V = 58, dijelovi = [];
  const cvijet = (x, y) => {
    let s = `<circle cx="${x}" cy="${y}" r="${r - 3}" stroke-width="5"/><circle cx="${x}" cy="${y}" r="7" stroke-width="5"/>`;
    for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; s += `<ellipse cx="${x + 18 * Math.cos(a)}" cy="${y + 18 * Math.sin(a)}" rx="8" ry="4.5" transform="rotate(${k * 45} ${x + 18 * Math.cos(a)} ${y + 18 * Math.sin(a)})" stroke-width="3.5"/>`; }
    return s;
  };
  const kolona = Math.ceil(S / (2 * r)) + 1;
  for (let i = 0; i < kolona; i++) dijelovi.push(cvijet(S / 2 + (i - (kolona - 1) / 2) * 2 * r, 22));
  for (let red = 1; red < redova; red++) { const n = (redova - red) * 2 - 1; for (let i = 0; i < n; i++) dijelovi.push(cvijet(S / 2 + (i - (n - 1) / 2) * 2 * r, 22 + red * V)); }
  const dno = 22 + (redova - 1) * V + r;
  if (redova > 1) dijelovi.push(`<path d="M${S / 2} ${dno}v18" stroke-width="5"/><path d="M${S / 2 - 9} ${dno + 46}l5-28h8l5 28M${S / 2} ${dno + 18}v30" stroke-width="4"/>`);
  return `<svg viewBox="0 0 ${S} ${dno + (redova > 1 ? 50 : 4)}" aria-hidden="true"><g fill="none" stroke="${B}">${dijelovi.join('')}</g></svg>`;
}
