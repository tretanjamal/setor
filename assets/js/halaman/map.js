/* Map peserta: status tiap tagihan, kirim, dan kirim ulang. */
(function () {
  'use strict';
  const S = window.Setor, h = S.h, main = document.querySelector('main');
  let info, orang, kiriman, terbuka = null;

  if (!S.tersambung) { main.append(h('div', { class: 'halaman' }, h('h1', null, 'Map saya'), h('div', { class: 'pesan ingat' }, h('b', null, 'Pengumpulan belum dibuka'), h('p', null, 'Panitia sedang menyiapkan portal.'), h('button', { class: 'tombol kecil', type: 'button', onclick: S.mulaiContoh }, 'Coba mode contoh')))); return; }

  function mintaKode(pesan) {
    const kode = h('input', { class: 'kotak-kode', required: true, maxlength: 8, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'ABC234' });
    const galat = h('p', { class: 'galat', role: 'alert' }, pesan || ''), tombol = h('button', { class: 'tombol', 'data-proses': 'Membuka map…' }, 'Buka map saya');
    const form = h('form', { class: 'isian' }, S.ruas('Kode peserta', kode, '6 huruf dan angka yang Anda terima saat mendaftar.'), galat, tombol);
    S.kirimForm(form, tombol, galat, () => buka(kode.value));
    S.ganti(main, h('div', { class: 'halaman' }, h('h1', null, 'Map saya'), h('div', { class: 'lembar-besar' }, form, h('p', null, 'Belum punya kode? ', h('a', { href: S.akar('daftar/') }, 'Daftar sebagai peserta'), '. Lupa kode? Tanyakan ke panitia.'))));
  }

  async function buka(kode) {
    const [i, d] = await Promise.all([S.api('info'), S.api('masuk', { kode })]);
    info = i; orang = d.peserta; kiriman = d.kiriman;
    S.simpan.taruh('kode', orang.kode);
    gambar();
  }

  const riwayat = id => kiriman.filter(k => k.tagihan === id).sort((a, b) => b.versi - a.versi);

  function gambar(capBaru) {
    const beres = info.tagihan.filter(t => riwayat(t.id).length).length;
    S.ganti(main, h('section', { class: 'stopmap' },
      h('div', { class: 'lidah' }, orang.sekolah, h('br'), h('span', { style: 'font-weight:400' }, 'Kecamatan ' + orang.kecamatan)),
      h('div', { class: 'badan' },
        h('div', { class: 'identitas' },
          h('div', null, h('h1', null, orang.nama), h('p', { style: 'margin-top:8px' }, beres + ' dari ' + info.tagihan.length + ' tagihan sudah Anda kirim.')),
          h('div', null, h('div', null, 'Kode peserta'), h('div', { class: 'kode' }, orang.kode),
            h('button', { class: 'teks-tombol', style: 'color:inherit', type: 'button', onclick: () => S.salin(orang.kode, 'Kode disalin.') }, 'Salin'), ' ',
            h('button', { class: 'teks-tombol', style: 'color:inherit;margin-left:10px', type: 'button', onclick: keluar }, 'Ganti peserta'))),
        h('div', { class: 'isi-map' }, info.tagihan.map(t => setoran(t, capBaru === t.id))))));
  }

  function keluar() { S.simpan.buang('kode'); mintaKode(); }

  async function unduh(k, tombol) {
    tombol.disabled = true;
    try { const b = S.jadikanBlob(await S.api('berkasSaya', { kode: orang.kode, id: k.id }, 120000)); S.unduh(k.berkas, b.url); } catch (x) { S.kabar(x.message); }
    tombol.disabled = false;
  }

  function isiKiriman(k) {
    return [
      k.tautan && h('a', { href: k.tautan, target: '_blank', rel: 'noopener noreferrer', style: 'overflow-wrap:anywhere' }, k.tautan),
      k.adaBerkas && h('button', { class: 'teks-tombol', style: 'text-align:left;overflow-wrap:anywhere', type: 'button', onclick: e => unduh(k, e.currentTarget) }, 'Unduh ' + k.berkas + ' (' + S.ukuran(k.ukuran) + ')')
    ];
  }

  function setoran(t, cap) {
    const daftar = riwayat(t.id), k = daftar[0], lewat = t.tenggat && Date.now() > t.tenggat;
    const boleh = info.pengumpulan && (!lewat || info.terimaTerlambat) && (!k || k.status !== 'diterima');
    const sekarang = terbuka === t.id || (terbuka === null && boleh && (!k || k.status === 'revisi') && !info.tagihan.slice(0, info.tagihan.indexOf(t)).some(x => { const r = riwayat(x.id)[0]; return !r || r.status === 'revisi'; }));
    return h('article', { class: 'setoran', id: 't-' + t.id },
      h('div', { class: 'atas' },
        h('div', null, h('h2', null, t.nama), h('p', { class: 'redup' }, t.kepanjangan)),
        h('div', null, S.lencana(k ? k.status : 'belum'))),
      h('p', null, t.petunjuk),
      h('p', { class: 'kecil' }, 'Tenggat ' + S.tenggat(t.tenggat) + (t.tenggat ? ', ' + S.sisa(t.tenggat) : '') + '.'),
      k && k.catatan && h('div', { class: 'catatan' + (k.status === 'diterima' ? ' baik' : '') }, h('b', null, 'Catatan peninjau: '), k.catatan),
      k && h('div', { class: 'terkirim' }, h('span', { class: 'judul' }, k.judul),
        h('span', { class: 'redup kecil' }, 'Dikirim ' + S.waktu(k.waktu) + (k.terlambat ? ', terlambat' : '') + (k.versi > 1 ? ', kiriman ke-' + k.versi : '')), isiKiriman(k)),
      daftar.length > 1 && h('details', { class: 'riwayat' }, h('summary', null, 'Kiriman sebelumnya'), h('ul', null, daftar.slice(1).map(x => h('li', null, h('span', null, 'Ke-' + x.versi + ', ' + S.waktu(x.waktu) + ': ' + x.judul), S.lencana(x.status))))),
      sekarang && boleh ? formulir(t, k) : boleh && h('div', null, h('button', { class: 'tombol' + (k && k.status === 'menunggu' ? ' garis' : ''), type: 'button', onclick: () => { terbuka = t.id; gambar(); const f = document.querySelector('#t-' + t.id + ' form input'); if (f) f.focus(); } }, k ? (k.status === 'revisi' ? 'Kirim perbaikan ' : 'Ganti kiriman ') + t.nama : 'Kirim ' + t.nama)),
      !boleh && (!k || k.status !== 'diterima') && h('p', { class: 'galat' }, info.pengumpulan ? 'Tenggat sudah lewat.' : 'Pengumpulan sedang ditutup panitia.'),
      cap && h('div', { class: 'stempel', 'aria-hidden': 'true' }, 'Masuk'));
  }

  function formulir(t, k) {
    const galat = h('p', { class: 'galat', role: 'alert' }), idKlien = { v: crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('') };
    const judul = h('input', { required: true, maxlength: 150, value: k ? k.judul : '', placeholder: t.id === 'rpm' ? 'Pecahan senilai, kelas 4' : 'Judul karya' });
    const mapel = h('input', { maxlength: 60, value: k ? k.mapel : '', list: 'daftar-mapel', placeholder: 'Matematika' });
    const kelas = S.pilihan(['1', '2', '3', '4', '5', '6'].map(x => [x, 'Kelas ' + x]), k ? k.kelas : '', 'Pilih kelas');
    const tautan = t.cara !== 'berkas' && h('input', { type: 'text', inputmode: 'url', maxlength: 1000, autocomplete: 'off', value: k ? k.tautan : '', placeholder: 'https://' });
    const berkas = t.cara !== 'tautan' && S.pilihBerkas(t.format, t.maksMb, galat);
    // Bila dua cara tersedia, peserta memilih satu. Hanya cara yang dipilih yang dikirim.
    let cara = !tautan ? 'berkas' : !berkas ? 'tautan' : k ? (k.adaBerkas ? 'berkas' : 'tautan') : t.id === 'rpm' ? 'berkas' : 'tautan';
    const ruasTautan = tautan && S.ruas('Tautan ' + t.nama, tautan, 'Pastikan siapa pun yang punya tautan bisa membukanya. Di Google Drive: Bagikan, lalu Siapa saja yang memiliki link.');
    const ruasBerkas = berkas && h('div', { class: 'ruas' }, h('span', { class: 'label' }, 'Berkas ' + t.nama), berkas.el);
    const pilihCara = tautan && berkas && h('fieldset', { class: 'pilih-cara' }, h('legend', { class: 'label' }, 'Cara mengirim ' + t.nama),
      [['berkas', 'Unggah berkas', t.format.map(x => x.toUpperCase()).join(' atau ')], ['tautan', 'Kirim tautan', 'Google Drive, Canva, situs, dan lainnya']].map(([v, l, ket]) => {
        const r = h('input', { type: 'radio', name: 'cara-' + t.id, value: v, onchange: () => { cara = v; galat.textContent = ''; aturCara(); } });
        r.checked = v === cara;
        return h('label', null, r, h('span', null, h('b', null, l), h('small', null, ket)));
      }));
    function aturCara() {
      if (ruasTautan) ruasTautan.hidden = cara !== 'tautan';
      if (ruasBerkas) ruasBerkas.hidden = cara !== 'berkas';
    }
    aturCara();
    const tombol = h('button', { class: 'tombol', 'data-proses': 'Mengirim, jangan tutup halaman…' }, k ? 'Kirim ulang ' + t.nama : 'Kirim ' + t.nama);
    const form = h('form', { class: 'isian' },
      S.ruas('Judul ' + t.nama, judul),
      h('div', { class: 'dua' }, S.ruas('Mata pelajaran (boleh kosong)', mapel), S.ruas('Kelas (boleh kosong)', kelas)),
      h('datalist', { id: 'daftar-mapel' }, ['Bahasa Indonesia', 'Matematika', 'IPAS', 'Pendidikan Pancasila', 'Bahasa Inggris', 'Bahasa Madura', 'PAI dan Budi Pekerti', 'PJOK', 'Seni Rupa', 'Seni Musik', 'Koding dan Kecerdasan Artifisial'].map(m => h('option', { value: m }))),
      pilihCara, ruasBerkas, ruasTautan,
      galat, h('div', { class: 'deret' }, tombol, k && h('button', { class: 'teks-tombol', type: 'button', onclick: () => { terbuka = ''; gambar(); } }, 'Batal')));
    S.kirimForm(form, tombol, galat, async () => {
      const b = cara === 'berkas' && berkas.ambil(), isi = { kode: orang.kode, tagihan: t.id, judul: judul.value, mapel: mapel.value, kelas: kelas.value, idKlien: idKlien.v };
      if (cara === 'tautan') isi.tautan = tautan.value;
      if (b) isi.berkas = { nama: b.name, data: await S.bacaBase64(b) };
      if (cara === 'berkas' ? !b : !tautan.value.trim()) throw Object.assign(new Error(cara === 'berkas' ? 'Pilih berkas ' + t.nama + ' yang akan dikirim.' : 'Tempel tautan ' + t.nama + '.'), { galat: 'isian' });
      const cegah = e => { e.preventDefault(); };
      window.addEventListener('beforeunload', cegah);
      try {
        const r = await S.api('kirim', isi, 240000);
        kiriman = kiriman.filter(x => x.id !== r.id).concat(r);
        terbuka = null;
        gambar(t.id);
        S.kabar(t.nama + ' masuk pukul ' + S.jam(r.waktu) + '.');
        document.getElementById('t-' + t.id).scrollIntoView({ block: 'center' });
      } finally { window.removeEventListener('beforeunload', cegah); }
    });
    return form;
  }

  async function mulai() {
    const kode = S.simpan.ambil('kode');
    if (!kode) return mintaKode();
    S.ganti(main, S.memuat('Membuka map Anda…'));
    try { await buka(kode); } catch (x) {
      if (x.galat === 'kode') { S.simpan.buang('kode'); mintaKode(x.message); } else S.ganti(main, h('div', { class: 'halaman' }, S.pesanGalat(x, mulai)));
    }
  }
  mulai();
})();
