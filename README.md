# Monster Colosseum — TikTok Bridge (Railway)

Runs the TikTok LIVE bridge on Railway's free plan — no credit card. It forwards likes, comments, gifts, follows, and shares to the game over WebSocket. The TikTok connection only runs while the game is connected, so the service sleeps when idle and the free $1/month credit lasts.

## Deploy

1. Sign in at railway.com with GitHub (no card asked).
2. **New Project → Deploy from GitHub repo** → pick this repo. Railway detects Node and runs `npm start` automatically.
3. Open the service → **Settings → Networking → Generate Domain**. Your URL looks like `https://your-service.up.railway.app`.
4. Optional: **Variables** → add `TIKTOK_USERNAME` (defaults to `yuarknow`).
5. Open `https://your-service.up.railway.app/health` — healthy output looks like `{"ok":true,...}`.

New accounts start on a 30-day trial with $5 credit. When it ends, switch to the **Free plan** (Plans page) and redeploy — it gives $1 of usage credit every month, forever, still no card. If the credit runs out, services stop until next month; nothing is billed.

## Connect the game

In Monster Colosseum's TikTok LIVE panel, paste your Railway URL (`https://your-service.up.railway.app` — the game converts it to `wss://`) and click **Connect** until it shows connected.

## Every LIVE

1. Start the TikTok LIVE first.
2. Connect from the game. Connecting wakes the bridge, which then connects to TikTok within a few seconds.
3. Check `/health`: `tiktokConnected:true` means the bridge is reading your LIVE.

Free services sleep after 5–10 minutes without outbound traffic and wake on the next request, so the first connect may take a few seconds.

## Troubleshooting

- **TikTok won't connect / signing or 401/403/429 errors:** check `lastError` on `/health` and the Railway logs. Cloud datacenter IPs are sometimes blocked by TikTok. Options: set a `SIGN_API_KEY` variable (Euler Stream key), or fall back to running the bridge in Termux on the phone (`ws://localhost:8765`).
- **Service stopped mid-month:** the $1 credit is used up; it resumes next month. Usage only accrues while the game is connected.

## Run locally

```bash
npm install
TIKTOK_USERNAME=yuarknow npm start
```
