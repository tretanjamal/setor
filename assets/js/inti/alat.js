/* Alat bantu tampilan. Semua teks dimasukkan sebagai node teks, bukan HTML, sehingga isian peserta tidak bisa menjadi kode. */
(function () {
  'use strict';
  const S = window.Setor;
  const akar = document.documentElement.dataset.akar || '.';
  S.akar = jalur => akar + '/' + jalur;

  S.h = function (tag, sifat, ...anak) {
    const e = document.createElement(tag);
    for (const k in sifat || {}) {
      const v = sifat[k];
      if (v === undefined || v === null || v === false) continue;
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'class') e.className = v;
      else if (k === 'style') e.style.cssText = v;
      else if (k === 'value') e.value = v;
      else if (k === 'href' && !/^(https?:|mailto:|blob:|\.|#|\/)/i.test(v)) continue;
      else e.setAttribute(k, v === true ? '' : v);
    }
    const isi = a => {
      if (Array.isArray(a)) a.forEach(isi);
      else if (a !== null && a !== undefined && a !== false) e.append(a instanceof Node ? a : String(a));
    };
    anak.forEach(isi);
    return e;
  };
  S.ganti = (wadah, ...anak) => wadah.replaceChildren(...anak.flat().filter(a => a !== null && a !== undefined && a !== false));

  // Ikon garis, isinya tetap dan tidak memuat data.
  const IKON = {
    diterima: '<path d="M3 8.5 6.5 12 13 4.5"/>',
    menunggu: '<circle cx="8" cy="8" r="6"/><path d="M8 4.5V8l2.3 1.6"/>',
    revisi: '<path d="M8 3v6M8 12.6v.1"/>',
    belum: '<circle cx="8" cy="8" r="6" stroke-dasharray="2.4 2.4"/>'
  };
  S.ikon = function (nama) {
    const w = document.createElement('span');
    w.innerHTML = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IKON[nama] + '</svg>';
    return w.firstChild;
  };
  S.lambang = function () {
    const w = document.createElement('span');
    w.innerHTML = '<svg viewBox="0 0 36 30" aria-hidden="true"><path d="M10 1h19v20H10z" fill="#fff" stroke="#161f4d" stroke-width="2"/><path d="M1 8a2 2 0 0 1 2-2h9l4 5h17a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2z" fill="#ffd23f" stroke="#161f4d" stroke-width="2" stroke-linejoin="round"/></svg>';
    return w.firstChild;
  };

  S.STATUS = { diterima: 'Diterima', menunggu: 'Menunggu tinjauan', revisi: 'Perlu perbaikan', belum: 'Belum dikirim' };
  S.URUT_STATUS = ['diterima', 'menunggu', 'revisi', 'belum'];
  S.lencana = s => S.h('span', { class: 'status ' + s }, S.ikon(S.STATUS[s] ? s : 'belum'), S.STATUS[s] || s);

  const f = o => new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', ...o });
  const fTanggal = f({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), fPendek = f({ day: 'numeric', month: 'short' }), fJam = f({ hour: '2-digit', minute: '2-digit', hour12: false });
  S.tanggal = ms => fTanggal.format(ms);
  S.jam = ms => fJam.format(ms).replace(':', '.');
  S.waktu = ms => fPendek.format(ms) + ', ' + S.jam(ms);
  S.hariPendek = ms => fPendek.format(ms);
  S.tenggat = ms => ms ? fTanggal.format(ms) + ' pukul ' + S.jam(ms) + ' WIB' : 'Tanpa tenggat';
  // 'YYYY-MM-DD HH:mm' WIB, untuk isian dan pengelompokan per hari.
  S.wib = ms => new Date(ms + 7 * 3600000).toISOString().slice(0, 16).replace('T', ' ');
  S.sisa = function (ms) {
    const d = ms - Date.now();
    if (d <= 0) return 'sudah lewat';
    const hari = Math.floor(d / 86400000), jam = Math.floor(d / 3600000) % 24, menit = Math.floor(d / 60000) % 60;
    return hari ? hari + ' hari ' + jam + ' jam lagi' : jam ? jam + ' jam ' + menit + ' menit lagi' : Math.max(1, menit) + ' menit lagi';
  };
  S.rentang = function (a, b) {
    const t = x => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(x || ''); return m ? Date.UTC(+m[1], m[2] - 1, +m[3], 5) : 0; };
    if (!t(a) || !t(b)) return '';
    const l = f({ day: 'numeric', month: 'long', year: 'numeric' }), p = f({ day: 'numeric', month: 'long' });
    return a === b ? l.format(t(a)) : p.format(t(a)) + ' – ' + l.format(t(b));
  };
  S.ukuran = b => b >= 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
  S.persen = (a, b) => b ? Math.round(a / b * 100) : 0;

  let jamKabar;
  S.kabar = function (pesan) {
    document.querySelectorAll('.kabar').forEach(x => x.remove());
    document.body.append(S.h('div', { class: 'kabar', role: 'status' }, pesan));
    clearTimeout(jamKabar);
    jamKabar = setTimeout(() => document.querySelectorAll('.kabar').forEach(x => x.remove()), 5000);
  };
  S.salin = async function (teks, pesan) {
    try { await navigator.clipboard.writeText(teks); S.kabar(pesan || 'Disalin.'); } catch (x) { window.prompt('Salin teks ini:', teks); }
  };

  let nomor = 0;
  /* Ruas formulir berlabel. isi: elemen input, select, atau textarea. */
  S.ruas = function (label, isi, bantu) {
    const id = isi.id || (isi.id = 'r' + (++nomor));
    if (bantu) isi.setAttribute('aria-describedby', id + 'b');
    return S.h('div', { class: 'ruas' }, S.h('label', { for: id }, label), isi, bantu && S.h('span', { class: 'bantu', id: id + 'b' }, bantu));
  };
  S.pilihan = function (daftar, nilai, kosong, sifat) {
    const s = S.h('select', sifat, kosong && S.h('option', { value: '' }, kosong), daftar.map(d => { const [v, l] = Array.isArray(d) ? d : [d, d]; return S.h('option', { value: v }, l); }));
    s.value = nilai === undefined || nilai === null ? (kosong ? '' : s.options[0] && s.options[0].value) : nilai;
    return s;
  };

  /* Menjalankan kerja sambil mengunci tombol, pesan galat muncul di dekatnya. */
  S.kirimForm = function (form, tombol, galat, kerja) {
    form.noValidate = true;
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (tombol.disabled) return;
      galat.textContent = '';
      form.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
      const salah = [...form.elements].find(x => x.willValidate && !x.checkValidity());
      if (salah) {
        const label = salah.labels && salah.labels[0] ? salah.labels[0].textContent : 'Isian';
        galat.textContent = salah.validity.valueMissing ? label + ' belum diisi.' : label + ' belum sesuai.';
        salah.setAttribute('aria-invalid', 'true');
        salah.focus();
        return;
      }
      const teks = tombol.textContent;
      tombol.disabled = true;
      tombol.setAttribute('aria-busy', 'true');
      tombol.textContent = tombol.dataset.proses || teks;
      try { await kerja(); } catch (x) { galat.textContent = x.message; if (!x.galat) console.error(x); } finally {
        tombol.disabled = false;
        tombol.removeAttribute('aria-busy');
        tombol.textContent = teks;
      }
    });
  };

  S.dialog = function (judul, ...isi) {
    const d = S.h('dialog', { 'aria-label': judul }, S.h('button', { class: 'tutup', type: 'button', 'aria-label': 'Tutup', onclick: () => d.close() }, '×'), S.h('div', { class: 'isi-dialog' }, S.h('h2', null, judul), ...isi));
    d.addEventListener('close', () => d.remove());
    document.body.append(d);
    d.showModal();
    return d;
  };

  /* Pemilih berkas dengan seret dan lepas. Hasil: { el, ambil() → File atau null } */
  S.pilihBerkas = function (format, maksMb, galat) {
    const input = S.h('input', { type: 'file', accept: format.map(x => '.' + x).join(','), 'aria-label': 'Pilih berkas' });
    const judul = S.h('b', null, 'Pilih berkas atau seret ke sini'), ket = S.h('span', { class: 'redup kecil' }, format.map(x => x.toUpperCase()).join(', ') + '. Paling besar ' + maksMb + ' MB.');
    const el = S.h('label', { class: 'pilih-berkas' }, judul, ket, input);
    let berkas = null;
    const pakai = b => {
      galat.textContent = '';
      const akhiran = (/\.([a-z0-9]+)$/i.exec(b.name) || [])[1];
      if (!akhiran || !format.includes(akhiran.toLowerCase())) { galat.textContent = 'Jenis berkas belum sesuai. Yang diterima: ' + format.join(', ') + '.'; return; }
      if (b.size > maksMb * 1048576) { galat.textContent = 'Berkas ini ' + S.ukuran(b.size) + ', batasnya ' + maksMb + ' MB. Perkecil berkasnya, atau kirim tautannya bila tersedia.'; return; }
      if (!b.size) { galat.textContent = 'Berkas ini kosong. Pilih berkas lain.'; return; }
      berkas = b;
      judul.textContent = b.name;
      ket.textContent = S.ukuran(b.size) + '. Ketuk untuk mengganti.';
      el.classList.add('terisi');
    };
    input.addEventListener('change', () => { if (input.files[0]) pakai(input.files[0]); input.value = ''; });
    ['dragenter', 'dragover'].forEach(n => el.addEventListener(n, e => { e.preventDefault(); el.classList.add('seret'); }));
    ['dragleave', 'drop'].forEach(n => el.addEventListener(n, e => { e.preventDefault(); el.classList.remove('seret'); }));
    el.addEventListener('drop', e => { if (e.dataTransfer.files[0]) pakai(e.dataTransfer.files[0]); });
    return { el, ambil: () => berkas };
  };
  S.bacaBase64 = berkas => new Promise((ok, gagal) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(',')[1] || '');
    r.onerror = () => gagal(new Error('Berkas tidak bisa dibaca. Pilih lagi dari perangkat Anda.'));
    r.readAsDataURL(berkas);
  });
  /* Hanya PDF, gambar, dan video yang boleh tampil di halaman. Jenis lain (termasuk HTML) selalu diunduh. */
  S.AMAN_TAMPIL = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', mp4: 'video/mp4' };
  S.jadikanBlob = function (b) {
    const akhiran = ((/\.([a-z0-9]+)$/i.exec(b.nama) || [])[1] || '').toLowerCase(), bin = atob(b.data), isi = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) isi[i] = bin.charCodeAt(i);
    return { akhiran, url: URL.createObjectURL(new Blob([isi], { type: S.AMAN_TAMPIL[akhiran] || 'application/octet-stream' })) };
  };
  S.unduh = function (nama, url) {
    const a = S.h('a', { href: url, download: nama });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };
  S.memuat = teks => S.h('div', { class: 'memuat', role: 'status' }, S.lambang(), teks || 'Membuka data…');
  S.pesanGalat = (x, ulang) => S.h('div', { class: 'pesan galat-besar', role: 'alert' }, S.h('b', null, 'Data belum bisa dibuka'), S.h('p', null, x.message), ulang && S.h('button', { class: 'tombol kecil', type: 'button', onclick: ulang }, 'Coba lagi'));
})();
