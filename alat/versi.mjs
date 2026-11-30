/* Menaikkan angka versi CSS dan JS supaya peramban peserta memakai berkas terbaru. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), config = path.join(AKAR, 'assets/js/config.js');
const isi = fs.readFileSync(config, 'utf8'), baru = Number(/VERSI: '(\d+)'/.exec(isi)[1]) + 1;
fs.writeFileSync(config, isi.replace(/VERSI: '\d+'/, "VERSI: '" + baru + "'"));
for (const f of ['index.html', 'daftar/index.html', 'map/index.html', 'panduan/index.html', 'privasi/index.html', 'dasbor/index.html', 'dasbor/tinjau/index.html', 'dasbor/peserta/index.html', 'dasbor/pengaturan/index.html']) {
  const p = path.join(AKAR, f);
  fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(/\?v=\d+/g, '?v=' + baru));
}
console.log('Versi ' + baru + '.');
