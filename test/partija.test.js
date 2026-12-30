import test from 'node:test';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { pokreniServer } from '../server/index.js';

// Simulirani igrači odigraju cijelu partiju preko prave veze.
function odgovor(st, soba) {
  const p = st.prikaz;
  switch (p.vrsta) {
    case 'rijeci': return { tip: 'rijeci', rijeci: [`koza${st.ja}`, `luk${st.ja}`] };
    case 'odgovor': return { tip: 'odgovor', tekst: `Kriva je ${p.rijec}` };
    case 'cvarci': return { tip: 'cvarci', raspodjela: { [p.odgovori[0].i]: 3 } };
    case 'glas': return { tip: 'glas', za: p.lica[0].id };
    case 'odbrana': return { tip: 'odbrana', tekst: 'Nisam ja, bila je promaja.' };
    case 'presuda': return { tip: 'presuda', presuda: 'slobodan' };
    case 'napisiPitanja': return { tip: 'pitanja', pitanja: st.ja === 'i1' ? ['Ko bi pojeo sve?'] : ['', ''] };
    case 'kumuj': return { tip: 'ime', tekst: `Kumče ${st.ja}` };
    case 'birajLika': return { tip: 'lik', izbor: p.likovi[0].i };
    case 'tajna': return p.spreman ? undefined : { tip: 'spreman' };
    case 'pogodiRijec': return { tip: 'rijec', tekst: p.runda === 1 ? soba.stanje.rijeci[0][0] : 'pojma nemam' };
    case 'smisli': return { tip: 'lik', tekst: `Lik za ${p.za}` };
    case 'pitaj': return p.redni === 0 ? { tip: 'dalje', redni: 0 } : undefined;
    case 'znam': return p.potvrda && p.redni > 0 ? { tip: 'pogodak', redni: p.redni } : undefined;
    case 'pogodi': return { tip: 'pogodi', izbor: soba.stanje.crtezi[p.redni].tacan };
  }
}
/** Kao public/zajednicko/veza.js: server izostavi prikaz koji se nije promijenio. */
const citac = () => { let prikaz; return (m) => { const st = JSON.parse(m); if (st.tip === 'stanje') prikaz = st.prikaz ??= prikaz; return st; }; };
const otvori = (port) => new Promise((ok, ne) => { const w = new WebSocket(`ws://localhost:${port}`); w.on('open', () => ok(w)); w.on('error', ne); });

for (const n of [3, 8, 15]) for (const mod of ['zacini', 'majstor', 'selo', 'sklepaj', 'sklepaj odozdo', 'uljez', 'kosamja']) {
  test(`${mod}: ${n} igrača do kraja`, { timeout: 20000 }, async (t) => {
    const srv = await pokreniServer({ port: 0 });
    t.after(() => srv.zatvori());
    srv.soba.predajaPoslije = 0;
    const greske = [];
    const ekran = await otvori(srv.port);
    const kraj = new Promise((ok) => {
      let zadnji = '';
      const citaj = citac();
      ekran.on('message', (m) => {
        const st = citaj(m);
        if (st.tip === 'greska') return greske.push(st.tekst);
        if (st.faza === 'kraj') return ok(st);
        const k = `${st.korak}${st.prikaz.runda ?? st.prikaz.redni ?? ''}${st.prikaz.lik?.i ?? ''}${st.prikaz.red ?? ''}`;
        if (['uputstvo', 'rezultat', 'otkrivanje', 'ishod', 'izlozba'].includes(st.korak) && k !== zadnji) ekran.send(JSON.stringify({ tip: 'upravljaj', radnja: 'preskoci' }));
        zadnji = k;
      });
    });
    ekran.send(JSON.stringify({ tip: 'ekran' }));
    for (let i = 0; i < n; i++) {
      const w = await otvori(srv.port);
      let zadnji = '';
      const citaj = citac();
      const usao = new Promise((ok) => w.on('message', (m) => {
        const st = citaj(m);
        if (st.tip === 'greska') greske.push(st.tekst);
        if (st.tip !== 'stanje') return;
        ok();
        const k = JSON.stringify([st.korak, { ...st.prikaz, potezi: 0, viri: 0 }]);
        if (k === zadnji) return;
        zadnji = k;
        if (st.prikaz.vrsta.startsWith('crtaj')) { w.send(JSON.stringify({ tip: 'potez', potez: { b: 1, d: 12, t: [10, 10, 500, 500] } })); w.send(JSON.stringify({ tip: 'gotovo' })); }
        const o = odgovor(st, srv.soba);
        if (o) w.send(JSON.stringify(o));
      }));
      w.send(JSON.stringify({ tip: 'udji', kod: srv.soba.kod, ime: `Igrač ${i + 1}` }));
      await usao;
    }
    ekran.send(JSON.stringify({ tip: 'upravljaj', radnja: 'pocni', mod: mod.split(' ')[0], odozdo: mod.endsWith('odozdo') }));
    const st = await kraj;
    assert.deepEqual(greske, []);
    assert.equal(st.prikaz.poredak.length, n);
    assert.ok(st.prikaz.poredak[0].bodovi > 0);
  });
}
test('profilna slika ide preko veze i servira se kao JPEG', async (t) => {
  const srv = await pokreniServer({ port: 0 });
  t.after(() => srv.zatvori());
  const w = await otvori(srv.port);
  const bajtovi = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(30000, 7), Buffer.from([0xff, 0xd9])]);
  const gotovo = new Promise((ok) => w.on('message', (m) => { const st = JSON.parse(m); const x = st.igraci?.[0].izgled; if (typeof x === 'string') ok(x); }));
  w.send(JSON.stringify({ tip: 'udji', kod: srv.soba.kod, ime: 'Ana' }));
  w.send(JSON.stringify({ tip: 'slika', slika: bajtovi.toString('base64') }));
  const o = await fetch(`http://localhost:${srv.port}/slika/${await gotovo}.jpg`);
  assert.equal(o.headers.get('content-type'), 'image/jpeg');
  assert.deepEqual(Buffer.from(await o.arrayBuffer()), bajtovi);
  assert.equal((await fetch(`http://localhost:${srv.port}/slika/${'0'.repeat(24)}.jpg`)).status, 404);
});
test('strana stranica ne može otvoriti vezu, ni datoteke van public', async (t) => {
  const srv = await pokreniServer({ port: 0 });
  t.after(() => srv.zatvori());
  await assert.rejects(new Promise((ok, ne) => { const w = new WebSocket(`ws://localhost:${srv.port}`, { origin: 'http://zlo.test' }); w.on('open', ok); w.on('error', ne); }));
  assert.equal((await fetch(`http://localhost:${srv.port}/..%2fserver%2findex.js`)).status, 404);
  for (const p of ['/', '/ekran', '/qr.svg', '/zajednicko/likovi.js']) assert.equal((await fetch(`http://localhost:${srv.port}${p}`)).status, 200);
});
test('nepromijenjen prikaz se ne šalje ponovo, a nova veza dobija sve', async (t) => {
  const srv = await pokreniServer({ port: 0 });
  t.after(() => srv.zatvori());
  const stanja = [];
  const w = await otvori(srv.port);
  w.on('message', (m) => { const st = JSON.parse(m); if (st.tip === 'stanje') stanja.push(st); });
  w.send(JSON.stringify({ tip: 'ekran' }));
  while (stanja.length < 1) await new Promise((r) => setTimeout(r, 5));
  srv.soba.udji({ kod: srv.soba.kod, ime: 'Ana' });
  while (stanja.length < 2) await new Promise((r) => setTimeout(r, 5));
  assert.deepEqual(stanja[0].prikaz, { vrsta: 'lobi' });
  assert.equal(stanja[1].prikaz, undefined);
  assert.equal(stanja[1].igraci.length, 1);
  const drugi = await otvori(srv.port);
  const prvo = new Promise((ok) => drugi.once('message', (m) => ok(JSON.parse(m))));
  drugi.send(JSON.stringify({ tip: 'ekran' }));
  assert.deepEqual((await prvo).prikaz, { vrsta: 'lobi' });
});
