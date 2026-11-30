/* Penghubung ke Apps Script. Tanpa API_URL, portal tertutup kecuali dalam mode contoh. */
(function () {
  'use strict';
  const S = window.Setor, K = 'setor.contoh';
  const tanya = new URLSearchParams(location.search);
  if (tanya.has('contoh')) sessionStorage.setItem(K, '1');
  S.contoh = sessionStorage.getItem(K) === '1';
  S.tersambung = S.contoh || /^(https:\/\/script\.google\.com\/macros\/s\/|\/api$)/.test(S.API_URL);

  // Simpanan peramban dipisah antara mode contoh dan yang asli.
  const awalan = S.contoh ? 'setor.contoh.' : 'setor.';
  const gudang = S.contoh ? sessionStorage : localStorage;
  S.simpan = {
    ambil: k => { try { return gudang.getItem(awalan + k); } catch (x) { return null; } },
    taruh: (k, v) => { try { gudang.setItem(awalan + k, v); } catch (x) {} },
    buang: k => { try { gudang.removeItem(awalan + k); } catch (x) {} }
  };
  S.mulaiContoh = () => { sessionStorage.setItem(K, '1'); location.reload(); };
  S.keluarContoh = () => {
    Object.keys(sessionStorage).filter(k => k.startsWith('setor.')).forEach(k => sessionStorage.removeItem(k));
    location.href = S.akar('index.html');
  };

  function galat(kode, pesan) { const x = new Error(pesan); x.galat = kode; return x; }

  let mesin;
  function mesinContoh() {
    return mesin || (mesin = (async () => {
      await new Promise((ok, gagal) => {
        const s = document.createElement('script');
        s.src = S.akar('assets/js/contoh/gas-tiruan.js?v=' + S.VERSI);
        s.onload = ok;
        s.onerror = () => gagal(galat('jaringan', 'Mode contoh gagal dimuat. Muat ulang halaman.'));
        document.head.append(s);
      });
      await new Promise((ok, gagal) => {
        const s = document.createElement('script');
        s.src = S.akar('assets/js/contoh/data-contoh.js?v=' + S.VERSI);
        s.onload = ok;
        s.onerror = () => gagal(galat('jaringan', 'Mode contoh gagal dimuat. Muat ulang halaman.'));
        document.head.append(s);
      });
      const kode = await (await fetch(S.akar('backend/Kode.gs?v=' + S.VERSI))).text();
      const lama = sessionStorage.getItem('setor.contoh.data');
      const m = window.GasTiruan(kode, lama ? JSON.parse(lama) : undefined);
      if (!lama) {
        const masuk = window.DataContoh(m);
        sessionStorage.setItem('setor.contoh.sandi', masuk.sandi);
        sessionStorage.setItem('setor.contoh.sandiKabid', masuk.sandiKabid);
        sessionStorage.setItem('setor.contoh.kodePeserta', masuk.kodePeserta);
        sessionStorage.setItem('setor.contoh.kodeKegiatan', masuk.kodeKegiatan);
      }
      m.simpanan.berkas.contoh = window.BerkasContoh();
      return m;
    })());
  }

  S.api = async function (aksi, isi, waktu) {
    if (S.contoh) {
      const m = await mesinContoh(), j = m.kirim({ ...isi, aksi });
      // Isi berkas tidak disimpan antarhalaman supaya jatah sessionStorage cukup.
      try { sessionStorage.setItem('setor.contoh.data', JSON.stringify({ ...m.simpanan, berkas: {} })); } catch (x) {}
      if (!j.ok) throw galat(j.galat, j.pesan);
      return j.data;
    }
    if (!S.tersambung) throw galat('belum', 'Portal belum dibuka panitia.');
    const henti = new AbortController(), jam = setTimeout(() => henti.abort(), waktu || 45000);
    let r;
    try {
      // text/plain supaya peramban tidak mengirim preflight, yang tidak dilayani Apps Script.
      r = await fetch(S.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...isi, aksi }), signal: henti.signal, redirect: 'follow' });
    } catch (x) {
      throw galat('jaringan', henti.signal.aborted ? 'Server terlalu lama menjawab. Coba lagi. Kiriman yang sudah masuk tidak akan tercatat dua kali.' : 'Tidak ada sambungan ke server. Periksa internet Anda, lalu coba lagi.');
    } finally { clearTimeout(jam); }
    let j;
    try { j = await r.json(); } catch (x) { throw galat('server', 'Jawaban server tidak terbaca. Coba lagi sebentar.'); }
    if (!j.ok) throw galat(j.galat, j.pesan);
    return j.data;
  };
})();
