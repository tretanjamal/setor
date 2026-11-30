/* Uji backend/Kode.gs di atas tiruan Google. Jalankan: node alat/uji.mjs */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import '../assets/js/contoh/gas-tiruan.js';

const baca = f => fs.readFileSync(new URL('../backend/' + f, import.meta.url), 'utf8'), kode = baca('Kode.gs');
let s, kk, sandi, lulus = 0, urut = 0;
function mulai(tambahan = '') {
  s = GasTiruan(kode + tambahan);
  s.pasang();
  sandi = /sandi {2}(\S+)/.exec(s.log.join('\n'))[1];
  kk = /peserta: (\S+)/.exec(s.log.join('\n'))[1];
}
const klien = () => crypto.randomUUID();
const baris = n => s.simpanan.lembar[n].isi;
const daftar = (x = {}) => s.kirim({ aksi: 'daftar', kodeKegiatan: kk, nama: 'Siti Aminah', sekolah: 'SDN Torjun 1', kecamatan: 'Torjun', peran: 'Guru kelas', wa: '0812 3456 7890', username: 'guru' + (++urut), sandi: 'rahasia1', ...x });
const saya = t => s.kirim({ aksi: 'saya', token: t });
const kodeDari = n => baris('Peserta').find(b => b[1] === (n || 'Siti Aminah'))[0];
const token = () => s.kirim({ aksi: 'login', pengguna: 'panitia', sandi }).data.token;
const pdf = (n = 'rpm.pdf', isi = '%PDF-1.7 contoh') => ({ nama: n, data: Buffer.from(isi).toString('base64') });
const rpm = (k, x = {}) => s.kirim({ aksi: 'kirim', token: k, tagihan: 'rpm', judul: 'Pecahan', idKlien: klien(), berkas: pdf(), ...x });
function ubahAtur(k, v) { const b = baris('Pengaturan').find(x => x[0] === k); b[1] = v; delete s.simpanan.cache.info; }
function ubahTenggat(v) { baris('Tagihan').slice(1).forEach(b => { b[7] = v; }); delete s.simpanan.cache.info; }
function uji(nama, f) {
  mulai();
  ubahTenggat('2099-12-31 23:59');
  try { f(); lulus++; console.log('  lulus  ' + nama); } catch (x) { console.log('  GAGAL  ' + nama + '\n' + x.stack); process.exitCode = 1; }
}
const kabid = () => { s.akunKabid(); return s.kirim({ aksi: 'login', pengguna: 'kabidsd', sandi: /kabidsd {2}dan sandi {2}(\S+)/.exec(s.log.join('\n'))[1] }).data; };
const galat = (r, g) => { assert.equal(r.ok, false, 'seharusnya ditolak: ' + JSON.stringify(r)); assert.equal(r.galat, g, r.pesan); };
const ok = r => { assert.equal(r.ok, true, r.pesan); return r.data; };

uji('SHA-256 tiruan sama dengan yang asli', () => {
  const t = token(), b = Object.keys(s.simpanan.cache).find(k => k.startsWith('sesi_'));
  assert.equal(b, 'sesi_' + createHash('sha256').update(t).digest('hex'));
});
uji('pasang aman dijalankan dua kali', () => { const awal = JSON.stringify(s.simpanan.lembar); s.pasang(); assert.equal(JSON.stringify(s.simpanan.lembar), awal); });
uji('info publik tidak memuat data peserta', () => {
  const k = ok(daftar()).token; rpm(k);
  const t = JSON.stringify(s.buka());
  ['Siti', 'TORJUN 1', '6281', kodeDari(), k, kk].forEach(x => assert.ok(!t.includes(x), 'bocor: ' + x));
});
uji('tenggat dibaca sebagai WIB', () => { ubahTenggat('2026-12-03 23:59'); assert.equal(s.buka().data.tagihan[0].tenggat, Date.UTC(2026, 11, 3, 16, 59)); });
uji('tenggat yang diubah Spreadsheet menjadi tanggal tetap terbaca', () => {
  baris('Tagihan').slice(1).forEach(b => { b[7] = new Date(Date.UTC(2026, 11, 3, 16, 59)); });
  delete s.simpanan.cache.info;
  assert.equal(s.buka().data.tagihan[0].tenggat, Date.UTC(2026, 11, 3, 16, 59));
});
uji('daftar lalu masuk', () => {
  const d = ok(daftar({ username: 'SitiAminah' })); assert.equal(ok(saya(d.token)).peserta.sekolah, 'SDN TORJUN 1');
  for (const u of ['sitiaminah', ' SITIAMINAH ', '081234567890', '+62 812-3456-7890', '81234567890']) assert.equal(ok(s.kirim({ aksi: 'masuk', username: u, sandi: 'rahasia1' })).peserta.nama, 'Siti Aminah', u);
});
uji('daftar ditolak: kode kegiatan salah', () => galat(daftar({ kodeKegiatan: 'SALAH' }), 'kode_kegiatan'));
uji('daftar ditolak: pendaftaran tutup', () => { ubahAtur('pendaftaran', 'tutup'); galat(daftar(), 'tutup'); });
uji('daftar ditolak: kembar meski beda huruf dan spasi', () => { ok(daftar()); galat(daftar({ nama: ' siti  AMINAH', sekolah: 'sdn torjun 1' }), 'kembar'); });
uji('daftar ditolak: kecamatan di luar Sampang, nama kosong, WA salah', () => { galat(daftar({ kecamatan: 'Pamekasan' }), 'isian'); galat(daftar({ nama: '   ' }), 'isian'); galat(daftar({ wa: '123' }), 'isian'); });
uji('nomor WhatsApp wajib saat mendaftar, boleh kosong bila dimasukkan panitia', () => {
  ['', '   ', null, undefined, '-', '0', '12345'].forEach(wa => galat(daftar({ wa }), 'isian')); assert.equal(baris('Peserta').length, 1);
  ['081234567890', '+62 812-3456-7891', '6281234567892', '81234567893'].forEach((wa, i) => ok(daftar({ wa, nama: 'Peserta ' + i })));
  assert.deepEqual(baris('Peserta').slice(1).map(b => b[5]), ['6281234567890', '6281234567891', '6281234567892', '6281234567893']);
  ok(s.kirim({ aksi: 'simpanPeserta', token: token(), nama: 'Tanpa WA', sekolah: 'SDN 9', kecamatan: 'Omben' }));
});
uji('rumus Spreadsheet dinetralkan', () => {
  const k = ok(daftar({ nama: '=IMPORTXML("x")', sekolah: '+SDN' })).token;
  ok(rpm(k, { judul: '=1+1', mapel: '@x', kelas: '-2' }));
  [...baris('Peserta'), ...baris('Kiriman')].flat().forEach(v => assert.ok(!/^[=+\-@]/.test(v), v));
});
uji('masuk dengan akun salah, kosong, atau kode peserta ditolak', () => {
  ok(daftar({ username: 'siti' })); const k = kodeDari();
  [{}, { username: '', sandi: '' }, { username: 'siti' }, { username: 'siti', sandi: 'salah123' }, { username: 'tidakada', sandi: 'rahasia1' }, { kode: k }, { username: k, sandi: k }, { username: 'siti', sandi: '' }].forEach(x => galat(s.kirim({ aksi: 'masuk', ...x }), 'login'));
});
uji('kode peserta tidak lagi bisa dipakai untuk apa pun', () => {
  const t = ok(daftar()).token, r = ok(rpm(t)), k = kodeDari();
  galat(s.kirim({ aksi: 'saya', kode: k }), 'sesi'); galat(s.kirim({ aksi: 'saya', token: k }), 'sesi'); galat(rpm(k), 'sesi'); galat(s.kirim({ aksi: 'kirim', kode: k, tagihan: 'rpm', judul: 'x', idKlien: klien(), berkas: pdf() }), 'sesi');
  galat(s.kirim({ aksi: 'berkasSaya', kode: k, id: r.id }), 'sesi'); assert.ok(!JSON.stringify(saya(t)).includes('"kode"'));
});
uji('sesi peserta tidak bisa dipalsukan, diubah, atau dipakai setelah kedaluwarsa', () => {
  const a = ok(daftar()).token, b = ok(daftar({ nama: 'Budi' })).token, A = a.split('.'), B = b.split('.');
  [[B[0], A[1], A[2], A[3]], [A[0], String(+A[1] + 1), A[2], A[3]], [A[0], A[1], B[2], A[3]], [A[0], A[1], A[2], 'a'.repeat(64)], [A[0], A[1], A[2], ''], [A[0], A[1], A[2]]].forEach(x => galat(saya(x.join('.')), 'sesi'));
  galat(saya({}), 'sesi'); galat(saya(null), 'sesi'); const asli = Date.now; Date.now = () => asli() + 31 * 86400000; try { galat(saya(a), 'sesi'); } finally { Date.now = asli; } ok(saya(a));
});
uji('ganti sandi: yang lama dan sesi lama mati, yang baru berlaku', () => {
  const t = ok(daftar({ username: 'siti' })).token; galat(s.kirim({ aksi: 'gantiSandiSaya', token: t, lama: 'salah', baru: 'barubaru' }), 'login'); galat(s.kirim({ aksi: 'gantiSandiSaya', token: t, lama: 'rahasia1', baru: '123' }), 'isian');
  const n = ok(s.kirim({ aksi: 'gantiSandiSaya', token: t, lama: 'rahasia1', baru: 'barubaru' })).token; galat(saya(t), 'sesi'); ok(saya(n)); galat(s.kirim({ aksi: 'masuk', username: 'siti', sandi: 'rahasia1' }), 'login'); ok(s.kirim({ aksi: 'masuk', username: 'siti', sandi: 'barubaru' }));
});
uji('nama pengguna: aturan, kembar, sandi pendek', () => {
  ['abc', 'a b c d', 'siti@x', '12345678', 'x'.repeat(31), '', null, '=siti'].forEach(username => galat(daftar({ username }), 'isian')); ['12345', '', null, ' spasi12'].forEach(x => galat(daftar({ sandi: x }), 'isian'));
  assert.equal(baris('Peserta').length, 1); ok(daftar({ username: 'siti' })); galat(daftar({ nama: 'Budi', username: 'SITI' }), 'username');
});
uji('sandi peserta tersimpan sebagai sidik bergaram', () => {
  ok(daftar({ sandi: 'kataSandiKu' })); ok(daftar({ nama: 'Budi', sandi: 'kataSandiKu' })); const i = baris('Peserta')[0].indexOf('sandi'), [a, b] = baris('Peserta').slice(1);
  assert.match(a[i], /^[0-9a-f]{64}$/); assert.notEqual(a[i], b[i]); assert.ok(!JSON.stringify(s.simpanan).includes('kataSandiKu'));
});
uji('peserta: 8 kali salah lalu terkunci, peserta lain tidak ikut terkunci', () => {
  ok(daftar({ username: 'siti' })); ok(daftar({ nama: 'Budi', username: 'budi', wa: '081111111111' })); for (let i = 0; i < 8; i++) galat(s.kirim({ aksi: 'masuk', username: 'siti', sandi: 'x' }), 'login');
  galat(s.kirim({ aksi: 'masuk', username: 'Siti ', sandi: 'rahasia1' }), 'terkunci'); for (let i = 0; i < 8; i++) galat(s.kirim({ aksi: 'masuk', username: ['081111111111', '+62 811-1111-1111', '6281111111111', '81111111111'][i % 4], sandi: 'x' }), 'login'); galat(s.kirim({ aksi: 'masuk', username: '0811 1111 1111', sandi: 'rahasia1' }), 'terkunci'); ok(s.kirim({ aksi: 'masuk', username: 'budi', sandi: 'rahasia1' }));
  ok(s.kirim({ aksi: 'simpanPeserta', token: token(), kode: kodeDari(), nama: 'Siti Aminah', sekolah: 'SDN Torjun 1', kecamatan: 'Torjun', wa: '081234567890', sandiBaru: 'dariPanitia' })); ok(s.kirim({ aksi: 'masuk', username: 'siti', sandi: 'dariPanitia' }));
});
uji('nomor WhatsApp yang dipakai dua peserta tidak bisa untuk masuk', () => { ok(daftar({ username: 'siti' })); ok(daftar({ nama: 'Budi', username: 'budi' })); galat(s.kirim({ aksi: 'masuk', username: '081234567890', sandi: 'rahasia1' }), 'login'); ok(s.kirim({ aksi: 'masuk', username: 'budi', sandi: 'rahasia1' })); });
uji('peserta hasil impor dilengkapi pemiliknya, sekali saja', () => {
  ok(s.kirim({ aksi: 'imporPeserta', token: token(), baris: [['Siti Aminah', 'SDN Torjun 1', 'Torjun', '0899999999'], ['Budi', 'SDN X', 'Omben']] })); const k = kodeDari();
  galat(daftar(), 'kembar'); const t = ok(daftar({ wa: '0899999999', username: 'siti' })).token; assert.equal(baris('Peserta').length, 3); assert.equal(kodeDari(), k); ok(saya(t)); galat(daftar({ wa: '0899999999', username: 'maling' }), 'kembar');
  ok(daftar({ nama: 'Budi', sekolah: 'SDN X', kecamatan: 'Omben' })); assert.equal(baris('Peserta').length, 3);
});
uji('peserta nonaktif tidak bisa masuk, sesinya gugur, dan tidak bisa diambil alih', () => {
  const t = ok(daftar({ username: 'siti' })).token; ok(s.kirim({ aksi: 'simpanPeserta', token: token(), kode: kodeDari(), nama: 'Siti Aminah', sekolah: 'SDN Torjun 1', kecamatan: 'Torjun', aktif: false }));
  galat(saya(t), 'sesi'); galat(s.kirim({ aksi: 'masuk', username: 'siti', sandi: 'rahasia1' }), 'login'); galat(daftar({ username: 'maling' }), 'kembar');
});
uji('Spreadsheet: ganti sandi panitia, kabid, dan peserta lewat kolom sandi_baru', () => {
  const kol = (t, n) => baris(t)[0].indexOf(n) + 1, t = ok(daftar({ username: 'siti' })).token; s.akunKabid(); const lama = token();
  s.ketik('Admin', 2, kol('Admin', 'sandi_baru'), 'panitiaBaru1'); ok(s.kirim({ aksi: 'login', pengguna: 'panitia', sandi: 'panitiaBaru1' })); galat(s.kirim({ aksi: 'login', pengguna: 'panitia', sandi }), 'login'); galat(s.kirim({ aksi: 'data', token: lama }), 'sesi');
  s.ketik('Admin', 3, kol('Admin', 'sandi_baru'), 'kabidBaru1'); assert.equal(ok(s.kirim({ aksi: 'login', pengguna: 'kabidsd', sandi: 'kabidBaru1' })).peran, 'pimpinan');
  s.ketik('Peserta', 2, kol('Peserta', 'sandi_baru'), 'pesertaBaru'); ok(s.kirim({ aksi: 'masuk', username: 'siti', sandi: 'pesertaBaru' })); galat(saya(t), 'sesi');
  ['panitiaBaru1', 'kabidBaru1', 'pesertaBaru'].forEach(x => assert.ok(!JSON.stringify(s.simpanan.lembar).includes(x), 'sandi tertinggal: ' + x)); assert.ok(s.log.join().includes('Sandi panitia diganti'));
});
uji('Spreadsheet: sandi terlalu pendek ditolak, sel dikosongkan, sandi lama tetap', () => {
  const k = baris('Admin')[0].indexOf('sandi_baru'); s.ketik('Admin', 2, k + 1, 'pendek'); assert.equal(baris('Admin')[1][k], ''); ok(s.kirim({ aksi: 'login', pengguna: 'panitia', sandi })); assert.ok(s.log.join().includes('minimal 8'));
});
uji('Spreadsheet: tanpa pemicu onEdit, sandi_baru berlaku saat masuk lalu dikosongkan', () => {
  const k = baris('Admin')[0].indexOf('sandi_baru'); s.ketik('Admin', 2, k + 1, 'dariHape99', true); galat(s.kirim({ aksi: 'login', pengguna: 'panitia', sandi }), 'login'); ok(s.kirim({ aksi: 'login', pengguna: 'panitia', sandi: 'dariHape99' })); assert.equal(baris('Admin')[1][k], '');
  ok(daftar({ username: 'siti' })); const j = baris('Peserta')[0].indexOf('sandi_baru'); s.ketik('Peserta', 2, j + 1, 'hapePeserta', true); ok(s.kirim({ aksi: 'masuk', username: 'siti', sandi: 'hapePeserta' })); assert.equal(baris('Peserta')[1][j], '');
});
uji('Spreadsheet: akun baru cukup diketik di tab Admin, bawaannya hanya melihat', () => {
  const b = baris('Admin'), k = n => b[0].indexOf(n) + 1; s.ketik('Admin', 3, k('pengguna'), 'kasi'); s.ketik('Admin', 3, k('sandi_baru'), 'sandikasi1'); assert.equal(ok(s.kirim({ aksi: 'login', pengguna: 'kasi', sandi: 'sandikasi1' })).peran, 'pimpinan');
  s.ketik('Admin', 4, k('sandi_baru'), 'tanpanama1'); assert.equal(b[3][k('sandi_baru') - 1], ''); galat(s.kirim({ aksi: 'login', pengguna: '', sandi: 'tanpanama1' }), 'login');
});
uji('Spreadsheet: mengetik di kolom atau tab lain tidak memicu apa pun', () => { ok(daftar()); const awal = JSON.stringify(baris('Admin')); s.ketik('Peserta', 2, 2, 'Siti A'); s.ketik('Pengaturan', 2, 2, 'x'); assert.equal(JSON.stringify(baris('Admin')), awal); assert.ok(!s.log.join().includes('toast')); });
uji('Spreadsheet versi lama: kolom akun dilengkapi pasang tanpa mengubah data', () => {
  const t = token(); ok(s.kirim({ aksi: 'imporPeserta', token: t, baris: [['Lama', 'SDN 1', 'Omben', '0812345678']] })); baris('Peserta').forEach(b => b.splice(8)); baris('Admin').forEach(b => b.splice(6)); const awal = JSON.stringify(baris('Peserta')[1]);
  s.pasang(); assert.equal(JSON.stringify(baris('Peserta')[1].slice(0, 8)), awal); ok(s.kirim({ aksi: 'data', token: t })); ok(daftar({ nama: 'Lama', sekolah: 'SDN 1', kecamatan: 'Omben', wa: '0812345678' }));
});
const G = (x = {}) => ({ aud: 'klien-kita', iss: 'https://accounts.google.com', email: 'Siti@Gmail.com', email_verified: 'true', name: 'Siti Aminah', exp: String(Math.floor(Date.now() / 1000) + 3600), ...x });
function denganGoogle(f) { mulai('\n' + baca('Google.gs')); ubahTenggat('2099-12-31 23:59'); s.simpanan.lembar.Pengaturan.isi.find(b => b[0] === 'google_client_id')[1] = 'klien-kita'; delete s.simpanan.cache.info; globalThis.KREDENSIAL_GOOGLE = { 'a.b.c': G() }; f(); }
uji('Google: tanpa pemasangan atau Client ID, tombol mati dan aksinya ditolak', () => {
  assert.equal(s.buka().data.googleClientId, ''); galat(s.kirim({ aksi: 'masukGoogle', kredensial: 'a.b.c' }), 'tutup'); galat(daftar({ kredensial: 'a.b.c' }), 'tutup');
  ubahAtur('google_client_id', 'klien-kita'); assert.equal(s.buka().data.googleClientId, ''); galat(s.kirim({ aksi: 'masukGoogle', kredensial: 'a.b.c' }), 'tutup');
});
uji('Google: daftar tanpa sandi, lalu masuk', () => denganGoogle(() => {
  assert.equal(s.buka().data.googleClientId, 'klien-kita'); assert.equal(ok(s.kirim({ aksi: 'masukGoogle', kredensial: 'a.b.c' })).baru, true); galat(daftar({ kredensial: 'a.b.c', kodeKegiatan: 'SALAH' }), 'kode_kegiatan');
  const t = ok(daftar({ kredensial: 'a.b.c', sandi: '', username: '' })).token; ok(rpm(t)); assert.equal(ok(s.kirim({ aksi: 'masukGoogle', kredensial: 'a.b.c' })).peserta.nama, 'Siti Aminah'); galat(daftar({ kredensial: 'a.b.c', nama: 'Budi' }), 'kembar');
  ['', 'x'].forEach(x => galat(s.kirim({ aksi: 'masuk', username: '081234567890', sandi: x }), 'login'));
  const n = ok(s.kirim({ aksi: 'gantiSandiSaya', token: t, username: 'sitiaminah', baru: 'punyasandi' })).token; ok(saya(n)); ok(s.kirim({ aksi: 'masuk', username: 'sitiaminah', sandi: 'punyasandi' }));
}));
uji('Google: kredensial palsu, milik aplikasi lain, kedaluwarsa, atau email belum terverifikasi ditolak', () => denganGoogle(() => {
  globalThis.KREDENSIAL_GOOGLE = { 'a.a.1': G({ aud: 'aplikasi-lain' }), 'a.a.2': G({ exp: '1000' }), 'a.a.3': G({ email_verified: 'false' }), 'a.a.4': G({ iss: 'https://jahat.example' }), 'a.a.5': G({ email: '' }) };
  ['a.a.1', 'a.a.2', 'a.a.3', 'a.a.4', 'a.a.5', 'x.y.z', '', null, 'bukan-jwt', 'a.b.c&id_token=a.a.1'].forEach(k => { galat(s.kirim({ aksi: 'masukGoogle', kredensial: k }), 'google'); if (k) galat(daftar({ kredensial: k }), 'google'); }); assert.equal(baris('Peserta').length, 1);
}));
uji('Google: email panitia dan kabid tidak bocor, pimpinan tidak menerima nama pengguna atau email', () => denganGoogle(() => {
  ok(daftar({ kredensial: 'a.b.c' })); ok(daftar({ nama: 'Budi', username: 'budirahasia' })); const d = JSON.stringify(s.kirim({ aksi: 'data', token: kabid().token })); ['siti@gmail.com', 'budirahasia', 'klien-kita', 'garam', '_sandi'].forEach(x => assert.ok(!d.includes(x), x));
  const a = JSON.stringify(s.kirim({ aksi: 'data', token: token() })); assert.ok(a.includes('budirahasia')); ['"garam"', '"_sandi"', '"sandi"'].forEach(x => assert.ok(!a.includes(x), x)); assert.ok(!JSON.stringify(s.buka()).includes('siti@gmail.com'));
}));
uji('kirim RPM berkas', () => { const k = ok(daftar()).token, r = ok(rpm(k)); assert.equal(r.versi, 1); assert.equal(r.status, 'menunggu'); assert.equal(Object.keys(s.simpanan.berkas).length, 1); });
uji('kirim ulang dengan id sama tidak dobel', () => {
  const k = ok(daftar()).token, i = klien(), a = ok(rpm(k, { idKlien: i })), b = ok(rpm(k, { idKlien: i }));
  assert.equal(a.id, b.id); assert.equal(baris('Kiriman').length, 2); assert.equal(Object.keys(s.simpanan.berkas).length, 1);
});
uji('kirim ulang versi 2, info menghitung satu orang', () => { const k = ok(daftar()).token; rpm(k); assert.equal(ok(rpm(k)).versi, 2); assert.equal(s.buka().data.ringkas.rpm.terkumpul, 1); });
uji('MPI: tautan saja, berkas saja, kosong ditolak', () => {
  const k = ok(daftar()).token, m = x => s.kirim({ aksi: 'kirim', token: k, tagihan: 'mpi', judul: 'Gim', idKlien: klien(), ...x });
  assert.equal(ok(m({ tautan: 'yukmain.id/gim' })).tautan, 'https://yukmain.id/gim');
  ok(m({ tautan: 'https://docs.google.com/presentation/d/1a_B-c/edit?usp=sharing#slide=id.p' }));
  ok(m({ berkas: { nama: 'gim.html', data: Buffer.from('<!doctype html><p>Gim').toString('base64') } })); ok(m({ berkas: pdf('gim.zip', 'PK\x03\x04isi') })); galat(m({}), 'isian');
  ['a.pdf', 'a.pptx', 'a.mp4'].forEach(n => galat(m({ berkas: pdf(n) }), 'berkas')); galat(m({ berkas: pdf('palsu.zip', 'bukan zip') }), 'berkas');
  ['javascript:alert(1)', 'https://', 'https://a b.com', 'data:text/html,x', 'https://localhost', 'https://a@b.com'].forEach(t => galat(m({ tautan: t }), 'isian'));
});
uji('berkas ditolak: jenis, isi palsu, kosong, terlalu besar, tanpa berkas', () => {
  const k = ok(daftar()).token;
  galat(rpm(k, { berkas: pdf('virus.exe') }), 'berkas'); galat(rpm(k, { berkas: pdf('a.pdf', 'MZ bukan pdf') }), 'berkas');
  galat(rpm(k, { berkas: pdf('a.pdf', '') }), 'berkas'); galat(rpm(k, { berkas: { nama: 'a.pdf', data: 'A'.repeat(14100000) } }), 'berkas');
  galat(rpm(k, { berkas: null }), 'isian'); assert.equal(Object.keys(s.simpanan.berkas).length, 0);
});
uji('RPM: PDF, DOCX, atau tautan diterima, jenis lain ditolak', () => {
  const k = ok(daftar()).token; ok(rpm(k)); ok(rpm(k, { berkas: pdf('a.docx', 'PK\x03\x04isi') })); ok(rpm(k, { berkas: null, tautan: 'https://docs.google.com/document/d/1/edit' }));
  galat(rpm(k, { berkas: pdf('a.doc', '\xd0\xcf') }), 'berkas'); galat(rpm(k, { berkas: pdf('a.docx', 'bukan docx') }), 'berkas');
});
uji('nama berkas sangat panjang tetap diterima', () => { const k = ok(daftar()).token; ok(rpm(k, { berkas: pdf('x'.repeat(190) + '.pdf') })); });
uji('tidak bisa mengirim atas kode atau tagihan asing', () => { galat(rpm('AAAAAA'), 'sesi'); galat(rpm(ok(daftar()).token, { tagihan: 'xxx' }), 'isian'); });
uji('lewat tenggat: diterima bertanda, atau ditolak', () => {
  const k = ok(daftar()).token; ubahTenggat('2020-01-01 10:00'); assert.equal(ok(rpm(k)).terlambat, true);
  ubahAtur('terima_terlambat', 'tidak'); galat(rpm(k), 'tutup');
});
uji('pengumpulan ditutup', () => { const k = ok(daftar()).token; ubahAtur('pengumpulan', 'tutup'); galat(rpm(k), 'tutup'); });
uji('kolom terhapus: penulisan batal dan berkas tidak tertinggal di Drive', () => {
  const k = ok(daftar()).token; baris('Kiriman')[0][12] = 'diganti panitia';
  assert.equal(rpm(k).galat, 'server'); assert.equal(Object.keys(s.simpanan.berkas).length, 0); assert.equal(baris('Kiriman').length, 1);
});
uji('berkas hanya bisa diunduh pemiliknya', () => {
  const a = ok(daftar()).token, b = ok(daftar({ nama: 'Budi' })).token, r = ok(rpm(a));
  assert.equal(Buffer.from(ok(s.kirim({ aksi: 'berkasSaya', token: a, id: r.id })).data, 'base64').toString(), '%PDF-1.7 contoh');
  galat(s.kirim({ aksi: 'berkasSaya', token: b, id: r.id }), 'berkas');
});
uji('jawaban peserta tidak memuat id Drive, id klien, atau peninjau', () => { const k = ok(daftar()).token; rpm(k); const t = JSON.stringify(saya(k)); ['_berkas', '_klien', 'peninjau'].forEach(x => assert.ok(!t.includes(x), x)); });
uji('semua aksi dashboard tertutup tanpa sesi', () => {
  ['data', 'tinjau', 'berkas', 'simpanPeserta', 'imporPeserta', 'simpanPengaturan', 'simpanTagihan', 'gantiSandi', 'keluar'].forEach(a => {
    galat(s.kirim({ aksi: a }), 'sesi'); galat(s.kirim({ aksi: a, token: 'a'.repeat(64) }), 'sesi');
  });
});
uji('aksi asing dan badan rusak ditolak', () => {
  ['__proto__', 'constructor', 'toString', 'pasang', 'sandiBaru', 'akunKabid'].forEach(a => galat(s.kirim({ aksi: a }), 'permintaan'));
  ['bukan json', 'null', '[]', '""'].forEach(x => galat(s.kirim(x), 'permintaan'));
});
uji('sandi salah, lalu terkunci setelah 8 kali', () => {
  for (let i = 0; i < 8; i++) galat(s.kirim({ aksi: 'login', pengguna: 'panitia', sandi: 'x' }), 'login');
  galat(s.kirim({ aksi: 'login', pengguna: 'Panitia', sandi }), 'terkunci');
});
uji('keluar mematikan sesi', () => { const t = token(); ok(s.kirim({ aksi: 'keluar', token: t })); galat(s.kirim({ aksi: 'data', token: t }), 'sesi'); });
uji('ganti sandi mematikan sesi lama', () => {
  const t = token(); galat(s.kirim({ aksi: 'gantiSandi', token: t, lama: 'x', baru: 'sandibaru1' }), 'login');
  ok(s.kirim({ aksi: 'gantiSandi', token: t, lama: sandi, baru: 'sandibaru1' })); galat(s.kirim({ aksi: 'data', token: t }), 'sesi');
  ok(s.kirim({ aksi: 'login', pengguna: 'panitia', sandi: 'sandibaru1' }));
});
uji('tinjau: revisi wajib catatan, terima mengunci, versi lama ditolak', () => {
  const k = ok(daftar()).token, t = token(), a = ok(rpm(k));
  galat(s.kirim({ aksi: 'tinjau', token: t, id: a.id, status: 'revisi' }), 'isian');
  ok(s.kirim({ aksi: 'tinjau', token: t, id: a.id, status: 'revisi', catatan: 'Lengkapi asesmen' }));
  assert.equal(ok(saya(k)).kiriman[0].catatan, 'Lengkapi asesmen');
  const b = ok(rpm(k)); galat(s.kirim({ aksi: 'tinjau', token: t, id: a.id, status: 'diterima' }), 'usang');
  ok(s.kirim({ aksi: 'tinjau', token: t, id: b.id, status: 'diterima' })); galat(rpm(k), 'terkunci');
  assert.equal(s.buka().data.ringkas.rpm.diterima, 1);
});
uji('data dashboard tidak memuat id Drive, sandi, atau garam', () => { const k = ok(daftar()).token; rpm(k); const d = JSON.stringify(s.kirim({ aksi: 'data', token: token() })); ['_berkas', '_klien', '"sandi"', 'garam'].forEach(x => assert.ok(!d.includes(x), x)); });
uji('peserta: tambah, ubah, nonaktif', () => {
  const t = token(), p = ok(s.kirim({ aksi: 'simpanPeserta', token: t, nama: 'Ahmad', sekolah: 'SDN Omben 2', kecamatan: 'Omben' }));
  ok(s.kirim({ aksi: 'simpanPeserta', token: t, kode: p.kode, nama: 'Ahmad Fauzi', sekolah: 'SDN Omben 2', kecamatan: 'Omben', aktif: false }));
  galat(daftar({ nama: 'Ahmad Fauzi', sekolah: 'SDN Omben 2', kecamatan: 'Omben' }), 'kembar'); assert.equal(s.buka().data.peserta, 0);
});
uji('impor: baris salah dilaporkan, sisanya masuk', () => {
  const r = ok(s.kirim({ aksi: 'imporPeserta', token: token(), baris: [['A', 'SDN 1', 'omben'], ['A', 'SDN 1', 'Omben'], ['B', 'SDN 2', 'Bangkalan'], null, ['C', 'SDN 3', 'karangpenang', '0811111111']] }));
  assert.equal(r.masuk, 2); assert.deepEqual(r.lewati.map(x => x.baris), [2, 3, 4]);
});
uji('pengaturan: hanya kunci yang dikenal, dirapikan', () => {
  const p = ok(s.kirim({ aksi: 'simpanPengaturan', token: token(), nilai: { pengumpulan: 'tutup', target_peserta: '60 org', asing: 'x', kode_kegiatan: 'abc' } }));
  assert.equal(p.pengumpulan, 'tutup'); assert.equal(p.target_peserta, '60'); assert.equal(p.asing, undefined); assert.equal(p.kode_kegiatan, 'ABC');
});
uji('tagihan: tambah, ubah, nonaktif', () => {
  const t = token(), x = { aksi: 'simpanTagihan', token: t, nama: 'RPM', cara: 'keduanya', format: ['pdf', 'exe'], maksMb: 999, tenggat: '2026-12-05 10:00' };
  const h = ok(s.kirim(x)); assert.equal(h[2].id, 'rpm2'); assert.deepEqual(h[2].format, ['pdf']); assert.equal(h[2].maksMb, 20);
  ok(s.kirim({ ...x, id: 'rpm2', aktif: false })); assert.equal(s.buka().data.tagihan.length, 2);
  galat(s.kirim({ ...x, tenggat: '' }), 'isian'); galat(s.kirim({ ...x, format: [] }), 'isian');
});
uji('baris serentak bernomor versi sama dibaca sebagai versi 1, 2, 3', () => {
  const k = ok(daftar()).token; for (let i = 0; i < 3; i++) ok(rpm(k));
  baris('Kiriman').slice(1).forEach(b => { b[4] = '1'; });
  assert.deepEqual(ok(saya(k)).kiriman.map(x => x.versi), [1, 2, 3]);
});
uji('baris dobel dengan id klien sama dihitung sekali', () => {
  const k = ok(daftar()).token; ok(rpm(k)); baris('Kiriman').push([...baris('Kiriman')[1]]);
  assert.equal(ok(saya(k)).kiriman.length, 1);
});
uji('kabid: melihat data tanpa kode peserta, WhatsApp, kode kegiatan', () => {
  const a = ok(daftar()).token, r = ok(rpm(a)), l = kabid(); assert.equal(l.peran, 'pimpinan');
  const d = ok(s.kirim({ aksi: 'data', token: l.token })), t = JSON.stringify(d);
  [kodeDari(), a, '6281', kk].forEach(x => assert.ok(!t.includes(x), 'bocor: ' + x));
  assert.equal(d.peserta[0].nama, 'Siti Aminah'); assert.equal(d.kiriman[0].kode, d.peserta[0].kode); assert.equal(d.hak, 'pimpinan');
  ok(s.kirim({ aksi: 'berkas', token: l.token, id: r.id }));
});
uji('kabid: semua aksi yang mengubah data ditolak', () => {
  const r = ok(rpm(ok(daftar()).token)), l = kabid(), awal = JSON.stringify([baris('Kiriman'), baris('Peserta'), baris('Pengaturan'), baris('Tagihan')]);
  ['tinjau', 'simpanPeserta', 'imporPeserta', 'simpanPengaturan', 'simpanTagihan'].forEach(a => galat(s.kirim({ aksi: a, token: l.token, id: r.id, status: 'diterima', nilai: { pengumpulan: 'tutup' }, baris: [['A', 'B', 'Omben']] }), 'akses'));
  assert.equal(JSON.stringify([baris('Kiriman'), baris('Peserta'), baris('Pengaturan'), baris('Tagihan')]), awal);
});
uji('kabid: ganti sandi sendiri, akun panitia tidak tersentuh', () => {
  const p = token(), l = kabid(), lama = /kabidsd {2}dan sandi {2}(\S+)/.exec(s.log.join('\n'))[1];
  ok(s.kirim({ aksi: 'gantiSandi', token: l.token, lama, baru: 'sandikabid9' })); galat(s.kirim({ aksi: 'data', token: l.token }), 'sesi');
  ok(s.kirim({ aksi: 'login', pengguna: 'kabidsd', sandi: 'sandikabid9' })); ok(s.kirim({ aksi: 'data', token: p }));
});
uji('peran kosong atau asing tidak pernah menjadi admin, kecuali panitia', () => {
  const l = kabid(), b = baris('Admin'), i = b[0].indexOf('peran'); b[2][i] = ''; galat(s.kirim({ aksi: 'simpanPengaturan', token: l.token, nilai: {} }), 'akses');
  b[2][i] = 'administrator'; galat(s.kirim({ aksi: 'simpanPengaturan', token: l.token, nilai: {} }), 'akses'); b[1][i] = ''; assert.equal(s.kirim({ aksi: 'login', pengguna: 'panitia', sandi }).data.peran, 'admin');
});
uji('tab Admin versi lama (tanpa kolom peran) dilengkapi otomatis', () => {
  const b = baris('Admin'); b.forEach(x => x.splice(4)); const t = token(); assert.equal(ok(s.kirim({ aksi: 'data', token: t })).hak, 'admin');
  assert.equal(kabid().peran, 'pimpinan'); assert.deepEqual(b[0], ['pengguna', 'garam', 'sandi', 'aktif', 'peran', 'nama', 'sandi_baru']); ok(s.kirim({ aksi: 'data', token: t }));
});
uji('lebih dari 1000 baris', () => {
  const t = token();
  for (let g = 0; g < 3; g++) ok(s.kirim({ aksi: 'imporPeserta', token: t, baris: Array.from({ length: 400 }, (_, i) => ['P' + (g * 400 + i), 'SDN X', 'Omben']) }));
  assert.equal(s.buka().data.peserta, 1200);
});
uji('kolom Spreadsheet boleh digeser panitia', () => { baris('Peserta')[0].reverse(); const k = ok(daftar()).token; assert.equal(ok(saya(k)).peserta.nama, 'Siti Aminah'); });
console.log('\n' + lulus + ' uji lulus.');
