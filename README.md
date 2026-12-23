# Godafe

Internet speed test and network tools deployed entirely on Vercel.

## Run locally

```sh
npm run dev
```

In a second terminal, run `npm run dev:server`. Vite proxies the `/api/backend/` test requests to the local Node server. Run `npm run build` to create the production site in `dist/`.

## Production

Vercel serves the React site and the `/api/backend/*` test endpoints from the same deployment. Each transfer request uses a 4 MiB chunk to remain under Vercel Functions' default 4.5 MiB request and response limits. This keeps the speed test entirely on Vercel; serverless compute and platform bandwidth can affect results compared with a dedicated regional speed-test server.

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

