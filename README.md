# Yuami — mobile web app

## Run
1. Install Node.js 18.17+.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Add `YOUTUBE_API_KEY` to enable music search.
5. Optional: add `GROQ_API_KEY` for the fast Groq model.
6. Run `npm run dev`.

## AI providers
- **Groq**: `https://api.groq.com/openai/v1`, model `openai/gpt-oss-20b`, free tier without a credit card, requires a server-side `GROQ_API_KEY`.
- **Free AI Gateway**: `https://free.ai.id/v1`, public service key used server-side, currently 30 requests/minute and 2 concurrent requests according to its docs. Limits may change.

No provider is unlimited. The weekly counter in the Profil tab is a browser-local UI cap (100 messages/week), not a server-enforced account quota.

## Music
Music search uses the YouTube Data API. Add `YOUTUBE_API_KEY` to Vercel Environment Variables. Search results display thumbnails and metadata only; playback is handled through a hidden YouTube embed. YouTube playback may be restricted by browser or regional availability.

## Deploy to Vercel
Push the extracted project to GitHub and import it into Vercel. Add `YOUTUBE_API_KEY`; optionally add `GROQ_API_KEY`; then redeploy. API credentials are never placed in frontend code.

## Today search
The search box on the Today tab shows results inside the app. With `GOOGLE_CSE_ID` (+ `GOOGLE_API_KEY`, or the existing `YOUTUBE_API_KEY` if Custom Search API is enabled on it) it returns Google results (free tier: 100 searches/day). Without them it falls back to Wikipedia.

## Music
The Music tab starts with a source picker: YouTube (search) and Trending (YouTube Music popular chart, region ID). The tab tint follows the cover art of the playing track.

## Android APK (background music)
Do not call `webView.onPause()` when the app goes to the background, set `mediaPlaybackRequiresUserGesture = false`, and use a foreground service so the system keeps audio alive.

## API keys (beta, personal use)
Fill your keys in `apikey.ts` in the project root (GROQ_API_KEY, YOUTUBE_API_KEY, optional GOOGLE_API_KEY + GOOGLE_CSE_ID). It is only read on the server. Vercel environment variables still work and win over the file. Keep the GitHub repo private.

## Login (username + password, no server needed)
Sign up / sign in with a username and password. Under the form there is a small addition question ("Berapa 7 + 5 ?"); the user must answer it correctly to continue. The password field has an eye button to show/hide it.

No API key, no database, no `AUTH_SECRET`, no IP ban. Accounts live in the browser's localStorage on that device (password hashed with PBKDF2, never stored in plain text), and so do the profile (name, age, role) and chats.

Limits to know: an account only exists on the device/browser where it was created, and clearing site data removes it. Because everything is client-side, this is a simple gate, not strong security. The addition question only slows down casual clicking, it is not a real bot defence (use Cloudflare Turnstile for that).

## v2.4
Foto profil, prompt kustom, dan tema dikelola di tab Profil; semuanya disimpan per akun di browser. Lihat CHANGELOG.md.
