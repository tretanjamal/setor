/* Menyambungkan portal ke Spreadsheet, lalu menerbitkannya.
   Pakai: node alat/sambung.mjs https://script.google.com/macros/s/XXXX/exec
   Tambahkan --tanpa-terbit untuk hanya memeriksa dan menyimpan alamat. */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), url = (process.argv[2] || '').trim();
const berhenti = p => { console.error('\nBelum berhasil: ' + p); process.exit(1); };
if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) berhenti('alamat harus berbentuk https://script.google.com/macros/s/.../exec (bukan /dev, bukan alamat editor).');

async function kirim(isi) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(isi) });
  const t = await r.text();
  try { return JSON.parse(t); } catch (x) { berhenti('server tidak menjawab JSON. Di Terapkan > Kelola deployment, pastikan "Jalankan sebagai: Saya" dan "Yang memiliki akses: Siapa saja".'); }
}

const info = await kirim({ aksi: 'info' });
if (!info.ok) berhenti(info.pesan + ' Jalankan fungsi pasang di editor Apps Script, lalu coba lagi.');
console.log('Spreadsheet terbaca: ' + info.data.kegiatan + ', ' + info.data.tagihan.length + ' tagihan, ' + info.data.peserta + ' peserta.');
for (const aksi of ['data', 'berkas', 'tinjau', 'simpanPengaturan', 'imporPeserta']) {
  const r = await kirim({ aksi });
  if (r.ok || r.galat !== 'sesi') berhenti('aksi "' + aksi + '" tidak tertutup sebagaimana mestinya. Tempel ulang Kode.gs lalu buat versi deployment baru.');
}
const asing = await kirim({ aksi: 'masuk', kode: 'ZZZZZZ' });
if (asing.ok || asing.galat !== 'kode') berhenti('pemeriksaan kode peserta tidak berjalan. Tempel ulang Kode.gs.');
console.log('Data tertutup tanpa login: lulus.');

const config = path.join(AKAR, 'assets/js/config.js');
fs.writeFileSync(config, fs.readFileSync(config, 'utf8').replace(/API_URL: '[^']*'/, "API_URL: '" + url + "'"));
execFileSync('node', [path.join(AKAR, 'alat/versi.mjs')], { stdio: 'inherit' });
console.log('Alamat disimpan di assets/js/config.js.');
if (process.argv.includes('--tanpa-terbit')) process.exit(0);

const jalan = (p, ...a) => execFileSync(p, a, { cwd: AKAR, stdio: 'inherit' });
jalan('git', 'add', 'assets/js/config.js', '*.html');
jalan('git', 'commit', '-m', 'Sambungkan portal ke Spreadsheet');
jalan('git', 'push');
jalan('gh', 'workflow', 'run', 'terbitkan.yml', '--repo', 'tretanjamal/yukmain');
console.log('\nSelesai. Portal aktif di https://yukmain.id/setor/ dalam 1 sampai 2 menit.');
