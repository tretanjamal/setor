# Menyambungkan Spreadsheet

Dikerjakan sekali, sekitar 5 menit, dengan akun Google yang akan menyimpan data dan berkas peserta. Sebaiknya akun khusus kegiatan, karena izin skrip mencakup seluruh Spreadsheet dan Drive akun itu.

1. Buka [sheets.new](https://sheets.new), beri nama, misalnya **Rak Karya Bimtek PID SD**. Biarkan berstatus *Dibatasi*.
2. **Ekstensi > Apps Script**. Hapus isi editor, tempel seluruh isi `backend/Kode.gs`, lalu simpan (Ctrl+S).
3. Pilih fungsi **pasang**, klik **Jalankan**, dan setujui izinnya. Pada layar "Google belum memverifikasi aplikasi ini": **Lanjutan > Buka**.
4. Kotak di Spreadsheet (atau Log eksekusi) menampilkan **sandi panitia** dan **kode kegiatan**. Catat, lalu tekan OK. Sandi hanya tampil sekali. Bila hilang, pakai menu **Rak Karya > Buat sandi baru untuk panitia**.
5. **Terapkan > Deployment baru > Aplikasi web**. Jalankan sebagai **Saya**, akses **Siapa saja**. Salin URL yang berakhiran `/exec`.
6. Di folder proyek: `node alat/sambung.mjs URL`. Perintah ini memeriksa bahwa data tertutup tanpa login, menyimpan alamat, lalu menerbitkan.

Setelah mengubah `Kode.gs`: **Terapkan > Kelola deployment > Edit > Versi baru**. Jangan membuat deployment baru, karena alamatnya berubah.

## Mengganti sandi lewat Spreadsheet

Ketik sandi baru di kolom **sandi_baru**, lalu tekan Enter. Sel langsung kosong lagi, tandanya sandi sudah diganti. Sandi tidak pernah tersimpan sebagai teks.

- Tab **Admin**: panitia dan Kabid SD, minimal 8 karakter. Akun baru cukup ditulis di baris kosong (pengguna, nama, sandi_baru). Bawaannya hanya melihat. Isi kolom peran dengan `admin` untuk hak penuh.
- Tab **Peserta**: minimal 6 karakter.

## Masuk dengan Google (opsional)

1. [Google Cloud Console](https://console.cloud.google.com/): buat proyek, isi layar persetujuan OAuth (External, lalu Publish), buat **OAuth client ID** jenis Web application dengan Authorized JavaScript origin `https://yukmain.id`.
2. Di editor Apps Script tambahkan berkas **Google**, tempel isi `backend/Google.gs`, jalankan **izinkanGoogle** dan setujui izinnya.
3. Terapkan versi baru, lalu isi Client ID di tab **Pengaturan**, baris `google_client_id`. Kosongkan untuk mematikan tombolnya.
