import { spawn } from 'node:child_process';
import { readFile, mkdir } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { trajanjeMp3 } from './glas.js';

const korijen = fileURLToPath(new URL('..', import.meta.url)), MAPA = join(korijen, '.imena');

/** Naredba iz .pripovjedac.json; null ako te datoteke nema. */
async function naredbaIzPostavki() {
  let tekst;
  try { tekst = await readFile(join(korijen, '.pripovjedac.json'), 'utf8'); } catch (e) { if (e.code === 'ENOENT') return null; throw e; }
  const { python, glas } = JSON.parse(tekst), puno = (x) => x.replace(/^~/, homedir());
  await mkdir(MAPA, { recursive: true });
  return [...(process.platform === 'win32' ? [] : ['nice', '-n', '15']), puno(python), '-X', 'utf8', '-B', join(korijen, 'server/pripovjedac/pripovjedac.py'), puno(glas), MAPA];
}

/** Pripovjedač koji izgovara imena dok igrači ulaze, u posebnom programu. Igra ga nikad ne čeka: ko nema svoj snimak, dobije opštu repliku.
 *  Programu se daje jedno po jedno ime. Kad stane ili zapne, pokrene se ponovo, a ime zbog kojeg je dvaput stao se preskoči.
 *  naSnimke(igrac, { replika: { put, traje } }) se zove kad je ime gotovo. `datoteke` su snimci koje server daje pod tim putevima. */
export function pokreniImena({ naSnimke, jeTu = () => true, javi = console.log, naredba = naredbaIzPostavki, rokStarta = 120e3, rokImena = 180e3, odmor = 2000 }) {
  const red = [], datoteke = new Map(), gotova = new Map();
  let p = null, spreman = false, sada = null, padova = 0, ugaseno = false, rok, greske = '', broj = 0;

  const stani = (zasto) => { ugaseno = true; red.length = 0; sada = null; clearTimeout(rok); p?.kill('SIGKILL'); if (zasto) javi(`  Pripovjedač ne izgovara imena: ${zasto}`); };
  const cekaj = (ms, sta) => { clearTimeout(rok); rok = setTimeout(() => { greske = `${sta} predugo traje`; p?.kill('SIGKILL'); }, ms); rok.unref(); };
  const daj = (igrac, snimci) => { try { if (!ugaseno && jeTu(igrac)) naSnimke(igrac, snimci); } catch (e) { javi(`  Ime „${igrac.ime}“ nije stiglo do igre: ${e.message}`); } };
  function sljedece() {
    if (!spreman || sada || ugaseno) return;
    while (red.length && !sada) {
      const z = red.shift(), vec = gotova.get(z.kljuc);
      if (vec) daj(z.igrac, vec); else if (jeTu(z.igrac)) sada = z; // ko je otišao, ne treba mu ime
    }
    if (!sada) return;
    sada.id = ++broj;
    cekaj(rokImena, `ime „${sada.igrac.ime}“`);
    p.stdin.write(`${JSON.stringify({ id: sada.id, ime: sada.igrac.ime, rod: sada.igrac.rod })}\n`);
  }
  async function primi(tekst) {
    let o; try { o = JSON.parse(tekst); } catch { return; } // biblioteke znaju ispisati i svašta drugo
    if (o?.spreman) { spreman = true; clearTimeout(rok); javi('  Pripovjedač je spreman da izgovara imena.'); return sljedece(); }
    if (!sada || sada.odgovoreno || o?.id !== sada.id) return;
    const z = sada, { igrac } = z;
    z.odgovoreno = true; // dok se čita snimak, isti odgovor se ne prima ponovo
    clearTimeout(rok);
    try {
      if (o.greska) throw new Error(o.greska);
      const snimci = {}, nove = [];
      for (const [replika, put] of Object.entries(o.snimci)) {
        const b = await readFile(put), traje = trajanjeMp3(b);
        if (!traje) throw new Error(`${put} nije mp3`);
        const adresa = `/ime/${randomBytes(12).toString('hex')}.mp3`; // iz adrese se ne vidi ni čije je ni šta govori
        nove.push([adresa, b]);
        snimci[replika] = { put: adresa, traje };
      }
      for (const [adresa, b] of nove) datoteke.set(adresa, b);
      gotova.set(z.kljuc, snimci);
      padova = 0;
      javi(`  Ime „${igrac.ime}“ je izgovoreno za ${o.traje} s.`);
      daj(igrac, snimci);
    } catch (e) { javi(`  Ime „${igrac.ime}“ nije uspjelo: ${e.message}`); }
    if (sada === z) sada = null;
    sljedece();
  }
  function palo(ovaj, zasto) {
    if (ovaj !== p || ugaseno) return;
    clearTimeout(rok);
    p = null; spreman = false;
    const z = sada; sada = null;
    if (z && !z.odgovoreno) { if (z.pao) javi(`  Ime „${z.igrac.ime}“ se preskače.`); else { z.pao = true; red.push(z); } } // na kraj reda, da ostali ne čekaju
    // pad zbog imena se ne broji, jer se to ime preskoči; broji se program koji pada sam od sebe
    if ((!z || z.odgovoreno) && ++padova > 5) return stani(`program je stao ${padova} puta zaredom. ${zasto}`);
    javi(`  Program pripovjedača je stao i pokreće se ponovo. ${zasto}`);
    setTimeout(start, odmor * Math.max(1, padova)).unref();
  }
  async function start() {
    if (ugaseno) return;
    try {
      const n = typeof naredba === 'function' ? await naredba() : naredba;
      if (!n) return stani();
      if (ugaseno) return;
      const ovaj = spawn(n[0], n.slice(1), { stdio: ['pipe', 'pipe', 'pipe'] });
      p = ovaj; greske = '';
      cekaj(rokStarta, 'pokretanje');
      ovaj.on('error', (e) => { if (e.code === 'ENOENT') stani(e.message); else palo(ovaj, e.message); });
      ovaj.stdin.on('error', () => {}); // kad program stane, javi se „close“
      ovaj.stderr.on('data', (d) => { greske = (greske + d).slice(-600); });
      ovaj.on('close', (kod) => palo(ovaj, `(${kod ?? 'prekinut'}) ${greske.trim().split('\n').at(-1)}`));
      createInterface({ input: ovaj.stdout }).on('line', (t) => { if (ovaj === p) primi(t); });
    } catch (e) { stani(e.message); }
  }
  start();
  return {
    datoteke,
    trazi(igrac) { if (ugaseno) return; red.push({ igrac, kljuc: `${igrac.rod}/${igrac.ime.toLocaleLowerCase('bs')}` }); sljedece(); },
    ugasi: () => stani(),
  };
}
