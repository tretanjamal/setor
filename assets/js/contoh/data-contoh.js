/* Data rekaan untuk mode contoh. Acakannya berbenih tetap sehingga tampilannya selalu sama. */
window.DataContoh = function (m) {
  'use strict';
  m.pasang();
  const log = m.log.join('\n'), sandi = /sandi {2}(\S+)/.exec(log)[1], kodeKegiatan = /peserta: (\S+)/.exec(log)[1];
  m.akunKabid();
  const sandiKabid = /kabidsd {2}dan sandi {2}(\S+)/.exec(m.log.join('\n'))[1];
  let benih = 7;
  const acak = n => { benih = (benih * 16807) % 2147483647; return benih % n; };
  const depan = ['Ahmad', 'Siti', 'Moh.', 'Nur', 'Abdul', 'Rina', 'Hasan', 'Dewi', 'Fathor', 'Lailatul', 'Imam', 'Sri', 'Zainal', 'Yuni', 'Rofiq', 'Maisaroh'];
  const belakang = ['Rahman', 'Hidayati', 'Fauzi', 'Wahyuni', 'Syafii', 'Kurniawati', 'Holis', 'Fitriyah', 'Arifin', 'Jamilah', 'Mukhlis', 'Handayani'];
  const kec = ['Banyuates', 'Camplong', 'Jrengik', 'Karang Penang', 'Kedungdung', 'Ketapang', 'Omben', 'Pangarengan', 'Robatal', 'Sampang', 'Sokobanah', 'Sreseh', 'Tambelangan', 'Torjun'];
  const mapel = ['Matematika', 'IPAS', 'Bahasa Indonesia', 'Bahasa Inggris', 'PJOK', 'Seni Rupa'];
  const topik = ['Pecahan senilai', 'Siklus air', 'Teks prosedur', 'My Hobby', 'Gaya dan gerak', 'Bangun ruang', 'Keragaman budaya', 'Warna primer'];
  const huruf = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', L = m.simpanan.lembar, satuHari = 86400000;
  const teks = ms => new Date(ms + 7 * 3600000).toISOString().slice(0, 19).replace('T', ' ');
  const tengah = Math.floor((Date.now() + 7 * 3600000) / satuHari) * satuHari - 7 * 3600000; // 00.00 WIB hari ini
  let kodePeserta = '', n = 0;
  L.Pengaturan.isi.forEach(b => {
    if (b[0] === 'target_peserta') b[1] = '56';
    if (b[0] === 'tanggal_mulai') b[1] = teks(tengah - 2 * satuHari).slice(0, 10);
    if (b[0] === 'tanggal_selesai') b[1] = teks(tengah + satuHari).slice(0, 10);
  });
  L.Tagihan.isi.slice(1).forEach(b => { b[7] = teks(tengah + satuHari).slice(0, 10) + ' 23:59'; });
  kec.forEach(k => {
    const banyak = 2 + acak(4);
    for (let i = 0; i < banyak; i++) {
      n++;
      let kode = '';
      while (kode.length < 6) kode += huruf[acak(31)];
      L.Peserta.isi.push([kode, depan[(n * 5) % 16] + ' ' + belakang[(n * 7) % 12], 'SDN ' + k.toUpperCase() + ' ' + (1 + acak(6)), k, 'Guru kelas', acak(5) ? '6281' + (200000000 + acak(99999999)) : '', teks(tengah - 2 * satuHari + 8 * 3600000), 'ya']);
      ['rpm', 'mpi'].forEach((t, j) => {
        if (acak(10) >= 7 - j) return;
        const x = acak(10), status = x < 5 ? 'diterima' : x < 8 ? 'menunggu' : 'revisi';
        const w = Math.min(Date.now() - 60000, tengah - acak(3) * satuHari + (8 + acak(8)) * 3600000 + acak(3600) * 1000);
        L.Kiriman.isi.push(['contoh-' + n + t, teks(w), kode, t, '1', topik[acak(8)], mapel[acak(6)], String(1 + acak(6)), t === 'mpi' ? 'https://yukmain.id/' : '', t === 'rpm' ? 'contoh' : '', t === 'rpm' ? 'RPM.pdf' : '', t === 'rpm' ? String(180000 + acak(900000)) : '', 'tidak', status,
          status === 'revisi' ? 'Asesmen awal belum ada. Tambahkan, lalu kirim ulang.' : '', status === 'menunggu' ? '' : 'panitia', status === 'menunggu' ? '' : teks(w + 3600000), 'contoh-klien-' + n + t]);
        if (status === 'revisi' && !kodePeserta) kodePeserta = kode;
      });
    }
  });
  // Satu peserta rekaan diberi akun supaya mode contoh bisa dicoba dari sisi peserta.
  const p = L.Peserta.isi.find(b => b[0] === kodePeserta), token = m.kirim({ aksi: 'login', pengguna: 'panitia', sandi }).data.token;
  m.kirim({ aksi: 'simpanPeserta', token, kode: kodePeserta, nama: p[1], sekolah: p[2], kecamatan: p[3], peran: p[4], wa: p[5], username: 'gurucontoh', sandiBaru: 'contoh123' });
  return { sandi, sandiKabid, kodeKegiatan };
};
/* Satu PDF kecil yang dipakai semua kiriman rekaan. */
window.BerkasContoh = function () {
  const isi = 'BT /F1 28 Tf 72 720 Td (RPM contoh) Tj ET';
  const obj = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>', '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>>>>>>>', '<</Length ' + isi.length + '>>stream\n' + isi + '\nendstream'];
  let t = '%PDF-1.4\n';
  const letak = obj.map((o, i) => { const x = t.length; t += (i + 1) + ' 0 obj' + o + 'endobj\n'; return x; }), x = t.length;
  t += 'xref\n0 5\n0000000000 65535 f \n' + letak.map(l => String(l).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer<</Size 5/Root 1 0 R>>\nstartxref\n' + x + '\n%%EOF';
  return { isi: Array.from(t, c => c.charCodeAt(0)), tipe: 'application/pdf', nama: 'RPM.pdf' };
};
