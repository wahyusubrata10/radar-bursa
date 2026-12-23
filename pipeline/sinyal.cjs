// Sinyal teknikal. Rumus yang sama dipakai di layar (build.cjs) dan di uji masa lalu (uji.cjs).
// Akumulasi dan distribusi diduga dari harga dan volume. Data broker tidak tersedia gratis, jadi jangan disebut "bandar masuk".
exports.SINYAL = {
  tembus: (f) => f.breakout && f.rvol >= 1.5 && f.aboveEma50,
  siap: (f) => (f.compression || f.baseFormation || f.consolidation) && f.distResist <= 4 && f.aboveEma50 && !f.breakout,
  bertahan: (f) => f.retestHold && f.aboveEma20,
  kumpul: (f) => f.accumScore >= 50 && f.accumScore > f.distScore,
  puncak: (f) => f.newHigh52 && f.rvol >= 1.3,
  ramai: (f) => f.rvol >= 3 && f.chg1d > 0,
  istirahat: (f) => f.emaStackBull && Math.abs(f.distEma20) <= 2 && f.rsi >= 40 && f.rsi <= 62,
  balik: (f) => f.rsi <= 35 && (f.rsiDivBull || f.macdDivBull || f.stochCrossUp) && f.bullCandle,
  jebol: (f) => f.breakdown && f.rvol >= 1.5 && !f.aboveEma50 && f.chg1d < 0,
  lepas: (f) => f.distScore >= 50 && f.distScore > f.accumScore,
};
exports.sinyal = (f) => Object.keys(exports.SINYAL).filter((k) => !!exports.SINYAL[k](f));
