/**
 * Godafe speed test server. No required dependencies, LibreSpeed-compatible paths.
 *
 *   PORT             listen port (default 8080)
 *   ALLOWED_ORIGINS  comma-separated origins allowed to use this server (default *)
 *   STATIC_DIR       optional folder with the built site, for single-machine setups
 *   TRUST_PROXY      "1" to read the client IP and location from Cloudflare/proxy headers.
 *                    Only enable it when the server cannot be reached directly.
 *   MAX_PER_IP       concurrent transfers allowed per IP (default 24)
 *   ASN_DB           optional path to a GeoLite2-ASN.mmdb file for ISP names
 *                    (requires: npm install maxmind)
 */
import { randomBytes } from "node:crypto";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import http from "node:http";
import path from "node:path";

const PORT = Number(process.env.PORT) || 8080;
const ORIGINS = (process.env.ALLOWED_ORIGINS || "*").split(",").map((s) => s.trim());
const STATIC_DIR = process.env.STATIC_DIR && path.resolve(process.env.STATIC_DIR);
const TRUST_PROXY = process.env.TRUST_PROXY === "1";
const MAX_PER_IP = Number(process.env.MAX_PER_IP) || 24;
const MAX_UPLOAD = 64 * 1024 * 1024;
const CHUNK = randomBytes(1024 * 1024);

let asnDb = null;
if (process.env.ASN_DB) {
  const { default: maxmind } = await import("maxmind");
  asnDb = await maxmind.open(process.env.ASN_DB);
}

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
};

const active = new Map();

function clientIp(req) {
  const forwarded =
    TRUST_PROXY &&
    (req.headers["cf-connecting-ip"] || req.headers["x-forwarded-for"]?.split(",")[0].trim());
  return (forwarded || req.socket.remoteAddress || "").replace(/^::ffff:/, "");
}

/** Reserves a transfer slot for this IP and releases it when the response closes. */
function reserve(req, res) {
  const ip = clientIp(req);
  const count = active.get(ip) || 0;
  if (count >= MAX_PER_IP) {
    res.writeHead(429, { "Retry-After": "5" }).end();
    return false;
  }
  active.set(ip, count + 1);
  res.once("close", () => {
    const left = active.get(ip) - 1;
    if (left > 0) active.set(ip, left);
    else active.delete(ip);
  });
  return true;
}

function setCommonHeaders(req, res) {
  const origin = req.headers.origin;
  if (ORIGINS.includes("*")) res.setHeader("Access-Control-Allow-Origin", "*");
  else {
    res.setHeader("Vary", "Origin");
    if (origin && ORIGINS.includes(origin)) res.setHeader("Access-Control-Allow-Origin", origin);
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, HEAD, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Max-Age", "7200");
  res.setHeader("Timing-Allow-Origin", "*");
  res.setHeader("Cache-Control", "no-store, no-transform");
}

function garbage(req, res, url) {
  if (!reserve(req, res)) return;
  let left = Math.min(Math.max(Number(url.searchParams.get("ckSize")) || 4, 1), 1024);
  res.writeHead(200, {
    "Content-Type": "application/octet-stream",
    "Content-Length": left * CHUNK.length,
  });
  if (req.method === "HEAD") return res.end();
  const pump = () => {
    while (left > 0 && !res.destroyed) {
      left--;
      if (!res.write(CHUNK)) return res.once("drain", pump);
    }
    res.end();
  };
  pump();
}

function empty(req, res) {
  if (req.method === "POST" && !reserve(req, res)) return;
  let received = 0;
  req.on("data", (d) => {
    received += d.length;
    if (received > MAX_UPLOAD) req.destroy();
  });
  req.on("end", () => res.writeHead(200, { "Content-Length": 0 }).end());
}

function getIP(req, res) {
  const ip = clientIp(req);
  const info = {};
  const asn = asnDb?.get(ip);
  if (asn?.autonomous_system_organization) info.org = asn.autonomous_system_organization;
  if (TRUST_PROXY) {
    if (req.headers["cf-ipcity"]) info.city = String(req.headers["cf-ipcity"]);
    if (req.headers["cf-ipcountry"]) info.country = String(req.headers["cf-ipcountry"]);
  }
  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ processedString: ip, rawIspInfo: Object.keys(info).length ? info : "" }));
}

async function serveStatic(req, res, pathname) {
  const file = path.resolve(STATIC_DIR, `.${pathname === "/" ? "/index.html" : pathname}`);
  if (!file.startsWith(STATIC_DIR + path.sep)) return res.writeHead(403).end();
  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) return res.writeHead(404).end("Not found");
  res.writeHead(200, {
    "Content-Type": TYPES[path.extname(file)] || "application/octet-stream",
    "Content-Length": info.size,
    "Cache-Control": "no-cache",
  });
  if (req.method === "HEAD") return res.end();
  createReadStream(file).pipe(res);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    const pathname = decodeURIComponent(url.pathname);
    setCommonHeaders(req, res);
    if (req.method === "OPTIONS") return res.writeHead(204).end();
    switch (pathname.replace(/\.php$/, "")) {
      case "/backend/garbage":
        return garbage(req, res, url);
      case "/backend/empty":
        return empty(req, res);
      case "/backend/getIP":
        return getIP(req, res);
      case "/healthz":
        return res.writeHead(200).end("ok");
    }
    if (STATIC_DIR && (req.method === "GET" || req.method === "HEAD"))
      return await serveStatic(req, res, pathname);
    res.writeHead(404).end();
  } catch {
    if (!res.headersSent) res.writeHead(400);
    res.end();
  }
});

server.keepAliveTimeout = 30_000;
server.requestTimeout = 60_000;
server.listen(PORT, () => console.log(`Godafe speed test server listening on :${PORT}`));
