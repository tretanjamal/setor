/* Panduan peserta. */
(function () {
  'use strict';
  const S = window.Setor, h = S.h;
  const langkah = [
    ['Daftar sekali', ['Buka ', h('a', { href: S.akar('daftar/') }, 'halaman daftar'), ', isi kode kegiatan dari panitia, nama, dan sekolah Anda.']],
    ['Simpan kode peserta', ['Kode 6 huruf muncul setelah mendaftar. Foto atau catat kodenya.']],
    ['Buka map dan kirim', ['Masuk dengan kode peserta, isi judul, pilih “Unggah berkas” atau “Kirim tautan”, lalu tekan Kirim. RPM berupa PDF atau DOCX. MPI berupa tautan langsung, berkas HTML, atau ZIP. Cap “Masuk” menandakan kiriman sudah tersimpan.']],
    ['Pantau hasil tinjauan', ['Buka map lagi kapan saja. Bila statusnya “Perlu perbaikan”, baca catatannya lalu kirim ulang.']]
  ];
  const tanya = [
    ['Saya lupa kode peserta', 'Tanyakan ke panitia. Panitia bisa mencarinya dari nama Anda.'],
    ['Berkas saya terlalu besar', 'Perkecil gambar atau video di dalamnya. Bila masih terlalu besar, unggah ke Google Drive, lalu pilih “Kirim tautan” dan tempel tautannya.'],
    ['Tautan saya tidak bisa dibuka peninjau', 'Di Google Drive atau Canva, buka menu Bagikan dan pilih “Siapa saja yang memiliki link”. Coba buka tautannya di jendela penyamaran sebelum mengirim.'],
    ['Sinyal putus saat mengirim', 'Tekan Kirim sekali lagi di halaman yang sama. Kiriman yang sudah masuk tidak akan tercatat dua kali.'],
    ['Saya salah kirim', 'Selama belum diterima, tekan Ganti kiriman. Versi terbaru yang akan ditinjau, versi lama tetap tersimpan sebagai riwayat.'],
    ['Siapa yang bisa melihat berkas saya?', 'Panitia dan Anda sendiri. Nama dan berkas peserta tidak ditampilkan di halaman umum.']
  ];
  document.querySelector('main').append(h('div', { class: 'halaman' },
    h('h1', null, 'Panduan peserta'),
    h('div', { class: 'lembar-besar' }, h('ol', { class: 'langkah' }, langkah.map(([j, i]) => h('li', null, h('div', null, h('h3', null, j), h('p', null, i)))))),
    h('div', { class: 'lembar-besar' }, h('h2', null, 'Bila ada kendala'), h('div', { class: 'tanya' }, tanya.map(([t, j]) => h('details', null, h('summary', null, t), h('p', null, j)))))));
})();
