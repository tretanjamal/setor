/* Pendaftaran peserta: menghasilkan kode 6 huruf untuk membuka map. */
(function () {
  'use strict';
  const S = window.Setor, h = S.h, main = document.querySelector('main');
  const wadah = h('div', { class: 'halaman' });
  main.append(wadah);

  if (!S.tersambung) return S.ganti(wadah, h('h1', null, 'Daftar peserta'), h('div', { class: 'pesan ingat' }, h('b', null, 'Pendaftaran belum dibuka'), h('p', null, 'Panitia sedang menyiapkan portal.'), h('button', { class: 'tombol kecil', type: 'button', onclick: S.mulaiContoh }, 'Coba mode contoh')));

  function berhasil(d) {
    S.simpan.taruh('kode', d.kode);
    S.ganti(wadah, h('h1', { tabindex: '-1' }, 'Map Anda siap'), h('div', { class: 'lembar-besar' },
      h('p', null, 'Simpan kode ini. Kode dipakai untuk membuka map Anda dari perangkat mana pun.'),
      h('div', { class: 'kode-baru' }, d.kode),
      h('p', { class: 'redup' }, 'Atas nama ' + d.nama + '. Jangan bagikan kode ini ke grup, karena siapa pun yang memegangnya bisa membuka map Anda.'),
      h('div', { class: 'deret' }, h('a', { class: 'tombol', href: S.akar('map/') }, 'Buka map saya'), h('button', { class: 'tombol garis', type: 'button', onclick: () => S.salin(d.kode, 'Kode disalin.') }, 'Salin kode'))));
    wadah.querySelector('h1').focus();
    window.scrollTo(0, 0);
  }

  function formulir(info) {
    if (!info.pendaftaran) return S.ganti(wadah, h('h1', null, 'Daftar peserta'), h('div', { class: 'pesan ingat' }, h('b', null, 'Pendaftaran sudah ditutup'), h('p', null, 'Hubungi panitia untuk mendapat kode peserta.')));
    const i = {
      nama: h('input', { name: 'nama', required: true, maxlength: 100, autocomplete: 'name' }),
      sekolah: h('input', { name: 'sekolah', required: true, maxlength: 100, autocomplete: 'organization', placeholder: 'SDN Gunung Sekar 1' }),
      kecamatan: S.pilihan(info.kecamatan, '', 'Pilih kecamatan', { required: true, name: 'kecamatan' }),
      peran: S.pilihan(info.peran, info.peran[0], null, { name: 'peran' }),
      wa: h('input', { name: 'wa', type: 'tel', inputmode: 'tel', required: true, minlength: 9, pattern: '[0-9+ \\-]+', maxlength: 20, autocomplete: 'tel', placeholder: '081234567890' }),
      kodeKegiatan: h('input', { name: 'kodeKegiatan', required: true, maxlength: 30, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false' })
    };
    if (S.contoh) i.kodeKegiatan.value = sessionStorage.getItem('setor.contoh.kodeKegiatan') || '';
    const galat = h('p', { class: 'galat', role: 'alert' }), tombol = h('button', { class: 'tombol', 'data-proses': 'Mendaftarkan…' }, 'Daftar dan buat kode');
    const form = h('form', { class: 'isian' },
      S.ruas('Kode kegiatan', i.kodeKegiatan, 'Dibagikan panitia di ruang Bimtek.'),
      S.ruas('Nama lengkap', i.nama, 'Tulis seperti di surat tugas, boleh dengan gelar.'),
      S.ruas('Nama sekolah', i.sekolah),
      h('div', { class: 'dua' }, S.ruas('Kecamatan', i.kecamatan), S.ruas('Tugas di sekolah', i.peran)),
      S.ruas('Nomor WhatsApp', i.wa, 'Wajib diisi dan aktif. Hanya dilihat panitia, untuk mengingatkan tagihan.'),
      galat, tombol);
    S.kirimForm(form, tombol, galat, async () => {
      const isi = {};
      for (const k in i) isi[k] = i[k].value;
      berhasil(await S.api('daftar', isi));
    });
    S.ganti(wadah, h('h1', null, 'Daftar peserta'), h('p', null, 'Cukup sekali. Setelah ini Anda mendapat kode untuk membuka map.'), h('div', { class: 'lembar-besar' }, form));
  }

  async function mulai() {
    S.ganti(wadah, h('h1', null, 'Daftar peserta'), S.memuat('Membuka formulir…'));
    try { formulir(await S.api('info')); } catch (x) { S.ganti(wadah, h('h1', null, 'Daftar peserta'), S.pesanGalat(x, mulai)); }
  }
  mulai();
})();
