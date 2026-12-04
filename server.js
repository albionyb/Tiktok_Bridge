// Monster Colosseum — TikTok LIVE Bridge (cloud-ready)
// Render/Oracle/GCP: set env TIKTOK_USERNAME=yuarknow (tanpa @ juga boleh).
// Game menghubungkan ke wss://alamat-server (Render) atau ws://localhost:8765 (lokal/Termux).
const http = require('http');
const WebSocket = require('ws');
const lib = require('tiktok-live-connector');

const Conn = lib.TikTokLiveConnection || lib.WebcastPushConnection;
const PORT = Number(process.env.PORT || 8765);
const HOST = process.env.HOST || '0.0.0.0';
const USERNAME = String(process.env.TIKTOK_USERNAME || process.argv[2] || 'yuarknow').replace(/^@/, '').trim();
const SIGN_API_KEY = process.env.SIGN_API_KEY || process.env.EULER_API_KEY || undefined;

if (!USERNAME) {
  console.error('TIKTOK_USERNAME kosong. Contoh: TIKTOK_USERNAME=yuarknow npm start');
  process.exit(1);
}

const startedAt = Date.now();
let tiktokConnected = false;
let connecting = false;
let reconnectTimer = null;
let lastError = '';
let lastEventAt = 0;
let pingsReceived = 0;

function health() {
  return {
    ok: true,
    service: 'monster-colosseum-tiktok-bridge',
    username: USERNAME,
    tiktokConnected,
    connecting,
    wsClients: wss ? wss.clients.size : 0,
    pingsReceived,
    lastEventAt: lastEventAt ? new Date(lastEventAt).toISOString() : null,
    lastError: lastError || null,
    uptimeSec: Math.floor((Date.now() - startedAt) / 1000),
  };
}

const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    res.end(JSON.stringify(health()));
    return;
  }
  if (req.url === '/') {
    res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Monster Colosseum TikTok Bridge aktif. Cek /health untuk status. Game memakai WebSocket di alamat yang sama (wss://...).\n');
    return;
  }
  res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
  res.end('not found\n');
});

const wss = new WebSocket.Server({ server });

function sendTo(ws, obj) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(obj));
}
function broadcast(obj) {
  const msg = JSON.stringify(obj);
  wss.clients.forEach((c) => {
    if (c.readyState === WebSocket.OPEN) c.send(msg);
  });
}
function broadcastStatus() {
  broadcast({ type: 'status', tiktokConnected, username: USERNAME });
}

wss.on('connection', (ws, req) => {
  ws.isAlive = true;
  console.log('Game terhubung dari', req.socket.remoteAddress || 'unknown');
  sendTo(ws, { type: 'status', tiktokConnected, username: USERNAME });
  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('message', (raw) => {
    // Client hanya boleh ping. Event game tidak bisa disuntikkan dari client.
    try {
      const msg = JSON.parse(String(raw));
      if (msg && msg.type === 'ping') {
        pingsReceived += 1;
        sendTo(ws, { type: 'pong', t: Date.now(), tiktokConnected });
      }
    } catch (_) {}
  });
  ws.on('close', () => console.log('Game terputus'));
});

// Heartbeat server->game. Game v72 juga mengirim {type:"ping"} tiap 20 detik,
// yang membantu layanan gratis seperti Render tetap aktif selama LIVE.
const heartbeat = setInterval(() => {
  wss.clients.forEach((ws) => {
    if (ws.isAlive === false) return ws.terminate();
    ws.isAlive = false;
    try { ws.ping(); } catch (_) {}
  });
}, 30000);

const uid = (d) => (d && d.user && d.user.uniqueId) || (d && d.uniqueId) || 'anon';
function emit(obj) {
  lastEventAt = Date.now();
  broadcast(obj);
}

const options = { enableExtendedGiftInfo: true };
if (SIGN_API_KEY) options.signApiKey = SIGN_API_KEY;
const tiktok = new Conn(USERNAME, options);

tiktok.on('chat', (d) => {
  console.log('chat', uid(d) + ':', d.comment);
  emit({ type: 'comment', user: uid(d), text: d.comment });
});
tiktok.on('like', (d) => emit({ type: 'like', count: d.likeCount || 1 }));
tiktok.on('follow', (d) => emit({ type: 'follow', user: uid(d) }));
tiktok.on('share', (d) => emit({ type: 'share', user: uid(d) }));
tiktok.on('gift', (d) => {
  const gd = d.giftDetails || {};
  const giftType = gd.giftType !== undefined ? gd.giftType : d.giftType;
  if (giftType === 1 && d.repeatEnd === false) return; // gift beruntun dihitung saat selesai
  const coins = (gd.diamondCount || d.diamondCount || 1) * (d.repeatCount || 1);
  const name = gd.giftName || d.giftName || 'Gift';
  console.log('gift', uid(d), name, coins);
  emit({ type: 'gift', user: uid(d), name, coins });
});
tiktok.on('connected', () => {
  tiktokConnected = true;
  lastError = '';
  console.log('Terhubung ke LIVE', USERNAME);
  broadcastStatus();
});
tiktok.on('disconnected', () => {
  tiktokConnected = false;
  console.log('TikTok terputus; reconnect dijadwalkan');
  broadcastStatus();
  scheduleReconnect(5000);
});
tiktok.on('error', (e) => {
  lastError = String((e && e.message) || e || 'error');
  console.log('TikTok error:', lastError);
});

function scheduleReconnect(ms) {
  if (reconnectTimer) return;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connectTikTok();
  }, ms);
}

async function connectTikTok() {
  if (connecting || tiktokConnected) return;
  connecting = true;
  try {
    await tiktok.connect();
    tiktokConnected = true;
    lastError = '';
    console.log('Terhubung ke LIVE', USERNAME);
    broadcastStatus();
  } catch (e) {
    tiktokConnected = false;
    lastError = String((e && e.message) || e || 'gagal connect');
    console.log('Gagal connect TikTok:', lastError, '- coba lagi 15 dtk');
    broadcastStatus();
    scheduleReconnect(15000);
  } finally {
    connecting = false;
  }
}

server.listen(PORT, HOST, () => {
  console.log(`Bridge aktif di http://${HOST}:${PORT} (health: /health)`);
  console.log(`TikTok username: @${USERNAME}`);
  console.log('Game cloud: pakai wss://alamat-server (tanpa port) bila memakai Render/HTTPS.');
  connectTikTok();
});

function shutdown() {
  clearInterval(heartbeat);
  if (reconnectTimer) clearTimeout(reconnectTimer);
  try { tiktok.disconnect && tiktok.disconnect(); } catch (_) {}
  wss.close(() => server.close(() => process.exit(0)));
  setTimeout(() => process.exit(0), 1500).unref();
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
