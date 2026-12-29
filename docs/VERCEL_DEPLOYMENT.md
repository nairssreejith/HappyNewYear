# Deploying A Little Journey Into 2027 on Vercel

This experience is protected by a server-side private passcode gate. All personal photographs (`private-assets/photos/`) and character sprites (`private-assets/characters/`) live **outside** `public/` and are served exclusively through the authenticated `/api/media/[bucket]/[filename]` serverless endpoint.

## 1. Required Environment Variables

Configure these in **Vercel Project Settings -> Environment Variables** (Production & Preview):

| Variable | Required | Description |
| --- | --- | --- |
| `PRIVATE_ACCESS_PASSWORD` | **Yes** | Secret passcode Aswathy enters to unlock the journey. Server-side only — **never** prefix with `VITE_`. |
| `SESSION_SECRET` | **Recommended on Vercel** | Long random secret (32+ characters) used to sign the `HttpOnly` session cookie consistently across serverless instances. Generate with `openssl rand -hex 32`. |

## 2. Vercel Project Settings

The repository includes `vercel.json` preconfigured with:

- **Framework Preset**: `Vite`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Serverless Function Bundling**: `private-assets/{photos,characters}/**` is bundled exclusively into `api/media/[bucket]/[filename].ts` (leaving `private-assets/source-archive/**` excluded).
- **Privacy Headers**: `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and `X-Robots-Tag: noindex, nofollow`.

## 3. Private Asset Behavior & Sizing Tip

- Unauthenticated requests to `/api/media/photos/*` or `/api/media/characters/*` return `401 Unauthorized`.
- Authenticated sessions receive a signed `HttpOnly; Secure; SameSite=None; Partitioned` cookie valid for 7 days. Passwords are never saved in `localStorage` or frontend code.
- Responses from `/api/media/*` use `Cache-Control: private, max-age=3600, must-revalidate` so shared CDNs never cache private photos.
- **Performance Tip**: The current `private-assets/photos/` folder is ~105 MB. It fits inside Vercel's 250 MB unzipped serverless function limit, and resizing photos to ~1600 px WebP/JPEG later will make mobile loading and cold starts even faster.
