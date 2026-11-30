/* Masuk peserta: formulir nama pengguna dan sandi, sesi, serta tombol Google bila diaktifkan panitia. */
(function () {
  'use strict';
  const S = window.Setor, h = S.h, A = S.akun = {};

  A.token = () => S.simpan.ambil('token');
  A.pasang = d => { S.simpan.taruh('token', d.token); if (d.peserta) S.simpan.taruh('nama', d.peserta.nama); };
  A.lepas = () => { S.simpan.buang('token'); S.simpan.buang('nama'); S.simpan.buang('kode'); };

  /* Isian sandi dengan tombol lihat. */
  A.sandi = function (sifat) {
    const i = h('input', { type: 'password', required: true, maxlength: 100, ...sifat });
    const t = h('button', { class: 'lihat-sandi', type: 'button', 'aria-pressed': 'false', onclick: () => { const buka = i.type === 'password'; i.type = buka ? 'text' : 'password'; t.textContent = buka ? 'Sembunyikan' : 'Lihat'; t.setAttribute('aria-pressed', String(buka)); i.focus(); } }, 'Lihat');
    return { input: i, ruas: (label, bantu) => { const r = S.ruas(label, i, bantu); const w = h('div', { class: 'isi-sandi' }); i.replaceWith(w); w.append(i, t); return r; } };
  };

  /* Formulir masuk. selesai(data) dipanggil setelah berhasil. */
  A.formulir = function (selesai, pesan) {
    const nama = h('input', { name: 'username', required: true, maxlength: 60, autocomplete: 'username', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false' }), sandi = A.sandi({ name: 'sandi', autocomplete: 'current-password' });
    const galat = h('p', { class: 'galat', role: 'alert' }, pesan || ''), tombol = h('button', { class: 'tombol', 'data-proses': 'Memeriksa…' }, 'Masuk');
    const form = h('form', { class: 'isian' }, S.ruas('Nama pengguna atau nomor WhatsApp', nama), sandi.ruas('Sandi'), galat, tombol);
    S.kirimForm(form, tombol, galat, async () => {
      const d = await S.api('masuk', { username: nama.value, sandi: sandi.input.value });
      A.pasang(d);
      await selesai(d);
    });
    form.isiContoh = () => { nama.value = 'gurucontoh'; sandi.input.value = 'contoh123'; tombol.focus(); };
    return form;
  };

  /* Tombol resmi Google. Tidak memuat apa pun dari Google bila panitia tidak mengaktifkannya. */
  let muat;
  A.google = function (clientId, teks, terima) {
    const galat = h('p', { class: 'galat', role: 'alert' }), tempat = h('div', { class: 'tombol-google' });
    if (!clientId || S.contoh) return null;
    muat = muat || new Promise((ok, gagal) => { const s = h('script', { src: 'https://accounts.google.com/gsi/client', async: true }); s.onload = ok; s.onerror = gagal; document.head.append(s); });
    muat.then(() => {
      window.google.accounts.id.initialize({ client_id: clientId, callback: async r => {
        galat.textContent = '';
        tempat.classList.add('sibuk');
        try { await terima(r.credential); } catch (x) { galat.textContent = x.message; } finally { tempat.classList.remove('sibuk'); }
      } });
      window.google.accounts.id.renderButton(tempat, { theme: 'outline', size: 'large', text: teks, locale: 'id', width: Math.min(380, Math.max(220, tempat.clientWidth || 300)) });
    }).catch(() => { galat.textContent = 'Tombol Google gagal dimuat. Masuk dengan nama pengguna dan sandi.'; });
    return h('div', { class: 'masuk-google' }, tempat, galat, h('p', { class: 'pemisah' }, 'atau'));
  };
  /* Akun Google yang belum terdaftar diantar ke halaman daftar sambil membawa kredensialnya. */
  A.terimaGoogle = selesai => async kredensial => {
    const d = await S.api('masukGoogle', { kredensial });
    if (!d.baru) { A.pasang(d); return selesai(d); }
    sessionStorage.setItem('setor.google', JSON.stringify({ kredensial, nama: d.nama, email: d.email }));
    location.href = S.akar('daftar/');
  };
})();
