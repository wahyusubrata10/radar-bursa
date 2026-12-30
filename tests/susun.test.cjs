const test = require('node:test'), eq = require('node:assert'), fs = require('fs'), path = require('path'), R = require('../site/rumah-hitung.js'), CEK = require('../site/cek-hitung.js');
const b = (f) => fs.readFileSync(path.join(__dirname, '../site', f), 'utf8'), isi = (l) => l.map((x) => `${x.s} ${x.t}`);
const dv = { BBRI: [['2026-04-21', 209], ['2025-12-30', 137], ['2025-04-11', 208.4], ['2024-12-27', 135]], ASII: [['2026-10-13', 98], ['2026-05-05', 292]] };
const kal = (hari, l) => CEK.kalender({ hari, hariKe: 30, libur: new Set(['2026-12-25']), saham: l.map(([s, q]) => ({ s, q, dv: dv[s], mk: 'id' })) });

test('agenda posisi: ex-date tampil dari H-7 sampai harinya', () => {
  for (const [hari, ada] of [['2026-12-21', 0], ['2026-12-22', 1], ['2026-12-25', 1], ['2026-12-29', 1], ['2026-12-30', 0]]) eq.deepEqual(isi(R.agenda(kal(hari, [['BBRI', 1000]]), hari)), ada ? ['BBRI 2026-12-29'] : [], hari);
});
test('agenda posisi: hanya saham yang dipegang, bukan watchlist, libur, atau jadwal pasar', () => {
  eq.deepEqual(R.agenda(kal('2026-12-24', [['BBRI', 0], ['ASII', 300]]), '2026-12-24'), []);
  eq.ok(kal('2026-12-24', [['BBRI', 0]]).some((x) => x.j === 'libur'));
});
test('agenda posisi: urut dari yang terdekat, dan butirnya sama dengan kalender', () => {
  const l = [{ j: 'dividen', s: 'B', t: '2026-12-29', q: 1 }, { j: 'dividen', s: 'A', t: '2026-12-28', q: 1 }], o = R.agenda(l, '2026-12-25'); eq.deepEqual(isi(o), ['A 2026-12-28', 'B 2026-12-29']); eq.equal(o[1], l[0]);
});
test('susun.js ikut termuat di halaman dan di simpanan offline', () => { eq.ok(b('index.html').includes('src="susun.js"')); eq.ok(b('sw.js').includes("'susun.js'")); });
// Mona menggambar angka nol bergaris miring hanya di tabular-nums. Dipakai di sebagian layar, bentuk nolnya jadi dua macam
test('angka nol satu bentuk di semua layar', () => { for (const f of ['app.css', 'ios.css', 'jalur.css', ...fs.readdirSync(path.join(__dirname, '../site')).filter((x) => x.endsWith('.js'))]) eq.ok(!/tabular-nums|"tnum"/.test(b(f)), f); });
test('tiap fitur yang keluar dari Hari ini dan tab Grafik masih punya pintu', () => {
  const s = b('susun.js'); for (const x of ['data-ujis=', 'DCA.pintu(', 'MUSIM.pintu(', 'KALKULATOR.pintu(', 'data-lawan=', '"alertentry"', '"syarat"', '"jalur"', '"jalurcari"', '"lab"', '"sebar"', '"aruspasar"', '"jujur"', '"tentang"']) eq.ok(s.includes(x), x);
  for (const x of ["['dunia', 'Global']", "['sektor', 'Sektor']", "['movers', 'Movers']", 'data-act="alatcari"', 'data-act="pilihkan"', 'data-act="saring"', 'SUSUN.bacaan(', 'SUSUN.tentang(', 'SUSUN.status(']) eq.ok(b('app.js').includes(x), x);
  eq.ok(b('asli.js').includes("['mainan', 'Simulasi']")); eq.ok(b('lab.js').includes('ACT.racik()'), 'Backtest sinyal dibuka dari Strategy Lab'); eq.ok(b('movers.js').includes("['naik', 'Top gainer'], ['turun', 'Top loser']"));
});
test('semua tombol data-act punya penangannya', () => {
  const js = fs.readdirSync(path.join(__dirname, '../site')).filter((x) => x.endsWith('.js') && x !== 'sw.js').map(b).join('\n'), act = new Set([...js.matchAll(/data-act="([a-z0-9]+)"/g)].map((x) => x[1])); eq.ok(act.size > 40);
  for (const a of act) eq.ok(new RegExp(`(?:[{,;(]|ACT\\.|^)\\s*${a}\\s*(?::|=|,|\\})`, 'm').test(js), a);
});
