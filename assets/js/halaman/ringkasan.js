/* Ringkasan: kelengkapan, status per tagihan, rak map, kecamatan, kiriman per hari. */
(function () {
  'use strict';
  const S = window.Setor, h = S.h, D = S.dasbor;
  const legenda = () => h('div', { class: 'legenda' }, S.URUT_STATUS.map(s => h('span', null, h('i', { class: 'w-' + s }), S.STATUS[s])));

  function utama() {
    const n = D.peserta.length, l = D.peserta.filter(D.lengkap).length, target = Number(D.data.pengaturan.target_peserta) || 0, acuan = Math.max(target, n);
    const tenggat = D.tagihan.map(t => t.tenggat).filter(Boolean).sort((a, b) => a - b), dekat = tenggat.find(t => t > Date.now());
    return h('section', { class: 'panel utama s4' }, h('h2', null, 'Peserta yang sudah mengirim semua tagihan'),
      h('div', { class: 'angka' }, l, h('small', null, ' dari ' + acuan)),
      h('div', { class: 'fakta' },
        h('div', null, h('span', null, 'Terdaftar'), h('b', null, target ? n + ' dari ' + target : n)),
        h('div', null, h('span', null, 'Menunggu tinjauan'), h('a', { href: S.akar('dasbor/tinjau/') }, h('b', null, D.antrean().length + ' kiriman'))),
        h('div', null, h('span', null, 'Tenggat terdekat'), h('b', null, dekat ? S.sisa(dekat) : 'sudah lewat'))));
  }

  function perTagihan() {
    const isi = D.tagihan.map(t => {
      const hitung = {};
      S.URUT_STATUS.forEach(s => { hitung[s] = 0; });
      D.peserta.forEach(p => { hitung[D.status(p, t)]++; });
      const n = D.peserta.length, kumpul = n - hitung.belum;
      return h('div', null, h('div', { class: 'nama' }, h('b', null, t.nama), h('span', null, kumpul + ' dari ' + n + ' terkumpul (' + S.persen(kumpul, n) + '%)')),
        h('div', { class: 'segmen', role: 'group', 'aria-label': 'Status ' + t.nama }, S.URUT_STATUS.filter(s => hitung[s]).map(s =>
          D.tip(h('button', { type: 'button', class: 'w-' + s + (hitung[s] / n < .06 ? ' sempit' : ''), style: 'flex:' + hitung[s] + ' 1 0', onclick: () => { location.href = S.akar('dasbor/peserta/') + '#' + t.id + '-' + s; } }, hitung[s] / n < .06 ? '' : hitung[s]),
            t.nama + ', ' + S.STATUS[s].toLowerCase(), hitung[s] + ' peserta (' + S.persen(hitung[s], n) + '%)'))));
    });
    return h('section', { class: 'panel s8' }, h('header', null, h('h2', null, 'Status per tagihan'), legenda()), h('div', { class: 'batang-status' }, isi));
  }

  const kelompok = () => D.data.kecamatan.map(k => [k, D.peserta.filter(p => p.kecamatan === k)]).filter(x => x[1].length);

  function rak() {
    return h('section', { class: 'panel' }, h('header', null, h('h2', null, 'Rak map peserta'), h('span', { class: 'redup kecil' }, 'Map menguning bila semua tagihan sudah masuk. Isi map, dari kiri: ' + D.tagihan.map(t => t.nama).join(', ') + '.')),
      h('div', { class: 'rak' }, kelompok().map(([k, orang]) => h('div', { class: 'papan' }, h('b', null, k),
        h('div', { class: 'map-map' }, orang.slice().sort((a, b) => a.nama.localeCompare(b.nama)).map(p => D.tip(
          h('button', { type: 'button', class: 'map-kecil' + (D.lengkap(p) ? ' lengkap' : ''), onclick: () => D.rincianPeserta(p) }, D.tagihan.map(t => h('i', { class: 'w-' + D.status(p, t) }))),
          p.nama + ', ' + p.sekolah, D.tagihan.map(t => t.nama + ' ' + S.STATUS[D.status(p, t)].toLowerCase()).join(', ')))),
        h('span', null, orang.filter(D.lengkap).length + '/' + orang.length)))), legenda());
  }

  function perKecamatan() {
    const isi = kelompok().map(([k, orang]) => ({ k, ada: orang.reduce((n, p) => n + D.tagihan.filter(t => D.status(p, t) !== 'belum').length, 0), penuh: orang.length * D.tagihan.length, orang: orang.length }))
      .sort((a, b) => b.ada / b.penuh - a.ada / a.penuh || a.k.localeCompare(b.k));
    return h('section', { class: 'panel s7 hanya-biasa' }, h('h2', null, 'Tagihan terkumpul per kecamatan'),
      h('ul', { class: 'mendatar' }, isi.map(x => { const n = S.persen(x.ada, x.penuh); return h('li', null, h('span', null, x.k), D.tip(h('div', { class: 'alur', tabindex: '0', role: 'img' }, h('i', { style: 'width:' + n + '%' })), 'Kecamatan ' + x.k, x.ada + ' dari ' + x.penuh + ' tagihan, ' + x.orang + ' peserta'), h('span', { class: 'nilai' }, n + '%')); })));
  }

  function perHari() {
    const hari = {}, satu = 86400000;
    D.data.kiriman.filter(k => k.versi === 1 && D.perKode.has(k.kode)).forEach(k => { const t = S.wib(k.waktu).slice(0, 10); hari[t] = (hari[t] || 0) + 1; });
    const awal = Date.parse(Object.keys(hari).concat(D.data.pengaturan.tanggal_mulai || []).sort()[0] || S.wib(Date.now()).slice(0, 10)), kini = Date.parse(S.wib(Date.now()).slice(0, 10));
    const daftar = [];
    for (let t = Math.max(Math.min(awal, kini), kini - 9 * satu); t <= kini; t += satu) { const k = new Date(t).toISOString().slice(0, 10); daftar.push({ k, n: hari[k] || 0, ms: t - 7 * 3600000 + 3600000 * 12 }); }
    const maks = Math.max(4, ...daftar.map(d => d.n)), langkah = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500].find(x => maks / x <= 4) || 1000, atas = Math.ceil(maks / langkah) * langkah;
    const garis = [];
    for (let v = 0; v <= atas; v += langkah) garis.push(v);
    return h('section', { class: 'panel s5 hanya-biasa' }, h('h2', null, 'Kiriman pertama per hari'),
      h('div', { class: 'kolom' }, h('div', { class: 'sumbu', 'aria-hidden': 'true' }, garis.map(v => h('span', { style: 'bottom:' + v / atas * 100 + '%' }, v))),
        h('div', { class: 'bidang' }, garis.map(v => h('span', { class: 'garis-bantu', style: 'bottom:' + v / atas * 100 + '%' })),
          daftar.map(d => D.tip(h('button', { type: 'button' }, d.n > 0 && h('i', { style: 'height:' + d.n / atas * 100 + '%' })), S.tanggal(d.ms), d.n + ' kiriman'))),
        h('div', { class: 'label', 'aria-hidden': 'true' }, daftar.map(d => h('span', null, S.hariPendek(d.ms))))));
  }

  function perluDiingatkan() {
    const orang = D.peserta.filter(p => D.kurang(p).length).sort((a, b) => a.kecamatan.localeCompare(b.kecamatan) || a.nama.localeCompare(b.nama));
    const salin = () => S.salin('*Pengingat tagihan Bimtek PID*\nBapak/Ibu berikut masih ditunggu:\n\n' + orang.map((p, i) => (i + 1) + '. ' + p.nama + ', ' + p.sekolah + ': ' + D.kurang(p).map(t => t.nama + (D.status(p, t) === 'revisi' ? ' (perbaikan)' : '')).join(', ')).join('\n') + '\n\nKirim lewat ' + S.SITUS, 'Daftar disalin. Tempel di grup WhatsApp.');
    return h('section', { class: 'panel hanya-biasa' }, h('header', null, h('h2', null, orang.length ? orang.length + ' peserta perlu diingatkan' : 'Semua peserta sudah beres'), orang.length > 0 && h('button', { class: 'tombol kecil jangan-cetak', type: 'button', onclick: salin }, 'Salin untuk grup WhatsApp')),
      orang.length > 0 && h('div', { class: 'bungkus-tabel' }, h('table', null, h('thead', null, h('tr', null, h('th', null, 'Peserta'), h('th', null, 'Yang ditunggu'), h('th', null, 'Ingatkan'))),
        h('tbody', null, orang.slice(0, 12).map(p => h('tr', null, h('td', null, h('button', { class: 'nama-tombol', type: 'button', onclick: () => D.rincianPeserta(p) }, p.nama), h('div', { class: 'sekolah' }, p.sekolah + ', ' + p.kecamatan)),
          h('td', null, D.kurang(p).map(t => t.nama + (D.status(p, t) === 'revisi' ? ' (perbaikan)' : '')).join(', ')),
          h('td', null, p.wa ? h('a', { href: D.pesanWa(p), target: '_blank', rel: 'noopener' }, 'WhatsApp') : h('span', { class: 'redup' }, 'Nomor belum ada'))))))),
      orang.length > 12 && h('a', { href: S.akar('dasbor/peserta/') + '#kurang' }, 'Lihat ' + (orang.length - 12) + ' peserta lainnya'));
  }

  function layar() {
    const nyala = document.body.classList.toggle('layar');
    if (nyala && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
    if (!nyala && document.fullscreenElement) document.exitFullscreen();
    tampil();
  }
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('layar')) { document.body.classList.remove('layar'); tampil(); } });

  function tampil() {
    const nyala = document.body.classList.contains('layar');
    const kepala = D.kepala('Ringkasan', h('button', { class: 'tombol kecil', type: 'button', onclick: D.segarkan }, 'Muat ulang'), h('button', { class: 'tombol garis kecil', type: 'button', onclick: layar }, nyala ? 'Tutup layar penuh' : 'Layar penuh'), h('button', { class: 'tombol garis kecil hanya-biasa', type: 'button', onclick: () => window.print() }, 'Cetak laporan'));
    if (!D.peserta.length) return S.ganti(D.main, kepala, h('section', { class: 'panel kosong' }, h('h2', null, 'Belum ada peserta'), h('p', null, 'Bagikan kode kegiatan di ruang Bimtek supaya peserta mendaftar sendiri, atau masukkan daftar peserta sekaligus.'), h('div', { class: 'deret' }, h('b', { class: 'kode-kegiatan' }, D.data.pengaturan.kode_kegiatan), h('a', { class: 'tombol', href: S.akar('dasbor/peserta/') }, 'Masukkan peserta'))));
    S.ganti(D.main, kepala, h('div', { class: 'petak' }, utama(), perTagihan(), rak(), perKecamatan(), perHari(), perluDiingatkan()));
  }

  D.mulai(tampil);
  // Penyegaran diam-diam tiap menit, kecuali saat halaman tersembunyi atau dialog terbuka.
  setInterval(() => { if (!document.hidden && D.data && !document.querySelector('dialog[open]')) D.muat().then(tampil).catch(() => {}); }, 60000);
})();
