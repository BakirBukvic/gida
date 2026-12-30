import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pokreniImena } from '../server/imena.js';
import { pokreniServer } from '../server/index.js';

const mapa = mkdtempSync(join(tmpdir(), 'gida-imena-')), mp3 = join(mapa, 'a.mp3'), los = join(mapa, 'los.mp3'), broj = join(mapa, 'broj');
writeFileSync(mp3, Buffer.concat(Array.from({ length: 50 }, () => { const b = Buffer.alloc(144); b.set([0xff, 0xf3, 0x44, 0xc0]); return b; })));
writeFileSync(los, 'nije mp3');
test.after(() => rmSync(mapa, { recursive: true, force: true }));
/** Lažni pripovjedač: ime kaže šta će se pokvariti. */
const LAZNI = `
const fs = require('fs'); fs.appendFileSync(${JSON.stringify(broj)}, 'x');
console.log('Loading weights'); console.log('{pokvareno'); console.log('null'); console.log(JSON.stringify({ spreman: true }));
require('readline').createInterface({ input: process.stdin }).on('line', (l) => {
  const { id, ime } = JSON.parse(l), kazi = (o) => console.log(JSON.stringify({ id, ...o }));
  if (ime.trim() === 'Pad') process.exit(3);
  if (ime === 'Zastoj') return;
  if (ime === 'Greska') return kazi({ greska: 'ne zna' });
  if (ime === 'Los') return kazi({ snimci: { presuda: ${JSON.stringify(los)} } });
  if (ime === 'Nema') return kazi({ snimci: { presuda: '/nema/ga.mp3' } });
  if (ime === 'Prazno') return kazi({});
  kazi({ id: -5, snimci: {} }); kazi({ snimci: { presuda: ${JSON.stringify(mp3)} }, traje: 1 }); kazi({ snimci: { presuda: ${JSON.stringify(mp3)} }, traje: 1 });
});`;
const LAZNA = [process.execPath, '-e', LAZNI], postavke = { odmor: 5, rokImena: 400, rokStarta: 5000 };
const dok = async (uslov, ms = 8000) => { const kraj = Date.now() + ms; while (!uslov()) { assert.ok(Date.now() < kraj, 'predugo traje'); await new Promise((r) => setTimeout(r, 10)); } };
const osoba = (ime, rod = 'm') => ({ ime, rod });

test('imena: jedno pokvareno ime ne smeta ostalima, ni kad program padne ili se zaledi', async (t) => {
  const dobili = new Map(), poruke = [];
  const g = pokreniImena({ ...postavke, naredba: LAZNA, javi: (x) => poruke.push(x), naSnimke: (p, s) => dobili.set(p.ime, s) });
  t.after(g.ugasi);
  ['Ana', 'Pad', 'Pad ', ' Pad', 'Zastoj', 'Greska', 'Los', 'Nema', 'Prazno', 'Mujo', 'Suljo'].forEach((x) => g.trazi(osoba(x)));
  await dok(() => dobili.size === 3 && ['Pad', 'Pad ', ' Pad', 'Zastoj'].every((x) => poruke.some((m) => m.includes(`„${x}“ se preskače`))));
  assert.deepEqual([...dobili.keys()].sort(), ['Ana', 'Mujo', 'Suljo']);
  for (const x of ['Greska', 'Los', 'Nema', 'Prazno']) assert.ok(poruke.some((m) => m.includes(`„${x}“ nije uspjelo`)), x);
  const { put, traje } = dobili.get('Ana').presuda;
  assert.ok(traje > 0 && g.datoteke.has(put) && !/ana|presuda/i.test(put));
  g.trazi(osoba('Haso')); // i poslije svega radi
  await dok(() => dobili.has('Haso'));
});
test('imena: isto ime se govori jednom, a ko je otišao ne dobija ništa', async (t) => {
  const dobili = [], otisao = osoba('Ode');
  const g = pokreniImena({ ...postavke, naredba: LAZNA, javi: () => {}, jeTu: (p) => p !== otisao, naSnimke: (p, s) => dobili.push([p, s]) });
  t.after(g.ugasi);
  g.trazi(otisao); g.trazi(osoba('Ana')); g.trazi(osoba('ana'));
  await dok(() => dobili.length === 2);
  assert.equal(dobili[0][1], dobili[1][1]);
  assert.equal(g.datoteke.size, 1);
});
test('imena: bez programa, sa pokvarenim postavkama ili sa programom koji stalno pada, samo odustane i to kaže', async () => {
  for (const [naredba, sta] of [[['nema-tog-programa'], /ENOENT/], [async () => { throw new Error('pokvarene postavke'); }, /pokvarene postavke/], [[process.execPath, '-e', 'process.exit(1)'], /6 puta zaredom/]]) {
    const poruke = [], g = pokreniImena({ ...postavke, naredba, javi: (x) => poruke.push(x), naSnimke: () => assert.fail() });
    g.trazi(osoba('Ana'));
    await dok(() => poruke.some((x) => /ne izgovara imena/.test(x)));
    assert.match(poruke.at(-1), sta);
    g.trazi(osoba('Mujo')); g.ugasi(); g.ugasi();
  }
  const poruke = [], g = pokreniImena({ ...postavke, naredba: async () => null, javi: (x) => poruke.push(x), naSnimke: () => assert.fail() });
  g.trazi(osoba('Ana'));
  await new Promise((r) => setTimeout(r, 30));
  assert.deepEqual(poruke, []);
});
test('imena: greška u igri kad ime stigne ne ruši server ni ostala imena', async (t) => {
  const dobili = [], poruke = [];
  const g = pokreniImena({ ...postavke, naredba: LAZNA, javi: (x) => poruke.push(x), naSnimke: (p) => { if (p.ime === 'Ana') throw new Error('puklo'); dobili.push(p.ime); } });
  t.after(g.ugasi);
  g.trazi(osoba('Ana')); g.trazi(osoba('Mujo'));
  await dok(() => dobili.length);
  assert.ok(poruke.some((x) => x.includes('puklo')));
});
test('imena: gašenje ne ostavlja program i ne pokreće ga ponovo', async () => {
  writeFileSync(broj, '');
  const dobili = [], g = pokreniImena({ ...postavke, naredba: LAZNA, javi: () => {}, naSnimke: (p) => dobili.push(p) });
  g.trazi(osoba('Ana'));
  await dok(() => dobili.length);
  g.trazi(osoba('Zastoj')); g.ugasi();
  await new Promise((r) => setTimeout(r, 900));
  assert.equal(readFileSync(broj, 'utf8'), 'x');
});
test('imena: server radi dok se pripovjedač ruši, i daje snimak čim je gotov', async (t) => {
  const srv = await pokreniServer({ port: 0, imena: { ...postavke, naredba: LAZNA, javi: () => {} } });
  t.after(() => srv.zatvori());
  const udji = (ime) => srv.soba.udji({ kod: srv.soba.kod, ime, rod: 'z' }).igrac;
  udji('Pad'); udji('Zastoj');
  const ana = udji('Ana'); udji('Mujo');
  srv.soba.upravljaj({ radnja: 'pocni', mod: 'fajront' }); // igra ne čeka imena
  assert.equal(srv.soba.faza, 'igra');
  await dok(() => ana.snimci);
  const r = await fetch(`http://localhost:${srv.port}${ana.snimci.presuda.put}`);
  assert.equal(r.headers.get('content-type'), 'audio/mpeg');
  assert.equal((await r.arrayBuffer()).byteLength, readFileSync(mp3).length);
  assert.equal((await fetch(`http://localhost:${srv.port}/ime/000000000000000000000000.mp3`)).status, 404);
  assert.ok(existsSync(mp3));
});
