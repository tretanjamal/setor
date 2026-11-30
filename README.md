# Rak Karya

Portal pengumpulan tagihan (RPM dan MPI) peserta Bimtek Pemanfaatan Papan Interaktif Digital (PID) Jenjang SD Kabupaten Sampang, beserta dashboard pemantauannya.

Terbit di **https://yukmain.id/karya/**. Data disimpan di Google Spreadsheet, berkas di Google Drive.

| Halaman | Alamat | Untuk |
| --- | --- | --- |
| Beranda | `/karya/` | Peserta: buka map, lihat tagihan |
| Daftar | `/karya/daftar/` | Peserta: membuat nama pengguna dan sandi |
| Map saya | `/karya/map/` | Peserta: kirim, pantau, perbaiki |
| Panduan | `/karya/panduan/` | Peserta |
| Kebijakan privasi | `/karya/privasi/` | Umum, dipakai layar persetujuan Google |
| Ringkasan | `/karya/dasbor/` | Panitia: kemajuan, rak map, pengingat WhatsApp |
| Tinjau | `/karya/dasbor/tinjau/` | Panitia: terima atau minta perbaikan |
| Peserta | `/karya/dasbor/peserta/` | Panitia: tambah, impor, atur akun, unduh CSV |
| Pengaturan | `/karya/dasbor/pengaturan/` | Panitia: tenggat, tagihan, kode kegiatan, sandi |

Coba tanpa data asli: https://yukmain.id/karya/?contoh=1

## Struktur

```
index.html  daftar/  map/  panduan/    Halaman peserta
dasbor/                                Halaman panitia
assets/css/      dasar, komponen, portal, dasbor
assets/js/inti/  alat, api, kerangka, dasbor (dipakai bersama)
assets/js/halaman/                     Satu berkas per halaman
assets/js/contoh/                      Mode contoh (menjalankan Kode.gs yang asli)
backend/Kode.gs                        Backend Apps Script
backend/Google.gs                      Masuk dengan Google (opsional)
alat/            uji, server lokal, sambung, versi
docs/pemasangan.md                     Cara menyambungkan Spreadsheet
```

## Perintah

```
node alat/uji.mjs            Uji backend
node alat/server-lokal.mjs   Jalankan di komputer sendiri
node alat/versi.mjs          Naikkan versi setelah mengubah CSS atau JS
node alat/sambung.mjs URL    Sambungkan ke Spreadsheet dan terbitkan
```

Setelah mendorong perubahan ke repo ini, jalankan ulang penerbit Yuk Main (nama repo ini tetap `setor`, alamat lama `/setor/` dialihkan ke `/karya/`): `gh workflow run terbitkan.yml --repo tretanjamal/yukmain`. Tanpa itu, perubahan baru tampil pada penerbitan harian pukul 03.00 WIB.
