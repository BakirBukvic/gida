import test from 'node:test';
import assert from 'node:assert/strict';
import { Soba, NAJVISE, procitajSliku } from '../server/soba.js';
import { lik } from '../public/zajednicko/likovi.js';
import { bodujRundu, podijeliRijeci } from '../server/modovi/zacini.js';
import { izaberiOptuzenog, presudi } from '../server/modovi/selo.js';
import { parovi, bodujCrtez } from '../server/modovi/majstor.js';
import { ocistiPotez, dodajPotez, NAJVISE_KANTI } from '../server/crtez.js';
import { brojRundi as rundeSela } from '../server/modovi/selo.js';
import { podjela, spoji, bodujLika } from '../server/modovi/sklepaj.js';
import { prebroj, vrijemePrice, istaRijec, bodujUljeza } from '../server/modovi/uljez.js';
import { dodijeli } from '../server/modovi/kosamja.js';
import { kucneAdrese } from '../server/index.js';

const soba = (n) => { const s = new Soba(); const ig = Array.from({ length: n }, (_, i) => s.udji({ kod: s.kod, ime: `Igrač ${i}` }).igrac); return { s, ig }; };
const zapocni = (t, n, mod) => { const x = soba(n); t.after(() => clearTimeout(x.s.tajmer)); x.s.upravljaj({ radnja: 'pocni', mod }); return x; };

test('začini: čvarci, bonus i dupla runda', () => {
  assert.deepEqual(bodujRundu([{ cvarci: 2 }, { cvarci: 1 }], 1).map((o) => o.bodovi), [400, 100]);
  assert.deepEqual(bodujRundu([{ cvarci: 2 }, { cvarci: 2 }], 2).map((o) => o.bodovi), [800, 800]);
  assert.deepEqual(bodujRundu([{ cvarci: 0 }], 1).map((o) => o.bodovi), [0]);
});
test('začini: riječ je tuđa', () => {
  const d = podijeliRijeci([{ autor: 'a', rijec: '1' }, { autor: 'b', rijec: '2' }, { autor: 'c', rijec: '3' }], ['a', 'b']);
  assert.deepEqual(d, { a: '2', b: '1' });
});
test('selo: izjednačenje i presuda', () => {
  assert.equal(izaberiOptuzenog({ a: 'b', b: 'a' }, () => 0.99), 'a');
  assert.equal(izaberiOptuzenog({}), null);
  assert.equal(presudi({ a: 'slobodan', b: 'kriv' }).slobodan, true);
  assert.equal(presudi({}).slobodan, false);
});
test('majstor: parovi za svaki broj igrača', () => {
  for (let n = 3; n <= NAJVISE; n++) {
    const p = parovi(Array.from({ length: n }, (_, i) => i));
    assert.equal(new Set(p.map((x) => x.majstor)).size, n);
    assert.equal(new Set(p.map((x) => x.segrt)).size, n);
    assert.ok(p.every((x) => x.majstor !== x.segrt));
  }
});
test('majstor: bodovi i potezi', () => {
  assert.deepEqual(bodujCrtez({ majstor: 'm', segrt: 's', tacan: 1, odgovori: { s: 1, x: 1, y: 0 } }), { s: 300, m: 200, x: 200 });
  assert.ok(ocistiPotez({ b: 9, d: 90, t: [0, 1000] }));
  assert.ok(ocistiPotez({ a: 'krug', b: 0, d: 4, t: [0, 0, 9, 9] }));
  for (const p of [null, { b: 10, d: 9, t: [1, 1] }, { b: 0, d: 91, t: [1, 1] }, { a: 'toString', b: 0, d: 9, t: [1, 1] }, { a: 'kanta', b: 0, d: 9, t: [1, 1, 2, 2] }, { a: 'kocka', b: 0, d: 9, t: [1, 1] }]) assert.equal(ocistiPotez(p), null);
  const potezi = [];
  for (let i = 0; i < 50; i++) dodajPotez(potezi, { a: 'kanta', b: 1, d: 9, t: [1, 1] });
  assert.equal(potezi.length, NAJVISE_KANTI);
  for (const t of [[1], [1, 1001], [1, 'x'], [1.5, 2], []]) assert.equal(ocistiPotez({ b: 0, d: 9, t }), null);
});
test('ulazak: kod, dupli nadimak, puna soba, povratak', () => {
  const { s, ig } = soba(NAJVISE);
  assert.equal(ig.length, 15);
  assert.deepEqual(ig.map((p) => p.izgled).sort((a, b) => a - b), ig.map((_, i) => i));
  assert.ok(ig.every((p) => lik(p.izgled).includes('<svg')));
  assert.match(s.udji({ kod: 'XXXX', ime: 'A' }).greska, /kod/);
  assert.match(s.udji({ kod: s.kod, ime: 'igrač 1' }).greska, /zauzet/);
  assert.match(s.udji({ kod: s.kod, ime: 'Novi' }).greska, /puna/);
  s.prekid(ig[2]);
  assert.equal(s.udji({ token: ig[2].token }).igrac, ig[2]);
  assert.ok(ig[2].veza);
});
const jpeg = (n = 200) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(n, 7), Buffer.from([0xff, 0xd9])]).toString('base64');
test('profilna slika: prima samo JPEG, mijenja se i briše', (t) => {
  for (const x of [undefined, 5, '', '<svg>', Buffer.alloc(300, 1).toString('base64'), jpeg(40000)]) assert.equal(procitajSliku(x), null);
  const { s, ig } = soba(3);
  t.after(() => clearTimeout(s.tajmer));
  const [a, b] = ig;
  assert.match(s.postaviSliku(a, 'nije slika'), /ne može/);
  assert.equal(a.izgled, 0);
  s.postaviSliku(a, jpeg());
  const prva = a.izgled;
  assert.match(prva, /^[0-9a-f]{24}$/);
  assert.ok(lik(prva).includes(`/slika/${prva}.jpg`));
  s.postaviSliku(a, jpeg());
  assert.ok(!s.slike.has(prva) && s.slike.size === 1);
  assert.equal(s.udji({ kod: s.kod, ime: 'Novi' }).igrac.izgled, 3); // crtež 0 i dalje pripada prvom
  s.upravljaj({ radnja: 'pocni', mod: 'selo' });
  assert.match(s.postaviSliku(b, jpeg()), /u toku/);
  s.upravljaj({ radnja: 'lobi' });
  s.postaviSliku(a, null);
  assert.equal(a.izgled, 0);
  s.postaviSliku(b, jpeg());
  s.izbaci(b.id);
  assert.equal(s.slike.size, 0);
});
test('povratak usred igre čuva bodove i prikaz', (t) => {
  const { s, ig } = zapocni(t, 3, 'zacini');
  s.dalje();
  ig[1].bodovi = 500;
  s.prekid(ig[1]);
  s.udji({ token: ig[1].token });
  assert.equal(s.zaIgraca(ig[1]).prikaz.vrsta, 'rijeci');
  assert.equal(ig[1].bodovi, 500);
});
test('nedozvoljeni unosi se odbijaju', (t) => {
  const { s, ig } = zapocni(t, 3, 'selo');
  s.dalje();
  s.dalje();
  assert.match(s.primi(ig[0], { tip: 'glas', za: ig[0].id }), /sebe/);
  assert.match(s.primi(ig[0], { tip: 'glas', za: '__proto__' }), /Izaberi/);
  s.primi(ig[0], { tip: 'glas', za: ig[1].id });
  s.primi(ig[0], { tip: 'glas', za: ig[2].id });
  assert.equal(s.stanje.glasovi[ig[0].id], ig[1].id);
  s.upravljaj({ radnja: 'pocni', mod: 'constructor' });
  assert.equal(s.modId, 'selo');
});
test('tajne ne cure prije otkrivanja', (t) => {
  const { s, ig } = zapocni(t, 4, 'majstor');
  s.dalje();
  ig.forEach((p) => s.primi(p, { tip: 'potez', potez: { b: 0, d: 9, t: [1, 1] } }));
  s.dalje();
  for (const p of ig) {
    const c = s.stanje.crtezi.find((x) => x.segrt === p.id);
    assert.ok(!JSON.stringify(s.zaIgraca(p)).includes(c.ponude[c.tacan]));
  }
  s.dalje();
  for (const v of [s.zaEkran(), ...ig.map((p) => s.zaIgraca(p))]) { assert.equal(v.prikaz.tacan, undefined); assert.ok(!JSON.stringify(v).includes(ig[0].token)); }
});
test('pauza zaustavlja vrijeme, izbacivanje otključava rundu', (t) => {
  const { s, ig } = zapocni(t, 4, 'zacini');
  s.dalje();
  s.upravljaj({ radnja: 'pauza' });
  assert.ok(s.preostalo() > 59000 && s.pauza);
  s.primi(ig[0], { tip: 'rijeci', rijeci: ['a', 'b'] });
  assert.deepEqual(s.stanje.ubaceno, {});
  s.upravljaj({ radnja: 'pauza' });
  ig.slice(0, 3).forEach((p) => s.primi(p, { tip: 'rijeci', rijeci: ['a', 'b'] }));
  s.izbaci(ig[3].id);
  assert.equal(s.korak, 'pisanje');
});
test('pitanja se ne ponavljaju dok ima novih', () => {
  const { s } = soba(1); s.modId = 'selo';
  const sadrzaj = { porodicno: Array.from({ length: 12 }, (_, i) => `p${i}`) };
  assert.equal(new Set([...s.izvuci(sadrzaj, 6), ...s.izvuci(sadrzaj, 6)]).size, 12);
  assert.equal(new Set(s.izvuci(sadrzaj, 6)).size, 6);
});
test('kućna mreža ima prednost nad virtuelnom', () => {
  const a = (address) => [{ address, family: 'IPv4', internal: false }];
  assert.deepEqual(kucneAdrese({ 'vEthernet (WSL)': a('172.20.0.1'), 'Wi-Fi': a('192.168.1.5') }), ['192.168.1.5', '172.20.0.1']);
});

test('selo: broj rundi, svoja pitanja ulaze, prazna se dopunjavaju, nema prognoze', (t) => {
  assert.deepEqual([3, 4, 5, 6, 7, 8].map(rundeSela), [6, 8, 6, 6, 7, 8]);
  const { s, ig } = zapocni(t, 3, 'selo');
  s.dalje();
  s.primi(ig[0], { tip: 'pitanja', pitanja: ['Moje A?', '  ', 'Višak?'] });
  s.primi(ig[1], { tip: 'pitanja', pitanja: [] });
  assert.equal(s.korak, 'pitanja');
  s.primi(ig[2], { tip: 'pitanja', pitanja: ['Moje B?', 'Moje C?'] });
  assert.equal(s.korak, 'glasanje');
  assert.equal(s.stanje.pitanja.length, 6);
  for (const x of ['Moje A?', 'Moje B?', 'Moje C?']) assert.ok(s.stanje.pitanja.includes(x));
  assert.ok(!s.stanje.pitanja.includes('Višak?'));
  assert.ok(!s.zaIgraca(ig[0]).prikaz.lica.some((l) => l.id === ig[0].id));
  s.primi(ig[0], { tip: 'glas', za: ig[1].id }); s.primi(ig[2], { tip: 'glas', za: ig[1].id }); s.primi(ig[1], { tip: 'glas', za: ig[0].id });
  s.dalje();
  ig.forEach((p) => s.primi(p, { tip: 'presuda', presuda: 'kriv' }));
  assert.deepEqual(ig.map((p) => p.bodovi), [100, 0, 100]);
});
test('sklepaj: svaki dio crta neko drugi', () => {
  for (let n = 3; n <= NAJVISE; n++) {
    const p = podjela(Array.from({ length: n }, (_, i) => i));
    for (const d of ['glava', 'trup', 'noge', 'kum']) assert.equal(new Set(p.map((l) => l[d])).size, n);
    assert.ok(p.every((l) => new Set([l.glava, l.trup, l.noge]).size === 3));
  }
  assert.deepEqual(bodujLika({ glava: 'a', trup: 'b', noge: 'c', kum: 'a' }, 2), { a: 600, b: 200, c: 200 });
});
test('sklepaj: sljedeći vidi samo rub', (t) => {
  assert.deepEqual(spoji({ glava: [], trup: [{ b: 0, d: 9, t: [5, 6] }], noge: [] }), [{ b: 0, d: 9, o: 800, v: 800, t: [5, 806] }]);
  const { s, ig } = zapocni(t, 3, 'sklepaj');
  s.dalje();
  ig.forEach((p) => s.primi(p, { tip: 'potez', potez: { b: 0, d: 9, t: [333, 111, 333, 222] } }));
  s.primi(ig[0], { tip: 'potez', potez: { b: 0, d: 9, t: [1, 900] } });
  assert.equal(s.stanje.likovi.find((l) => l.glava === ig[0].id).crtez.glava.length, 1);
  const rub = '1'.repeat(17500);
  s.primi(ig[0], { tip: 'rub', rub }); s.primi(ig[0], { tip: 'rub', rub: 'x'.repeat(17500) }); s.primi(ig[1], { tip: 'rub', rub: '12' });
  s.dalje();
  assert.equal(ig.filter((p) => s.zaIgraca(p).prikaz.viri === rub).length, 1);
  for (const p of ig) assert.ok(!JSON.stringify(s.zaIgraca(p)).includes('333'));
});
test('sklepaj odozdo: noge, trup, glava, a rub ide dalje', (t) => {
  const { s, ig } = soba(3);
  t.after(() => clearTimeout(s.tajmer));
  s.upravljaj({ radnja: 'pocni', mod: 'sklepaj', odozdo: true });
  s.dalje();
  assert.equal(s.korak, 'noge');
  assert.equal(s.zaIgraca(ig[0]).prikaz.viri, null);
  const rub = '2'.repeat(17500);
  s.primi(ig[0], { tip: 'rub', rub });
  s.dalje();
  assert.equal(s.korak, 'trup');
  const l = s.stanje.likovi.find((x) => x.noge === ig[0].id);
  assert.equal(s.zaIgraca(s.igrac(l.trup)).prikaz.viri, rub);
  s.dalje(); assert.equal(s.korak, 'glava');
  s.dalje(); assert.equal(s.korak, 'kumovanje');
});
test('sklepaj: nema predaje u prvih pet sekundi, ni na jednom dijelu', (t) => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'] });
  const { s, ig } = zapocni(t, 3, 'sklepaj');
  s.dalje();
  for (const dio of ['glava', 'trup', 'noge']) {
    assert.equal(s.korak, dio);
    t.mock.timers.tick(4900);
    assert.match(s.primi(ig[0], { tip: 'gotovo' }), /Polako/);
    assert.deepEqual(s.stanje.gotovi, []);
    t.mock.timers.tick(200);
    ig.forEach((p) => assert.equal(s.primi(p, { tip: 'gotovo' }), undefined));
  }
  assert.equal(s.korak, 'kumovanje');
});
test('uljez: riječ, trag i brojanje glasova', (t) => {
  assert.ok(prebroj({ a: 'u', b: 'u', u: 'a' }, 'u').uhvacen);
  assert.ok(!prebroj({ a: 'u', u: 'a' }, 'u').uhvacen);
  assert.ok(!prebroj({}, 'u').uhvacen);
  assert.deepEqual([vrijemePrice(3), vrijemePrice(8)], [75, 150]);
  const { s, ig } = zapocni(t, 5, 'uljez');
  s.dalje();
  const [rijec, trag] = s.stanje.rijeci[0];
  for (const p of ig) {
    const v = s.zaIgraca(p).prikaz, ja = p.id === s.stanje.uljez;
    assert.equal(v.rijec, ja ? undefined : rijec);
    assert.equal(v.trag, ja ? trag : undefined);
  }
  assert.ok(!JSON.stringify(s.zaEkran().prikaz).includes(`"${rijec}"`) && !('uljez' in s.zaEkran().prikaz));
  ig.forEach((p) => s.primi(p, { tip: 'spreman' }));
  assert.equal(s.korak, 'glasanje');
});
test('uljez: poređenje riječi i bodovi', () => {
  for (const [a, r] of [[' Snijeg ', ['snijeg', '']], ['sneg', ['snijeg', '']], ['papuce', ['papuče', '']], ['traktro', ['traktor', '', ['traktro']]], ['Nogomet', ['fudbal', '', ['nogomet']]], ['momacko vece', ['momačko veče', '']]]) assert.ok(istaRijec(a, r), a);
  for (const [a, r] of [['', ['šah', '']], ['?!', ['šah', '']], ['čaj', ['šah', '']], ['kosa', ['koza', '']], ['zgrada', ['škola', '']]]) assert.ok(!istaRijec(a, r), a);
  const glasovi = { a: 'u', b: 'a', u: 'a' };
  assert.deepEqual(bodujUljeza({ glasovi, uljez: 'u', uhvacen: true, pogodio: false }), { a: 200 });
  assert.deepEqual(bodujUljeza({ glasovi, uljez: 'u', uhvacen: false, pogodio: false }), { a: 200, u: 400 });
  assert.deepEqual(bodujUljeza({ glasovi, uljez: 'u', uhvacen: true, pogodio: true }), { u: 600 });
});
test('uljez: zadnja šansa', (t) => {
  const { s, ig } = zapocni(t, 3, 'uljez');
  const doPogadjanja = () => { s.dalje(); s.dalje(); const u = s.igrac(s.stanje.uljez), o = ig.filter((p) => p !== u); o.forEach((p) => s.primi(p, { tip: 'glas', za: u.id })); s.primi(u, { tip: 'glas', za: o[0].id }); return [u, o]; };
  let [u, o] = doPogadjanja();
  const rijec = s.stanje.rijeci[0][0];
  assert.equal(s.korak, 'pogadjanje');
  assert.ok(!JSON.stringify([s.zaEkran(), s.zaIgraca(u)]).includes(rijec)); // riječ se još ne otkriva
  s.primi(o[0], { tip: 'rijec', tekst: rijec });
  assert.equal(s.korak, 'pogadjanje');
  s.primi(u, { tip: 'rijec', tekst: rijec.toUpperCase() });
  assert.equal(s.korak, 'otkrivanje');
  assert.equal(u.bodovi, 600);
  assert.deepEqual(o.map((p) => p.bodovi), [0, 0]);
  ig.forEach((p) => { p.bodovi = 0; });
  [u, o] = doPogadjanja();
  s.prekid(u); // uljez ode: runda ide dalje po glasovima
  assert.equal(s.korak, 'otkrivanje');
  assert.equal(u.bodovi, 0);
  assert.deepEqual(o.map((p) => p.bodovi), [200, 200]);
});
test('ko sam ja: krug, tajna, pogodak i dalje', (t) => {
  for (let i = 0; i < 50; i++) { const m = dodijeli(['a', 'b', 'c', 'd']); assert.ok(Object.entries(m).every(([a, b]) => a !== b)); assert.equal(new Set(Object.values(m)).size, 4); }
  const { s, ig } = zapocni(t, 3, 'kosamja');
  s.dalje();
  ig.forEach((p) => s.primi(p, { tip: 'lik', tekst: `Tajni${p.id}` }));
  assert.equal(s.korak, 'pitanja');
  const st = s.stanje;
  const autorOd = (p) => s.igrac(Object.keys(st.meta).find((a) => st.meta[a] === p.id));
  const naRedu = s.igrac(st.naRedu), autor = autorOd(naRedu);
  const treci = ig.find((p) => p !== naRedu && p !== autor);
  const lik = st.likovi[naRedu.id];
  assert.ok(!JSON.stringify([s.zaIgraca(naRedu), s.zaEkran()]).includes(lik));
  assert.equal(s.zaIgraca(naRedu).prikaz.autor, autor.ime);
  assert.equal(s.zaIgraca(treci).prikaz.lik, lik);
  s.primi(naRedu, { tip: 'pogodak', redni: 0 }); s.primi(treci, { tip: 'pogodak', redni: 0 }); s.primi(treci, { tip: 'dalje', redni: 0 });
  assert.equal(s.korak, 'pitanja');
  s.prekid(naRedu);
  assert.equal(s.korak, 'pitanja');
  s.udji({ token: naRedu.token });

  // „Dalje“ i istek vremena ne otkrivaju lika; igrač ide na začelje
  s.primi(naRedu, { tip: 'dalje', redni: 0 });
  assert.equal(s.korak, 'otkrivanje');
  assert.ok(!JSON.stringify([s.zaIgraca(naRedu), s.zaEkran()]).includes(lik));
  s.dalje(); s.dalje(); s.dalje(); s.dalje(); s.dalje();
  assert.equal(s.korak, 'pitanja');
  assert.equal(st.naRedu, naRedu.id);

  // sada svi pogađaju redom, pa se igra sama završava
  s.primi(autor, { tip: 'pogodak', redni: 3 });
  assert.equal(s.zaEkran().prikaz.lik, lik);
  assert.deepEqual([naRedu.bodovi, autor.bodovi, treci.bodovi], [320, 100, 0]);
  s.dalje();
  for (const redni of [4, 5]) {
    assert.notEqual(st.naRedu, naRedu.id);
    s.primi(autorOd(s.igrac(st.naRedu)), { tip: 'pogodak', redni });
    s.dalje();
  }
  assert.equal(s.faza, 'kraj');
  assert.ok(s.prikaz(null).poredak.every((r) => r.lik && r.bodovi === 420));
});
test('ko sam ja: vrti se bez kraja dok domaćin ne završi, a bodovi ostaju', (t) => {
  const { s, ig } = zapocni(t, 3, 'kosamja');
  s.dalje(); s.dalje();
  for (let i = 0; i < 60; i++) s.dalje();
  assert.equal(s.faza, 'igra');
  ig[0].bodovi = 300;
  s.upravljaj({ radnja: 'zavrsi' });
  assert.equal(s.faza, 'kraj');
  assert.equal(s.poredak[0].bodovi, 300);
  s.upravljaj({ radnja: 'pocni', mod: 'uljez' });
  s.upravljaj({ radnja: 'zavrsi' });
  assert.equal(s.faza, 'igra');
});
test('ko sam ja: izbacivanje igrača na redu ne zaustavlja krug', (t) => {
  const { s } = zapocni(t, 4, 'kosamja');
  s.dalje(); s.dalje();
  const id = s.stanje.naRedu;
  s.izbaci(id);
  s.dalje();
  for (let i = 0; i < 12; i++) { assert.notEqual(s.stanje.naRedu, id); s.dalje(); }
});
test('zacini: petnaest igrača i prazan lonac, svako dobije drugu riječ u sve tri runde', (t) => {
  const { s, ig } = zapocni(t, NAJVISE, 'zacini');
  s.dalje(); s.dalje();
  const sve = [];
  for (let r = 0; r < 3; r++) { sve.push(...ig.map((p) => s.stanje.rijeci[p.id])); s.dalje(); s.dalje(); }
  assert.equal(new Set(sve).size, 45);
});
