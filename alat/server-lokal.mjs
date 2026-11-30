/* Server lokal: node alat/server-lokal.mjs lalu buka http://localhost:5178/karya/
   Situs dilayani di /karya/ seperti di yukmain.id. /api menjalankan backend/Kode.gs di atas tiruan Google. */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import '../assets/js/contoh/gas-tiruan.js';

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), PORT = Number(process.env.PORT) || 5178;
const JENIS = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.gs': 'text/plain' };
const mesin = GasTiruan(fs.readFileSync(path.join(AKAR, 'backend/Kode.gs'), 'utf8'));
mesin.pasang();
mesin.akunKabid();
console.log(mesin.log.join('\n'));

http.createServer((minta, balas) => {
  const url = new URL(minta.url, 'http://localhost');
  if (url.pathname === '/api' && minta.method === 'POST') {
    const isi = [];
    minta.on('data', d => isi.push(d));
    minta.on('end', () => { balas.setHeader('Content-Type', 'application/json'); balas.end(JSON.stringify(mesin.kirim(Buffer.concat(isi).toString('utf8')))); });
    return;
  }
  if (!url.pathname.startsWith('/karya/')) { balas.writeHead(302, { Location: '/karya/' }); return balas.end(); }
  let f = path.join(AKAR, decodeURIComponent(url.pathname.slice(7)));
  if (!f.startsWith(AKAR)) { balas.writeHead(403); return balas.end(); }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { balas.writeHead(404); return balas.end('Tidak ada'); }
  balas.setHeader('Content-Type', (JENIS[path.extname(f)] || 'application/octet-stream') + '; charset=utf-8');
  balas.setHeader('Cache-Control', 'no-store');
  // Di server lokal, portal memakai backend tiruan bila API_URL masih kosong.
  if (f.endsWith('config.js')) return balas.end(fs.readFileSync(f, 'utf8').replace(/API_URL: '[^']*'/, "API_URL: '/api'"));
  fs.createReadStream(f).pipe(balas);
}).listen(PORT, '127.0.0.1', () => console.log('http://localhost:' + PORT + '/karya/'));
