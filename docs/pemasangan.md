# Menyambungkan Spreadsheet

Dikerjakan sekali, sekitar 5 menit, dengan akun Google yang akan menyimpan data dan berkas peserta. Sebaiknya akun khusus kegiatan, karena izin skrip mencakup seluruh Spreadsheet dan Drive akun itu.

1. Buka [sheets.new](https://sheets.new), beri nama, misalnya **Rak Karya Bimtek PID SD**. Biarkan berstatus *Dibatasi*.
2. **Ekstensi > Apps Script**. Hapus isi editor, tempel seluruh isi `backend/Kode.gs`, lalu simpan (Ctrl+S).
3. Pilih fungsi **pasang**, klik **Jalankan**, dan setujui izinnya. Pada layar "Google belum memverifikasi aplikasi ini": **Lanjutan > Buka**.
4. Kotak di Spreadsheet (atau Log eksekusi) menampilkan **sandi panitia** dan **kode kegiatan**. Catat, lalu tekan OK. Sandi hanya tampil sekali. Bila hilang, pakai menu **Rak Karya > Buat sandi baru untuk panitia**.
5. **Terapkan > Deployment baru > Aplikasi web**. Jalankan sebagai **Saya**, akses **Siapa saja**. Salin URL yang berakhiran `/exec`.
6. Di folder proyek: `node alat/sambung.mjs URL`. Perintah ini memeriksa bahwa data tertutup tanpa login, menyimpan alamat, lalu menerbitkan.

Setelah mengubah `Kode.gs`: **Terapkan > Kelola deployment > Edit > Versi baru**. Jangan membuat deployment baru, karena alamatnya berubah.
