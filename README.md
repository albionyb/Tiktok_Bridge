# Monster Colosseum — TikTok Bridge Cloud

Paket ini menjalankan bridge TikTok LIVE di server gratis, jadi tidak perlu Termux menyala di HP.

## Rekomendasi: Render Free (paling gampang)

Render cocok karena bridge ini adalah Web Service Node.js dengan WebSocket. Batasnya: layanan gratis tidur setelah 15 menit tanpa trafik masuk, lalu bangun sekitar 1 menit saat ada koneksi baru. Game v76 mengirim ping WebSocket tiap 20 detik saat terhubung, jadi selama LIVE dan game terhubung, server terbantu tetap aktif.

### Langkah Render

1. Buat repo GitHub baru, upload isi folder ini: `server.js`, `package.json`, `render.yaml`, `README.md` (Dockerfile boleh ikut).
2. Buka Render → **New** → **Blueprint** (atau Web Service) → hubungkan repo GitHub tersebut.
3. Jika manual Web Service:
   - Runtime: **Node**
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Instance: **Free**
   - Environment Variable: `TIKTOK_USERNAME=yuarknow`
4. Setelah deploy selesai, buka `https://NAMA-SERVICE.onrender.com/health`. Hasil sehat kira-kira: `{"ok":true,...,"tiktokConnected":false}` sebelum LIVE menyala.
5. Di game **Monster_Colosseum_v76.html**, isi URL bridge dengan:

   ```text
   wss://NAMA-SERVICE.onrender.com
   ```

   Tanpa `:8765`. Klik **Hubungkan**. Koneksi pertama bisa menunggu sekitar 1 menit bila server sedang tidur.
6. Nyalakan TikTok LIVE. Bridge mencoba connect ulang tiap 15 detik bila LIVE belum menyala. Cek `/health`: `tiktokConnected:true` berarti bridge sudah membaca LIVE.

## Alternatif selalu-nyala: Oracle Cloud Always Free / Google Cloud e2-micro

Pilih ini bila tidak mau server tidur sama sekali. Setup lebih teknis: buat VM Ubuntu, install Node 20, upload folder ini, jalankan `npm install`, lalu jalankan dengan systemd/pm2. Untuk alamat aman `wss://`, pakai domain/subdomain gratis (mis. DuckDNS) + Caddy sebagai reverse proxy HTTPS ke `localhost:8765`.

Catatan Oracle: Always Free A1 setara 2 OCPU/12 GB, tetapi instance yang sangat idle selama 7 hari dapat direklamasi Oracle. Bridge kecil bisa terlihat idle bila jarang dipakai, jadi Render biasanya lebih praktis untuk pemakaian LIVE sesekali.

## Lokal / Termux

Tetap bisa:

```bash
npm install
TIKTOK_USERNAME=yuarknow npm start
```

Game lokal memakai `ws://localhost:8765` bila bridge dan game berada di HP/perangkat yang sama.

## Jika cloud gagal connect TikTok

Cek log server dan `/health` field `lastError`. Bila muncul error signing/401/403/429, IP datacenter cloud mungkin dibatasi TikTok/Euler Stream. Opsi: coba region Render lain, isi `SIGN_API_KEY` bila punya key Euler Stream, atau kembali ke Termux yang memakai IP jaringan HP.
