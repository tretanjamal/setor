/* Peserta: tabel, saringan, tambah, ubah, atur akun, impor, unduh, cetak. */
(function () {
  'use strict';
  const S = window.Setor, h = S.h, D = S.dasbor;
  let cari = '', kec = '', saring = decodeURIComponent(location.hash.slice(1));
  if (saring.startsWith('kec:')) { kec = saring.slice(4); saring = ''; }

  function cocok(p) {
    if (kec && p.kecamatan !== kec) return false;
    if (cari && !(p.nama + ' ' + p.sekolah + ' ' + (D.admin() ? p.username + ' ' + p.wa + ' ' + p.email : '')).toLowerCase().includes(cari.toLowerCase())) return false;
    if (saring === 'nonaktif') return !p.aktif;
    if (!p.aktif) return false;
    if (saring === 'lengkap') return D.lengkap(p);
    if (saring === 'kurang') return D.kurang(p).length > 0;
    if (saring) { const i = saring.lastIndexOf('-'), t = D.tagihan.find(x => x.id === saring.slice(0, i)); return t ? D.status(p, t) === saring.slice(i + 1) : true; }
    return true;
  }
  const daftar = () => D.data.peserta.filter(cocok).sort((a, b) => a.kecamatan.localeCompare(b.kecamatan) || a.sekolah.localeCompare(b.sekolah) || a.nama.localeCompare(b.nama));

  function formulir(p) {
    const i = {
      nama: h('input', { required: true, maxlength: 100, value: p ? p.nama : '' }), sekolah: h('input', { required: true, maxlength: 100, value: p ? p.sekolah : '' }),
      kecamatan: S.pilihan(D.data.kecamatan, p ? p.kecamatan : '', 'Pilih kecamatan', { required: true }), peran: S.pilihan(D.data.peran, p && D.data.peran.includes(p.peran) ? p.peran : D.data.peran[0]),
      wa: h('input', { type: 'tel', maxlength: 20, value: p ? p.wa : '' }),
      username: h('input', { maxlength: 30, autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', value: p ? p.username : '' }),
      sandiBaru: h('input', { type: 'text', maxlength: 100, minlength: 6, autocomplete: 'off', spellcheck: 'false' })
    };
    const aktif = h('input', { type: 'checkbox' });
    aktif.checked = !p || p.aktif;
    const galat = h('p', { class: 'galat', role: 'alert' }), tombol = h('button', { class: 'tombol', 'data-proses': 'Menyimpan…' }, 'Simpan peserta');
    const form = h('form', { class: 'isian' }, S.ruas('Nama lengkap', i.nama), S.ruas('Nama sekolah', i.sekolah), h('div', { class: 'dua' }, S.ruas('Kecamatan', i.kecamatan), S.ruas('Tugas di sekolah', i.peran)), S.ruas('Nomor WhatsApp (boleh kosong)', i.wa),
      h('div', { class: 'dua' }, S.ruas('Nama pengguna', i.username, 'Boleh kosong bila peserta mendaftar sendiri.'), S.ruas(p && p.punyaAkun ? 'Ganti sandi' : 'Buat sandi', i.sandiBaru, p && p.punyaAkun ? 'Kosongkan bila tidak diganti.' : 'Minimal 6 karakter. Boleh kosong.')),
      p && h('label', { class: 'centang' }, aktif, 'Peserta aktif. Bila tidak dicentang, peserta tidak dihitung dan akunnya tidak bisa dipakai.'), galat, h('div', null, tombol));
    const d = S.dialog(p ? 'Ubah peserta' : 'Tambah peserta', form);
    S.kirimForm(form, tombol, galat, async () => {
      const isi = { kode: p && p.kode, aktif: aktif.checked };
      for (const k in i) isi[k] = i[k].value;
      const r = await D.api('simpanPeserta', isi);
      d.close();
      await D.muat();
      tampil();
      S.kabar(i.sandiBaru.value ? 'Disimpan. Sampaikan sandinya langsung kepada ' + r.nama + '.' : p ? 'Peserta disimpan.' : r.nama + ' ditambahkan.');
    });
  }

  function impor() {
    const teks = h('textarea', { required: true, rows: 8, placeholder: 'Siti Aminah\tSDN Torjun 1\tTorjun\t081234567890', style: 'white-space:pre;overflow:auto' }), galat = h('p', { class: 'galat', role: 'alert' });
    const tombol = h('button', { class: 'tombol', 'data-proses': 'Mengimpor…' }, 'Impor peserta');
    const form = h('form', { class: 'isian' }, S.ruas('Daftar peserta', teks, 'Salin dari Excel dengan urutan kolom: nama, sekolah, kecamatan, WhatsApp (boleh kosong). Satu baris untuk satu peserta, paling banyak 500.'), galat, h('div', null, tombol));
    const d = S.dialog('Impor peserta', form);
    S.kirimForm(form, tombol, galat, async () => {
      const baris = teks.value.split(/\r?\n/).filter(b => b.trim()).map(b => b.split(b.includes('\t') ? '\t' : ';').map(x => x.trim())).filter(b => !/^nama( lengkap| peserta)?$/i.test(b[0]));
      if (baris.length > 500) throw Object.assign(new Error('Paling banyak 500 baris sekali impor. Ada ' + baris.length + ' baris.'), { galat: 'isian' });
      const r = await D.api('imporPeserta', { baris }, 120000);
      d.close();
      await D.muat();
      tampil();
      if (r.lewati.length) S.dialog(r.masuk + ' peserta masuk, ' + r.lewati.length + ' dilewati', h('ul', null, r.lewati.map(x => h('li', { style: 'padding:6px 0' }, 'Baris ' + x.baris + (x.nama ? ' (' + x.nama + ')' : '') + ': ' + x.alasan))));
      else S.kabar(r.masuk + ' peserta masuk.');
    });
  }

  function unduh() {
    D.unduhCsv('tagihan-bimtek-pid-' + S.wib(Date.now()).slice(0, 10) + '.csv', [(D.admin() ? ['Nama pengguna', 'Email Google', 'WhatsApp'] : []).concat(['Nama', 'Sekolah', 'Kecamatan', 'Tugas']).concat(...D.tagihan.map(t => [t.nama + ' status', t.nama + ' judul', t.nama + ' dikirim', t.nama + ' terlambat', t.nama + ' tautan', t.nama + ' catatan']))]
      .concat(daftar().map(p => (D.admin() ? [p.username, p.email, p.wa] : []).concat([p.nama, p.sekolah, p.kecamatan, p.peran]).concat(...D.tagihan.map(t => { const k = D.kiriman(p, t); return k ? [S.STATUS[k.status], k.judul, S.wib(k.waktu), k.terlambat ? 'ya' : 'tidak', k.tautan || k.berkas, k.catatan] : [S.STATUS.belum, '', '', '', '', '']; })))));
  }

  const badan = h('tbody'), jumlah = h('p', { class: 'redup kecil', style: 'margin:12px 0', role: 'status' });
  function isiTabel() {
    const d = daftar();
    jumlah.textContent = d.length + ' peserta';
    S.ganti(badan, d.length ? d.map(p => h('tr', { class: p.aktif ? '' : 'nonaktif' }, h('td', null, h('button', { class: 'nama-tombol', type: 'button', onclick: () => D.rincianPeserta(p) }, p.nama), h('div', { class: 'sekolah' }, p.sekolah)), h('td', null, p.kecamatan), D.tagihan.map(t => h('td', null, S.lencana(D.status(p, t)))), D.admin() && h('td', null, p.username || p.email || h('span', { class: 'redup' }, p.punyaAkun ? 'Nomor WhatsApp' : 'Belum ada')),
      D.admin() && h('td', { class: 'jangan-cetak' }, h('button', { class: 'teks-tombol', style: 'min-height:0;padding:0', type: 'button', onclick: () => formulir(p), 'aria-label': 'Ubah ' + p.nama }, 'Ubah'))))
      : [h('tr', null, h('td', { colspan: 4 + D.tagihan.length }, D.data.peserta.length ? 'Tidak ada peserta yang cocok. Ubah pencarian atau saringan.' : D.admin() ? 'Belum ada peserta. Tambah satu per satu, atau impor dari Excel.' : 'Belum ada peserta.'))]);
  }

  function tampil() {
    const pilih = [['lengkap', 'Sudah mengirim semua'], ['kurang', 'Perlu diingatkan']].concat(...D.tagihan.map(t => S.URUT_STATUS.map(s => [t.id + '-' + s, t.nama + ': ' + S.STATUS[s].toLowerCase()])), [['nonaktif', 'Peserta nonaktif']]);
    if (!pilih.some(x => x[0] === saring)) saring = '';
    S.ganti(D.main, D.kepala('Peserta', ...(D.admin() ? [h('button', { class: 'tombol kecil', type: 'button', onclick: () => formulir() }, 'Tambah peserta'), h('button', { class: 'tombol garis kecil', type: 'button', onclick: impor }, 'Impor dari Excel')] : []), h('button', { class: 'tombol garis kecil', type: 'button', onclick: unduh }, 'Unduh CSV'), h('button', { class: 'tombol garis kecil', type: 'button', onclick: () => window.print() }, 'Cetak')),
      h('div', { class: 'alat-tabel' }, h('input', { class: 'cari', type: 'search', placeholder: D.admin() ? 'Cari nama, sekolah, atau akun' : 'Cari nama atau sekolah', 'aria-label': 'Cari peserta', value: cari, oninput: e => { cari = e.target.value; isiTabel(); } }),
        S.pilihan(D.data.kecamatan, kec, 'Semua kecamatan', { 'aria-label': 'Kecamatan', onchange: e => { kec = e.target.value; isiTabel(); } }),
        S.pilihan(pilih, saring, 'Semua status', { 'aria-label': 'Status', onchange: e => { saring = e.target.value; isiTabel(); } })),
      jumlah, h('div', { class: 'bungkus-tabel' }, h('table', null, h('thead', null, h('tr', null, h('th', null, 'Peserta'), h('th', null, 'Kecamatan'), D.tagihan.map(t => h('th', null, t.nama)), D.admin() && [h('th', null, 'Akun'), h('th', { class: 'jangan-cetak' }, h('span', { class: 'sembunyi-visual' }, 'Ubah'))])), badan)));
    isiTabel();
  }

  D.mulai(tampil);
})();
