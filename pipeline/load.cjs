// Memuat mesin analisis Fin Sabana (skrip browser) ke dalam Node.
const fs = require('fs'), path = require('path'), vm = require('vm');
for (const f of ['indicators', 'structure', 'features', 'analysis', 'data', 'engine', 'macro', 'flow', 'risk', 'picks'])
  vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'engine', f + '.js'), 'utf8').replace(/typeof window !== 'undefined' \? window : global/g, 'globalThis'), { filename: f + '.js' });
module.exports = globalThis.RB;
