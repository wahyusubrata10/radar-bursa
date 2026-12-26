/* Tema dan grup usaha: daftar anggotanya dan hitungannya, tanpa layar. Keanggotaan grup diperiksa Desember 2026 dari pemberitaan (bukan dokumen keterbukaan informasi satu per satu): hanya emiten yang dikendalikan grupnya. Yang pengendalinya sudah berganti atau tidak jelas sengaja tidak dimasukkan: IATA, SILO, NOBU, LPPF, GMTD, SUPR */
(function (akar, buat) { const m = buat(); if (typeof module === 'object' && module.exports) module.exports = m; else akar.TEMAH = m; })(this, () => {
  'use strict';
  const ada = Number.isFinite, MIN = 3;
  // [kode, nama, keterangan singkat, anggota]
  const D = {
    id: [
      ['bigbank', 'Big 4 bank', 'Empat bank dengan market cap terbesar', 'BBCA BBRI BMRI BBNI'],
      ['bankdigital', 'Bank digital', 'Bank dengan layanan utama lewat aplikasi', 'ARTO BBYB BBHI AGRO BANK SUPA BBSI AMAR'],
      ['batubara', 'Batu bara', 'Tambang batu bara termal dan metalurgi', 'AADI ADMR BYAN ITMG PTBA BUMI GEMS CUAN INDY ABMM BSSR KKGI MBAP MCOL'],
      ['nikel', 'Nikel', 'Tambang dan smelter nikel', 'INCO ANTM NCKL MBMA HRUM DKFT NICL NICE'],
      ['emas', 'Emas', 'Tambang emas dan perhiasan', 'ANTM MDKA EMAS BRMS ARCI PSAB AMMN HRTA'],
      ['migas', 'Minyak dan gas', 'Hulu, distribusi, dan jasa migas', 'MEDC ENRG PGAS ELSA RAJA RATU AKRA'],
      ['terbarukan', 'Energi terbarukan', 'Panas bumi dan air', 'BREN PGEO ARKO KEEN HGII'],
      ['sawit', 'Kelapa sawit', 'Perkebunan dan CPO', 'AALI LSIP SIMP DSNG TAPG SSMS SGRO SMAR BWPT TBLA NSSS STAA TLDN JARR PGUN'],
      ['unggas', 'Unggas', 'Pakan dan peternakan ayam', 'CPIN JPFA MAIN SIPD WMPP WMUU AYAM'],
      ['semen', 'Semen', 'Produsen semen', 'INTP SMGR SMBR CMNT'],
      ['menara', 'Menara telekomunikasi', 'Penyewaan menara dan fiber', 'TOWR TBIG MTEL CENT'],
      ['properti', 'Properti residensial', 'Pengembang kota mandiri dan perumahan', 'BSDE CTRA SMRA PWON ASRI PANI CBDK LPKR'],
      ['kawasan', 'Kawasan industri', 'Penjualan dan sewa lahan industri', 'DMAS KIJA SSIA BEST LPCK'],
      ['rumahsakit', 'Rumah sakit', 'Jaringan rumah sakit', 'MIKA HEAL SILO SAME PRAY BMHS RSGK SRAJ'],
      ['rokok', 'Rokok', 'Produsen rokok', 'HMSP GGRM WIIM ITIC'],
      ['ritel', 'Ritel', 'Minimarket, department store, dan ritel khusus', 'AMRT MIDI ACES MAPI MAPA ERAA LPPF RALS MPPA MDIY'],
      ['kapal', 'Pelayaran', 'Kontainer, tanker, LNG, dan curah', 'SMDR TMAS HATM BULL SOCI HUMI GTSI'],
      ['karya', 'Konstruksi BUMN', 'Kontraktor pelat merah', 'ADHI PTPP WIKA WSKT WEGE WTON WSBP']],
    grup: [
      ['g-astra', 'Grup Astra', 'Dikendalikan Jardine Matheson lewat ASII', 'ASII UNTR AALI AUTO ASGR MMLP ACST', 'grup astra|jardine'],
      ['g-barito', 'Grup Barito', 'Prajogo Pangestu', 'BRPT TPIA BREN CUAN PTRO CDIA', 'prajogo|prajogo pangestu|grup barito|grup prajogo'],
      ['g-salim', 'Grup Salim', 'Keluarga Salim', 'INDF ICBP SIMP LSIP DNET ROTI IMAS IMJS BINA', 'grup salim|anthoni salim|anthony salim'],
      ['g-djarum', 'Grup Djarum', 'Keluarga Hartono', 'BBCA TOWR BELI RANC DATA', 'grup djarum|djarum|hartono'],
      ['g-sinarmas', 'Grup Sinar Mas', 'Keluarga Widjaja, pemilik akhir tiap emiten berbeda', 'INKP TKIM SMAR BSDE DMAS DUTI DSSA GEMS SMMA BSIM MORA KETR', 'grup sinar mas|grup sinarmas|widjaja'],
      ['g-bakrie', 'Grup Bakrie', 'Keluarga Bakrie, BUMI bersama Anthoni Salim', 'BNBR BUMI BRMS ENRG DEWA ELTY VKTR UNSP JGLE MDIA VIVA', 'grup bakrie'],
      ['g-adaro', 'Grup Adaro', 'Boy Thohir, keluarga Rachmat, dan mitra', 'ADRO AADI ADMR', 'grup adaro|boy thohir|thohir|garibaldi thohir'],
      ['g-merdeka', 'Saratoga dan Merdeka', 'Edwin Soeryadjaya dan Sandiaga Uno, MDKA bersama Boy Thohir', 'SRTG MDKA MBMA EMAS MPMX', 'grup merdeka|grup saratoga|edwin soeryadjaya|sandiaga'],
      ['g-hapsoro', 'Grup Hapsoro', 'Happy Hapsoro', 'RAJA RATU BUVA MINA PSKT', 'hapsoro|happy hapsoro|grup hapsoro'],
      ['g-isam', 'Grup Jhonlin', 'Haji Isam', 'JARR TEBE PGUN', 'haji isam|grup jhonlin|jhonlin'],
      ['g-triputra', 'Grup Triputra', 'T.P. Rachmat, sebagian bersama pemegang saham lain', 'TAPG DSNG ASSA DRMA', 'grup triputra|triputra|tp rachmat'],
      ['g-lippo', 'Grup Lippo', 'Keluarga Riady', 'LPKR LPCK MLPL MLPT MPPA', 'grup lippo|riady'],
      ['g-mnc', 'Grup MNC', 'Hary Tanoesoedibjo', 'BHIT BMTR MNCN MSIN KPIG IPTV BCAP BABP MSKY', 'grup mnc|hary tanoe|hary tanoesoedibjo'],
      ['g-emtek', 'Grup Emtek', 'Keluarga Sariaatmadja', 'EMTK SCMA BUKA SAME', 'grup emtek|sariaatmadja'],
      ['g-panin', 'Grup Panin', 'Keluarga Gunawan', 'PNBN PNLF PNIN PANS CFIN PNBS', 'grup panin'],
      ['g-map', 'Grup MAP', 'Dikendalikan Pacific Universal, didukung CVC, sejak Mei 2026', 'MAPI MAPA MAPB', 'grup map'],
      ['g-bumnbank', 'Bank BUMN', 'Bank milik negara dan anak usahanya', 'BMRI BBRI BBNI BBTN BRIS AGRO', 'bank bumn|himbara'],
      ['g-mindid', 'MIND ID', 'Holding tambang BUMN, INCO bersama Vale', 'ANTM PTBA TINS INCO', 'mind id|mindid|bumn tambang|holding tambang']],
    us: [
      ['mag7', 'Magnificent 7', 'Tujuh saham teknologi berkapitalisasi besar', 'AAPL MSFT GOOGL AMZN META NVDA TSLA', 'magnificent 7|magnificent seven|mag 7|mag7'],
      ['chip', 'Semikonduktor', 'Perancang, pabrik, dan mesin chip', 'NVDA AVGO AMD TSM ASML MU QCOM TXN AMAT LRCX KLAC INTC ARM MRVL'],
      ['software', 'Software dan cloud', 'Aplikasi bisnis dan basis data', 'MSFT ORCL CRM ADBE NOW INTU SNOW DDOG SHOP PLTR'],
      ['siber', 'Cybersecurity', 'Keamanan jaringan dan data', 'CRWD PANW NET'],
      ['server', 'Server dan jaringan AI', 'Perangkat untuk data center', 'DELL SMCI ANET CSCO'],
      ['listrikai', 'Listrik data center', 'Pembangkit dan peralatan listrik', 'VST CEG GEV ETN'],
      ['banksus', 'Bank besar', 'Bank komersial dan investasi', 'JPM BAC WFC C GS MS'],
      ['bayar', 'Pembayaran', 'Jaringan kartu dan dompet digital', 'V MA AXP PYPL'],
      ['kripto', 'Kripto dan broker', 'Bursa kripto dan pemegang Bitcoin', 'COIN MSTR HOOD'],
      ['farmasi', 'Farmasi', 'Obat dan bioteknologi', 'LLY NVO JNJ ABBV MRK PFE BMY AMGN GILD VRTX MRNA'],
      ['minyakus', 'Minyak dan gas', 'Produksi, kilang, dan jasa', 'XOM CVX COP EOG OXY PSX SLB'],
      ['pertahanan', 'Pertahanan', 'Pesawat dan sistem militer', 'LMT NOC RTX BA'],
      ['ritelus', 'Ritel', 'Supermarket dan ritel khusus', 'WMT COST TGT HD LOW TJX'],
      ['restoran', 'Restoran', 'Jaringan makanan dan kopi', 'MCD SBUX CMG'],
      ['streaming', 'Streaming dan hiburan', 'Film, musik, dan game', 'NFLX DIS SPOT RBLX'],
      ['mobil', 'Otomotif', 'Mobil listrik dan konvensional', 'TSLA GM F RIVN'],
      ['minuman', 'Consumer staples', 'Kebutuhan harian', 'KO PEP PG CL KHC MDLZ PM MO']] };
  const SEMUA = Object.entries(D).flatMap(([j, l]) => l.map(([id, n, k, a, kata]) => ({ id, n, k, a: a.split(' '), j, mk: j === 'us' ? 'us' : 'id', kata: kata || '' }))), KODE = Object.fromEntries(SEMUA.map((x) => [x.id, x]));
  const MASA = { d: ['1 hari', (s) => s.d], w: ['1 mgg', (s) => s.w], m: ['1 bln', (s) => s.m], m3: ['3 bln', (s) => (s.x ? s.x.m3 : null)], y: ['1 thn', (s) => s.y] };
  const rata = (l) => (l.length ? l.reduce((a, x) => a + x, 0) / l.length : null), tengah = (l) => { const b = l.filter(ada).sort((x, y) => x - y), n = b.length; return n ? (n % 2 ? b[n >> 1] : (b[n / 2 - 1] + b[n / 2]) / 2) : null; };
  // Anggota yang ada datanya dan masih diperdagangkan. cari: kode → saham atau undefined
  const anggota = (t, cari) => t.a.map(cari).filter((s) => s && !s.old && s.mk === t.mk);
  function ringkas(L, k) { const v = L.map(MASA[k][1]).filter(ada); return { n: v.length, r: v.length >= MIN ? rata(v) : null, naik: v.filter((x) => x > 0).length, turun: v.filter((x) => x < 0).length }; }
  const fundamental = (L) => ({ mc: L.reduce((a, s) => a + (s.f && s.f.mc > 0 ? s.f.mc : 0), 0), pe: tengah(L.map((s) => (s.f && s.f.pe > 0 ? s.f.pe : null))), pb: tengah(L.map((s) => (s.f && s.f.pb > 0 ? s.f.pb : null))), div: tengah(L.map((s) => (s.f && ada(s.f.div) ? s.f.div : null))), rugi: L.filter((s) => s.f && s.f.nm < 0).length });
  // Return indeks acuan per masa: 1 hari dan 1 bulan dari ringkasannya, sisanya dari closing harian dan bulanan
  function acuan(ix, k, bulan) { if (!ix) return null; const c = ix.sp || [], dari = (n) => (c.at(-1 - n) > 0 ? (ix.p / c.at(-1 - n) - 1) * 100 : null); return k === 'd' ? ix.d : k === 'w' ? dari(5) : k === 'm' ? (ada(ix.m) ? ix.m : dari(21)) : k === 'm3' ? dari(63) : bulan && bulan.length >= 12 ? (bulan.slice(-12).reduce((a, r) => a * (1 + (r || 0) / 1000), 1) - 1) * 100 : null; }
  /* Indeks tema dari data/bulan.json: tiap bulan rata-rata return anggota yang sudah tercatat, bobot sama. Hasil: { V, B: indeks acuan, b0: bulan awal, n: anggota yang punya riwayat, mula: anggota di bulan pertama } */
  function indeks(J, kode, ix, bulan = 60) {
    const S = kode.map((k) => J.d[k]).filter((x) => Array.isArray(x) && Array.isArray(x[1])), I = J.d[ix]; if (S.length < 2 || !I) return null; const di = (x, b) => { const v = x[1][b - x[0]]; return ada(v) ? v / 1000 : null; }; let b = Math.max(J.e - bulan + 1, I[0]); while (b <= J.e && S.filter((x) => di(x, b) != null).length < 2) b++; if (J.e - b < 11) return null;
    const V = [1], B = [1], mula = S.filter((x) => di(x, b) != null).length; for (let i = b; i <= J.e; i++) { const r = rata(S.map((x) => di(x, i)).filter((x) => x != null)); V.push(V.at(-1) * (1 + (r || 0))); B.push(B.at(-1) * (1 + (di(I, i) || 0))); } return { V, B, b0: b - 1, n: S.length, mula };
  }
  const milik = (kode) => SEMUA.filter((t) => t.a.includes(kode));
  return { MIN, D, SEMUA, KODE, MASA, tengah, anggota, ringkas, fundamental, acuan, indeks, milik };
});
