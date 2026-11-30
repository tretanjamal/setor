/* Kebijakan privasi. Ubah halaman ini bila data yang disimpan portal berubah. */
(function () {
  'use strict';
  const S = window.Setor, h = S.h;
  const bagian = [
    ['Data yang disimpan', ['Nama, sekolah, kecamatan, tugas di sekolah, dan nomor WhatsApp yang Anda isi saat mendaftar.', 'Nama pengguna, dan sidik sandi. Sandi Anda sendiri tidak disimpan dalam bentuk yang bisa dibaca.', 'RPM, MPI, judul, tautan, dan berkas yang Anda kirim, beserta waktu, status, dan catatan peninjau.', 'Catatan teknis kegiatan panitia, misalnya waktu masuk dashboard.']],
    ['Bila Anda masuk dengan Google', ['Portal hanya menerima nama dan alamat email akun Google Anda. Email disimpan untuk mengenali Anda saat masuk lagi, dan nama dipakai sebagai isian awal pendaftaran.', 'Portal tidak meminta dan tidak bisa membuka Gmail, Drive, kontak, atau data Google Anda yang lain.', 'Anda bisa mencabutnya kapan saja di pengaturan Akun Google, bagian koneksi pihak ketiga.']],
    ['Kegunaan', ['Data dipakai untuk mengumpulkan, meninjau, dan memantau tagihan Bimtek Pemanfaatan PID Jenjang SD Kabupaten Sampang, serta mengingatkan peserta. Portal tidak menampilkan iklan.']],
    ['Siapa yang bisa melihat', ['Anda melihat data dan kiriman Anda sendiri.', 'Panitia melihat semua data peserta. Pimpinan melihat kemajuan dan kiriman peserta, tanpa nomor WhatsApp, email, dan nama pengguna di dashboard.', 'Halaman umum hanya menampilkan jumlah, tanpa nama dan tanpa berkas.']],
    ['Tempat penyimpanan', ['Data disimpan di Google Spreadsheet dan berkas di Google Drive milik akun panitia. Halaman portal dilayani GitHub Pages.', 'Peramban Anda menyimpan tanda masuk sampai 30 hari supaya Anda tidak perlu masuk berulang. Tekan Keluar untuk menghapusnya.']],
    ['Mengubah atau menghapus data', ['Sampaikan kepada panitia Bimtek, langsung di ruang kegiatan atau lewat narahubung di beranda bila tercantum. Data disimpan sampai panitia menghapusnya.']]
  ];
  document.querySelector('main').append(h('div', { class: 'halaman' },
    h('h1', null, 'Kebijakan privasi'),
    h('p', null, 'Rak Karya adalah portal pengumpulan RPM dan MPI peserta Bimtek Pemanfaatan Papan Interaktif Digital (PID) Jenjang SD Kabupaten Sampang. Berlaku sejak 30 November 2026.'),
    h('div', { class: 'lembar-besar privasi' }, bagian.map(([j, isi]) => h('section', null, h('h2', null, j), h('ul', null, isi.map(t => h('li', null, t))))))));
})();
