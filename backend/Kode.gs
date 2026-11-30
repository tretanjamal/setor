/* =====================================================================
   RAK KARYA: backend Portal Tagihan Bimtek PID Jenjang SD Kab. Sampang
   Data disimpan di Spreadsheet ini, berkas disimpan di Google Drive.

   Pemasangan: tempel seluruh berkas ini di Ekstensi > Apps Script,
   jalankan fungsi  pasang  satu kali, lalu Terapkan > Aplikasi web
   (Jalankan sebagai: Saya, Akses: Siapa saja).
   ===================================================================== */

var ZONA = 'Asia/Jakarta';
var LAMA_SESI = 21600; // 6 jam, batas CacheService
var LAMA_SESI_PESERTA = 30 * 86400000; // 30 hari
var PUTARAN_SANDI = 400;
var SANDI_MIN_PESERTA = 6, SANDI_MIN_ADMIN = 8;

var TAB = {
  Pengaturan: ['kunci', 'nilai', 'keterangan'],
  Tagihan: ['id', 'nama', 'kepanjangan', 'petunjuk', 'cara', 'format', 'maks_mb', 'tenggat', 'urutan', 'aktif'],
  Peserta: ['kode', 'nama', 'sekolah', 'kecamatan', 'peran', 'wa', 'terdaftar', 'aktif', 'username', 'sandi_baru', 'email', 'garam', 'sandi'],
  Kiriman: ['id', 'waktu', 'kode', 'tagihan', 'versi', 'judul', 'mapel', 'kelas', 'tautan', 'berkas_id', 'berkas_nama', 'berkas_ukuran', 'terlambat', 'status', 'catatan', 'peninjau', 'waktu_tinjau', 'id_klien'],
  Admin: ['pengguna', 'garam', 'sandi', 'aktif', 'peran', 'nama', 'sandi_baru'],
  Log: ['waktu', 'pelaku', 'aksi', 'rincian']
};

var PENGATURAN_AWAL = [
  ['nama_kegiatan', 'Bimtek Pemanfaatan Papan Interaktif Digital (PID) Jenjang SD', 'Nama kegiatan di portal'],
  ['penyelenggara', 'Dinas Pendidikan Kabupaten Sampang', 'Penyelenggara'],
  ['tanggal_mulai', '2026-11-30', 'Hari pertama kegiatan (YYYY-MM-DD)'],
  ['tanggal_selesai', '2026-12-03', 'Hari terakhir kegiatan (YYYY-MM-DD)'],
  ['kode_kegiatan', '', 'Kode yang dibagikan di ruang Bimtek untuk mendaftar'],
  ['pendaftaran', 'buka', 'buka atau tutup'],
  ['pengumpulan', 'buka', 'buka atau tutup'],
  ['terima_terlambat', 'ya', 'ya: kiriman lewat tenggat tetap diterima dan ditandai'],
  ['target_peserta', '', 'Jumlah peserta undangan. Boleh kosong'],
  ['narahubung_nama', '', 'Nama narahubung. Boleh kosong'],
  ['narahubung_wa', '', 'Nomor WhatsApp narahubung. Boleh kosong'],
  ['pengumuman', '', 'Pengumuman singkat di beranda. Boleh kosong'],
  ['google_client_id', '', 'Client ID untuk tombol Masuk dengan Google. Kosongkan bila tidak dipakai']
];

var TAGIHAN_AWAL = [
  ['rpm', 'RPM', 'Rencana Pembelajaran Mendalam', 'Satu RPM yang memanfaatkan Papan Interaktif Digital dalam langkah pembelajarannya. Unggah berkasnya, atau kirim tautannya.', 'keduanya', 'pdf,docx', '10', '2026-12-03 23:59', '1', 'ya'],
  ['mpi', 'MPI', 'Media Pembelajaran Interaktif', 'Satu media interaktif yang dipakai di RPM Anda. Kirim tautan langsungnya, atau unggah berkas HTML atau ZIP.', 'keduanya', 'html,zip', '15', '2026-12-03 23:59', '2', 'ya']
];

var KECAMATAN = ['Banyuates', 'Camplong', 'Jrengik', 'Karang Penang', 'Kedungdung', 'Ketapang', 'Omben', 'Pangarengan', 'Robatal', 'Sampang', 'Sokobanah', 'Sreseh', 'Tambelangan', 'Torjun'];
var PERAN = ['Guru kelas', 'Guru mata pelajaran', 'Kepala sekolah', 'Operator sekolah', 'Lainnya'];
var JENIS_BERKAS = {
  pdf: 'application/pdf', doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  html: 'text/html', zip: 'application/zip', mp4: 'video/mp4', jpg: 'image/jpeg', png: 'image/png'
};
var MAKS_MB_MUTLAK = 20;

/* ---------- Pintu masuk ---------- */

function doGet() {
  return jawab_(jalankan_({ aksi: 'info' }));
}

function doPost(e) {
  var minta;
  try { minta = JSON.parse(e.postData.contents); } catch (x) { minta = null; }
  return jawab_(jalankan_(minta));
}

/* Aksi yang boleh dipakai peran pimpinan (hanya melihat). Aksi lain khusus admin. */
var PIMPINAN_ = { keluar: true, data: true, berkas: true, gantiSandi: true };

function jawab_(isi) {
  return ContentService.createTextOutput(JSON.stringify(isi)).setMimeType(ContentService.MimeType.JSON);
}

/* Daftar aksi. Aksi di ADMIN_ selalu diperiksa sesinya sebelum dijalankan. */
var PUBLIK_ = { info: info_, daftar: daftar_, masuk: masuk_, masukGoogle: masukGoogle_, saya: saya_, gantiSandiSaya: gantiSandiSaya_, kirim: kirim_, berkasSaya: berkasSaya_, login: login_ };
var ADMIN_ = {
  keluar: keluar_, data: data_, tinjau: tinjau_, berkas: berkas_, simpanPeserta: simpanPeserta_,
  imporPeserta: imporPeserta_, simpanPengaturan: simpanPengaturan_, simpanTagihan: simpanTagihan_, gantiSandi: gantiSandi_
};

function jalankan_(minta) {
  try {
    if (!minta || typeof minta !== 'object' || typeof minta.aksi !== 'string') tolak_('permintaan', 'Permintaan tidak dikenali.');
    var punya = Object.prototype.hasOwnProperty;
    if (punya.call(PUBLIK_, minta.aksi)) return { ok: true, data: PUBLIK_[minta.aksi](minta) };
    if (punya.call(ADMIN_, minta.aksi)) {
      var siapa = periksaSesi_(minta.token);
      if (siapa.peran !== 'admin' && !punya.call(PIMPINAN_, minta.aksi)) tolak_('akses', 'Akun ini hanya untuk melihat.');
      return { ok: true, data: ADMIN_[minta.aksi](minta, siapa) };
    }
    tolak_('permintaan', 'Permintaan tidak dikenali.');
  } catch (x) {
    if (x && x.tolak) return { ok: false, galat: x.galat, pesan: x.message };
    var nomor = Utilities.getUuid().slice(0, 8);
    try { catat_('sistem', 'galat ' + nomor, (minta && minta.aksi) + ': ' + (x && x.stack || x)); } catch (y) {}
    return { ok: false, galat: 'server', pesan: 'Server sedang bermasalah (kode ' + nomor + '). Coba lagi sebentar.' };
  }
}

function tolak_(galat, pesan) {
  var x = new Error(pesan);
  x.tolak = true;
  x.galat = galat;
  throw x;
}

/* ---------- Spreadsheet ---------- */

var BUKU_ = null; // Dibuka sekali per eksekusi.

function buku_() {
  if (BUKU_) return BUKU_;
  var id = PropertiesService.getScriptProperties().getProperty('BUKU');
  return (BUKU_ = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet());
}

function lembar_(nama) {
  var l = buku_().getSheetByName(nama);
  if (!l) tolak_('belum_siap', 'Backend belum dipasang. Jalankan fungsi pasang di Apps Script.');
  return l;
}

/* Semua baris sebagai objek. Kolom dibaca dari judulnya sehingga urutannya boleh diubah. */
function baca_(nama) {
  var l = lembar_(nama), isi = l.getDataRange().getValues();
  var kepala = isi[0].map(function (k) { return String(k).trim(); });
  var hasil = [];
  for (var i = 1; i < isi.length; i++) {
    var b = { _baris: i + 1 }, ada = false;
    for (var j = 0; j < kepala.length; j++) {
      b[kepala[j]] = isi[i][j];
      if (isi[i][j] !== '') ada = true;
    }
    if (ada) hasil.push(b);
  }
  return hasil;
}

/* Judul kolom. Bila ada yang hilang, penulisan dibatalkan daripada datanya hilang diam-diam. */
function kepala_(l, nama) {
  var k = l.getRange(1, 1, 1, Math.max(1, l.getLastColumn())).getValues()[0].map(function (x) { return String(x).trim(); });
  if (nama) TAB[nama].forEach(function (w) { if (k.indexOf(w) < 0) throw new Error('Kolom "' + w + '" hilang dari tab ' + nama + '. Jalankan pasang.'); });
  return k;
}

function tambah_(nama, daftar) {
  if (!daftar.length) return;
  var l = lembar_(nama), kepala = kepala_(l, nama);
  var mulai = l.getLastRow() + 1, butuh = mulai + daftar.length - 1 - l.getMaxRows();
  if (butuh > 0) l.insertRowsAfter(l.getMaxRows(), butuh + 100);
  var nilai = daftar.map(function (d) {
    return kepala.map(function (k) { return d[k] === undefined || d[k] === null ? '' : String(d[k]); });
  });
  l.getRange(mulai, 1, nilai.length, kepala.length).setNumberFormat('@').setValues(nilai);
  SpreadsheetApp.flush();
}

function ubah_(nama, baris, perubahan) {
  var l = lembar_(nama), kepala = kepala_(l, nama);
  var r = l.getRange(baris, 1, 1, kepala.length), nilai = r.getValues()[0];
  kepala.forEach(function (k, j) { if (perubahan[k] !== undefined) nilai[j] = String(perubahan[k]); });
  r.setNumberFormat('@').setValues([nilai.map(function (v) { return v instanceof Date ? teksWaktu_(v) : v; })]);
  SpreadsheetApp.flush();
}

function kunci_(kerja) {
  var k = LockService.getScriptLock();
  if (!k.tryLock(25000)) tolak_('sibuk', 'Banyak kiriman masuk bersamaan. Coba lagi beberapa detik.');
  try {
    // Buang hasil baca lama supaya baris yang baru ditulis eksekusi lain terlihat.
    SpreadsheetApp.flush();
    BUKU_ = null;
    return kerja();
  } finally {
    SpreadsheetApp.flush();
    k.releaseLock();
  }
}

/* ---------- Alat bantu ---------- */

/* Teks bebas: awalan yang bisa dibaca Spreadsheet sebagai rumus dibuang. */
function bersih_(v, maks) {
  return String(v === undefined || v === null ? '' : v).replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ')
    .replace(/^[\s=+\-@'"]+/, '').replace(/[ ]{2,}/g, ' ').trim().slice(0, maks || 200);
}

function wajib_(v, maks, label) {
  var t = bersih_(v, maks);
  if (!t) tolak_('isian', label + ' belum diisi.');
  return t;
}

function teks_(v) { return v === undefined || v === null ? '' : String(v).trim(); }

function ya_(v) { return /^(ya|true|1|buka|aktif)$/i.test(String(v).trim()); }

function sama_(t) { return String(t).toLowerCase().replace(/[^a-z0-9]/g, ''); }

function nomorWa_(v) {
  var t = String(v === undefined || v === null ? '' : v).replace(/\D/g, '');
  if (!t) return '';
  if (t.charAt(0) === '0') t = '62' + t.slice(1);
  if (t.charAt(0) === '8') t = '62' + t;
  if (!/^62\d{8,13}$/.test(t)) tolak_('isian', 'Nomor WhatsApp tidak sesuai. Contoh: 081234567890.');
  return t;
}

function teksWaktu_(w) { return Utilities.formatDate(w || new Date(), ZONA, 'yyyy-MM-dd HH:mm:ss'); }

/* Menerima Date dari sel atau teks 'YYYY-MM-DD HH:mm' WIB. Hasil milidetik, 0 bila kosong. */
function milidetik_(v) {
  if (v instanceof Date) return v.getTime();
  var m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(String(v));
  if (!m) return 0;
  return Date.UTC(+m[1], +m[2] - 1, +m[3], (m[4] === undefined ? 23 : +m[4]) - 7, m[5] === undefined ? 59 : +m[5], +(m[6] || 0));
}

function teksTanggal_(v) { return v instanceof Date ? Utilities.formatDate(v, ZONA, 'yyyy-MM-dd') : String(v).trim().slice(0, 10); }

/* 31 huruf dan angka tanpa yang mirip (0 O, 1 I L). */
function acak_(panjang) {
  var huruf = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', hasil = '';
  while (hasil.length < panjang) {
    var heks = Utilities.getUuid().replace(/-/g, '');
    // Buang bagian UUID v4 yang tidak acak (penanda versi dan varian).
    heks = heks.slice(0, 12) + heks.slice(18);
    for (var i = 0; i + 1 < heks.length && hasil.length < panjang; i += 2) {
      var n = parseInt(heks.substr(i, 2), 16);
      if (n < 248) hasil += huruf.charAt(n % 31);
    }
  }
  return hasil;
}

function sidik_(teks) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, teks, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}

function sidikSandi_(sandi, garam) {
  var s = garam + ':' + sandi;
  for (var i = 0; i < PUTARAN_SANDI; i++) s = sidik_(garam + s);
  return s;
}

/* Baris log. Pakai barisLog_ di dalam kunci_, catat_ di luarnya. */
function barisLog_(pelaku, aksi, rincian) {
  tambah_('Log', [{ waktu: teksWaktu_(), pelaku: bersih_(pelaku, 60), aksi: bersih_(aksi, 60), rincian: bersih_(rincian, 900) }]);
}

function catat_(pelaku, aksi, rincian) {
  kunci_(function () { barisLog_(pelaku, aksi, rincian); });
}

function pengaturan_() {
  var p = {};
  baca_('Pengaturan').forEach(function (b) {
    var k = String(b.kunci).trim();
    p[k] = /^tanggal_/.test(k) ? teksTanggal_(b.nilai) : String(b.nilai).trim();
  });
  return p;
}

function tagihan_(semua) {
  return baca_('Tagihan').map(function (b) {
    return {
      _baris: b._baris, id: String(b.id).trim(), nama: String(b.nama), kepanjangan: String(b.kepanjangan), petunjuk: String(b.petunjuk),
      cara: /^(berkas|tautan)$/.test(b.cara) ? String(b.cara) : 'keduanya',
      format: String(b.format).toLowerCase().split(/[\s,;]+/).filter(function (f) { return JENIS_BERKAS.hasOwnProperty(f); }),
      maksMb: Math.min(Number(b.maks_mb) || 10, MAKS_MB_MUTLAK), tenggat: milidetik_(b.tenggat), urutan: Number(b.urutan) || 99, aktif: ya_(b.aktif)
    };
  }).filter(function (t) { return t.id && (semua || t.aktif); }).sort(function (a, b) { return a.urutan - b.urutan; });
}

function tanpaBaris_(o) {
  var h = {};
  for (var k in o) if (k.charAt(0) !== '_') h[k] = o[k];
  return h;
}

function peserta_() {
  return baca_('Peserta').map(function (b) {
    return {
      _baris: b._baris, kode: String(b.kode).trim().toUpperCase(), nama: String(b.nama), sekolah: String(b.sekolah), kecamatan: String(b.kecamatan),
      peran: String(b.peran), wa: String(b.wa), terdaftar: milidetik_(b.terdaftar), aktif: String(b.aktif).trim() === '' || ya_(b.aktif),
      username: teks_(b.username).toLowerCase(), email: teks_(b.email).toLowerCase(), punyaAkun: !!teks_(b.sandi) || !!teks_(b.email), _garam: teks_(b.garam), _sandi: teks_(b.sandi), _sandiBaru: teks_(b.sandi_baru)
    };
  }).filter(function (p) { return p.kode; });
}

/* ---------- Akun dan sesi peserta ---------- */

/* Kunci tanda tangan sesi. Dibuat sekali dan hanya ada di properti skrip. */
function rahasia_() {
  var prop = PropertiesService.getScriptProperties(), r = prop.getProperty('RAHASIA');
  if (!r) { r = sidik_(Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid()); prop.setProperty('RAHASIA', r); }
  return r;
}

function ttd_(isi) {
  return Utilities.computeHmacSha256Signature(isi, rahasia_(), Utilities.Charset.UTF_8).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}

/* Berubah saat sandi atau email diganti, sehingga sesi lama otomatis gugur. */
function cap_(p) { return sidik_('cap:' + p._garam + ':' + p._sandi + ':' + p.email).slice(0, 16); }

function tokenPeserta_(p) {
  var isi = p.kode + '.' + (Date.now() + LAMA_SESI_PESERTA) + '.' + cap_(p);
  return isi + '.' + ttd_(isi);
}

function sesiPeserta_(token) {
  var b = String(token || '').split('.');
  if (b.length === 4 && /^[0-9a-f]{64}$/.test(b[3]) && ttd_(b.slice(0, 3).join('.')) === b[3] && Number(b[1]) > Date.now()) {
    var p = peserta_().filter(function (x) { return x.kode === b[0] && x.aktif && x.punyaAkun; })[0];
    if (p && cap_(p) === b[2]) return p;
  }
  tolak_('sesi', 'Silakan masuk lagi.');
}

function rapiUsername_(v, semua, kecuali) {
  var u = teks_(v).toLowerCase();
  if (!/^(?=.*[a-z])[a-z0-9._]{4,30}$/.test(u)) tolak_('isian', 'Nama pengguna 4 sampai 30 huruf kecil atau angka, tanpa spasi. Contoh: sitiaminah.');
  if (semua.some(function (p) { return p.kode !== kecuali && p.username === u; })) tolak_('username', 'Nama pengguna ini sudah dipakai. Coba tambahkan angka.');
  return u;
}

function rapiSandi_(v, min) {
  var s = String(v === undefined || v === null ? '' : v);
  if (s.length < min || s.length > 100) tolak_('isian', 'Sandi minimal ' + min + ' karakter.');
  if (s !== s.trim()) tolak_('isian', 'Sandi tidak boleh diawali atau diakhiri spasi.');
  return s;
}

function sandiAcak_(sandi) {
  var garam = sidik_(Utilities.getUuid()).slice(0, 32);
  return { garam: garam, sandi: sidikSandi_(sandi, garam), sandi_baru: '' };
}

/* Batas 8 kali salah per nama dalam 10 menit. */
function jagaCoba_(kunci, cek, pesan) {
  var simpan = CacheService.getScriptCache(), k = 'gagal_' + kunci, n = Number(simpan.get(k) || 0);
  if (n >= 8) tolak_('terkunci', 'Terlalu banyak percobaan. Coba lagi 10 menit lagi.');
  var hasil = cek();
  if (!hasil) { simpan.put(k, String(n + 1), 600); tolak_('login', pesan); }
  simpan.remove(k);
  return hasil;
}

/* Satu bentuk baku untuk satu akun, supaya menulis nomor dengan gaya lain tidak menambah jatah percobaan. */
function rapiMasuk_(v) {
  var t = teks_(v).toLowerCase();
  return /^[0-9+ .()\-]+$/.test(t) ? t.replace(/\D/g, '').replace(/^0/, '62').replace(/^8/, '628') : t;
}

/* Nama pengguna, atau nomor WhatsApp bila hanya dipakai satu peserta. */
function cariAkun_(teks) {
  var t = rapiMasuk_(teks), semua = peserta_().filter(function (p) { return p.aktif; });
  if (/^\d+$/.test(t)) {
    var cocok = semua.filter(function (p) { return p.wa === t && p.punyaAkun; });
    return cocok.length === 1 ? cocok[0] : null;
  }
  return t ? semua.filter(function (p) { return p.username === t; })[0] || null : null;
}

function masuk_(m) {
  var p = jagaCoba_('p_' + sidik_(rapiMasuk_(m.username)).slice(0, 24), function () {
    var a = cariAkun_(m.username);
    if (a && a._sandiBaru) a = terapkanSandiSel_('Peserta', a._baris) ? cariAkun_(m.username) : a;
    var h = sidikSandi_(String(m.sandi || '').slice(0, 100), a && a._garam ? a._garam : 'kosong');
    return a && a._sandi && h === a._sandi ? a : null;
  }, 'Nama pengguna atau sandi salah.');
  return isiMap_(p, true);
}

function saya_(m) { return isiMap_(sesiPeserta_(m.token)); }

function isiMap_(p, denganToken) {
  var h = {
    peserta: { nama: p.nama, sekolah: p.sekolah, kecamatan: p.kecamatan, peran: p.peran, username: p.username, email: p.email, punyaSandi: !!p._sandi },
    kiriman: kiriman_().filter(function (k) { return k.kode === p.kode; }).map(kirimanPublik_)
  };
  if (denganToken) h.token = tokenPeserta_(p);
  return h;
}

function gantiSandiSaya_(m) {
  var p = sesiPeserta_(m.token);
  if (p._sandi) jagaCoba_('g_' + p.kode, function () { return sidikSandi_(String(m.lama || '').slice(0, 100), p._garam) === p._sandi; }, 'Sandi lama salah.');
  var isi = sandiAcak_(rapiSandi_(m.baru, SANDI_MIN_PESERTA));
  return kunci_(function () {
    var kini = peserta_().filter(function (x) { return x.kode === p.kode; })[0];
    if (!kini.username) isi.username = rapiUsername_(m.username, peserta_(), p.kode);
    ubah_('Peserta', kini._baris, isi);
    return { token: tokenPeserta_(peserta_().filter(function (x) { return x.kode === p.kode; })[0]) };
  });
}

/* Masuk dengan Google. Aktif bila Google.gs terpasang dan google_client_id diisi. */
function googleAktif_(p) { return typeof periksaGoogle_ === 'function' && !!p.google_client_id; }

function akunGoogle_(kredensial) {
  var p = pengaturan_();
  if (!googleAktif_(p)) tolak_('tutup', 'Masuk dengan Google belum diaktifkan panitia.');
  return periksaGoogle_(kredensial, p.google_client_id);
}

function masukGoogle_(m) {
  var a = akunGoogle_(m.kredensial), p = peserta_().filter(function (x) { return x.aktif && x.email === a.email; })[0];
  return p ? isiMap_(p, true) : { baru: true, nama: a.nama, email: a.email };
}

/* Versi dihitung dari urutan baris, dan kiriman dengan id_klien yang sama hanya dihitung sekali.
   Dengan begitu kiriman serentak tetap benar walau Google memberi hasil baca yang tertinggal. */
function kiriman_() {
  var urut = {}, lihat = {};
  return baca_('Kiriman').map(function (b) {
    return {
      _baris: b._baris, _berkas: String(b.berkas_id), _klien: String(b.id_klien), id: String(b.id), waktu: milidetik_(b.waktu), kode: String(b.kode),
      tagihan: String(b.tagihan), versi: Number(b.versi) || 1, judul: String(b.judul), mapel: String(b.mapel), kelas: String(b.kelas), tautan: String(b.tautan),
      berkas: String(b.berkas_nama), ukuran: Number(b.berkas_ukuran) || 0, adaBerkas: !!b.berkas_id, terlambat: ya_(b.terlambat),
      status: String(b.status) || 'menunggu', catatan: String(b.catatan), peninjau: String(b.peninjau), waktuTinjau: milidetik_(b.waktu_tinjau)
    };
  }).filter(function (k) {
    var ulang = k.kode + '|' + k._klien, i = k.kode + '|' + k.tagihan;
    if (k._klien && lihat[ulang]) return false;
    lihat[ulang] = true;
    k.versi = urut[i] = (urut[i] || 0) + 1;
    return true;
  });
}

/* Kiriman terakhir per peserta per tagihan. Kunci: kode|tagihan */
function terakhir_(daftar) {
  var h = {};
  daftar.forEach(function (k) {
    var i = k.kode + '|' + k.tagihan;
    if (!h[i] || k.versi >= h[i].versi) h[i] = k;
  });
  return h;
}

/* ---------- Aksi publik ---------- */

function info_() {
  var simpan = CacheService.getScriptCache(), ada = simpan.get('info');
  if (ada) return JSON.parse(ada);
  var p = pengaturan_(), t = tagihan_(), orang = peserta_().filter(function (x) { return x.aktif; });
  var akhir = terakhir_(kiriman_()), ringkas = {}, lengkap = 0;
  t.forEach(function (x) { ringkas[x.id] = { terkumpul: 0, diterima: 0 }; });
  orang.forEach(function (o) {
    var penuh = t.length > 0;
    t.forEach(function (x) {
      var k = akhir[o.kode + '|' + x.id];
      if (k) { ringkas[x.id].terkumpul++; if (k.status === 'diterima') ringkas[x.id].diterima++; } else penuh = false;
    });
    if (penuh) lengkap++;
  });
  var hasil = {
    kegiatan: p.nama_kegiatan, penyelenggara: p.penyelenggara, mulai: p.tanggal_mulai, selesai: p.tanggal_selesai,
    pendaftaran: ya_(p.pendaftaran), pengumpulan: ya_(p.pengumpulan), terimaTerlambat: ya_(p.terima_terlambat),
    target: Number(p.target_peserta) || 0, narahubung: { nama: p.narahubung_nama || '', wa: p.narahubung_wa || '' }, pengumuman: p.pengumuman || '',
    tagihan: t.map(tanpaBaris_), kecamatan: KECAMATAN, peran: PERAN, googleClientId: googleAktif_(p) ? p.google_client_id : '', peserta: orang.length, lengkap: lengkap, ringkas: ringkas
  };
  simpan.put('info', JSON.stringify(hasil), 30);
  return hasil;
}

function segarkan_() { CacheService.getScriptCache().remove('info'); }

function isianPeserta_(m) {
  var kec = KECAMATAN.filter(function (k) { return sama_(k) === sama_(m.kecamatan); })[0];
  if (!kec) tolak_('isian', 'Pilih kecamatan dari daftar.');
  return {
    nama: wajib_(m.nama, 100, 'Nama lengkap'), sekolah: wajib_(m.sekolah, 100, 'Nama sekolah').toUpperCase(), kecamatan: kec,
    peran: PERAN.indexOf(m.peran) >= 0 ? m.peran : PERAN[0], wa: nomorWa_(m.wa)
  };
}

function kembar_(daftar, d, kecuali) {
  return daftar.filter(function (p) {
    return p.kode !== kecuali && sama_(p.nama) === sama_(d.nama) && sama_(p.sekolah) === sama_(d.sekolah);
  })[0];
}

function kodeBaru_(daftar) {
  var pakai = {};
  daftar.forEach(function (p) { pakai[p.kode] = true; });
  var k;
  do { k = acak_(6); } while (pakai[k]);
  return k;
}

function daftar_(m) {
  var p = pengaturan_();
  if (!ya_(p.pendaftaran)) tolak_('tutup', 'Pendaftaran sudah ditutup. Hubungi panitia untuk mendapat kode peserta.');
  if (p.kode_kegiatan && sama_(m.kodeKegiatan) !== sama_(p.kode_kegiatan)) tolak_('kode_kegiatan', 'Kode kegiatan tidak sesuai. Lihat kode di layar ruang Bimtek.');
  var d = isianPeserta_(m);
  if (!d.wa) tolak_('isian', 'Nomor WhatsApp belum diisi.');
  var google = m.kredensial ? akunGoogle_(m.kredensial) : null, akun = google ? null : sandiAcak_(rapiSandi_(m.sandi, SANDI_MIN_PESERTA));
  return kunci_(function () {
    var semua = peserta_(), lama = kembar_(semua, d);
    // Peserta yang dimasukkan panitia dan belum punya akun boleh dilengkapi oleh pemiliknya.
    if (lama && (lama.punyaAkun || lama._sandiBaru || !lama.aktif || (lama.wa && lama.wa !== d.wa))) tolak_('kembar', 'Nama ini sudah terdaftar dari sekolah yang sama. Silakan masuk, atau tanyakan ke panitia bila lupa sandi.');
    if (!lama && semua.length >= 2000) tolak_('penuh', 'Kuota pendaftaran penuh. Hubungi panitia.');
    if (google) {
      if (semua.some(function (p) { return p.email === google.email; })) tolak_('kembar', 'Akun Google ini sudah terdaftar. Silakan masuk dengan Google.');
      d.email = google.email;
    } else {
      d.username = rapiUsername_(m.username, semua, lama && lama.kode);
      d.garam = akun.garam;
      d.sandi = akun.sandi;
    }
    d.kode = lama ? lama.kode : kodeBaru_(semua);
    if (lama) ubah_('Peserta', lama._baris, d);
    else { d.terdaftar = teksWaktu_(); d.aktif = 'ya'; tambah_('Peserta', [d]); }
    segarkan_();
    return isiMap_(peserta_().filter(function (p) { return p.kode === d.kode; })[0], true);
  });
}

function kirimanPublik_(k) { var h = tanpaBaris_(k); delete h.kode; delete h.peninjau; return h; }

function tautanAman_(v) {
  var t = String(v || '').trim();
  if (!t) return '';
  if (!/^https?:\/\//i.test(t)) t = 'https://' + t;
  if (t.length > 1000 || !/^https?:\/\/[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+(?::\d{1,5})?(?:[\/?#][^\s"'<>]*)?$/i.test(t)) {
    tolak_('isian', 'Tautan tidak sesuai. Salin alamat lengkapnya, diawali https://');
  }
  return t;
}

function kirim_(m) {
  var p = sesiPeserta_(m.token), t = tagihan_().filter(function (x) { return x.id === m.tagihan; })[0];
  if (!t) tolak_('isian', 'Tagihan ini tidak tersedia.');
  var klien = String(m.idKlien || '');
  if (!/^[A-Za-z0-9-]{16,64}$/.test(klien)) tolak_('permintaan', 'Permintaan tidak lengkap. Muat ulang halaman.');

  // Kirim ulang karena sinyal putus: kembalikan hasil yang sudah tersimpan.
  var sudah = ulang_(p.kode, klien);
  if (sudah) return sudah;

  var s = pengaturan_(), kini = Date.now(), telat = t.tenggat > 0 && kini > t.tenggat;
  if (!ya_(s.pengumpulan)) tolak_('tutup', 'Pengumpulan sedang ditutup panitia.');
  if (telat && !ya_(s.terima_terlambat)) tolak_('tutup', 'Tenggat ' + t.nama + ' sudah lewat.');

  var judul = wajib_(m.judul, 150, 'Judul'), mapel = bersih_(m.mapel, 60), kelas = bersih_(m.kelas, 20);
  var tautan = t.cara === 'berkas' ? '' : tautanAman_(m.tautan), berkas = null;
  if (m.berkas && t.cara !== 'tautan') berkas = siapkanBerkas_(m.berkas, t);
  if (!tautan && !berkas) tolak_('isian', t.cara === 'berkas' ? 'Pilih berkas ' + t.nama + ' yang akan dikirim.' : t.cara === 'tautan' ? 'Tempel tautan ' + t.nama + '.' : 'Isi tautan atau pilih berkas.');
  cekTerkunci_(p, t);

  var simpan = null;
  try {
    if (berkas) simpan = simpanBerkas_(berkas, t, p);
    return kunci_(function () {
      var dobel = ulang_(p.kode, klien);
      if (dobel) { if (simpan) simpan.setTrashed(true); return dobel; }
      var akhir = cekTerkunci_(p, t);
      tambah_('Kiriman', [{
        id: Utilities.getUuid(), waktu: teksWaktu_(new Date(kini)), kode: p.kode, tagihan: t.id, versi: akhir ? akhir.versi + 1 : 1, judul: judul, mapel: mapel,
        kelas: kelas, tautan: tautan, berkas_id: simpan ? simpan.getId() : '', berkas_nama: berkas ? berkas.nama : '', berkas_ukuran: berkas ? berkas.ukuran : '',
        terlambat: telat ? 'ya' : 'tidak', status: 'menunggu', id_klien: klien
      }]);
      segarkan_();
      return ulang_(p.kode, klien);
    });
  } catch (x) {
    // Baris gagal tersimpan: jangan tinggalkan berkas tanpa pemilik di Drive.
    if (simpan) { try { if (!ulang_(p.kode, klien)) simpan.setTrashed(true); } catch (y) {} }
    throw x;
  }
}

function ulang_(kode, klien) {
  var k = kiriman_().filter(function (x) { return x.kode === kode && x._klien === klien; })[0];
  return k ? kirimanPublik_(k) : null;
}

function cekTerkunci_(p, t) {
  var akhir = terakhir_(kiriman_())[p.kode + '|' + t.id];
  if (akhir && akhir.status === 'diterima') tolak_('terkunci', t.nama + ' Anda sudah diterima, jadi tidak perlu dikirim lagi.');
  if (akhir && akhir.versi >= 20) tolak_('penuh', 'Batas 20 kali kirim untuk ' + t.nama + ' tercapai. Hubungi panitia.');
  return akhir;
}

function siapkanBerkas_(b, t) {
  var nama = bersih_(String(b.nama || '').replace(/[\\\/:*?"<>|]/g, ' '), 200).slice(-120).trim();
  var akhiran = (/\.([a-z0-9]+)$/i.exec(nama) || [])[1];
  akhiran = akhiran ? akhiran.toLowerCase() : '';
  if (t.format.indexOf(akhiran) < 0) tolak_('berkas', 'Jenis berkas belum sesuai. Yang diterima: ' + t.format.join(', ') + '.');
  var data = String(b.data || '');
  if (data.length > t.maksMb * 1048576 * 4 / 3 + 8) tolak_('berkas', 'Berkas terlalu besar. Batasnya ' + t.maksMb + ' MB.');
  var isi;
  try { isi = Utilities.base64Decode(data); } catch (x) { tolak_('berkas', 'Berkas rusak saat dikirim. Coba pilih lagi.'); }
  if (!isi.length) tolak_('berkas', 'Berkas kosong. Pilih berkas lain.');
  var tanda = { pdf: [37, 80, 68, 70], docx: [80, 75], pptx: [80, 75], zip: [80, 75], doc: [208, 207], ppt: [208, 207], jpg: [255, 216], png: [137, 80] }[akhiran] || [];
  tanda.forEach(function (x, i) { if ((isi[i] & 255) !== x) tolak_('berkas', 'Isi berkas tidak cocok dengan jenisnya (' + akhiran + '). Simpan ulang dari aplikasinya, lalu pilih lagi.'); });
  return { nama: nama, akhiran: akhiran, isi: isi, ukuran: isi.length };
}

function simpanBerkas_(b, t, p) {
  var nama = [t.nama, p.nama, p.sekolah, p.kode].join(' - ').replace(/[\\\/:*?"<>|]/g, ' ').slice(0, 150) + '.' + b.akhiran;
  return folder_(t).createFile(Utilities.newBlob(b.isi, JENIS_BERKAS[b.akhiran], nama));
}

function folder_(t) {
  var prop = PropertiesService.getScriptProperties(), kunci = 'FOLDER_' + t.id, id = prop.getProperty(kunci);
  if (id) { try { return DriveApp.getFolderById(id); } catch (x) {} }
  return kunci_(function () {
    var ada = prop.getProperty(kunci);
    if (ada && ada !== id) return DriveApp.getFolderById(ada);
    var indukId = prop.getProperty('FOLDER'), induk = null;
    if (indukId) { try { induk = DriveApp.getFolderById(indukId); } catch (x) {} }
    if (!induk) { induk = DriveApp.createFolder('Rak Karya: berkas tagihan Bimtek PID SD'); prop.setProperty('FOLDER', induk.getId()); }
    var f = induk.createFolder(t.nama);
    prop.setProperty(kunci, f.getId());
    return f;
  });
}

function isiBerkas_(k) {
  if (!k || !k._berkas) tolak_('berkas', 'Berkas tidak ditemukan.');
  var b;
  try { b = DriveApp.getFileById(k._berkas).getBlob(); } catch (x) { tolak_('berkas', 'Berkas sudah tidak ada di Google Drive.'); }
  return { nama: k.berkas, tipe: b.getContentType(), data: Utilities.base64Encode(b.getBytes()) };
}

function berkasSaya_(m) {
  var p = sesiPeserta_(m.token);
  return isiBerkas_(kiriman_().filter(function (k) { return k.id === m.id && k.kode === p.kode; })[0]);
}

/* ---------- Masuk dashboard ---------- */

function login_(m) {
  var nama = sama_(m.pengguna).slice(0, 40), simpan = CacheService.getScriptCache();
  var cari = function () { return baca_('Admin').filter(function (x) { return nama && sama_(x.pengguna) === nama && ya_(x.aktif); })[0]; };
  var a = jagaCoba_(nama, function () {
    var x = cari();
    // Cadangan bila sandi_baru diisi dari perangkat yang tidak memicu onEdit.
    if (x && teks_(x.sandi_baru) && terapkanSandiSel_('Admin', x._baris)) x = cari();
    var h = sidikSandi_(String(m.sandi || '').slice(0, 200), x && teks_(x.garam) ? String(x.garam) : 'kosong');
    return x && teks_(x.sandi) && h === String(x.sandi) ? x : null;
  }, 'Nama pengguna atau sandi salah.');
  var token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  simpan.put('sesi_' + sidik_(token), JSON.stringify({ pengguna: String(a.pengguna), cap: String(a.sandi).slice(0, 12) }), LAMA_SESI);
  catat_(a.pengguna, 'masuk', '');
  return { token: token, pengguna: String(a.pengguna), peran: peran_(a) };
}

/* Peran kosong hanya dianggap admin untuk akun bawaan panitia. Selain itu selalu pimpinan. */
function peran_(a) {
  var p = String(a.peran === undefined ? '' : a.peran).trim().toLowerCase();
  return p === 'admin' || (p === '' && String(a.pengguna) === 'panitia') ? 'admin' : 'pimpinan';
}

/* Sesi gugur bila akun dinonaktifkan atau sandinya diganti. */
function periksaSesi_(token) {
  var isi = /^[0-9a-f]{64}$/.test(String(token || '')) ? CacheService.getScriptCache().get('sesi_' + sidik_(token)) : null;
  if (isi) {
    var s = JSON.parse(isi);
    var a = baca_('Admin').filter(function (x) { return String(x.pengguna) === s.pengguna && ya_(x.aktif); })[0];
    if (a && String(a.sandi).slice(0, 12) === s.cap) return { pengguna: s.pengguna, nama: String(a.nama || a.pengguna), peran: peran_(a), baris: a._baris, garam: String(a.garam), sandi: String(a.sandi) };
  }
  tolak_('sesi', 'Sesi berakhir. Masuk lagi.');
}

function keluar_(m) {
  CacheService.getScriptCache().remove('sesi_' + sidik_(m.token));
  return true;
}

function gantiSandi_(m, siapa) {
  if (sidikSandi_(String(m.lama || ''), siapa.garam) !== siapa.sandi) tolak_('login', 'Sandi lama salah.');
  var isi = sandiAcak_(rapiSandi_(m.baru, SANDI_MIN_ADMIN));
  kunci_(function () {
    ubah_('Admin', siapa.baris, isi);
    barisLog_(siapa.pengguna, 'ganti sandi', '');
  });
  return true;
}

/* ---------- Aksi dashboard ---------- */

function data_(m, siapa) {
  var orang = peserta_(), kirim = kiriman_(), atur = pengaturan_();
  // Kode peserta berfungsi sebagai kunci map. Pimpinan menerima nomor urut sebagai gantinya.
  if (siapa.peran !== 'admin') {
    var samar = {};
    orang.forEach(function (p) { samar[p.kode] = 'P' + p._baris; p.kode = samar[p.kode]; p.wa = ''; p.username = ''; p.email = ''; });
    kirim = kirim.filter(function (k) { return samar.hasOwnProperty(k.kode); });
    kirim.forEach(function (k) { k.kode = samar[k.kode]; });
    delete atur.kode_kegiatan;
    delete atur.google_client_id;
  }
  return {
    pengguna: siapa.pengguna, nama: siapa.nama, hak: siapa.peran, waktu: Date.now(), pengaturan: atur, tagihan: tagihan_(true).map(tanpaBaris_),
    peserta: orang.map(tanpaBaris_), kiriman: kirim.map(tanpaBaris_), kecamatan: KECAMATAN, peran: PERAN, format: Object.keys(JENIS_BERKAS)
  };
}

function tinjau_(m, siapa) {
  if (['diterima', 'revisi', 'menunggu'].indexOf(m.status) < 0) tolak_('isian', 'Pilih hasil tinjauan.');
  var catatan = bersih_(m.catatan, 1000);
  if (m.status === 'revisi' && !catatan) tolak_('isian', 'Tulis catatan supaya peserta tahu apa yang diperbaiki.');
  return kunci_(function () {
    var semua = kiriman_(), k = semua.filter(function (x) { return x.id === m.id; })[0];
    if (!k) tolak_('isian', 'Kiriman tidak ditemukan.');
    if (terakhir_(semua)[k.kode + '|' + k.tagihan].id !== k.id) tolak_('usang', 'Peserta baru saja mengirim versi baru. Muat ulang, lalu tinjau versi terbaru.');
    ubah_('Kiriman', k._baris, { status: m.status, catatan: catatan, peninjau: siapa.pengguna, waktu_tinjau: teksWaktu_() });
    barisLog_(siapa.pengguna, 'tinjau ' + m.status, k.kode + ' ' + k.tagihan + ' v' + k.versi);
    segarkan_();
    return tanpaBaris_(kiriman_().filter(function (x) { return x.id === m.id; })[0]);
  });
}

function berkas_(m) {
  return isiBerkas_(kiriman_().filter(function (k) { return k.id === m.id; })[0]);
}

function simpanPeserta_(m, siapa) {
  var d = isianPeserta_(m), akun = teks_(m.sandiBaru) ? sandiAcak_(rapiSandi_(m.sandiBaru, SANDI_MIN_PESERTA)) : null;
  return kunci_(function () {
    var semua = peserta_(), lama = null;
    if (m.kode) {
      lama = semua.filter(function (p) { return p.kode === m.kode; })[0];
      if (!lama) tolak_('isian', 'Peserta tidak ditemukan.');
    }
    if (kembar_(semua, d, lama && lama.kode)) tolak_('kembar', 'Peserta dengan nama dan sekolah ini sudah ada.');
    if (teks_(m.username)) d.username = rapiUsername_(m.username, semua, lama && lama.kode);
    if (akun) {
      if (!d.username && !(lama && lama.username) && !d.wa) tolak_('isian', 'Isi nama pengguna atau nomor WhatsApp supaya sandinya bisa dipakai.');
      d.garam = akun.garam;
      d.sandi = akun.sandi;
      d.sandi_baru = '';
    }
    if (lama) {
      d.aktif = m.aktif === false ? 'tidak' : 'ya';
      ubah_('Peserta', lama._baris, d);
      d.kode = lama.kode;
    } else {
      d.kode = kodeBaru_(semua);
      d.terdaftar = teksWaktu_();
      d.aktif = 'ya';
      tambah_('Peserta', [d]);
    }
    if (akun && lama) lepasKunci_(lama, d);
    barisLog_(siapa.pengguna, (lama ? 'ubah peserta' : 'tambah peserta') + (akun ? ' dan sandi' : ''), d.kode);
    segarkan_();
    return tanpaBaris_(peserta_().filter(function (p) { return p.kode === d.kode; })[0]);
  });
}

/* Setelah sandi diganti panitia, hitungan salah peserta itu dihapus supaya langsung bisa masuk. */
function lepasKunci_(p, d) {
  [p.username, d && d.username, p.wa, d && d.wa].forEach(function (u) { if (u) CacheService.getScriptCache().remove('gagal_p_' + sidik_(u).slice(0, 24)); });
}

/* Baris: [nama, sekolah, kecamatan, wa]. Baris bermasalah dilaporkan, yang lain tetap masuk. */
function imporPeserta_(m, siapa) {
  var baris = Array.isArray(m.baris) ? m.baris.slice(0, 500) : [];
  if (!baris.length) tolak_('isian', 'Tidak ada baris yang bisa diimpor.');
  return kunci_(function () {
    var semua = peserta_(), baru = [], lewati = [];
    baris.forEach(function (b, i) {
      try {
        b = Array.isArray(b) ? b : [];
        var d = isianPeserta_({ nama: b[0], sekolah: b[1], kecamatan: b[2], wa: b[3] });
        if (kembar_(semua, d)) tolak_('kembar', 'Sudah terdaftar.');
        d.kode = kodeBaru_(semua);
        d.terdaftar = teksWaktu_();
        d.aktif = 'ya';
        semua.push(d);
        baru.push(d);
      } catch (x) {
        if (!x.tolak) throw x;
        lewati.push({ baris: i + 1, nama: String(b[0] || '').slice(0, 60), alasan: x.message });
      }
    });
    tambah_('Peserta', baru);
    barisLog_(siapa.pengguna, 'impor peserta', baru.length + ' masuk, ' + lewati.length + ' dilewati');
    segarkan_();
    return { masuk: baru.length, lewati: lewati };
  });
}

function simpanPengaturan_(m, siapa) {
  var boleh = PENGATURAN_AWAL.map(function (p) { return p[0]; }), ubah = m.nilai || {}, rapi = {};
  boleh.forEach(function (k) {
    if (ubah[k] === undefined) return;
    var v = bersih_(ubah[k], 300);
    if (/^tanggal_/.test(k) && !/^\d{4}-\d{2}-\d{2}$/.test(v)) tolak_('isian', 'Tanggal belum sesuai.');
    if (/^(pendaftaran|pengumpulan)$/.test(k)) v = ya_(v) ? 'buka' : 'tutup';
    if (k === 'terima_terlambat') v = ya_(v) ? 'ya' : 'tidak';
    if (k === 'target_peserta') v = v.replace(/\D/g, '').slice(0, 5);
    if (k === 'narahubung_wa') v = nomorWa_(v);
    if (k === 'kode_kegiatan') v = v.toUpperCase();
    rapi[k] = v;
  });
  return kunci_(function () {
    var ada = {};
    baca_('Pengaturan').forEach(function (b) { ada[String(b.kunci).trim()] = b; });
    Object.keys(rapi).forEach(function (k) {
      if (!ada[k]) tambah_('Pengaturan', [{ kunci: k, nilai: rapi[k] }]);
      else if (String(ada[k].nilai) !== rapi[k]) ubah_('Pengaturan', ada[k]._baris, { nilai: rapi[k] });
    });
    barisLog_(siapa.pengguna, 'ubah pengaturan', Object.keys(rapi).join(', '));
    segarkan_();
    return pengaturan_();
  });
}

function simpanTagihan_(m, siapa) {
  var d = {
    nama: wajib_(m.nama, 40, 'Nama tagihan'), kepanjangan: bersih_(m.kepanjangan, 100), petunjuk: bersih_(m.petunjuk, 400),
    cara: ['berkas', 'tautan', 'keduanya'].indexOf(m.cara) >= 0 ? m.cara : 'keduanya',
    format: (Array.isArray(m.format) ? m.format : []).filter(function (f) { return JENIS_BERKAS.hasOwnProperty(f); }).join(','),
    maks_mb: String(Math.max(1, Math.min(Math.round(Number(m.maksMb)) || 10, MAKS_MB_MUTLAK))), aktif: m.aktif === false ? 'tidak' : 'ya'
  };
  if (d.cara !== 'tautan' && !d.format) tolak_('isian', 'Pilih minimal satu jenis berkas.');
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(String(m.tenggat || ''))) tolak_('isian', 'Isi tanggal dan jam tenggat.');
  d.tenggat = m.tenggat;
  return kunci_(function () {
    var semua = tagihan_(true), lama = m.id ? semua.filter(function (t) { return t.id === m.id; })[0] : null;
    if (m.id && !lama) tolak_('isian', 'Tagihan tidak ditemukan.');
    if (!lama && semua.length >= 8) tolak_('penuh', 'Maksimal 8 tagihan.');
    if (lama) ubah_('Tagihan', lama._baris, d);
    else {
      var id = sama_(d.nama).slice(0, 12) || 'tagihan', n = 1, pakai = semua.map(function (t) { return t.id; });
      d.id = id;
      while (pakai.indexOf(d.id) >= 0) d.id = id + (++n);
      d.urutan = String(semua.length + 1);
      tambah_('Tagihan', [d]);
    }
    barisLog_(siapa.pengguna, 'simpan tagihan', d.nama);
    segarkan_();
    return tagihan_(true).map(tanpaBaris_);
  });
}

/* ---------- Ganti sandi langsung di Spreadsheet ---------- */

/* Dipanggil Google saat panitia mengetik di Spreadsheet. Kolom sandi_baru langsung diacak lalu dikosongkan. */
function onEdit(e) {
  if (!e || !e.range) return;
  var l = e.range.getSheet(), nama = l.getName();
  if (nama !== 'Admin' && nama !== 'Peserta') return;
  var kepala = kepala_(l), k = kepala.indexOf('sandi_baru') + 1;
  if (!k || e.range.getColumn() > k || e.range.getLastColumn() < k) return;
  var pesan = [];
  for (var b = Math.max(2, e.range.getRow()); b <= e.range.getLastRow(); b++) {
    try {
      var siapa = sandiDariSel_(l, nama, b);
      if (siapa) pesan.push('Sandi ' + siapa + ' diganti.');
    } catch (x) { pesan.push('Baris ' + b + ': ' + x.message); }
  }
  if (pesan.length) e.source.toast(pesan.slice(0, 4).join('\n') + (pesan.length > 4 ? '\ndan ' + (pesan.length - 4) + ' lainnya' : ''), 'Rak Karya', 8);
}

/* Mengembalikan nama akun bila sandinya diganti. Sel selalu dikosongkan, juga bila isinya ditolak. */
function sandiDariSel_(l, nama, baris) {
  var kepala = kepala_(l), r = l.getRange(baris, 1, 1, kepala.length), lihat = r.getDisplayValues()[0], o = {};
  kepala.forEach(function (k, j) { o[k] = teks_(lihat[j]); });
  if (!o.sandi_baru) return '';
  var tulis = function (d) { Object.keys(d).forEach(function (k) { var j = kepala.indexOf(k); if (j >= 0) l.getRange(baris, j + 1, 1, 1).setNumberFormat('@').setValues([[d[k]]]); }); };
  var d, akun = nama === 'Admin' ? o.pengguna : o.username || o.wa;
  tulis({ sandi_baru: '' });
  if (!akun) tolak_('isian', nama === 'Admin' ? 'Isi kolom pengguna dulu.' : 'Isi kolom username dulu.');
  d = sandiAcak_(rapiSandi_(o.sandi_baru, nama === 'Admin' ? SANDI_MIN_ADMIN : SANDI_MIN_PESERTA));
  if (nama === 'Admin') {
    if (!o.aktif) d.aktif = 'ya';
    if (!o.peran) d.peran = o.pengguna === 'panitia' ? 'admin' : 'pimpinan';
    if (!o.nama) d.nama = o.pengguna;
    CacheService.getScriptCache().remove('gagal_' + sama_(o.pengguna).slice(0, 40));
  } else lepasKunci_({ username: o.username.toLowerCase(), wa: o.wa });
  tulis(d);
  return akun;
}

function terapkanSandiSel_(nama, baris) {
  try { return !!kunci_(function () { var h = sandiDariSel_(lembar_(nama), nama, baris); SpreadsheetApp.flush(); return h; }); } catch (x) { if (x.tolak) return false; throw x; }
}

/* ---------- Pemasangan, dijalankan dari editor atau menu Spreadsheet ---------- */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Rak Karya')
    .addItem('Pasang atau perbaiki tab', 'pasang').addItem('Buat sandi baru untuk panitia', 'sandiBaru')
    .addItem('Buat akun atau sandi baru Kabid SD', 'akunKabid').addToUi();
}

/* Aman dijalankan berulang: tab dan data yang sudah ada tidak ditimpa. */
function pasang() {
  rapikanTab_();
  var punya = {};
  baca_('Pengaturan').forEach(function (x) { punya[x.kunci] = true; });
  tambah_('Pengaturan', PENGATURAN_AWAL.filter(function (p) { return !punya[p[0]]; }).map(function (p) {
    return { kunci: p[0], nilai: p[0] === 'kode_kegiatan' ? 'PID' + acak_(3) : p[1], keterangan: p[2] };
  }));
  if (!baca_('Tagihan').length) tambah_('Tagihan', TAGIHAN_AWAL.map(function (t) {
    var o = {};
    TAB.Tagihan.forEach(function (k, i) { o[k] = t[i]; });
    return o;
  }));
  // Memicu izin Drive sekarang, bukan saat peserta pertama mengunggah.
  tagihan_().forEach(folder_);
  segarkan_();
  if (!baca_('Admin').length) sandiBaru();
  else beritahu_('Semua tab siap dipakai.');
}

/* Membuat tab yang belum ada dan melengkapi judul kolom yang kurang. */
function rapikanTab_() {
  var b = SpreadsheetApp.getActiveSpreadsheet();
  PropertiesService.getScriptProperties().setProperty('BUKU', b.getId());
  b.setSpreadsheetTimeZone(ZONA);
  Object.keys(TAB).forEach(function (nama) {
    var l = b.getSheetByName(nama);
    if (!l) {
      l = b.insertSheet(nama);
      l.getRange(1, 1, l.getMaxRows(), TAB[nama].length).setNumberFormat('@');
    }
    if (l.getLastRow() === 0) l.getRange(1, 1, 1, TAB[nama].length).setValues([TAB[nama]]).setFontWeight('bold').setBackground('#FFD23F');
    else {
      var ada = kepala_(l), kurang = TAB[nama].filter(function (k) { return ada.indexOf(k) < 0; });
      if (kurang.length) {
        l.getRange(1, ada.length + 1, l.getMaxRows(), kurang.length).setNumberFormat('@');
        l.getRange(1, ada.length + 1, 1, kurang.length).setValues([kurang]).setFontWeight('bold').setBackground('#FFD23F');
      }
    }
    l.setFrozenRows(1);
    var ks = TAB[nama].indexOf('sandi_baru') < 0 ? -1 : kepala_(l).indexOf('sandi_baru');
    if (ks >= 0) l.getRange(1, ks + 1, 1, 1).setNote('Ketik sandi baru di baris akunnya, lalu tekan Enter. Minimal ' + (nama === 'Admin' ? SANDI_MIN_ADMIN : SANDI_MIN_PESERTA) + ' karakter. Sel akan kosong sendiri, tandanya sandi sudah diganti.');
  });
  SpreadsheetApp.flush();
}

/* Sandi hanya tampil sekali dan tidak tersimpan sebagai teks. */
function buatSandi_(pengguna, nama, peran) {
  rapikanTab_();
  var sandi = acak_(10), isi = sandiAcak_(sandi);
  isi.pengguna = pengguna;
  isi.aktif = 'ya';
  isi.peran = peran;
  isi.nama = nama;
  var ada = baca_('Admin').filter(function (a) { return String(a.pengguna) === pengguna; })[0];
  if (ada) ubah_('Admin', ada._baris, isi); else tambah_('Admin', [isi]);
  return sandi;
}

/* Akun pimpinan untuk Kepala Bidang SD: melihat semua, tidak bisa mengubah apa pun. */
function akunKabid() {
  beritahu_('Masuk dashboard dengan pengguna  kabidsd  dan sandi  ' + buatSandi_('kabidsd', 'Kabid SD', 'pimpinan') + '\n\nAkun ini hanya untuk melihat. Catat sekarang. Sandi ini tidak ditampilkan lagi.');
}

function sandiBaru() {
  beritahu_('Masuk dashboard dengan pengguna  panitia  dan sandi  ' + buatSandi_('panitia', 'Panitia', 'admin') + '\n\nKode kegiatan untuk peserta: ' + pengaturan_().kode_kegiatan + '\n\nCatat sekarang. Sandi ini tidak ditampilkan lagi.');
}

function beritahu_(pesan) {
  Logger.log(pesan);
  try { SpreadsheetApp.getUi().alert('Rak Karya', pesan, SpreadsheetApp.getUi().ButtonSet.OK); } catch (x) {}
}
