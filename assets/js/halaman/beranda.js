/* Beranda: masuk dengan kode peserta, daftar tagihan, dan kemajuan bersama. */
(function () {
  'use strict';
  const S = window.Setor, h = S.h, main = document.querySelector('main');

  // Dipakai sebelum data server tiba, supaya halaman langsung terbaca di sinyal lemah.
  const AWAL = {
    kegiatan: 'Bimtek Pemanfaatan Papan Interaktif Digital (PID) Jenjang SD', penyelenggara: 'Dinas Pendidikan Kabupaten Sampang', mulai: '2026-11-30', selesai: '2026-12-03',
    pendaftaran: true, pengumpulan: true, tagihan: [{ nama: 'RPM' }, { nama: 'MPI' }], awal: true
  };

  const kode = h('input', { class: 'kotak-kode', name: 'kode', required: true, maxlength: 8, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'ABC234' });
  const galat = h('p', { class: 'galat', role: 'alert' }), buka = h('button', { class: 'tombol', 'data-proses': 'Membuka map…' }, 'Buka map saya');
  const formulir = h('form', { class: 'isian' }, S.ruas('Kode peserta', kode, '6 huruf dan angka yang Anda terima saat mendaftar.'), galat, buka);
  S.kirimForm(formulir, buka, galat, async () => {
    const d = await S.api('masuk', { kode: kode.value });
    S.simpan.taruh('kode', d.peserta.kode);
    location.href = S.akar('map/');
  });

  const lidah = h('div', { class: 'lidah' }), kertas = h('div', { class: 'kertas-belakang', 'aria-hidden': 'true' });
  const judul = h('h1'), ket = h('p'), tenggat = h('p', { class: 'tenggat' }), kartu = h('div', { class: 'kartu-kode' }), bawah = h('div');
  S.ganti(main, h('section', { class: 'stopmap' }, kertas, lidah, h('div', { class: 'badan beranda' }, h('div', null, judul, ket, tenggat), kartu)), bawah);

  let lamaNama = '';
  function atas(d) {
    const nama = d.tagihan.map(t => t.nama);
    S.ganti(lidah, d.kegiatan, h('br'), h('span', { style: 'font-weight:400' }, [d.penyelenggara, S.rentang(d.mulai, d.selesai)].filter(Boolean).join(', ')));
    if (nama.join() !== lamaNama) { lamaNama = nama.join(); S.ganti(kertas, nama.slice(0, 3).map(n => h('div', { class: 'lembar' }, n))); }
    judul.textContent = 'Kumpulkan ' + (nama.length > 2 ? 'tagihan Bimtek' : nama.join(' dan ')) + ' Anda di sini';
    ket.textContent = 'Buka map Anda dengan kode peserta, masukkan berkasnya, lalu pantau sampai diterima.';
    const t = d.tagihan.map(x => x.tenggat).filter(Boolean), dekat = t.filter(x => x > Date.now()).sort((a, b) => a - b)[0];
    tenggat.textContent = !t.length ? '' : dekat ? 'Ditunggu sampai ' + S.tenggat(dekat) + ' (' + S.sisa(dekat) + ').' : d.terimaTerlambat ? 'Tenggat sudah lewat. Kiriman masih diterima dan ditandai terlambat.' : 'Tenggat sudah lewat.';
    const punya = S.simpan.ambil('kode');
    S.ganti(kartu,
      !S.tersambung ? [h('h2', null, 'Belum dibuka'), h('p', null, 'Panitia sedang menyiapkan portal. Kembali lagi sebentar, atau lihat dulu cara kerjanya di mode contoh.'), h('button', { class: 'tombol', type: 'button', onclick: S.mulaiContoh }, 'Coba mode contoh')]
        : [h('h2', null, 'Buka map'), punya && h('a', { class: 'tombol', href: S.akar('map/') }, 'Lanjutkan dengan kode ' + punya), formulir,
          d.pendaftaran && h('div', { class: 'atau' }, h('p', null, 'Belum punya kode?'), h('a', { class: 'tombol garis', style: 'margin-top:10px;width:100%', href: S.akar('daftar/') }, 'Daftar sebagai peserta')),
          S.contoh && sessionStorage.getItem('setor.contoh.kodePeserta') && h('p', { class: 'kecil' }, 'Coba masuk dengan kode contoh ', h('button', { class: 'teks-tombol', type: 'button', onclick: () => { kode.value = sessionStorage.getItem('setor.contoh.kodePeserta'); kode.focus(); } }, sessionStorage.getItem('setor.contoh.kodePeserta')))]);
  }

  function isiBawah(d) {
    const acuan = Math.max(d.target, d.peserta);
    S.ganti(bawah,
      d.pengumuman && h('div', { class: 'bagian' }, h('div', { class: 'pesan ingat' }, h('b', null, 'Pengumuman panitia'), h('p', null, d.pengumuman))),
      !d.pengumpulan && h('div', { class: 'bagian' }, h('div', { class: 'pesan ingat' }, h('b', null, 'Pengumpulan sedang ditutup'), h('p', null, 'Anda masih bisa membuka map untuk melihat hasil tinjauan.'))),
      h('section', { class: 'bagian' }, h('h2', null, 'Yang perlu dikumpulkan'),
        h('ul', { class: 'daftar-tagihan' }, d.tagihan.map(t => h('li', null,
          h('div', { class: 'singkat' }, t.nama),
          h('div', { class: 'rinci' }, h('h3', null, t.kepanjangan), h('p', null, t.petunjuk)),
          h('dl', null,
            h('div', null, h('dt', null, 'Cara kirim'), h('dd', null, t.cara === 'tautan' ? 'Tautan' : (t.cara === 'keduanya' ? 'Tautan, atau berkas ' : 'Berkas ') + t.format.join(', ') + ' sampai ' + t.maksMb + ' MB')),
            h('div', null, h('dt', null, 'Tenggat'), h('dd', null, S.tenggat(t.tenggat)))))))),
      acuan > 0 && h('section', { class: 'bagian' }, h('h2', null, 'Kemajuan bersama'),
        h('p', null, d.lengkap + ' dari ' + acuan + ' peserta sudah mengirim semua tagihan.'),
        h('ul', { class: 'kemajuan' }, d.tagihan.map(t => {
          const n = d.ringkas[t.id].terkumpul;
          return h('li', null, h('span', null, t.nama), h('div', { class: 'lajur', 'aria-hidden': 'true' }, h('i', { style: 'width:' + S.persen(n, acuan) + '%' })), h('span', null, n + ' terkumpul'));
        }))),
      (d.narahubung.nama || d.narahubung.wa) && h('section', { class: 'bagian' }, h('h2', null, 'Butuh bantuan?'),
        h('p', null, 'Hubungi ', d.narahubung.nama || 'panitia', d.narahubung.wa && [' lewat ', h('a', { href: 'https://wa.me/' + d.narahubung.wa, target: '_blank', rel: 'noopener' }, 'WhatsApp')], '.')));
  }

  atas(AWAL);
  if (S.tersambung) {
    S.api('info').then(d => { atas(d); isiBawah(d); }).catch(x => { if (bawah.childElementCount === 0) S.ganti(bawah, h('div', { class: 'bagian' }, S.pesanGalat(x, () => location.reload()))); });
  }
})();
