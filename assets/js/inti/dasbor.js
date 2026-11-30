/* Inti dashboard: login, pengambilan data, dan hitungan yang dipakai semua halaman panitia. */
(function () {
  'use strict';
  const S = window.Setor, h = S.h, main = document.querySelector('main');
  const D = S.dasbor = { data: null };
  const sesi = {
    ambil: k => sessionStorage.getItem((S.contoh ? 'setor.contoh.' : 'setor.') + k),
    taruh: (k, v) => { try { sessionStorage.setItem((S.contoh ? 'setor.contoh.' : 'setor.') + k, v); } catch (x) {} },
    buang: k => sessionStorage.removeItem((S.contoh ? 'setor.contoh.' : 'setor.') + k)
  };
  let tampil;

  D.api = async function (aksi, isi, waktu) {
    try { return await S.api(aksi, { ...isi, token: sesi.ambil('token') }, waktu); } catch (x) {
      if (x.galat === 'sesi') { lupa(); gerbang(x.message); }
      if (x.galat === 'akses') S.kabar(x.message);
      throw x;
    }
  };

  function lupa() { sesi.buang('token'); sesi.buang('dasbor'); D.data = null; document.querySelectorAll('dialog').forEach(d => d.close()); document.body.classList.remove('layar', 'pimpinan'); }

  function gerbang(pesan) {
    const pengguna = h('input', { required: true, autocomplete: 'username', autocapitalize: 'none', value: S.contoh ? 'panitia' : '' }), sandi = h('input', { type: 'password', required: true, autocomplete: 'current-password' });
    const galat = h('p', { class: 'galat', role: 'alert' }, pesan || ''), tombol = h('button', { class: 'tombol', 'data-proses': 'Memeriksa…' }, 'Masuk dashboard');
    const form = h('form', { class: 'isian' }, S.ruas('Nama pengguna', pengguna), S.ruas('Sandi', sandi), galat, tombol);
    S.kirimForm(form, tombol, galat, async () => {
      const d = await S.api('login', { pengguna: pengguna.value, sandi: sandi.value });
      sesi.taruh('token', d.token);
      await mulai();
    });
    const contoh = S.contoh && h('p', { class: 'kecil' }, 'Mode contoh: ', h('button', { class: 'teks-tombol', type: 'button', onclick: () => isiContoh('panitia', 'sandi') }, 'isi sandi contoh'), ' atau ', h('button', { class: 'teks-tombol', type: 'button', onclick: () => isiContoh('kabidsd', 'sandiKabid') }, 'lihat sebagai Kabid SD'));
    async function isiContoh(nama, kunci) { await S.api('info'); pengguna.value = nama; sandi.value = sessionStorage.getItem('setor.contoh.' + kunci) || ''; tombol.focus(); }
    S.ganti(main, h('div', { class: 'gerbang panel' }, h('h1', { style: 'font-size:1.875rem' }, 'Dashboard'),
      S.tersambung ? [form, contoh].filter(Boolean) : [h('p', null, 'Portal belum tersambung ke Spreadsheet.'), h('button', { class: 'tombol', type: 'button', onclick: S.mulaiContoh }, 'Coba mode contoh')]));
  }

  D.keluar = async function () { try { await D.api('keluar'); } catch (x) {} lupa(); gerbang('Anda sudah keluar.'); };

  D.muat = async function () {
    const d = await D.api('data');
    D.data = d;
    sesi.taruh('dasbor', JSON.stringify(d));
    olah();
    return d;
  };

  /* Hitungan: peserta aktif, tagihan aktif, kiriman terakhir per peserta per tagihan. */
  function olah() {
    const d = D.data;
    D.tagihan = d.tagihan.filter(t => t.aktif);
    D.peserta = d.peserta.filter(p => p.aktif);
    D.akhir = new Map();
    d.kiriman.forEach(k => { const i = k.kode + '|' + k.tagihan, a = D.akhir.get(i); if (!a || k.versi >= a.versi) D.akhir.set(i, k); });
    D.perKode = new Map(d.peserta.map(p => [p.kode, p]));
    // Tampilan pimpinan. Pembatasan sebenarnya ada di server, yang menolak aksi dan tidak mengirim data rahasia.
    document.body.classList.toggle('pimpinan', !D.admin());
    const ubahMenu = (j, t) => { const a = document.querySelector('.navigasi a[href$="' + j + '"]'); if (a) a.textContent = t; };
    ubahMenu('dasbor/tinjau/', D.admin() ? 'Tinjau' : 'Kiriman');
    ubahMenu('dasbor/pengaturan/', D.admin() ? 'Pengaturan' : 'Akun');
  }
  D.admin = () => !!D.data && D.data.hak === 'admin';
  D.kiriman = (p, t) => D.akhir.get(p.kode + '|' + t.id);
  D.status = (p, t) => (D.kiriman(p, t) || { status: 'belum' }).status;
  D.lengkap = p => D.tagihan.length > 0 && D.tagihan.every(t => D.status(p, t) !== 'belum');
  D.kurang = p => D.tagihan.filter(t => ['belum', 'revisi'].includes(D.status(p, t)));
  D.antrean = () => [...D.akhir.values()].filter(k => k.status === 'menunggu' && D.perKode.has(k.kode) && D.tagihan.some(t => t.id === k.tagihan)).sort((a, b) => a.waktu - b.waktu);

  D.pesanWa = function (p) {
    const belum = D.tagihan.filter(t => D.status(p, t) === 'belum').map(t => t.nama), revisi = D.tagihan.filter(t => D.status(p, t) === 'revisi').map(t => t.nama);
    const isi = [belum.length && 'belum mengirim ' + belum.join(' dan '), revisi.length && 'perlu memperbaiki ' + revisi.join(' dan ')].filter(Boolean).join(', dan ');
    const t = D.kurang(p).map(x => x.tenggat).filter(Boolean).sort((a, b) => a - b)[0];
    return 'https://wa.me/' + p.wa + '?text=' + encodeURIComponent('Assalamualaikum Bapak/Ibu ' + p.nama + '. Menurut catatan panitia Bimtek PID, Bapak/Ibu ' + isi + '.' + (t ? ' Tenggatnya ' + S.tenggat(t) + '.' : '') + ' Silakan kirim lewat ' + S.SITUS + ' dengan kode peserta Bapak/Ibu. Terima kasih.');
  };

  D.unduhCsv = function (nama, baris) {
    const sel = v => { let t = String(v === undefined || v === null ? '' : v); if (/^[=+\-@\t]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
    S.unduh(nama, URL.createObjectURL(new Blob(['﻿' + baris.map(b => b.map(sel).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' })));
  };

  D.kepala = (judul, ...alat) => h('div', { class: 'judul-halaman' },
    h('div', null, h('h1', null, judul), h('p', { class: 'redup kecil', style: 'margin-top:6px' }, 'Data pukul ' + S.jam(D.data.waktu) + ' WIB. Masuk sebagai ' + D.data.nama + (D.admin() ? '.' : ', hanya melihat.'))),
    h('div', { class: 'deret jangan-cetak' }, ...alat, h('button', { class: 'tombol garis kecil hanya-biasa', type: 'button', onclick: D.keluar }, 'Keluar')));

  /* Rincian satu peserta, dibuka dari rak atau tabel. */
  D.rincianPeserta = function (p) {
    const kirim = D.tagihan.map(t => {
      const k = D.kiriman(p, t);
      return h('div', { class: 'kartu-tagihan' }, h('div', null, h('b', null, t.nama), k && h('div', { class: 'kecil' }, k.judul), k && h('div', { class: 'redup kecil' }, S.waktu(k.waktu) + (k.terlambat ? ', terlambat' : ''))),
        h('div', { class: 'deret' }, S.lencana(k ? k.status : 'belum'), k && h('a', { class: 'tombol garis kecil', href: S.akar('dasbor/tinjau/') + '#' + k.id }, k.status === 'menunggu' && D.admin() ? 'Tinjau' : 'Lihat')));
    });
    S.dialog(p.nama, h('dl', { class: 'rincian' }, h('dt', null, 'Sekolah'), h('dd', null, p.sekolah), h('dt', null, 'Kecamatan'), h('dd', null, p.kecamatan), h('dt', null, 'Tugas'), h('dd', null, p.peran), D.admin() && [h('dt', null, 'Kode peserta'), h('dd', null, h('b', { style: 'letter-spacing:.08em' }, p.kode))]),
      h('div', null, kirim),
      D.admin() && h('div', { class: 'deret' }, h('button', { class: 'tombol garis kecil', type: 'button', onclick: () => S.salin(p.kode, 'Kode disalin.') }, 'Salin kode'), p.wa && D.kurang(p).length > 0 && h('a', { class: 'tombol kecil', href: D.pesanWa(p), target: '_blank', rel: 'noopener' }, 'Ingatkan lewat WhatsApp')));
  };

  /* Keterangan melayang untuk grafik, muncul saat disorot, difokus, atau disentuh. */
  const tip = h('div', { class: 'tip', hidden: true });
  document.body.append(tip);
  D.tutupTip = () => { tip.hidden = true; };
  D.tipDi = function (x, y, judul, isi, bawah) {
    S.ganti(tip, h('b', null, judul), isi);
    tip.hidden = false;
    const t = tip.getBoundingClientRect();
    tip.style.left = Math.max(8, Math.min(innerWidth - t.width - 8, x - t.width / 2)) + 'px';
    tip.style.top = (y - t.height - 8 > 0 ? y - t.height - 8 : (bawah === undefined ? y : bawah) + 8) + 'px';
  };
  D.tip = function (e, judul, isi) {
    const buka = () => { const r = e.getBoundingClientRect(); D.tipDi(r.left + r.width / 2, r.top, judul, isi, r.bottom); };
    const tutup = D.tutupTip;
    e.addEventListener('pointerenter', buka);
    e.addEventListener('pointerleave', tutup);
    e.addEventListener('focus', buka);
    e.addEventListener('blur', tutup);
    e.setAttribute('aria-label', judul + ': ' + isi);
    return e;
  };
  addEventListener('scroll', () => { tip.hidden = true; }, { passive: true });

  async function mulai() {
    if (!S.tersambung || !sesi.ambil('token')) return gerbang();
    const simpan = sesi.ambil('dasbor');
    if (simpan) { try { D.data = JSON.parse(simpan); olah(); tampil(); } catch (x) { D.data = null; } }
    if (!D.data) S.ganti(main, S.memuat());
    try { await D.muat(); tip.hidden = true; tampil(); } catch (x) {
      if (x.galat === 'sesi') return;
      if (D.data) S.kabar(x.message); else S.ganti(main, h('div', { class: 'halaman' }, S.pesanGalat(x, mulai)));
    }
  }
  D.main = main;
  D.mulai = f => { tampil = f; return mulai(); };
  D.segarkan = async function () { try { await D.muat(); tip.hidden = true; tampil(); S.kabar('Data diperbarui.'); } catch (x) { if (x.galat !== 'sesi') S.kabar(x.message); } };
})();
