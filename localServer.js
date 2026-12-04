// server.js-iin uurchlult: Server heregguy. Buh "API" ene utas dotor ajillana.
// Hereglegch AsyncStorage-d, nuuts ug hash-tai hadgalagdana. Live: ESPN (baihgui bol demo).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchGames } from './liveSports';

const DB_KEY = 'playnex_local_db';
let cache = null;
const codes = {}; // verification code (DEMO: haruulna)

// ---------- sha256 (zuvhun JS, nemelt san heregguy) ----------
const K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];
const utf8 = (s) => {
  const o = [];
  for (let i = 0; i < s.length; i++) {
    let c = s.charCodeAt(i);
    if (c < 128) o.push(c);
    else if (c < 2048) o.push(192 | (c >> 6), 128 | (c & 63));
    else if (c >= 0xd800 && c < 0xdc00) {
      const c2 = s.charCodeAt(++i);
      c = 0x10000 + ((c & 0x3ff) << 10) + (c2 & 0x3ff);
      o.push(240 | (c >> 18), 128 | ((c >> 12) & 63), 128 | ((c >> 6) & 63), 128 | (c & 63));
    } else o.push(224 | (c >> 12), 128 | ((c >> 6) & 63), 128 | (c & 63));
  }
  return o;
};
export function sha256(str) {
  const b = utf8(str);
  const l = b.length * 8;
  b.push(0x80);
  while (b.length % 64 !== 56) b.push(0);
  const hi = Math.floor(l / 0x100000000);
  for (let i = 3; i >= 0; i--) b.push((hi >>> (i * 8)) & 255);
  for (let i = 3; i >= 0; i--) b.push((l >>> (i * 8)) & 255);
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const w = new Array(64);
  const rr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < b.length; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = (b[o + i * 4] << 24) | (b[o + i * 4 + 1] << 16) | (b[o + i * 4 + 2] << 8) | b[o + i * 4 + 3];
    for (let i = 16; i < 64; i++) {
      const s0 = rr(w[i - 15], 7) ^ rr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rr(w[i - 2], 17) ^ rr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let [a, bb, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rr(e, 6) ^ rr(e, 11) ^ rr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K[i] + w[i]) | 0;
      const S0 = rr(a, 2) ^ rr(a, 13) ^ rr(a, 22);
      const mj = (a & bb) ^ (a & c) ^ (bb & c);
      const t2 = (S0 + mj) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0;
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + bb) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  return H.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
}

// ---------- DB (AsyncStorage) ----------
const rand = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join('');
async function load() {
  if (cache) return cache;
  try {
    const s = await AsyncStorage.getItem(DB_KEY);
    if (s) cache = JSON.parse(s);
  } catch (e) {}
  if (!cache || !cache.users) cache = { secret: rand(48), users: {} };
  return cache;
}
const save = async () => {
  try {
    await AsyncStorage.setItem(DB_KEY, JSON.stringify(cache));
  } catch (e) {}
};

class HttpErr extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const norm = (v) => String(v || '').trim().toLowerCase().replace(/[\s-]/g, '');
const hashPw = (pw, salt) => sha256(salt + ':' + pw);
const sign = (db, p) => sha256(db.secret + '.' + p);

function makeToken(db, id, purpose, ttlMs) {
  const d = { sub: id, exp: Date.now() + (ttlMs || 7 * 24 * 3600 * 1000) };
  if (purpose) d.purpose = purpose;
  const payload = encodeURIComponent(JSON.stringify(d));
  return payload + '.' + sign(db, payload);
}
function parseSigned(db, token) {
  const t = String(token || '');
  const k = t.lastIndexOf('.'); // email-d '.' baidag tul suuliin '.'-eer huvaana
  const payload = k > 0 ? t.slice(0, k) : '';
  const sig = k > 0 ? t.slice(k + 1) : '';
  if (!payload || !sig || sig !== sign(db, payload)) return null;
  try {
    const d = JSON.parse(decodeURIComponent(payload));
    return d.exp < Date.now() ? null : d;
  } catch (e) {
    return null;
  }
}
const publicUser = (u) => ({ id: u.id, name: u.name, createdAt: u.createdAt, favoritesCount: u.favorites.length });

// ---------- Data ----------
const T0 = Date.now();
const HIGHLIGHTS = [
  { id: 'h1', t: 'Real Madrid 2 - 1 Barcelona', m: 'La Liga', d: '4:32', c: '#5B5BF0' },
  { id: 'h2', t: 'Lakers 112 - 104 Celtics', m: 'NBA', d: '5:12', c: '#B5791F' },
  { id: 'h3', t: 'Man City 3 - 1 Arsenal', m: 'Premier League', d: '6:03', c: '#2E8A50' },
  { id: 'h4', t: 'PSG 2 - 0 Bayern Munich', m: 'Champions League', d: '6:45', c: '#B5446E' },
];
// Jinhene live baihgui (internet alga / odoo togloom alga) uyd haruulah demo
function demoMatches() {
  const e = Math.floor((Date.now() - T0) / 5000);
  const f = (t) => Math.min(90, t + e);
  return [
    { id: 'm1', sp: 'Football', lg: 'La Liga', h: 'Real Madrid', a: 'Barcelona', hs: 2, as: 1, t: f(68), live: true },
    { id: 'm2', sp: 'Football', lg: 'Premier League', h: 'Man City', a: 'Arsenal', hs: 1, as: 0, t: f(32), live: true },
    { id: 'm3', sp: 'Basketball', lg: 'NBA', h: 'Lakers', a: 'Celtics', hs: 78 + Math.floor(e / 3) * 2, as: 72 + Math.floor(e / 4) * 2, q: 'Q3', live: true },
    { id: 'm4', sp: 'Football', lg: 'Champions League', h: 'PSG', a: 'Bayern', hs: 0, as: 0, t: f(18), live: true },
  ];
}
const SP = { football: 'Football', basketball: 'Basketball' };
async function liveMatches() {
  try {
    const g = await fetchGames('all');
    const live = g.filter((x) => x.state === 'in').slice(0, 12);
    if (live.length)
      return live.map((x) => ({
        id: x.id, sp: SP[x.sport] || x.league, lg: x.league, h: x.home.name, a: x.away.name,
        hs: Number(x.home.score) || 0, as: Number(x.away.score) || 0, t: parseInt(x.clock, 10) || 0, q: x.detail, live: true,
      }));
  } catch (e) {}
  return demoMatches();
}

// ---------- Router (server.js-iin ijil endpoint-uud) ----------
export async function handle(method, path, body = {}, token = null) {
  const db = await load();
  const b = body || {};

  // PUBLIC
  if (method === 'GET' && path === '/api/live') return { updated: Date.now(), matches: await liveMatches() };
  if (method === 'GET' && path === '/api/highlights') return { highlights: HIGHLIGHTS };

  // AUTH
  if (method === 'POST' && path === '/api/auth/register') {
    const id = norm(b.id);
    if (!id || !b.name || !b.password || String(b.password).length < 6) throw new HttpErr(400, 'name, id, password(6+) heregtei');
    if (db.users[id] && db.users[id].verified) throw new HttpErr(409, 'Ene email/dugaar burtgeltei baina. Sign In hiine uu.');
    const salt = rand(16);
    const old = db.users[id];
    db.users[id] = { id, name: String(b.name).trim(), salt, hash: hashPw(String(b.password), salt), verified: false, createdAt: old ? old.createdAt : new Date().toISOString(), favorites: old ? old.favorites : [] };
    await save();
    return { ok: true };
  }
  if (method === 'POST' && path === '/api/auth/send-code') {
    const id = norm(b.id);
    if (!db.users[id]) throw new HttpErr(404, 'Ene email/dugaaraar burtgeltei hereglegch oldsongui.');
    const code = String(100000 + Math.floor(Math.random() * 900000));
    codes[id] = { code, exp: Date.now() + 5 * 60 * 1000, tries: 0 };
    return { ok: true, demoCode: code };
  }
  if (method === 'POST' && path === '/api/auth/verify') {
    const id = norm(b.id);
    const c = codes[id];
    if (!c) throw new HttpErr(400, 'Code oldsongui. Dahin code avna uu.');
    if (Date.now() > c.exp) throw new HttpErr(400, 'Code-iin hugatsaa duussan. Dahin code avna uu.');
    if (c.tries >= 5) throw new HttpErr(429, 'Hetsuu olon udaa buruu oruulsan. Shine code avna uu.');
    if (String(b.code) !== c.code) {
      c.tries += 1;
      throw new HttpErr(400, 'Buruu code baina.');
    }
    delete codes[id];
    if (b.purpose === 'reset') return { ok: true, resetToken: makeToken(db, id, 'reset', 10 * 60 * 1000) };
    db.users[id].verified = true;
    await save();
    return { ok: true };
  }
  if (method === 'POST' && path === '/api/auth/reset') {
    const d = parseSigned(db, b.resetToken);
    if (!d || d.purpose !== 'reset' || !db.users[d.sub]) throw new HttpErr(401, 'Reset hugatsaa duussan. Dahin code avna uu.');
    if (!b.password || String(b.password).length < 6) throw new HttpErr(400, 'Nuuts ug 6-aas deesh temdegt baih ystoi.');
    const u = db.users[d.sub];
    u.salt = rand(16);
    u.hash = hashPw(String(b.password), u.salt);
    await save();
    return { ok: true };
  }
  if (method === 'POST' && path === '/api/auth/login') {
    const u = db.users[norm(b.id)];
    if (!u || hashPw(String(b.password || ''), u.salt) !== u.hash) throw new HttpErr(401, 'Email/dugaar esvel nuuts ug buruu baina.');
    if (!u.verified) throw new HttpErr(403, 'unverified');
    return { token: makeToken(db, u.id), user: publicUser(u) };
  }

  // PRIVATE (token)
  if (path === '/api/me' || path === '/api/favorites' || path.startsWith('/api/favorites/')) {
    const d = parseSigned(db, token);
    const u = d && !d.purpose ? db.users[d.sub] : null;
    if (!u) throw new HttpErr(401, 'Unauthorized: token heregtei esvel hugatsaa duussan.');
    if (method === 'GET' && path === '/api/me') return publicUser(u);
    if (method === 'GET' && path === '/api/favorites') return { favorites: u.favorites };
    if (method === 'POST' && path.startsWith('/api/favorites/')) {
      const fid = decodeURIComponent(path.slice('/api/favorites/'.length));
      const i = u.favorites.indexOf(fid);
      if (i > -1) u.favorites.splice(i, 1);
      else u.favorites.push(fid);
      await save();
      return { favorites: u.favorites };
    }
  }
  throw new HttpErr(404, 'Not found');
}
