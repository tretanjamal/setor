/* Grafik SVG dashboard. Tiap grafik menyesuaikan lebar wadahnya dan bisa dibaca dengan tetikus, sentuhan, atau papan ketik. */
(function () {
  'use strict';
  const S = window.Setor, h = S.h, D = S.dasbor, NS = 'http://www.w3.org/2000/svg';
  const G = S.grafik = {};

  // Warna identitas tagihan (urutannya tetap) dan jenjang warna untuk besaran. Keduanya lolos uji buta warna.
  G.WARNA = ['#2440c4', '#b03a9b', '#7a6a00'];
  G.JENJANG = ['#98abf9', '#788ff2', '#586fe3', '#3950cf', '#1a2e98'];
  G.jenjang = p => p >= 100 ? 4 : Math.min(4, Math.floor(p / 20));

  const s = (tag, sifat, ...anak) => {
    const e = document.createElementNS(NS, tag);
    for (const k in sifat) if (sifat[k] !== undefined && sifat[k] !== null && sifat[k] !== false) e.setAttribute(k, sifat[k]);
    anak.flat(Infinity).forEach(a => { if (a !== null && a !== undefined && a !== false) e.append(a); });
    return e;
  };
  const teks = (x, y, isi, sifat) => s('text', { x, y, ...sifat }, document.createTextNode(isi));

  /* Wadah yang menggambar ulang saat lebarnya berubah. */
  function lentur(kelas, gambar) {
    const w = h('div', { class: kelas });
    let lebar = 0;
    new ResizeObserver(() => {
      const l = Math.round(w.clientWidth);
      if (l < 40 || l === lebar) return;
      lebar = l;
      S.ganti(w, gambar(l));
    }).observe(w);
    return w;
  }

  function langkahRapi(maks, n) { return [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].find(x => maks / x <= n) || 2000; }

  /* Perjalanan pengumpulan: garis tangga kumulatif per tagihan menuju jumlah peserta. */
  G.perjalanan = function (o) {
    return lentur('grafik-garis', w => {
      const sempit = w < 560, t = sempit ? 250 : 320, kiri = 38, kanan = sempit ? 14 : 92, atas = 30, bawah = 34, lw = w - kiri - kanan, lt = t - atas - bawah;
      const langkah = langkahRapi(o.maks, 5), puncak = Math.max(Math.ceil(o.maks / langkah) * langkah, 1);
      const X = ms => kiri + (ms - o.awal) / (o.akhir - o.awal) * lw, Y = v => atas + lt - v / puncak * lt;
      const sumbu = [], hari = 86400000, banyak = Math.max(1, Math.round((o.akhir - o.awal) / hari)), lompat = Math.ceil(banyak / Math.max(2, Math.floor(lw / 92)));
      for (let v = 0; v <= puncak; v += langkah) sumbu.push(s('line', { x1: kiri, x2: kiri + lw, y1: Y(v), y2: Y(v), class: 'g-bantu' }), teks(kiri - 8, Y(v) + 4, v, { 'text-anchor': 'end', class: 'g-teks' }));
      for (let i = 0; i < banyak; i += lompat) { const ms = o.awal + i * hari, pusat = Math.min(X(ms + hari * Math.min(1, (o.akhir - ms) / hari) / 2), kiri + lw - 20); sumbu.push(teks(pusat, t - 10, S.hariPendek(ms + hari / 2), { 'text-anchor': 'middle', class: 'g-teks' }), i && s('line', { x1: X(ms), x2: X(ms), y1: atas + lt, y2: atas + lt + 6, class: 'g-sumbu' })); }
      const tenggat = o.tenggat && o.tenggat > o.awal && o.tenggat <= o.akhir && [s('line', { x1: X(o.tenggat), x2: X(o.tenggat), y1: atas - 6, y2: atas + lt, class: 'g-tenggat' }), teks(X(o.tenggat) - 6, atas - 12, 'Tenggat', { 'text-anchor': 'end', class: 'g-tebal' })];
      const target = [s('line', { x1: kiri, x2: kiri + lw, y1: Y(o.acuan), y2: Y(o.acuan), class: 'g-target' }), teks(kiri + 4, Y(o.acuan) - 8, o.acuan + ' peserta', { class: 'g-tebal' })];
      const ujung = [];
      const garis = o.seri.map((g, i) => {
        let d = 'M' + X(o.awal) + ' ' + Y(0), v = 0;
        g.waktu.forEach(ms => { const x = X(Math.max(o.awal, Math.min(ms, o.kini))); d += 'H' + x + 'V' + Y(++v); });
        d += 'H' + X(o.kini);
        ujung.push({ i, g, v, y: Y(v) });
        return [o.seri.length === 1 && s('path', { d: d + 'V' + Y(0) + 'Z', fill: g.warna, 'fill-opacity': .1 }), s('path', { d, class: 'g-garis', stroke: g.warna, pathLength: 1 }), s('circle', { cx: X(o.kini), cy: Y(v), r: 5, fill: g.warna, class: 'g-ujung' })];
      });
      // Label di ujung garis. Bila saling bertumpuk, legenda di atas grafik yang memuat angkanya.
      const urut = ujung.slice().sort((a, b) => a.y - b.y), lega = urut.every((u, i) => !i || u.y - urut[i - 1].y >= 20) && X(o.kini) + 12 < w - 70;
      const label = !sempit && lega && urut.map(u => teks(X(o.kini) + 11, u.y + 5, u.g.nama + ' ' + u.v, { class: 'g-tebal' }));

      const silang = s('line', { y1: atas, y2: atas + lt, class: 'g-silang', visibility: 'hidden' });
      const svg = s('svg', { viewBox: '0 0 ' + w + ' ' + t, width: w, height: t, role: 'img', tabindex: 0, 'aria-label': o.uraian }, sumbu, target, tenggat || null, garis, label || null, silang, s('rect', { x: kiri, y: atas, width: lw, height: lt, fill: 'transparent' }));
      let letak = 1;
      const tunjuk = bagian => {
        letak = Math.max(0, Math.min(1, bagian));
        const ms = Math.min(o.kini, o.awal + letak * (o.akhir - o.awal)), x = X(ms), r = svg.getBoundingClientRect();
        silang.setAttribute('x1', x); silang.setAttribute('x2', x); silang.setAttribute('visibility', 'visible');
        D.tipDi(r.left + x * r.width / w, r.top + atas * r.height / t, S.waktu(ms), o.seri.map(g => h('div', { class: 'baris-tip' }, h('i', { style: 'background:' + g.warna }), h('b', null, g.waktu.filter(a => a <= ms).length), ' ' + g.nama)));
      };
      const lepas = () => { silang.setAttribute('visibility', 'hidden'); D.tutupTip(); };
      svg.addEventListener('pointermove', e => { const r = svg.getBoundingClientRect(); tunjuk(((e.clientX - r.left) * w / r.width - kiri) / lw); });
      svg.addEventListener('pointerleave', lepas);
      svg.addEventListener('focus', () => { if (svg.matches(':focus-visible')) tunjuk(letak); });
      svg.addEventListener('blur', lepas);
      svg.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); tunjuk(Math.min(letak, (o.kini - o.awal) / (o.akhir - o.awal)) + (e.key === 'ArrowLeft' ? -.02 : .02)); } });
      return svg;
    });
  };

  /* Letak petak 14 kecamatan Sampang, disederhanakan: utara di atas, barat di kiri. */
  const PETAK = { Banyuates: [0, 0], Ketapang: [1, 0], Sokobanah: [2, 0], Tambelangan: [0, 1], Robatal: [1, 1], 'Karang Penang': [2, 1], Jrengik: [0, 2], Kedungdung: [1, 2], Omben: [2, 2], Torjun: [0, 3], Sampang: [1, 3], Camplong: [2, 3], Sreseh: [0, 4], Pangarengan: [1, 4] };
  G.peta = function (daftar) {
    return h('div', { class: 'peta-petak' }, daftar.filter(x => PETAK[x.nama]).map(x => {
      const [k, b] = PETAK[x.nama], letak = 'grid-column:' + (k + 1) + ';grid-row:' + (b + 1);
      if (!x.penuh) return h('div', { class: 'petak-kec kosong-kec', style: letak }, h('span', null, x.nama), h('small', null, 'Belum ada peserta'));
      const j = G.jenjang(x.persen);
      return D.tip(h('a', { class: 'petak-kec j' + j, style: letak + ';background:' + G.JENJANG[j], href: S.akar('dasbor/peserta/') + '#kec:' + encodeURIComponent(x.nama) }, h('span', null, x.nama), h('b', null, x.persen + '%')), 'Kecamatan ' + x.nama, x.ada + ' dari ' + x.penuh + ' tagihan terkumpul, ' + x.lengkap + ' dari ' + x.orang + ' peserta lengkap');
    }));
  };
  G.legendaJenjang = () => h('div', { class: 'legenda-jenjang' }, h('span', null, '0%'), G.JENJANG.map(w => h('i', { style: 'background:' + w })), h('span', null, '100%'));

  /* Corong: berapa peserta yang sampai ke tiap tahap. Batang dipusatkan supaya penyusutannya terlihat. */
  G.corong = function (tahap) {
    const dasar = Math.max(1, tahap[0].n);
    return h('ol', { class: 'corong' }, tahap.map((t, i) => h('li', null,
      h('span', { class: 'ket' }, t.nama), D.tip(h('div', { class: 'ruang', tabindex: '0', role: 'img' }, h('i', { style: 'width:' + Math.max(t.n ? 2 : 0, t.n / dasar * 100) + '%;background:' + G.JENJANG[4 - i] })), t.nama, t.n + ' peserta, ' + S.persen(t.n, dasar) + '% dari yang terdaftar'),
      h('span', { class: 'angka-kanan' }, h('b', null, t.n), ' ', h('small', null, S.persen(t.n, dasar) + '%')))));
  };

  /* Jam sibuk: baris hari, kolom jam, makin gelap makin banyak kiriman. */
  G.jamSibuk = function (hari) {
    const maks = Math.max(1, ...hari.map(d => Math.max(...d.jam)));
    const isi = [h('span', { class: 'sudut' })].concat(Array.from({ length: 24 }, (_, j) => h('span', { class: 'jam' }, j % 3 === 0 ? String(j).padStart(2, '0') : '')), [h('span', { class: 'jumlah' }, 'Total')]);
    hari.forEach(d => {
      isi.push(h('span', { class: 'hari' }, d.nama));
      d.jam.forEach((n, j) => { const e = h('i', n ? { style: 'background:' + G.JENJANG[Math.min(4, Math.ceil(n / maks * 5) - 1)] } : {}); isi.push(D.tip(e, d.nama + ' pukul ' + String(j).padStart(2, '0') + '.00–' + String(j).padStart(2, '0') + '.59', n + ' kiriman')); });
      isi.push(h('span', { class: 'jumlah' }, h('b', null, d.jam.reduce((a, b) => a + b, 0))));
    });
    return h('div', { class: 'jam-sibuk', role: 'img', 'aria-label': 'Kiriman per jam. ' + hari.map(d => d.nama + ': ' + d.jam.reduce((a, b) => a + b, 0) + ' kiriman').join('. ') }, isi);
  };

  /* Batang mendatar berperingkat, satu warna. */
  G.peringkat = function (daftar, satuan) {
    const maks = Math.max(1, ...daftar.map(d => d.maks || d.n));
    return h('ul', { class: 'mendatar' }, daftar.map(d => h('li', null, h('span', null, d.nama), D.tip(h('div', { class: 'alur', tabindex: '0', role: 'img' }, h('i', { style: 'width:' + d.n / (d.maks || maks) * 100 + '%' })), d.nama, d.ket || d.n + ' ' + satuan), h('span', { class: 'nilai' }, d.teks || d.n))));
  };
})();
