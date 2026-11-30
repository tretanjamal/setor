/* Kepala, kaki, dan pita pemberitahuan untuk semua halaman. */
(function () {
  'use strict';
  const S = window.Setor, h = S.h, dasbor = document.body.classList.contains('dasbor');
  const menu = dasbor
    ? [['dasbor/', 'Ringkasan'], ['dasbor/tinjau/', 'Tinjau'], ['dasbor/peserta/', 'Peserta'], ['dasbor/pengaturan/', 'Pengaturan'], ['./', 'Portal']]
    : [['./', 'Beranda'], ['map/', 'Map saya'], ['panduan/', 'Panduan'], ['dasbor/', 'Dashboard']];
  const kini = document.body.dataset.halaman;
  const alamat = j => j === './' ? S.akar('') : S.akar(j);

  document.body.prepend(
    h('a', { class: 'lewati', href: '#isi' }, 'Langsung ke isi'),
    h('header', { class: 'kepala' },
      h('a', { class: 'merek', href: S.akar('') }, S.lambang(), 'Rak Karya'),
      h('nav', { class: 'navigasi', 'aria-label': 'Menu utama' }, menu.map(([j, t]) => h('a', { href: alamat(j), 'aria-current': j === kini && 'page' }, t)))));
  document.querySelector('main').id = 'isi';
  document.body.append(h('footer', { class: 'kaki' }, h('div', null, h('span', null, 'Rak Karya, portal tagihan Bimtek Pemanfaatan PID Jenjang SD Kabupaten Sampang'), h('span', null, h('a', { href: S.akar('privasi/') }, 'Kebijakan privasi'), ' ', h('a', { href: 'https://yukmain.id/', style: 'margin-left:16px' }, 'yukmain.id')))));

  if (S.contoh) {
    document.body.prepend(h('div', { class: 'pita jangan-cetak' }, 'Mode contoh: semua nama dan kiriman di sini rekaan. ', h('button', { type: 'button', onclick: S.keluarContoh }, 'Keluar dari mode contoh')));
  } else if (!S.tersambung) {
    document.body.prepend(h('div', { class: 'pita' }, 'Pengumpulan belum dibuka. ', h('button', { type: 'button', onclick: S.mulaiContoh }, 'Coba mode contoh')));
  }
})();
