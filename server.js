'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT) || 8080;
const ROOT = __dirname;
const PROJECT_ID = process.env.GOOGLE_CLOUD_PROJECT || '';
const DATABASE_ID = process.env.FIRESTORE_DATABASE_ID || 'christmas-gem-db';
const LOCAL_DEV_STORE = process.env.LOCAL_DEV_STORE === '1';

const FIRESTORE_BASE = PROJECT_ID
  ? `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents`
  : '';
const METADATA_TOKEN_URL = 'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token';

const ID_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const ID_LENGTH = 8;
const CARD_ID_RE = /^[a-z0-9]{6,12}$/;

const MAX_BODY_BYTES = 2048;
const MAX_CACHE_ENTRIES = 5000;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_CREATES = 15;
const MAX_RATE_BUCKETS = 10000;

// Load static assets into RAM once at startup (zero disk I/O per request)
const STATIC_ASSETS = {
  '/index.html': {
    body: fs.readFileSync(path.join(ROOT, 'index.html')),
    type: 'text/html; charset=utf-8',
    cache: 'no-cache'
  },
  '/style.css': {
    body: fs.readFileSync(path.join(ROOT, 'style.css')),
    type: 'text/css; charset=utf-8',
    cache: 'public, max-age=300'
  },
  '/app.js': {
    body: fs.readFileSync(path.join(ROOT, 'app.js')),
    type: 'application/javascript; charset=utf-8',
    cache: 'public, max-age=300'
  }
};

const INDEX_HTML_TEMPLATE = STATIC_ASSETS['/index.html'].body.toString('utf8');

// Simple in-memory LRU cache to shield Firestore from viral traffic spikes
const cardCache = new Map();

function cacheGet(id) {
  if (!cardCache.has(id)) return null;
  const val = cardCache.get(id);
  cardCache.delete(id);
  cardCache.set(id, val);
  return val;
}

function cacheSet(id, card) {
  if (cardCache.has(id)) cardCache.delete(id);
  cardCache.set(id, card);
  if (cardCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = cardCache.keys().next().value;
    cardCache.delete(oldestKey);
  }
}

// Per-IP sliding-window rate limiter for card creation
const rateBuckets = new Map();

function getClientIp(req) {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim().slice(0, 64);
  }
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}

function checkRateLimit(ip) {
  const now = Date.now();
  if (rateBuckets.size > MAX_RATE_BUCKETS) {
    for (const [key, times] of rateBuckets) {
      const fresh = times.filter((t) => now - t < RATE_WINDOW_MS);
      if (fresh.length === 0) rateBuckets.delete(key);
      else rateBuckets.set(key, fresh);
    }
  }
  const prev = rateBuckets.get(ip) || [];
  const recent = prev.filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX_CREATES) {
    rateBuckets.set(ip, recent);
    return false;
  }
  recent.push(now);
  rateBuckets.set(ip, recent);
  return true;
}

// Cloud Run Metadata Server access token cache
let cachedToken = null;
let cachedTokenExpiry = 0;

async function getAccessToken() {
  const now = Date.now();
  if (cachedToken && now < cachedTokenExpiry - 60000) {
    return cachedToken;
  }
  const res = await fetch(METADATA_TOKEN_URL, {
    headers: { 'Metadata-Flavor': 'Google' },
    signal: AbortSignal.timeout(2500)
  });
  if (!res.ok) {
    throw new Error(`metadata_token_http_${res.status}`);
  }
  const data = await res.json();
  cachedToken = data.access_token;
  cachedTokenExpiry = now + (Number(data.expires_in) || 3000) * 1000;
  return cachedToken;
}

function generateCardId() {
  const bytes = crypto.randomBytes(ID_LENGTH);
  let out = '';
  for (let i = 0; i < ID_LENGTH; i++) {
    out += ID_ALPHABET[bytes[i] % ID_ALPHABET.length];
  }
  return out;
}

function sanitizeCardInput(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const to = typeof raw.to === 'string' ? raw.to.trim().slice(0, 24) : '';
  const from = typeof raw.from === 'string' ? raw.from.trim().slice(0, 24) : '';
  const msg = typeof raw.msg === 'string' ? raw.msg.trim().slice(0, 160) : '';
  if (!to || !from || !msg) return null;
  return { to, from, msg };
}

async function saveCardToStore(card) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const id = generateCardId();
    if (LOCAL_DEV_STORE) {
      if (cardCache.has(id)) continue;
      const saved = { ...card, cardId: id };
      cacheSet(id, saved);
      return saved;
    }
    if (!FIRESTORE_BASE) {
      throw new Error('firestore_not_configured');
    }

    const token = await getAccessToken();
    const res = await fetch(`${FIRESTORE_BASE}/cards?documentId=${encodeURIComponent(id)}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        fields: {
          to: { stringValue: card.to },
          from: { stringValue: card.from },
          msg: { stringValue: card.msg },
          createdAt: { timestampValue: new Date().toISOString() }
        }
      }),
      signal: AbortSignal.timeout(4000)
    });

    if (res.status === 409) continue;
    if (!res.ok) {
      throw new Error(`firestore_create_http_${res.status}`);
    }

    const saved = { ...card, cardId: id };
    cacheSet(id, saved);
    return saved;
  }
  throw new Error('card_id_collision');
}

async function loadCardFromStore(id) {
  const hit = cacheGet(id);
  if (hit) return hit;
  if (LOCAL_DEV_STORE || !FIRESTORE_BASE) return null;

  const token = await getAccessToken();
  const res = await fetch(`${FIRESTORE_BASE}/cards/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(4000)
  });

  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`firestore_get_http_${res.status}`);
  }

  const doc = await res.json();
  const f = doc && doc.fields;
  if (!f || !f.to || !f.from || !f.msg) return null;
  const card = {
    to: String(f.to.stringValue || '').slice(0, 24),
    from: String(f.from.stringValue || '').slice(0, 24),
    msg: String(f.msg.stringValue || '').slice(0, 160),
    cardId: id
  };
  cacheSet(id, card);
  return card;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeInlineJson(obj) {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function renderCardHtml(card) {
  const safeTo = escapeHtml(card.to);
  const dynamicTitle = `Merry Christmas · 给 ${safeTo} 的像素圣诞贺卡`;
  const dynamicDesc = `一只大耳朵小白狗带着给 ${safeTo} 的圣诞祝福跑来啦！先抓住它 5 次，再拆开贺卡。`;
  const injectScript = `<script>window.__CARD_DATA__=${safeInlineJson(card)};</script>\n  <script src="/app.js"></script>`;

  return INDEX_HTML_TEMPLATE
    .replace('<link rel="stylesheet" href="style.css" />', '<link rel="stylesheet" href="/style.css" />')
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${dynamicTitle}</title>`)
    .replace(/<meta property="og:title" content="[^"]*"\s*\/>/, `<meta property="og:title" content="${dynamicTitle}" />`)
    .replace(/<meta property="og:description" content="[^"]*"\s*\/>/, `<meta property="og:description" content="${dynamicDesc}" />`)
    .replace('<script src="app.js"></script>', injectScript);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  try {
    const parsedUrl = new URL(req.url || '/', 'http://localhost');
    const pathname = parsedUrl.pathname;

    // 1. Short-link card creation API
    if (pathname === '/api/cards' && req.method === 'POST') {
      const ip = getClientIp(req);
      if (!checkRateLimit(ip)) {
        sendJson(res, 429, { error: 'RATE_LIMITED' });
        return;
      }

      let raw;
      try {
        raw = await readJsonBody(req);
      } catch (err) {
        sendJson(res, err.message === 'PAYLOAD_TOO_LARGE' ? 413 : 400, { error: err.message });
        return;
      }

      const card = sanitizeCardInput(raw);
      if (!card) {
        sendJson(res, 400, { error: 'INVALID_CARD' });
        return;
      }

      try {
        const saved = await saveCardToStore(card);
        sendJson(res, 201, { id: saved.cardId, path: `/c/${saved.cardId}` });
      } catch (err) {
        console.error('Failed to store card:', err.message);
        sendJson(res, 503, { error: 'STORE_UNAVAILABLE' });
      }
      return;
    }

    // 2. Short-link card view route (/c/<id>)
    if (pathname.startsWith('/c/') && (req.method === 'GET' || req.method === 'HEAD')) {
      const id = pathname.slice(3).replace(/\/+$/, '');
      if (!CARD_ID_RE.test(id)) {
        res.writeHead(302, { Location: '/' });
        res.end();
        return;
      }

      try {
        const card = await loadCardFromStore(id);
        if (!card) {
          res.writeHead(302, { Location: '/' });
          res.end();
          return;
        }
        const html = renderCardHtml(card);
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'public, max-age=300'
        });
        res.end(req.method === 'HEAD' ? undefined : html);
      } catch (err) {
        console.error('Failed to load card:', err.message);
        res.writeHead(302, { Location: '/' });
        res.end();
      }
      return;
    }

    // 3. Static files served directly from memory
    const assetKey = pathname === '/' ? '/index.html' : pathname;
    const asset = STATIC_ASSETS[assetKey];
    if (asset && (req.method === 'GET' || req.method === 'HEAD')) {
      res.writeHead(200, {
        'Content-Type': asset.type,
        'Cache-Control': asset.cache
      });
      res.end(req.method === 'HEAD' ? undefined : asset.body);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  } catch (err) {
    console.error('Unhandled request error:', err);
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Internal Server Error');
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Christmas_gem listening on port ${PORT} (db: ${DATABASE_ID})`);
});
