// Pemeriksaan laporan keuangan: tiap tanda diuji dengan laporan buatan
const A = require('assert'), t = require('node:test'), P = require('../pipeline/periksa.cjs'), R = require('../pipeline/lapor.cjs');
const T=['2022-12-31','2023-12-31','2024-12-31','2025-12-31'],b=(k,a)=>({['annual'+k]:a.map((v,i)=>[T[i],v]).filter(x=>x[1]!==null)});
const dasar=(x={})=>({cur:'IDR',d:Object.assign({},...Object.entries(Object.assign({OperatingRevenue:[100e9,110e9,120e9,130e9],CostOfRevenue:[60e9,66e9,72e9,78e9],GrossProfit:[40e9,44e9,48e9,52e9],OperatingIncome:[20e9,22e9,24e9,26e9],InterestExpense:[2e9,2e9,2e9,2e9],PretaxIncome:[18e9,20e9,22e9,24e9],TaxProvision:[4e9,4e9,5e9,5e9],NetIncomeCommonStockholders:[14e9,16e9,17e9,19e9],CashFlowsfromusedinOperatingActivitiesDirect:[15e9,16e9,17e9,18e9],FreeCashFlow:[10e9,10e9,10e9,10e9],CapitalExpenditure:[-5e9,-6e9,-7e9,-8e9],AccountsReceivable:[10e9,11e9,12e9,13e9],Inventory:[10e9,11e9,12e9,13e9],TotalAssets:[100e9,110e9,120e9,130e9],StockholdersEquity:[60e9,66e9,72e9,80e9],RetainedEarnings:[30e9,36e9,42e9,50e9],TotalDebt:[20e9,20e9,20e9,20e9],CashCashEquivalentsAndShortTermInvestments:[5e9,5e9,5e9,5e9],OrdinarySharesNumber:[1e9,1e9,1e9,1e9],CashDividendsPaid:[-5e9,-5e9,-5e9,-5e9]},x)).map(([k,a])=>b(k,a)))});
const o={sektor:'Barang Baku',nama:'Uji',fx:1,kini:'2026-04-15'},h=(x,q)=>{const r=P.periksa(dasar(x),{...o,...q});return Object.fromEntries(r.butir.map(z=>[z.k,z]))};
t('perusahaan sehat: 10 butir, semua baik',()=>{const r=h();A.equal(Object.keys(r).length,10);for(const k in r)A.equal(r[k].hasil,'baik',k+' '+r[k].kalimat)});
t('laba tanpa kas',()=>A.equal(h({CashFlowsfromusedinOperatingActivitiesDirect:[2e9,2e9,2e9,2e9]}).kas.hasil,'awas'));
t('batas tepat 60% masih baik',()=>A.equal(h({PretaxIncome:[10e9,10e9,10e9,10e9],TaxProvision:[0,0,0,0],CashFlowsfromusedinOperatingActivitiesDirect:[6e9,6e9,6e9,6e9]}).kas.hasil,'baik'));
t('kas dihitung dari kas bebas + belanja aset bila kosong',()=>A.equal(h({CashFlowsfromusedinOperatingActivitiesDirect:[null,null,null,null]}).kas.angka.kas,66e9));
t('piutang membengkak',()=>A.equal(h({AccountsReceivable:[10e9,11e9,12e9,30e9]}).piutang.hasil,'awas'));
t('data kosong tidak dianggap nol',()=>{const r=h({AccountsReceivable:[null,null,null,null],InterestExpense:[null,null,null,null],CashDividendsPaid:[null,null,null,null]});for(const k of['piutang','bunga','dividen'])A.equal(r[k].hasil,'kosong')});
t('saham bertambah',()=>A.equal(h({OrdinarySharesNumber:[1e9,1e9,1e9,1.3e9]}).saham.hasil,'awas'));
t('pemecahan saham bukan dilusi',()=>A.equal(h({OrdinarySharesNumber:[1e9,1e9,1e9,5e9]}).saham.hasil,'kosong'));
t('usaha yang dilepas disebut hanya bila tercatat',()=>{A.match(h({NetIncomeDiscontinuousOperations:[0,0,0,10e9]}).luar.kalimat,/dihentikan/);A.doesNotMatch(h({NetIncomeFromContinuingOperationNetMinorityInterest:[14e9,16e9,17e9,5e9]}).luar.kalimat,/dihentikan/)});
t('modal minus',()=>A.equal(h({StockholdersEquity:[10e9,5e9,1e9,-2e9]}).modal.hasil,'awas'));
t('modal tipis karena beli kembali saham dan tetap untung',()=>A.equal(h({StockholdersEquity:[10e9,5e9,1e9,-2e9],RepurchaseOfCapitalStock:[-9e9,-9e9,-9e9,-9e9]}).modal.hasil,'baik'));
t('dividen melebihi laba',()=>A.equal(h({CashDividendsPaid:[-25e9,-25e9,-25e9,-25e9]}).dividen.hasil,'awas'));
t('bank tidak dinilai dengan ukuran biasa',()=>{const r=P.periksa(dasar({TotalDeposits:[1,1,1,1]}),{...o,sektor:'Keuangan'});A.equal(r.jenis,'bank');A(!r.butir.some(x=>['kas','piutang','persediaan','utang','bunga','luar'].includes(x.k)));A(r.lewati.length>=6)});
t('laporan basi dan data hilang',()=>{A.equal(P.periksa(dasar(),{...o,kini:'2028-01-01'}).butir[0].k,'umum');A.equal(P.periksa(null,o).butir[0].hasil,'kosong');A.equal(P.periksa({d:{}},o).tgl,null)});
t('tanggal lampau tidak mengintip laporan yang belum terbit',()=>A.equal(P.periksa(dasar(),{...o,kini:'2025-12-01',lampau:true}).tgl,'2024-12-31'));
t('mata uang: laporan dolar tampil rupiah, angka relatif sama',()=>{const r=P.periksa({...dasar(),cur:'USD'},{...o,fx:18000});A.match(r.butir.find(x=>x.k==='utang').kalimat,/Rp/);A.equal(r.deret.laba[0],14e9*18000)});

t('ringkasan layar: awas lebih dulu, tanpa angka mentah', () => { const r = R.ringkas(P.periksa(dasar({ StockholdersEquity: [10e9, 5e9, 1e9, -2e9] }), o)); A.equal(r.b[0][1], 1); A.ok(r.b.every((x) => x.length === 4)); A.equal(R.ringkas(P.periksa(null, o)), null); });
