/* Tinjau: antrean di kiri, kiriman dan keputusan di kanan. */
(function () {
  'use strict';
  const S = window.Setor, h = S.h, D = S.dasbor;
  let saring = 'menunggu', tagihan = '', pilih = decodeURIComponent(location.hash.slice(1)), awal = true, urlLama = null;

  const semua = () => [...D.akhir.values()].filter(k => D.perKode.has(k.kode) && D.data.tagihan.some(t => t.id === k.tagihan));
  const nama = k => (D.data.tagihan.find(t => t.id === k.tagihan) || {}).nama || k.tagihan;
  function daftar() {
    return semua().filter(k => (!saring || k.status === saring) && (!tagihan || k.tagihan === tagihan)).sort((a, b) => saring === 'menunggu' ? a.waktu - b.waktu : b.waktu - a.waktu);
  }

  function buangUrl() { if (urlLama) URL.revokeObjectURL(urlLama); urlLama = null; }

  async function bukaBerkas(k, wadah) {
    S.ganti(wadah, S.memuat('Mengambil berkas dari Drive…'));
    try {
      const b = S.jadikanBlob(await D.api('berkas', { id: k.id }, 120000));
      if (pilih !== k.id) return URL.revokeObjectURL(b.url);
      buangUrl();
      urlLama = b.url;
      const unduh = h('a', { class: 'tombol garis kecil', href: b.url, download: k.berkas }, 'Unduh ' + k.berkas);
      const lihat = b.akhiran === 'pdf' ? h('iframe', { class: 'pratinjau', src: b.url, title: 'Isi ' + k.berkas }) : b.akhiran === 'mp4' ? h('video', { class: 'pratinjau', src: b.url, controls: true }) : /^(png|jpg)$/.test(b.akhiran) ? h('img', { src: b.url, alt: k.berkas, style: 'max-width:100%' }) : null;
      S.ganti(wadah, lihat, h('div', { class: 'deret' }, unduh, !lihat && h('span', { class: 'redup kecil' }, 'Jenis berkas ini dibuka di perangkat Anda.')));
      if (!lihat) unduh.click();
    } catch (x) { if (x.galat !== 'sesi') S.ganti(wadah, S.pesanGalat(x, () => bukaBerkas(k, wadah))); }
  }

  function rincian(k) {
    const p = D.perKode.get(k.kode), lama = D.data.kiriman.filter(x => x.kode === k.kode && x.tagihan === k.tagihan && x.id !== k.id).sort((a, b) => b.versi - a.versi);
    const catatan = h('textarea', { maxlength: 1000, value: k.catatan, placeholder: 'Contoh: langkah pembelajaran sudah jelas. Tambahkan asesmen awal.' }), galat = h('p', { class: 'galat', role: 'alert' });
    const wadah = h('div');
    if (k.adaBerkas) S.ganti(wadah, h('button', { class: 'tombol garis', type: 'button', onclick: () => bukaBerkas(k, wadah) }, 'Buka ' + k.berkas + ' (' + S.ukuran(k.ukuran) + ')'));
    const putus = (status, label, kelas) => {
      const b = h('button', { class: 'tombol ' + kelas, type: 'button' }, label);
      b.addEventListener('click', async () => {
        galat.textContent = '';
        if (status === 'revisi' && !catatan.value.trim()) { galat.textContent = 'Tulis catatan supaya peserta tahu apa yang diperbaiki.'; catatan.focus(); return; }
        const urut = daftar(), i = urut.findIndex(x => x.id === k.id), berikut = urut[i + 1] || urut[i - 1];
        b.disabled = true;
        b.setAttribute('aria-busy', 'true');
        try {
          const r = await D.api('tinjau', { id: k.id, status, catatan: catatan.value });
          const n = D.data.kiriman.findIndex(x => x.id === r.id);
          D.data.kiriman[n] = r;
          D.akhir.set(r.kode + '|' + r.tagihan, r);
          S.kabar(nama(k) + ' ' + p.nama + ': ' + S.STATUS[status].toLowerCase() + '.');
          if (saring === 'menunggu') pilih = berikut ? berikut.id : '';
          tampil();
        } catch (x) {
          if (x.galat === 'sesi') return;
          galat.textContent = x.message;
          b.disabled = false;
          b.removeAttribute('aria-busy');
          if (x.galat === 'usang') D.muat().catch(() => {});
        }
      });
      return b;
    };
    return h('section', { class: 'panel' },
      h('header', null, h('h2', null, nama(k) + ': ' + k.judul), S.lencana(k.status)),
      h('dl', { class: 'rincian' }, h('dt', null, 'Peserta'), h('dd', null, h('b', null, p.nama)), h('dt', null, 'Sekolah'), h('dd', null, p.sekolah + ', ' + p.kecamatan),
        (k.mapel || k.kelas) && [h('dt', null, 'Untuk'), h('dd', null, [k.mapel, k.kelas && 'kelas ' + k.kelas].filter(Boolean).join(', '))],
        h('dt', null, 'Dikirim'), h('dd', null, S.waktu(k.waktu) + (k.versi > 1 ? ', kiriman ke-' + k.versi : '') + (k.terlambat ? ', terlambat' : '')),
        k.peninjau && [h('dt', null, 'Ditinjau'), h('dd', null, S.waktu(k.waktuTinjau) + ' oleh ' + k.peninjau)]),
      k.tautan && h('div', null, h('a', { class: 'tombol garis', href: k.tautan, target: '_blank', rel: 'noopener noreferrer' }, 'Buka tautan di tab baru'), h('p', { class: 'kecil redup', style: 'margin-top:8px;overflow-wrap:anywhere' }, k.tautan)),
      wadah,
      lama.length > 0 && h('details', null, h('summary', null, 'Kiriman sebelumnya (' + lama.length + ')'), h('ul', null, lama.map(x => h('li', { style: 'padding:8px 0' }, 'Ke-' + x.versi + ', ' + S.waktu(x.waktu) + ': ' + x.judul, x.catatan && h('div', { class: 'redup kecil' }, 'Catatan: ' + x.catatan))))),
      !D.admin() && k.catatan && h('div', { class: 'pesan' }, h('b', null, 'Catatan peninjau'), h('p', { style: 'white-space:pre-line' }, k.catatan)),
      D.admin() && [S.ruas('Catatan untuk peserta', catatan, 'Wajib diisi bila meminta perbaikan. Peserta membacanya di map.'), galat,
      h('div', { class: 'deret' }, k.status !== 'diterima' && putus('diterima', 'Terima', 'hijau'), putus('revisi', k.status === 'revisi' ? 'Simpan catatan' : 'Minta perbaikan', 'merah'), k.status !== 'menunggu' && putus('menunggu', 'Kembalikan ke antrean', 'garis'))]);
  }

  function tampil() {
    buangUrl();
    if (awal && !pilih && !D.admin()) saring = '';
    if (awal && pilih) { const k = semua().find(x => x.id === pilih); if (k) saring = k.status; }
    awal = false;
    const isi = daftar();
    if (!isi.some(k => k.id === pilih)) pilih = isi[0] ? isi[0].id : '';
    const k = isi.find(x => x.id === pilih);
    const hitung = s => semua().filter(x => x.status === s).length;
    const pilihStatus = S.pilihan([['menunggu', 'Menunggu tinjauan (' + hitung('menunggu') + ')'], ['revisi', 'Perlu perbaikan (' + hitung('revisi') + ')'], ['diterima', 'Diterima (' + hitung('diterima') + ')'], ['', 'Semua kiriman (' + semua().length + ')']], saring, null, { 'aria-label': 'Status', onchange: e => { saring = e.target.value; pilih = ''; tampil(); } });
    const pilihTagihan = S.pilihan(D.data.tagihan.map(t => [t.id, t.nama]), tagihan, 'Semua tagihan', { 'aria-label': 'Tagihan', onchange: e => { tagihan = e.target.value; pilih = ''; tampil(); } });
    const gulir = (document.querySelector('.antrean') || {}).scrollTop || 0;
    const antrean = h('div', { class: 'antrean' }, isi.map(x => { const p = D.perKode.get(x.kode); return h('button', { type: 'button', 'aria-current': x.id === pilih && 'true', onclick: () => { pilih = x.id; tampil(); if (innerWidth <= 860) document.querySelector('.tinjau > .panel').scrollIntoView(); } }, h('span', { class: 'baris' }, h('b', null, p.nama), h('span', null, nama(x))), h('span', { class: 'redup kecil' }, p.sekolah), h('span', { class: 'baris kecil' }, h('span', { class: 'redup' }, S.waktu(x.waktu)), saring !== x.status && S.lencana(x.status), x.terlambat && h('span', null, 'Terlambat'))); }));
    S.ganti(D.main, D.kepala(D.admin() ? 'Tinjau kiriman' : 'Kiriman peserta', h('button', { class: 'tombol kecil', type: 'button', onclick: D.segarkan }, 'Muat ulang')),
      h('div', { class: 'alat-tabel', style: 'margin-bottom:18px' }, pilihStatus, pilihTagihan),
      isi.length ? h('div', { class: 'tinjau' }, antrean, rincian(k)) : h('section', { class: 'panel kosong' }, h('h2', null, saring === 'menunggu' ? 'Antrean kosong' : 'Tidak ada kiriman di sini'), h('p', null, saring === 'menunggu' ? 'Semua kiriman sudah ditinjau. Kiriman baru muncul setelah Muat ulang.' : 'Pilih status atau tagihan lain.')));
    antrean.scrollTop = gulir;
  }

  D.mulai(tampil);
})();
