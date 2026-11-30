/* Tiruan layanan Google (Spreadsheet, Drive, Cache, dan lainnya) dalam memori.
   Dipakai alat/uji.mjs, server lokal, dan mode contoh, sehingga yang berjalan tetap backend/Kode.gs yang asli. */
(function (global) {
  'use strict';

  function sha256(byte) {
    const K = [], H = [];
    for (let n = 2, i = 0; i < 64; n++) {
      let prima = true;
      for (let f = 2; f * f <= n; f++) if (n % f === 0) { prima = false; break; }
      if (!prima) continue;
      if (i < 8) H[i] = (Math.sqrt(n) % 1) * 4294967296 | 0;
      K[i++] = (Math.cbrt(n) % 1) * 4294967296 | 0;
    }
    const m = byte.concat([128]);
    while (m.length % 64 !== 56) m.push(0);
    const bit = byte.length * 8;
    for (let i = 7; i >= 0; i--) m.push(Math.floor(bit / Math.pow(2, i * 8)) & 255);
    const w = [], r = (x, n) => (x >>> n) | (x << (32 - n));
    for (let o = 0; o < m.length; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = (m[o + i * 4] << 24) | (m[o + i * 4 + 1] << 16) | (m[o + i * 4 + 2] << 8) | m[o + i * 4 + 3];
      for (let i = 16; i < 64; i++) {
        const a = w[i - 15], b = w[i - 2];
        w[i] = (w[i - 16] + (r(a, 7) ^ r(a, 18) ^ (a >>> 3)) + w[i - 7] + (r(b, 17) ^ r(b, 19) ^ (b >>> 10))) | 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      [a, b, c, d, e, f, g, h].forEach((v, i) => { H[i] = (H[i] + v) | 0; });
    }
    const hasil = [];
    H.forEach(v => { for (let s = 24; s >= 0; s -= 8) { const x = (v >>> s) & 255; hasil.push(x > 127 ? x - 256 : x); } });
    return hasil;
  }

  const ABJAD = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function kodeB64(byte) {
    let h = '';
    for (let i = 0; i < byte.length; i += 3) {
      const a = byte[i] & 255, b = byte[i + 1] & 255, c = byte[i + 2] & 255;
      h += ABJAD[a >> 2] + ABJAD[((a & 3) << 4) | (b >> 4)] + (i + 1 < byte.length ? ABJAD[((b & 15) << 2) | (c >> 6)] : '=') + (i + 2 < byte.length ? ABJAD[c & 63] : '=');
    }
    return h;
  }
  function bukaB64(t) {
    const bin = atob(t), h = new Array(bin.length);
    for (let i = 0; i < bin.length; i++) { const x = bin.charCodeAt(i); h[i] = x > 127 ? x - 256 : x; }
    return h;
  }

  function buat(simpanan) {
    const s = simpanan || { lembar: {}, prop: {}, cache: {}, berkas: {}, folder: {} };
    const log = [];
    let terkunci = false;
    const uuid = () => global.crypto.randomUUID();

    // Di Spreadsheet asli teks berawalan "=" menjadi rumus. Di sini ditolak supaya ketahuan saat diuji.
    function sel(v) {
      if (typeof v === 'string' && /^=/.test(v)) throw new Error('RUMUS MASUK KE SEL: ' + v);
      return v;
    }
    function bungkus(nama) {
      const d = s.lembar[nama];
      const l = {
        getName: () => nama,
        getLastRow: () => { let n = d.isi.length; while (n && d.isi[n - 1].every(v => v === '')) n--; return n; },
        getLastColumn: () => Math.max(0, ...d.isi.map(b => b.length)),
        getMaxRows: () => d.maks,
        insertRowsAfter: (n, j) => { d.maks += j; },
        setFrozenRows: () => l,
        getDataRange: () => l.getRange(1, 1, Math.max(1, l.getLastRow()), Math.max(1, l.getLastColumn())),
        getRange: (b, k, nb, nk) => {
          if (nb < 1 || nk < 1) throw new Error('The number of rows in the range must be at least 1.');
          if (b + nb - 1 > d.maks) throw new Error('Those rows are out of bounds.');
          const r = {
            getSheet: () => l, getRow: () => b, getColumn: () => k, getLastRow: () => b + nb - 1, getLastColumn: () => k + nk - 1, setNote: () => r,
            getDisplayValues: () => r.getValues().map(x => x.map(String)),
            getValues: () => Array.from({ length: nb }, (_, i) => Array.from({ length: nk }, (_, j) => { const v = (d.isi[b - 1 + i] || [])[k - 1 + j]; return v === undefined ? '' : v; })),
            setValues: v => {
              if (v.length !== nb || v.some(x => x.length !== nk)) throw new Error('The number of rows or columns does not match.');
              v.forEach((x, i) => {
                while (d.isi.length < b + i) d.isi.push([]);
                const t = d.isi[b - 1 + i];
                while (t.length < k - 1 + nk) t.push('');
                x.forEach((y, j) => { t[k - 1 + j] = sel(y); });
              });
              return r;
            },
            setNumberFormat: () => r, setFontWeight: () => r, setBackground: () => r
          };
          return r;
        }
      };
      return l;
    }
    const buku = {
      getId: () => 'buku-tiruan', toast: t => log.push('toast: ' + t), setSpreadsheetTimeZone: () => {},
      getSheetByName: n => s.lembar[n] ? bungkus(n) : null,
      insertSheet: n => { s.lembar[n] = { isi: [], maks: 1000 }; return bungkus(n); }
    };
    const blob = (isi, tipe, nama) => ({ getBytes: () => isi, getContentType: () => tipe, getName: () => nama });
    const berkas = id => ({ getId: () => id, getBlob: () => blob(s.berkas[id].isi, s.berkas[id].tipe, s.berkas[id].nama), setTrashed: () => { delete s.berkas[id]; } });
    const folder = id => ({
      getId: () => id,
      createFolder: n => { const i = 'folder-' + (Object.keys(s.folder).length + 1); s.folder[i] = n; return folder(i); },
      createFile: b => { const i = uuid(); s.berkas[i] = { isi: b.getBytes(), tipe: b.getContentType(), nama: b.getName() }; return berkas(i); }
    });

    const layanan = {
      SpreadsheetApp: { getActiveSpreadsheet: () => buku, openById: () => buku, flush: () => {}, getUi: () => { throw new Error('Tidak ada tampilan'); } },
      PropertiesService: { getScriptProperties: () => ({ getProperty: k => s.prop[k] || null, setProperty: (k, v) => { s.prop[k] = v; } }) },
      CacheService: { getScriptCache: () => ({
        get: k => { const c = s.cache[k]; return c && c.habis > Date.now() ? c.v : null; },
        put: (k, v, d) => { s.cache[k] = { v: String(v), habis: Date.now() + d * 1000 }; },
        remove: k => { delete s.cache[k]; }
      }) },
      LockService: { getScriptLock: () => ({
        tryLock: () => { if (terkunci) throw new Error('KUNCI DIPAKAI DUA KALI'); terkunci = true; return true; },
        releaseLock: () => { terkunci = false; }
      }) },
      Utilities: {
        getUuid: uuid, base64Encode: kodeB64, base64Decode: bukaB64, newBlob: blob,
        DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 }, computeDigest: (a, t) => sha256(Array.from(new TextEncoder().encode(t))),
        computeHmacSha256Signature: (isi, kunci) => {
          const B = t => Array.from(new TextEncoder().encode(t)), p = a => a.map(x => x & 255);
          let k = B(kunci);
          if (k.length > 64) k = p(sha256(k));
          while (k.length < 64) k.push(0);
          return sha256(k.map(x => x ^ 0x5c).concat(p(sha256(k.map(x => x ^ 0x36).concat(B(isi))))));
        },
        formatDate: (w, z, pola) => {
          const t = new Date(w.getTime() + 7 * 3600000).toISOString();
          return pola === 'yyyy-MM-dd' ? t.slice(0, 10) : t.slice(0, 10) + ' ' + t.slice(11, 19);
        }
      },
      DriveApp: {
        createFolder: n => folder('akar').createFolder(n),
        getFolderById: i => { if (!s.folder[i]) throw new Error('Folder hilang'); return folder(i); },
        getFileById: i => { if (!s.berkas[i]) throw new Error('Berkas hilang'); return berkas(i); }
      },
      ContentService: { MimeType: { JSON: 1 }, createTextOutput: t => ({ isi: t, setMimeType() { return this; } }) },
      // Kredensial tiruan: teks JSON yang ditaruh di globalThis.KREDENSIAL_GOOGLE.
      UrlFetchApp: { fetch: u => { const d = (global.KREDENSIAL_GOOGLE || {})[decodeURIComponent(u.split('id_token=')[1])]; return { getResponseCode: () => d ? 200 : 400, getContentText: () => JSON.stringify(d || { error: 'invalid_token' }) }; } },
      Logger: { log: t => log.push(String(t)) }
    };
    return { layanan, simpanan: s, log };
  }

  /* Menjalankan Kode.gs di atas tiruan. */
  global.GasTiruan = function (kode, simpanan) {
    const g = buat(simpanan), nama = Object.keys(g.layanan);
    const f = new Function(...nama, kode + '\n;return { doPost: doPost, doGet: doGet, pasang: pasang, sandiBaru: sandiBaru, akunKabid: akunKabid, onEdit: onEdit };')(...nama.map(n => g.layanan[n]));
    return {
      pasang: f.pasang, sandiBaru: f.sandiBaru, akunKabid: f.akunKabid, simpanan: g.simpanan, log: g.log,
      buka: () => JSON.parse(f.doGet().isi),
      // Meniru orang mengetik di sel, termasuk pemicu onEdit. tanpaPemicu untuk aplikasi yang tidak memicunya.
      ketik: (tab, baris, kolom, nilai, tanpaPemicu) => {
        const l = g.layanan.SpreadsheetApp.getActiveSpreadsheet().getSheetByName(tab), r = l.getRange(baris, kolom, 1, 1);
        r.setValues([[nilai]]);
        if (!tanpaPemicu) f.onEdit({ range: r, source: g.layanan.SpreadsheetApp.getActiveSpreadsheet() });
      },
      kirim: o => JSON.parse(f.doPost({ postData: { contents: typeof o === 'string' ? o : JSON.stringify(o) } }).isi)
    };
  };
})(globalThis);
