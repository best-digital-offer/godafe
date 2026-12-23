# Godafe

Internet speed test: a static React site plus a separate test server.

## Run a full test locally

```sh
npm run build
STATIC_DIR=dist node server/index.mjs   # http://localhost:8080
```

`npm run dev` serves the site only. Without a test server the app runs a clearly labelled
**limited test** (download and latency against the page host, no upload).

## Production

1. **Site**: deploy this Vite project to Vercel. `vercel.json` rewrites clean tool and guide URLs to the SPA entry point.
2. **Current shared test server**: `https://godafe-speedtest.onrender.com` is connected in `public/servers.json`. It is on Render's free plan for initial live verification. Free services spin down after 15 minutes idle, so the first test after inactivity can be delayed; use an always-on paid or dedicated test server for a production launch.
3. **Test servers**: run `server/` on machines with a fast, unmetered uplink, one per region.
   Do not put them behind a caching or compressing proxy, and do not use the static host for this.
   ```sh
   docker build -t godafe-server server
   docker run -d -p 8080:8080 -e ALLOWED_ORIGINS=https://godafe.com godafe-server
   ```
   The speed-test service is separate from the Vercel static deployment. Configure `public/servers.json` with one or more real HTTPS server URLs before claiming full upload/download testing in production. Until a reachable server is configured, the UI reports a limited test and skips upload.
   Put TLS in front of each test server (Caddy, nginx or similar), because an HTTPS page cannot call an HTTP server.
   With nginx, set `proxy_buffering off`, `proxy_request_buffering off`, `gzip off` and
   `client_max_body_size 64m`.
4. **Connect them** by editing `servers.json` on the static host. No rebuild is needed.
   The app pings every entry and uses the one with the lowest latency.
   ```json
   [
     {
       "id": "fra",
       "name": "Frankfurt",
       "location": "Germany",
       "downloadUrl": "https://fra.example.com/backend/garbage",
       "uploadUrl": "https://fra.example.com/backend/empty",
       "pingUrl": "https://fra.example.com/backend/empty",
       "ipUrl": "https://fra.example.com/backend/getIP"
     }
   ]
   ```

The endpoints follow LibreSpeed, so existing LibreSpeed backends work too: point the URLs at
`garbage.php`, `empty.php` and `getIP.php`, with CORS enabled.

Server options (ISP lookup, proxy headers, limits) are listed at the top of `server/index.mjs`.

## How results are calculated

Settings are in `src/engine/config.ts`.

| Metric | Method |
| --- | --- |
| Download | 6 parallel streams for 10 s, first 1.5 s discarded, average payload throughput |
| Upload | 4 parallel streams of random data for 10 s, first 2 s discarded |
| Ping | Median of 20 HTTP round trips on a warm connection |
| Jitter | Mean absolute difference between consecutive round trips |

Figures are payload throughput, with no added factor for protocol overhead.

## Languages

Dictionaries live in `src/i18n`. The selector switches language on the same URL, so there are no
`hreflang` tags yet. Add them, with sitemap entries, once each language has its own prerendered URL
(such as `/es/`).

