import { randomBytes } from "node:crypto";

const oneMiB = randomBytes(1024 * 1024);

function headers(res) {
  res.setHeader("Cache-Control", "no-store, no-transform");
  res.setHeader("Timing-Allow-Origin", "*");
  res.setHeader("X-Content-Type-Options", "nosniff");
}

function empty(res) {
  res.statusCode = 204;
  res.setHeader("Content-Length", "0");
  res.end();
}

async function discard(req) {
  for await (const _chunk of req) {
    // The test measures bytes sent by the browser. Data is intentionally discarded.
  }
}

export default async function speedTest(req, res) {
  headers(res);
  const url = new URL(req.url || "/", "http://localhost");
  const endpoint = url.pathname.split("/").pop();

  if (endpoint === "empty" && req.method === "GET") return empty(res);
  if (endpoint === "empty" && req.method === "POST") {
    try {
      await discard(req);
      return empty(res);
    } catch {
      res.statusCode = 400;
      return res.end();
    }
  }

  if (endpoint === "garbage" && (req.method === "GET" || req.method === "HEAD")) {
    const mib = Math.min(Math.max(Number(url.searchParams.get("ckSize")) || 4, 1), 4);
    const body = Buffer.concat(Array.from({ length: mib }, () => oneMiB));
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/octet-stream");
    res.setHeader("Content-Length", String(body.length));
    return req.method === "HEAD" ? res.end() : res.end(body);
  }

  if (endpoint === "getIP" && req.method === "GET") {
    const forwarded = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    return res.end(JSON.stringify({ processedString: forwarded, rawIspInfo: "" }));
  }

  if (endpoint === "healthz" && req.method === "GET") {
    res.statusCode = 200;
    return res.end("ok");
  }

  res.statusCode = 405;
  res.setHeader("Allow", endpoint === "empty" ? "GET, POST" : "GET, HEAD");
  res.end();
}

