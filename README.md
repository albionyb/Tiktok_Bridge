# Monster Colosseum — TikTok Bridge (Cloud)

Runs the TikTok LIVE bridge on a free server, so no Termux is needed on the phone. It forwards likes, comments, gifts, follows, and shares to the game over WebSocket.

## Deploy on Render (free)

1. Create a GitHub repo and upload these files to its root: `server.js`, `package.json`, `render.yaml`, `Dockerfile`, `README.md`.
2. On Render: **New → Blueprint** → select the repo → **Apply**. `render.yaml` sets everything (Node, free plan, `TIKTOK_USERNAME=`).
3. When the deploy is **Live**, open `https://YOUR-SERVICE.onrender.com/health`. Healthy output looks like `{"ok":true,...}`.

Manual Web Service instead of Blueprint: Runtime **Node**, Build `npm install`, Start `npm start`, Instance **Free**, env `TIKTOK_USERNAME=`.

## Connect the game

In Monster Colosseum's TikTok LIVE panel, paste your Render URL (`https://YOUR-SERVICE.onrender.com` — the game converts it to `wss://`) and click **Connect** until it shows connected.

## Every LIVE

1. Start the TikTok LIVE first.
2. Open `/health` once to wake the server (free services sleep after 15 idle minutes and take ~1 minute to wake).
3. Connect from the game. The game pings every 20 seconds, keeping the server awake during the stream.

Check `/health`: `tiktokConnected:true` means the bridge is reading your LIVE.

## Billing safety

Free plan only. If the 750 free instance hours run out, the service is suspended until next month — not billed. Bandwidth beyond 5 GB is billed only when a payment method is saved, so simply don't add one. This bridge sends tiny JSON events, so usage stays far below both limits.

## Troubleshooting

- **TikTok won't connect / signing or 401/403/429 errors:** check `lastError` on `/health` and the Render logs. Cloud datacenter IPs are sometimes blocked by TikTok. Options: set a `SIGN_API_KEY` env var (Euler Stream key), or fall back to running the bridge in Termux on the phone (`ws://localhost:8765`).

## Run locally

```bash
npm install
TIKTOK_USERNAME= npm start
```
