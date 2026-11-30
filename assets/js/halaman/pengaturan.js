/* Pengaturan: kode kegiatan, buka tutup, tagihan, dan sandi. */
(function () {
  'use strict';
  const S = window.Setor, h = S.h, D = S.dasbor;

  function kegiatan() {
    const p = D.data.pengaturan;
    const teks = (k, sifat) => h('input', { maxlength: 300, value: p[k] || '', ...sifat }), cek = k => { const c = h('input', { type: 'checkbox' }); c.checked = /^(ya|buka|true|1|aktif)$/i.test(p[k]); return c; };
    const i = { nama_kegiatan: teks('nama_kegiatan', { required: true }), penyelenggara: teks('penyelenggara'), tanggal_mulai: teks('tanggal_mulai', { type: 'date', required: true }), tanggal_selesai: teks('tanggal_selesai', { type: 'date', required: true }), kode_kegiatan: teks('kode_kegiatan', { maxlength: 30 }), target_peserta: teks('target_peserta', { type: 'number', min: 0, max: 99999 }), narahubung_nama: teks('narahubung_nama'), narahubung_wa: teks('narahubung_wa', { type: 'tel' }), pengumuman: teks('pengumuman') };
    const c = { pendaftaran: cek('pendaftaran'), pengumpulan: cek('pengumpulan'), terima_terlambat: cek('terima_terlambat') };
    const galat = h('p', { class: 'galat', role: 'alert' }), tombol = h('button', { class: 'tombol', 'data-proses': 'Menyimpan…' }, 'Simpan pengaturan');
    const form = h('form', { class: 'isian' },
      h('div', null, h('label', { class: 'centang' }, c.pendaftaran, 'Pendaftaran dibuka'), h('label', { class: 'centang' }, c.pengumpulan, 'Pengumpulan dibuka'), h('label', { class: 'centang' }, c.terima_terlambat, 'Terima kiriman lewat tenggat, dengan tanda terlambat')),
      h('div', { class: 'dua' }, S.ruas('Kode kegiatan', i.kode_kegiatan, 'Diminta saat mendaftar. Kosongkan bila siapa saja boleh mendaftar.'), S.ruas('Jumlah peserta undangan', i.target_peserta, 'Pembanding kemajuan. Boleh kosong.')),
      S.ruas('Nama kegiatan', i.nama_kegiatan), S.ruas('Penyelenggara', i.penyelenggara),
      h('div', { class: 'dua' }, S.ruas('Hari pertama', i.tanggal_mulai), S.ruas('Hari terakhir', i.tanggal_selesai)),
      h('div', { class: 'dua' }, S.ruas('Nama narahubung', i.narahubung_nama, 'Tampil di beranda. Boleh kosong.'), S.ruas('WhatsApp narahubung', i.narahubung_wa, 'Tampil di beranda. Boleh kosong.')),
      S.ruas('Pengumuman', i.pengumuman, 'Tampil di beranda. Boleh kosong.'), galat, h('div', null, tombol));
    S.kirimForm(form, tombol, galat, async () => {
      const nilai = {};
      for (const k in i) nilai[k] = i[k].value;
      for (const k in c) nilai[k] = c[k].checked ? 'ya' : 'tidak';
      await D.api('simpanPengaturan', { nilai });
      await D.muat();
      tampil();
      S.kabar('Pengaturan disimpan.');
    });
    return h('section', { class: 'panel s7' }, h('h2', null, 'Kegiatan'), form);
  }

  function ubahTagihan(t) {
    const i = { nama: h('input', { required: true, maxlength: 40, value: t ? t.nama : '' }), kepanjangan: h('input', { maxlength: 100, value: t ? t.kepanjangan : '' }), petunjuk: h('textarea', { maxlength: 400, value: t ? t.petunjuk : '' }), cara: S.pilihan([['berkas', 'Unggah berkas'], ['tautan', 'Tautan'], ['keduanya', 'Berkas atau tautan']], t ? t.cara : 'keduanya'), maksMb: h('input', { type: 'number', min: 1, max: 20, value: t ? t.maksMb : 10 }) };
    const tenggat = h('input', { type: 'datetime-local', required: true, value: t && t.tenggat ? S.wib(t.tenggat).replace(' ', 'T') : '' }), aktif = h('input', { type: 'checkbox' });
    aktif.checked = !t || t.aktif;
    const format = D.data.format.map(f => { const c = h('input', { type: 'checkbox', value: f }); c.checked = t ? t.format.includes(f) : f === 'pdf'; return c; });
    const galat = h('p', { class: 'galat', role: 'alert' }), tombol = h('button', { class: 'tombol', 'data-proses': 'Menyimpan…' }, 'Simpan tagihan');
    const form = h('form', { class: 'isian' }, h('div', { class: 'dua' }, S.ruas('Nama singkat', i.nama), S.ruas('Kepanjangan', i.kepanjangan)), S.ruas('Petunjuk untuk peserta', i.petunjuk), h('div', { class: 'dua' }, S.ruas('Tenggat (WIB)', tenggat), S.ruas('Cara kirim', i.cara)),
      S.ruas('Ukuran berkas paling besar (MB)', i.maksMb, 'Paling besar 20 MB.'), h('div', { class: 'ruas' }, h('span', { class: 'label' }, 'Jenis berkas'), h('div', { class: 'deret' }, format.map(c => h('label', { class: 'centang' }, c, c.value)))),
      h('label', { class: 'centang' }, aktif, 'Tagihan aktif. Bila tidak dicentang, tagihan hilang dari portal tetapi kirimannya tetap tersimpan.'), galat, h('div', null, tombol));
    const d = S.dialog(t ? 'Ubah ' + t.nama : 'Tambah tagihan', form);
    S.kirimForm(form, tombol, galat, async () => {
      const isi = { id: t && t.id, tenggat: tenggat.value.replace('T', ' ').slice(0, 16), aktif: aktif.checked, format: format.filter(c => c.checked).map(c => c.value) };
      for (const k in i) isi[k] = i[k].value;
      await D.api('simpanTagihan', isi);
      d.close();
      await D.muat();
      tampil();
      S.kabar('Tagihan disimpan.');
    });
  }

  function sandi() {
    const lama = h('input', { type: 'password', required: true, autocomplete: 'current-password' }), baru = h('input', { type: 'password', required: true, minlength: 8, maxlength: 100, autocomplete: 'new-password' });
    const galat = h('p', { class: 'galat', role: 'alert' }), tombol = h('button', { class: 'tombol garis', 'data-proses': 'Mengganti…' }, 'Ganti sandi');
    const form = h('form', { class: 'isian' }, h('input', { type: 'text', autocomplete: 'username', value: D.data.pengguna, hidden: true }), S.ruas('Sandi lama', lama), S.ruas('Sandi baru', baru, 'Minimal 8 karakter. Setelah diganti, semua perangkat perlu masuk lagi.'), galat, h('div', null, tombol));
    S.kirimForm(form, tombol, galat, async () => { await D.api('gantiSandi', { lama: lama.value, baru: baru.value }); await D.keluar(); S.kabar('Sandi diganti. Masuk lagi dengan sandi baru.'); });
    return form;
  }

  function tampil() {
    if (!D.admin()) return S.ganti(D.main, D.kepala('Akun'), h('section', { class: 'panel', style: 'max-width:560px' }, h('h2', null, 'Ganti sandi'), h('p', null, 'Masuk sebagai ' + D.data.nama + ' dengan nama pengguna ' + D.data.pengguna + '. Akun ini hanya untuk melihat.'), sandi()));
    const kode = D.data.pengaturan.kode_kegiatan;
    S.ganti(D.main, D.kepala('Pengaturan'), h('div', { class: 'petak' }, kegiatan(), h('div', { class: 's5', style: 'display:grid;gap:18px;align-content:start' },
      kode && h('section', { class: 'panel utama' }, h('h2', null, 'Kode kegiatan untuk peserta'), h('div', { class: 'kode-kegiatan' }, kode), h('div', null, h('button', { class: 'tombol garis kecil', type: 'button', onclick: () => S.salin('Daftar dan kirim tagihan Bimtek PID di ' + S.SITUS + '\nKode kegiatan: ' + kode, 'Undangan disalin.') }, 'Salin undangan'))),
      h('section', { class: 'panel' }, h('h2', null, 'Tagihan'), h('div', null, D.data.tagihan.map(t => h('div', { class: 'kartu-tagihan' }, h('div', null, h('b', null, t.nama), ' ', h('span', { class: 'redup' }, t.kepanjangan), h('div', { class: 'kecil' }, S.tenggat(t.tenggat) + (t.aktif ? '' : ' (tidak aktif)'))), h('button', { class: 'tombol garis kecil', type: 'button', onclick: () => ubahTagihan(t) }, 'Ubah')))), h('div', null, h('button', { class: 'tombol kecil', type: 'button', onclick: () => ubahTagihan() }, 'Tambah tagihan'))),
      h('section', { class: 'panel' }, h('h2', null, 'Sandi dashboard'), sandi()))));
  }

  D.mulai(tampil);
})();
