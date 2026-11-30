/* =====================================================================
   Masuk dengan Google (opsional). Tempel sebagai berkas skrip kedua
   bernama Google hanya bila Client ID sudah ada, karena berkas ini
   meminta izin tambahan: menghubungi layanan luar (Google).
   ===================================================================== */

/* Meminta Google memeriksa kredensial, lalu memastikan kredensial itu memang untuk portal ini. */
function periksaGoogle_(kredensial, clientId) {
  var k = String(kredensial || '');
  if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(k) || k.length > 4096) tolak_('google', 'Masuk dengan Google gagal. Coba lagi.');
  var r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(k), { muteHttpExceptions: true });
  var d = {};
  try { d = JSON.parse(r.getContentText()); } catch (x) {}
  var sah = r.getResponseCode() === 200 && d.aud === clientId && /^(https:\/\/)?accounts\.google\.com$/.test(d.iss) &&
    String(d.email_verified) === 'true' && d.email && Number(d.exp) * 1000 > Date.now();
  if (!sah) tolak_('google', 'Masuk dengan Google gagal. Coba lagi.');
  return { email: String(d.email).toLowerCase(), nama: bersih_(d.name, 100) };
}

/* Jalankan sekali dari editor untuk memberi izin sebelum versi baru diterapkan. */
function izinkanGoogle() {
  Logger.log('Tersambung ke Google: ' + UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=x', { muteHttpExceptions: true }).getResponseCode());
}
