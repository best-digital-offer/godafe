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

The homepage has three UI dictionaries. Speed, WiFi and ping pages have 15 separately prerendered localized URLs with translated primary content and language navigation.



## SEO launch

While the registrar transfer is pending, builds use the Vercel preview origin and noindex. The historical speed-test route is `/products/test`. The alternate English alias permanently redirects there; each translated speed, WiFi and ping page has a self-canonical and reciprocal language links.

Once the domain is actually under your control:
1. Attach godafe.com and configure DNS in Vercel.
2. Set the production environment variable `VITE_SITE_URL=https://godafe.com` and redeploy. The build generates custom-domain canonical URLs, hreflang, robots.txt and sitemap. Keep previews without this variable.
3. Confirm the exact historical URL is HTTP 200 and indexable; check localized pages and the sitemap. Unknown URLs should respond with a real 404, not redirect to the homepage. Redirect only historical URLs with equivalent replacements.
4. Verify the domain in Google Search Console, inspect the legacy URL, submit the custom-domain sitemap and check coverage, security issues, and manual actions.
5. Keep the speed-test methodology and source-linked editorial guides accurate. They contain illustrative calculations, not claims of independent lab testing.
