'use strict';
const test = require('node:test'), eq = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm'), D = path.join(__dirname, '..', 'site');
// Semua skrip halaman berbagi satu ruang nama: const atau let yang sama di dua berkas mematikan berkas yang kedua
const skrip = [...fs.readFileSync(path.join(D, 'index.html'), 'utf8').matchAll(/<script[^>]*src="([^"]+)"/g)].map((x) => x[1]);
test('tidak ada nama global yang dideklarasikan dua kali', () => { eq.ok(skrip.length > 50); eq.doesNotThrow(() => new vm.Script(skrip.map((f) => fs.readFileSync(path.join(D, f), 'utf8')).join('\n;\n'))); });
test('setiap skrip halaman tersimpan untuk mode offline', () => { const sw = fs.readFileSync(path.join(D, 'sw.js'), 'utf8'); eq.deepEqual(skrip.filter((f) => !sw.includes(`'${f}'`)), []); });
test('pintasan ikon menuju halaman yang dikenal', () => { const m = JSON.parse(fs.readFileSync(path.join(D, 'manifest.webmanifest'), 'utf8')), f = fs.readFileSync(path.join(D, 'fitur.js'), 'utf8').match(/DARI_IKON = \{([^}]+)\}/)[1]; for (const s of m.shortcuts) eq.match(f, new RegExp(`\\b${s.url.match(/^\.\/#a=([a-z]+)$/)[1]}:`)); });
