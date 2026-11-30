/* Pendaftaran peserta: nama pengguna dan sandi, atau akun Google bila diaktifkan panitia. */
(function () {
  'use strict';
  const S = window.Setor, h = S.h, main = document.querySelector('main');
  const wadah = h('div', { class: 'halaman' });
  main.append(wadah);

  if (!S.tersambung) return S.ganti(wadah, h('h1', null, 'Daftar peserta'), h('div', { class: 'pesan ingat' }, h('b', null, 'Pendaftaran belum dibuka'), h('p', null, 'Panitia sedang menyiapkan portal.'), h('button', { class: 'tombol kecil', type: 'button', onclick: S.mulaiContoh }, 'Coba mode contoh')));

  let google = null;
  try { google = JSON.parse(sessionStorage.getItem('setor.google')); } catch (x) {}

  function berhasil(d) {
    S.akun.pasang(d);
    sessionStorage.removeItem('setor.google');
    S.ganti(wadah, h('h1', { tabindex: '-1' }, 'Map Anda siap'), h('div', { class: 'lembar-besar' },
      d.peserta.username ? [h('p', null, 'Ingat nama pengguna ini dan sandi yang baru Anda buat.'), h('div', { class: 'kode-baru' }, d.peserta.username), h('p', { class: 'redup' }, 'Di perangkat lain, Anda juga bisa masuk dengan nomor WhatsApp. Bila lupa sandi, minta panitia menggantinya.')]
        : h('p', null, 'Lain kali cukup masuk dengan akun Google ', h('b', null, d.peserta.email), '.'),
      h('div', null, h('a', { class: 'tombol', href: S.akar('map/') }, 'Buka map saya'))));
    wadah.querySelector('h1').focus();
    window.scrollTo(0, 0);
  }

  // Usulan nama pengguna dari nama lengkap, tanpa gelar.
  const usul = nama => nama.toLowerCase().split(',')[0].replace(/\b(h|hj|drs|dra|dr|ir|s\.?pd|m\.?pd)\.?\s/g, ' ').normalize('NFD').replace(/[^a-z ]/g, '').trim().split(/\s+/).slice(0, 2).join('').slice(0, 20);

  function formulir(info) {
    if (!info.pendaftaran) return S.ganti(wadah, h('h1', null, 'Daftar peserta'), h('div', { class: 'pesan ingat' }, h('b', null, 'Pendaftaran sudah ditutup'), h('p', null, 'Hubungi panitia untuk dibuatkan akun.')));
    if (!info.googleClientId) google = null;
    const i = {
      kodeKegiatan: h('input', { name: 'kodeKegiatan', required: true, maxlength: 30, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false' }),
      nama: h('input', { name: 'nama', required: true, maxlength: 100, autocomplete: 'name', value: google ? google.nama : '' }),
      sekolah: h('input', { name: 'sekolah', required: true, maxlength: 100, autocomplete: 'organization', placeholder: 'SDN Gunung Sekar 1' }),
      kecamatan: S.pilihan(info.kecamatan, '', 'Pilih kecamatan', { required: true, name: 'kecamatan' }),
      peran: S.pilihan(info.peran, info.peran[0], null, { name: 'peran' }),
      wa: h('input', { name: 'wa', type: 'tel', inputmode: 'tel', required: true, minlength: 9, pattern: '[0-9+ .\\(\\)\\-]+', maxlength: 20, autocomplete: 'tel', placeholder: '081234567890' })
    };
    const username = h('input', { name: 'username', required: true, minlength: 4, maxlength: 30, autocomplete: 'username', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false' });
    const sandi = S.akun.sandi({ name: 'sandi', minlength: 6, autocomplete: 'new-password' });
    let sentuh = false;
    username.addEventListener('input', () => { sentuh = username.value !== ''; username.value = username.value.toLowerCase().replace(/\s+/g, ''); });
    i.nama.addEventListener('input', () => { if (!sentuh) username.value = usul(i.nama.value); });
    if (S.contoh) i.kodeKegiatan.value = sessionStorage.getItem('setor.contoh.kodeKegiatan') || '';
    const galat = h('p', { class: 'galat', role: 'alert' }), tombol = h('button', { class: 'tombol', 'data-proses': 'Mendaftarkan…' }, 'Daftar');
    const tombolGoogle = !google && info.googleClientId && S.akun.google(info.googleClientId, 'signup_with', S.akun.terimaGoogle(() => { location.href = S.akar('map/'); }));
    const form = h('form', { class: 'isian' },
      google && h('div', { class: 'pesan' }, h('b', null, 'Mendaftar dengan akun Google ' + google.email), h('p', null, 'Lengkapi data berikut. Anda tidak perlu membuat sandi.'), h('button', { class: 'teks-tombol', type: 'button', onclick: () => { google = null; sessionStorage.removeItem('setor.google'); formulir(info); } }, 'Pakai nama pengguna dan sandi saja')),
      S.ruas('Kode kegiatan', i.kodeKegiatan, 'Dibagikan panitia di ruang Bimtek.'),
      S.ruas('Nama lengkap', i.nama, 'Tulis seperti di surat tugas, boleh dengan gelar.'),
      S.ruas('Nama sekolah', i.sekolah),
      h('div', { class: 'dua' }, S.ruas('Kecamatan', i.kecamatan), S.ruas('Tugas di sekolah', i.peran)),
      S.ruas('Nomor WhatsApp', i.wa, 'Wajib diisi dan aktif. Hanya dilihat panitia, untuk mengingatkan tagihan.'),
      !google && h('div', { class: 'dua' }, S.ruas('Nama pengguna', username, 'Huruf kecil dan angka tanpa spasi, yang mudah Anda ingat.'), sandi.ruas('Sandi', 'Minimal 6 karakter.')),
      galat, tombol);
    S.kirimForm(form, tombol, galat, async () => {
      const isi = google ? { kredensial: google.kredensial } : { username: username.value, sandi: sandi.input.value };
      for (const k in i) isi[k] = i[k].value;
      try { berhasil(await S.api('daftar', isi)); } catch (x) {
        if (x.galat === 'username') { username.setAttribute('aria-invalid', 'true'); username.focus(); }
        // Kredensial Google berumur satu jam.
        if (x.galat === 'google') { sessionStorage.removeItem('setor.google'); x.message = 'Sesi Google sudah habis. Muat ulang halaman, lalu pilih akun Google lagi.'; }
        throw x;
      }
    });
    S.ganti(wadah, h('h1', null, 'Daftar peserta'), h('p', null, 'Cukup sekali. Sudah punya akun? ', h('a', { href: S.akar('') }, 'Masuk'), '.'), h('div', { class: 'lembar-besar' }, tombolGoogle, form));
  }

  async function mulai() {
    S.ganti(wadah, h('h1', null, 'Daftar peserta'), S.memuat('Membuka formulir…'));
    try { formulir(await S.api('info')); } catch (x) { S.ganti(wadah, h('h1', null, 'Daftar peserta'), S.pesanGalat(x, mulai)); }
  }
  mulai();
})();
