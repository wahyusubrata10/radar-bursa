/* Status cadangan: kapan terakhir disimpan, dan berapa transaksi yang belum ikut. Berkasnya dibuat exportW di app.js; di sini hanya catatan kecil di HP (yh.cadang). */
const CADANG = (() => {
  const sidik = (x) => { let h = 2166136261; for (const c of JSON.stringify(x)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(36); };
  // Satu tanda per transaksi. Transaksi kembar persis dihitung sendiri-sendiri; yang diubah dianggap belum tersalin
  const tanda = (asli, dompet) => {
    const n = {}, l = [...((asli && asli.tx) || []).map((x) => 'r' + sidik(x)), ...((dompet && dompet.tx) || []).map((x) => 's' + sidik([x.t, x.s, x.a, +x.q || 0, +x.v || 0]))];
    return l.map((k) => { n[k] = (n[k] || 0) + 1; return n[k] > 1 ? `${k}.${n[k]}` : k; });
  };
  const utuh = (c) => (c && c.v === 1 && Number.isFinite(c.at) && c.at > 0 && Array.isArray(c.k) && c.k.every((x) => typeof x === 'string') ? c : null);
  function status(c, asli, dompet) { const u = utuh(c), l = tanda(asli, dompet), s = new Set(u ? u.k : []); return { ada: l.length, at: u ? u.at : 0, belum: l.filter((x) => !s.has(x)).length }; }
  // Satu baris; tgl(ms) => "12 Des"
  const kata = (x, tgl) => (!x.at ? `Belum pernah, ${x.ada} transaksi` : `Terakhir ${tgl(x.at)}, ${x.belum ? `${x.belum} transaksi belum tersalin` : 'semua transaksi tersalin'}`);
  // Riwayat nilai simulasi dari berkas cadangan: yang rusak dibuang, satu per hari, urut tanggal
  const nilai = (l) => {
    const o = {}; for (const x of Array.isArray(l) ? l : []) if (x && /^20\d\d-\d\d-\d\d$/.test(x.d) && Date.parse(x.d) > 0 && Number.isFinite(x.v) && x.v > 0 && Number.isFinite(x.i) && x.i > 0) o[x.d] = { d: x.d, v: x.v, i: x.i };
    return Object.keys(o).sort().map((d) => o[d]).slice(-500);
  };
  return { tanda, utuh, status, kata, nilai };
})();
if (typeof module === 'object') module.exports = CADANG;
