/* Ringkasan: kesimpulan, perjalanan pengumpulan, corong, peta kecamatan, status, jam sibuk, rak map, pengingat. */
(function () {
  'use strict';
  const S = window.Setor, h = S.h, D = S.dasbor, G = S.grafik, HARI = 86400000;
  const legenda = () => h('div', { class: 'legenda' }, S.URUT_STATUS.map(s => h('span', null, h('i', { class: 'w-' + s }), S.STATUS[s])));
  const awalHari = ms => Math.floor((ms + 7 * 3600000) / HARI) * HARI - 7 * 3600000; // 00.00 WIB
  const tanggalAwal = t => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t || ''); return m ? Date.UTC(+m[1], m[2] - 1, +m[3]) - 7 * 3600000 : 0; };
  const daftarKata = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' dan ' + a[a.length - 1];

  /* Semua angka halaman ini dihitung sekali di sini supaya grafik dan kesimpulan selalu cocok. */
  function hitung() {
    const P = D.peserta, T = D.tagihan, atur = D.data.pengaturan, target = Number(atur.target_peserta) || 0;
    const r = { n: P.length, target, acuan: Math.max(target, P.length), lengkap: P.filter(D.lengkap).length, antre: D.antrean().length };
    r.mulai = P.filter(p => T.some(t => D.status(p, t) !== 'belum')).length;
    r.tuntas = P.filter(p => T.length && T.every(t => D.status(p, t) === 'diterima')).length;
    r.perTagihan = T.map(t => { const j = {}; S.URUT_STATUS.forEach(s => { j[s] = 0; }); P.forEach(p => { j[D.status(p, t)]++; }); return { t, j, kumpul: P.length - j.belum }; });
    r.revisi = r.perTagihan.reduce((a, x) => a + x.j.revisi, 0);
    r.kec = D.data.kecamatan.map(k => { const o = P.filter(p => p.kecamatan === k), ada = o.reduce((a, p) => a + T.filter(t => D.status(p, t) !== 'belum').length, 0), penuh = o.length * T.length; return { nama: k, orang: o.length, ada, penuh, persen: S.persen(ada, penuh), lengkap: o.filter(D.lengkap).length }; });
    const aktif = new Set(P.map(p => p.kode)), id = new Set(T.map(t => t.id));
    r.kiriman = D.data.kiriman.filter(k => aktif.has(k.kode) && id.has(k.tagihan));
    r.pertama = r.kiriman.filter(k => k.versi === 1).sort((a, b) => a.waktu - b.waktu);
    const tenggat = T.map(t => t.tenggat).filter(Boolean).sort((a, b) => a - b);
    r.tenggat = tenggat.find(t => t > Date.now()) || 0;
    r.tenggatAkhir = tenggat[tenggat.length - 1] || 0;
    r.terlambat = r.pertama.filter(k => k.terlambat).length;
    const tinjau = r.kiriman.filter(k => k.waktuTinjau > k.waktu).map(k => k.waktuTinjau - k.waktu).sort((a, b) => a - b);
    r.lamaTinjau = tinjau.length ? tinjau[Math.floor(tinjau.length / 2)] : 0;
    return r;
  }

  const lama = ms => ms < 3600000 ? Math.max(1, Math.round(ms / 60000)) + ' menit' : ms < 2 * HARI ? Math.round(ms / 3600000) + ' jam' : Math.round(ms / HARI) + ' hari';

  function kesimpulan(r) {
    const k = r.kec.filter(x => x.penuh), rendah = k.slice().sort((a, b) => a.persen - b.persen)[0], dorong = rendah && rendah.persen < 100 ? k.filter(x => x.persen === rendah.persen).map(x => x.nama) : [];
    const isi = [r.perTagihan.map(x => x.t.nama + ' terkumpul dari ' + S.persen(x.kumpul, r.n) + '% peserta').join(', ') + '.'];
    if (dorong.length && dorong.length <= 4 && k.length > 1) isi.push('Kecamatan yang paling perlu didorong: ' + daftarKata(dorong) + ' (' + rendah.persen + '%).');
    else if (dorong.length > 4) isi.push(dorong.length + ' kecamatan masih di angka terendah, ' + rendah.persen + '%.');
    if (r.antre) isi.push(r.antre + ' kiriman menunggu ditinjau.');
    return isi.join(' ');
  }

  function utama(r) {
    const atur = D.data.pengaturan, a = tanggalAwal(atur.tanggal_mulai), z = tanggalAwal(atur.tanggal_selesai), kini = awalHari(Date.now());
    const hari = a && z && kini >= a && kini <= z ? 'Hari ke-' + (Math.round((kini - a) / HARI) + 1) + ' dari ' + (Math.round((z - a) / HARI) + 1) : S.rentang(atur.tanggal_mulai, atur.tanggal_selesai);
    const fakta = (label, isi, ket) => h('div', null, h('span', null, label), h('b', null, isi), ket && h('small', null, ket));
    return h('section', { class: 'papan-utama' }, h('div', { class: 'lidah' }, hari), h('div', { class: 'badan' },
      h('div', null, h('h2', null, 'Peserta yang sudah mengirim semua tagihan'), h('div', { class: 'angka' }, r.lengkap, h('small', null, ' dari ' + r.acuan)),
        h('div', { class: 'ukur', role: 'img', 'aria-label': S.persen(r.lengkap, r.acuan) + ' persen lengkap' }, h('i', { style: 'width:' + S.persen(r.lengkap, r.acuan) + '%' })), h('p', { class: 'simpulan' }, kesimpulan(r))),
      h('div', { class: 'fakta-petak' },
        fakta('Terdaftar', r.n, r.target ? 'dari ' + r.target + ' undangan' : 'peserta'),
        fakta('Tuntas diterima', r.tuntas, S.persen(r.tuntas, r.n) + '% dari terdaftar'),
        fakta('Menunggu tinjauan', r.antre, r.lamaTinjau ? 'biasanya ditinjau dalam ' + lama(r.lamaTinjau) : 'kiriman'),
        fakta('Perlu perbaikan', r.revisi, r.terlambat ? r.terlambat + ' kiriman terlambat' : 'kiriman'),
        h('div', { class: 'lebar' }, h('span', null, 'Tenggat terdekat'), h('b', null, r.tenggat ? S.sisa(r.tenggat) : r.tenggatAkhir ? 'Sudah lewat' : 'Tanpa tenggat'), h('small', null, r.tenggat ? S.tenggat(r.tenggat) : '')))));
  }

  function perjalanan(r) {
    const kini = Math.max(Date.now(), r.pertama.length ? r.pertama[r.pertama.length - 1].waktu : 0), mulai = tanggalAwal(D.data.pengaturan.tanggal_mulai);
    const awal = awalHari(Math.max(Math.min(mulai || kini, r.pertama.length ? r.pertama[0].waktu : kini, kini), kini - 30 * HARI)), akhir = awalHari(Math.max(r.tenggatAkhir, kini)) + HARI;
    const gabung = D.tagihan.length > G.WARNA.length;
    const seri = gabung ? [{ nama: 'semua tagihan', warna: G.WARNA[0], waktu: r.pertama.map(k => k.waktu) }] : D.tagihan.map((t, i) => ({ nama: t.nama, warna: G.WARNA[i], waktu: r.pertama.filter(k => k.tagihan === t.id).map(k => k.waktu) }));
    const acuan = gabung ? r.acuan * D.tagihan.length : r.acuan;
    const hari = [];
    for (let t = awal; t <= kini; t += HARI) hari.push(t);
    return h('section', { class: 'panel s8' }, h('header', null, h('h2', null, 'Perjalanan pengumpulan'), h('div', { class: 'legenda' }, seri.map(g => h('span', null, h('i', { class: 'kunci-garis', style: 'background:' + g.warna }), g.nama + ': ' + g.waktu.length + ' dari ' + acuan)))),
      G.perjalanan({ awal, akhir, kini: Math.min(kini, akhir), acuan, maks: acuan, tenggat: r.tenggatAkhir, seri, uraian: 'Jumlah kiriman dari waktu ke waktu. ' + seri.map(g => g.nama + ' ' + g.waktu.length + ' dari ' + acuan).join(', ') + '. Gunakan panah kiri dan kanan untuk membaca.' }),
      h('details', { class: 'lihat-angka jangan-cetak hanya-biasa' }, h('summary', null, 'Lihat angkanya'), h('div', { class: 'bungkus-tabel' }, h('table', null, h('thead', null, h('tr', null, h('th', null, 'Sampai akhir hari'), seri.map(g => h('th', null, g.nama)))), h('tbody', null, hari.map(t => h('tr', null, h('td', null, S.hariPendek(t + HARI / 2)), seri.map(g => h('td', null, g.waktu.filter(w => w < t + HARI).length)))))))));
  }

  function corong(r) {
    return h('section', { class: 'panel s4' }, h('h2', null, 'Dari daftar sampai tuntas'), G.corong([{ nama: 'Terdaftar', n: r.n }, { nama: 'Mulai mengirim', n: r.mulai }, { nama: 'Mengirim semua', n: r.lengkap }, { nama: 'Semua diterima', n: r.tuntas }]));
  }

  function peta(r) {
    return h('section', { class: 'panel s5' }, h('header', null, h('h2', null, 'Peta kecamatan'), G.legendaJenjang()), G.peta(r.kec), h('p', { class: 'redup kecil hanya-biasa' }, 'Persentase tagihan terkumpul. Letak petak disederhanakan: utara di atas, barat di kiri.'));
  }

  function perTagihan(r) {
    return h('section', { class: 'panel' }, h('header', null, h('h2', null, 'Status per tagihan'), legenda()), h('div', { class: 'batang-status' }, r.perTagihan.map(({ t, j, kumpul }) => h('div', null,
      h('div', { class: 'nama' }, h('b', null, t.nama), h('span', null, kumpul + ' dari ' + r.n + ' terkumpul (' + S.persen(kumpul, r.n) + '%)')),
      h('div', { class: 'segmen', role: 'group', 'aria-label': 'Status ' + t.nama }, S.URUT_STATUS.filter(s => j[s]).map(s =>
        D.tip(h('button', { type: 'button', class: 'w-' + s + (j[s] / r.n < .06 ? ' sempit' : ''), style: 'flex:' + j[s] + ' 1 0', onclick: () => { location.href = S.akar('dasbor/peserta/') + '#' + t.id + '-' + s; } }, j[s] / r.n < .06 ? '' : j[s]), t.nama + ', ' + S.STATUS[s].toLowerCase(), j[s] + ' peserta (' + S.persen(j[s], r.n) + '%)')))))));
  }

  function jamSibuk(r) {
    const kini = awalHari(Date.now()), hari = [], ada = r.kiriman.map(k => awalHari(k.waktu));
    const mulai = Math.max(Math.min(kini, ...ada.length ? [ada.reduce((a, b) => Math.min(a, b))] : [kini]), kini - 6 * HARI);
    for (let t = mulai; t <= kini; t += HARI) { const jam = new Array(24).fill(0); r.kiriman.forEach(k => { if (awalHari(k.waktu) === t) jam[Math.floor((k.waktu - t) / 3600000)]++; }); hari.push({ nama: S.hariPendek(t + HARI / 2), jam }); }
    return h('section', { class: 'panel s7 hanya-biasa' }, h('h2', null, 'Jam kiriman masuk'), G.jamSibuk(hari));
  }

  function mapel(r) {
    const j = {};
    [...D.akhir.values()].filter(k => r.kiriman.includes(k) && k.mapel).forEach(k => { const n = k.mapel.trim(), kunci = n.toLowerCase(); (j[kunci] = j[kunci] || { nama: n, n: 0 }).n++; });
    const urut = Object.values(j).sort((a, b) => b.n - a.n || a.nama.localeCompare(b.nama)), atas = urut.slice(0, 7), sisa = urut.slice(7).reduce((a, x) => a + x.n, 0);
    if (sisa) atas.push({ nama: 'Lainnya', n: sisa });
    return h('section', { class: 'panel s5 hanya-biasa' }, h('h2', null, 'Mata pelajaran yang digarap'), atas.length ? G.peringkat(atas, 'kiriman') : h('p', { class: 'redup' }, 'Muncul setelah peserta mengisi mata pelajaran saat mengirim.'));
  }

  function rak(r) {
    const isi = r.kec.filter(k => k.orang);
    return h('section', { class: 'panel' }, h('header', null, h('h2', null, 'Rak map peserta'), h('span', { class: 'redup kecil' }, 'Map menguning bila semua tagihan sudah masuk. Isi map, dari kiri: ' + D.tagihan.map(t => t.nama).join(', ') + '.')),
      h('div', { class: 'rak' }, isi.map(k => h('div', { class: 'papan' }, h('b', null, k.nama),
        h('div', { class: 'map-map' }, D.peserta.filter(p => p.kecamatan === k.nama).sort((a, b) => a.nama.localeCompare(b.nama)).map(p => D.tip(
          h('button', { type: 'button', class: 'map-kecil' + (D.lengkap(p) ? ' lengkap' : ''), onclick: () => D.rincianPeserta(p) }, D.tagihan.map(t => h('i', { class: 'w-' + D.status(p, t) }))),
          p.nama + ', ' + p.sekolah, D.tagihan.map(t => t.nama + ' ' + S.STATUS[D.status(p, t)].toLowerCase()).join(', ')))),
        h('span', null, k.lengkap + '/' + k.orang)))), legenda());
  }

  function perluDiingatkan() {
    const orang = D.peserta.filter(p => D.kurang(p).length).sort((a, b) => a.kecamatan.localeCompare(b.kecamatan) || a.nama.localeCompare(b.nama));
    const salin = () => S.salin('*Pengingat tagihan Bimtek PID*\nBapak/Ibu berikut masih ditunggu:\n\n' + orang.map((p, i) => (i + 1) + '. ' + p.nama + ', ' + p.sekolah + ': ' + D.kurang(p).map(t => t.nama + (D.status(p, t) === 'revisi' ? ' (perbaikan)' : '')).join(', ')).join('\n') + '\n\nKirim lewat ' + S.SITUS, 'Daftar disalin. Tempel di grup WhatsApp.');
    return h('section', { class: 'panel hanya-biasa' }, h('header', null, h('h2', null, orang.length ? orang.length + ' peserta masih ditunggu' : 'Semua peserta sudah beres'), orang.length > 0 && D.admin() && h('button', { class: 'tombol kecil jangan-cetak', type: 'button', onclick: salin }, 'Salin untuk grup WhatsApp')),
      orang.length > 0 && h('div', { class: 'bungkus-tabel' }, h('table', null, h('thead', null, h('tr', null, h('th', null, 'Peserta'), h('th', null, 'Yang ditunggu'), D.admin() && h('th', null, 'Ingatkan'))),
        h('tbody', null, orang.slice(0, 12).map(p => h('tr', null, h('td', null, h('button', { class: 'nama-tombol', type: 'button', onclick: () => D.rincianPeserta(p) }, p.nama), h('div', { class: 'sekolah' }, p.sekolah + ', ' + p.kecamatan)),
          h('td', null, D.kurang(p).map(t => t.nama + (D.status(p, t) === 'revisi' ? ' (perbaikan)' : '')).join(', ')),
          D.admin() && h('td', null, p.wa ? h('a', { href: D.pesanWa(p), target: '_blank', rel: 'noopener' }, 'WhatsApp') : h('span', { class: 'redup' }, 'Nomor belum ada'))))))),
      orang.length > 12 && h('a', { href: S.akar('dasbor/peserta/') + '#kurang' }, 'Lihat ' + (orang.length - 12) + ' peserta lainnya'));
  }

  function layar() {
    const nyala = document.body.classList.toggle('layar');
    if (nyala && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
    if (!nyala && document.fullscreenElement) document.exitFullscreen();
    tampil();
  }
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('layar')) { document.body.classList.remove('layar'); tampil(); } });

  let sudah = false;
  function tampil() {
    const nyala = document.body.classList.contains('layar');
    const kepala = D.kepala('Ringkasan', h('button', { class: 'tombol kecil', type: 'button', onclick: D.segarkan }, 'Muat ulang'), h('button', { class: 'tombol garis kecil', type: 'button', onclick: layar }, nyala ? 'Tutup layar penuh' : 'Layar penuh'), h('button', { class: 'tombol garis kecil hanya-biasa', type: 'button', onclick: () => window.print() }, 'Cetak laporan'));
    if (!D.peserta.length) {
      return S.ganti(D.main, kepala, h('section', { class: 'panel kosong' }, h('h2', null, 'Belum ada peserta'), D.admin()
        ? [h('p', null, 'Bagikan kode kegiatan di ruang Bimtek supaya peserta mendaftar sendiri, atau masukkan daftar peserta sekaligus.'), h('div', { class: 'deret' }, h('b', { class: 'kode-kegiatan' }, D.data.pengaturan.kode_kegiatan), h('a', { class: 'tombol', href: S.akar('dasbor/peserta/') }, 'Masukkan peserta'))]
        : h('p', null, 'Grafik muncul setelah peserta pertama mendaftar.')));
    }
    const r = hitung();
    // Garis digambar perlahan hanya saat halaman pertama dibuka, bukan tiap penyegaran.
    S.ganti(D.main, kepala, h('div', { class: 'petak' + (sudah ? '' : ' pembuka') }, utama(r), perjalanan(r), corong(r), peta(r), h('div', { class: 's7 tumpuk' }, perTagihan(r), kecamatanRendah(r)), jamSibuk(r), mapel(r), rak(r), perluDiingatkan()));
    sudah = true;
  }

  function kecamatanRendah(r) {
    const isi = r.kec.filter(k => k.penuh).sort((a, b) => a.persen - b.persen || b.orang - a.orang).slice(0, 6);
    return h('section', { class: 'panel hanya-biasa' }, h('h2', null, 'Kecamatan dengan capaian terendah'), G.peringkat(isi.map(k => ({ nama: k.nama, n: k.persen, maks: 100, teks: k.persen + '%', ket: k.ada + ' dari ' + k.penuh + ' tagihan, ' + k.orang + ' peserta' }))));
  }

  D.mulai(tampil);
  // Penyegaran diam-diam tiap menit, kecuali saat halaman tersembunyi atau ada yang sedang dibaca.
  setInterval(() => { if (!document.hidden && D.data && !document.querySelector('dialog[open], details[open]')) D.muat().then(tampil).catch(() => {}); }, 60000);
})();
