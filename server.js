// Playnex API server (Firebase Firestore-d hadgalna). Ajilluulah: node server.js
// Public : GET /api/live, GET /api/highlights
// Private: GET /api/me, GET /api/favorites, POST /api/favorites/:id   (Authorization: Bearer <token>)
// Auth   : POST /api/auth/register | send-code | verify | reset | login  (token avah)
const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = process.env.PORT || 3001; // Movie API 3000 deer ajilladag tul 3001
// ---------- DB (Firebase Firestore: serverUsers, serverMeta collection) ----------
// serviceAccountKey.json: Firebase console > Project settings > Service accounts > Generate new private key
const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const KEY_FILE = path.join(__dirname, 'serviceAccountKey.json');
if (!fs.existsSync(KEY_FILE)) {
  console.error('\nserviceAccountKey.json oldsongui. Firebase console > Project settings > Service accounts > "Generate new private key"');
  console.error('Tatsan file-aa ' + KEY_FILE + ' gedgeer hadgalna uu.\n');
  process.exit(1);
}
initializeApp({ credential: cert(require(KEY_FILE)) });
const fsdb = getFirestore();
const USERS = fsdb.collection('serverUsers');
const META = fsdb.collection('serverMeta').doc('config');

let db = { secret: crypto.randomBytes(32).toString('hex'), users: {} };

// Server asah uyd Firestore-oos unshij ehlene. Firestore hooson bol omnoh db.json-iig neg udaa import hiine.
async function loadDb() {
  const meta = await META.get();
  const snap = await USERS.get();
  snap.forEach((d) => (db.users[d.id] = d.data()));
  if (meta.exists) {
    db.secret = meta.data().secret;
  } else {
    if (snap.empty && fs.existsSync(DB_FILE)) {
      try {
        const old = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
        db.secret = old.secret || db.secret;
        db.users = old.users || {};
        console.log('db.json-oos ' + Object.keys(db.users).length + ' hereglegch Firestore ruu import hiilee');
      } catch (e) {}
    }
    await META.set({ secret: db.secret });
    await saveDb();
  }
  console.log('Firestore holbogdlоо: ' + Object.keys(db.users).length + ' hereglegch');
}

// Buh hereglegchiig Firestore-d bichne (jijig data tul batch hangalttai)
const saveDb = async () => {
  try {
    const batch = fsdb.batch();
    Object.entries(db.users).forEach(([id, u]) => batch.set(USERS.doc(id), u));
    await batch.commit();
  } catch (e) {
    console.error('Firestore bichih aldaa:', e.message);
  }
};
const DB_FILE = path.join(__dirname, 'db.json');

// ---------- Data ----------
const MATCHES = [
  { id: 'm1', sp: 'Football', lg: 'La Liga', h: 'Real Madrid', a: 'Barcelona', hs: 2, as: 1, t: 68, live: true },
  { id: 'm2', sp: 'Football', lg: 'Premier League', h: 'Man City', a: 'Arsenal', hs: 1, as: 0, t: 32, live: true },
  { id: 'm3', sp: 'Basketball', lg: 'NBA', h: 'Lakers', a: 'Celtics', hs: 78, as: 72, q: 'Q3', live: true },
  { id: 'm4', sp: 'Football', lg: 'Champions League', h: 'PSG', a: 'Bayern', hs: 0, as: 0, t: 18, live: true },
];
const HIGHLIGHTS = [
  { id: 'h1', t: 'Real Madrid 2 - 1 Barcelona', m: 'La Liga', d: '4:32', c: '#5B5BF0' },
  { id: 'h2', t: 'Lakers 112 - 104 Celtics', m: 'NBA', d: '5:12', c: '#B5791F' },
  { id: 'h3', t: 'Man City 3 - 1 Arsenal', m: 'Premier League', d: '6:03', c: '#2E8A50' },
  { id: 'h4', t: 'PSG 2 - 0 Bayern Munich', m: 'Champions League', d: '6:45', c: '#B5446E' },
];
const KNOWN = new Set([...MATCHES.map((m) => m.id), ...HIGHLIGHTS.map((h) => h.id)]);

// Live score: 5 sekund tutam shinechlegdene
setInterval(() => {
  MATCHES.forEach((m) => {
    if (m.sp === 'Football') {
      if (m.t < 90) m.t += 1;
      if (Math.random() < 0.1) (Math.random() < 0.5 ? m.hs++ : m.as++);
    } else if (Math.random() < 0.6) {
      Math.random() < 0.5 ? (m.hs += 2) : (m.as += 2);
    }
  });
}, 5000);

// ---------- Auth helpers ----------
const norm = (v) => String(v || '').trim().toLowerCase().replace(/[\s-]/g, '');
const b64 = (s) => Buffer.from(s).toString('base64url');
const sign = (p) => crypto.createHmac('sha256', db.secret).update(p).digest('base64url');

function makeToken(id, purpose, ttlMs) {
  const d = { sub: id, exp: Date.now() + (ttlMs || 7 * 24 * 3600 * 1000) };
  if (purpose) d.purpose = purpose;
  const payload = b64(JSON.stringify(d));
  return payload + '.' + sign(payload);
}
function parseSigned(token) {
  const [payload, sig] = String(token || '').split('.');
  if (!payload || !sig) return null;
  const good = sign(payload);
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null;
  try {
    const d = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return d.exp < Date.now() ? null : d;
  } catch (e) {
    return null;
  }
}
function readToken(req) {
  const h = req.headers['authorization'] || '';
  if (!h.startsWith('Bearer ')) return null;
  const d = parseSigned(h.slice(7));
  if (!d || d.purpose) return null; // reset token-oor private ruu orj bolohgui
  return db.users[d.sub] || null;
}

// Verification code (SMS/email holbogdoogui tul code-iig response-d butsaana. Jinhene email/SMS ilgeeh heseg end orno)
const codes = {};
const hashPw = (pw, salt) => crypto.scryptSync(pw, salt, 32).toString('hex');
const publicUser = (u) => ({ id: u.id, name: u.name, createdAt: u.createdAt, favoritesCount: u.favorites.length });

function body(req) {
  return new Promise((resolve) => {
    let s = '';
    req.on('data', (c) => (s += c));
    req.on('end', () => {
      try {
        resolve(JSON.parse(s || '{}'));
      } catch (e) {
        resolve({});
      }
    });
  });
}

// ---------- Server ----------
const server = http.createServer(async (req, res) => {
  const send = (code, obj) => {
    res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(obj));
  };
  const p = new URL(req.url, 'http://x').pathname;
  res.on('finish', () => {
    const tag = p.startsWith('/api/auth') ? 'AUTH   ' : p === '/api/live' || p === '/api/highlights' ? 'PUBLIC ' : 'PRIVATE';
    const h = req.headers['authorization'] ? 'Authorization: Bearer ' + req.headers['authorization'].slice(7, 19) + '...' : 'Authorization: (baihgui)';
    console.log(new Date().toLocaleTimeString(), tag, req.method.padEnd(4), p, '->', res.statusCode, ' |', h);
  });

  try {
    // ----- PUBLIC -----
    if (req.method === 'GET' && p === '/api/live') return send(200, { updated: Date.now(), matches: MATCHES });
    if (req.method === 'GET' && p === '/api/highlights') return send(200, { highlights: HIGHLIGHTS });

    // ----- AUTH (token avah) -----
    if (req.method === 'POST' && p === '/api/auth/register') {
      const b = await body(req);
      const id = norm(b.id);
      if (!id || !b.name || !b.password || String(b.password).length < 6) return send(400, { error: 'name, id, password(6+) heregtei' });
      if (db.users[id] && db.users[id].verified) return send(409, { error: 'Ene email/dugaar burtgeltei baina. Sign In hiine uu.' });
      const salt = crypto.randomBytes(16).toString('hex');
      const old = db.users[id];
      db.users[id] = { id, name: String(b.name).trim(), salt, hash: hashPw(String(b.password), salt), verified: false, createdAt: old ? old.createdAt : new Date().toISOString(), favorites: old ? old.favorites : [] };
      await saveDb();
      return send(201, { ok: true });
    }
    if (req.method === 'POST' && p === '/api/auth/send-code') {
      const b = await body(req);
      const id = norm(b.id);
      if (!db.users[id]) return send(404, { error: 'Ene email/dugaaraar burtgeltei hereglegch oldsongui.' });
      const code = String(crypto.randomInt(100000, 1000000));
      codes[id] = { code, exp: Date.now() + 5 * 60 * 1000, tries: 0 };
      console.log('   [CODE] verification code for ' + id + ': ' + code);
      return send(200, { ok: true, shownCode: code });
    }
    if (req.method === 'POST' && p === '/api/auth/verify') {
      const b = await body(req);
      const id = norm(b.id);
      const c = codes[id];
      if (!c) return send(400, { error: 'Code oldsongui. Dahin code avna uu.' });
      if (Date.now() > c.exp) return send(400, { error: 'Code-iin hugatsaa duussan. Dahin code avna uu.' });
      if (c.tries >= 5) return send(429, { error: 'Hetsuu olon udaa buruu oruulsan. Shine code avna uu.' });
      if (String(b.code) !== c.code) {
        c.tries += 1;
        return send(400, { error: 'Buruu code baina.' });
      }
      delete codes[id];
      if (b.purpose === 'reset') return send(200, { ok: true, resetToken: makeToken(id, 'reset', 10 * 60 * 1000) });
      db.users[id].verified = true;
      await saveDb();
      return send(200, { ok: true });
    }
    if (req.method === 'POST' && p === '/api/auth/reset') {
      const b = await body(req);
      const d = parseSigned(b.resetToken);
      if (!d || d.purpose !== 'reset' || !db.users[d.sub]) return send(401, { error: 'Reset hugatsaa duussan. Dahin code avna uu.' });
      if (!b.password || String(b.password).length < 6) return send(400, { error: 'Nuuts ug 6-aas deesh temdegt baih ystoi.' });
      const u = db.users[d.sub];
      u.salt = crypto.randomBytes(16).toString('hex');
      u.hash = hashPw(String(b.password), u.salt);
      await saveDb();
      return send(200, { ok: true });
    }
    if (req.method === 'POST' && p === '/api/auth/login') {
      const b = await body(req);
      const u = db.users[norm(b.id)];
      if (!u || hashPw(String(b.password || ''), u.salt) !== u.hash) return send(401, { error: 'Email/dugaar esvel nuuts ug buruu baina.' });
      if (!u.verified) return send(403, { error: 'unverified' });
      return send(200, { token: makeToken(u.id), user: publicUser(u) });
    }

    // ----- PRIVATE (Bearer token) -----
    const isPrivate = p === '/api/me' || p === '/api/favorites' || p.startsWith('/api/favorites/');
    if (isPrivate) {
      const u = readToken(req);
      if (!u) return send(401, { error: 'Unauthorized: Bearer token heregtei esvel hugatsaa duussan.' });

      if (req.method === 'GET' && p === '/api/me') return send(200, publicUser(u));
      if (req.method === 'GET' && p === '/api/favorites') return send(200, { favorites: u.favorites });
      if (req.method === 'POST' && p.startsWith('/api/favorites/')) {
        const fid = decodeURIComponent(p.slice('/api/favorites/'.length));
        if (!KNOWN.has(fid)) return send(404, { error: 'Oldsongui: ' + fid });
        const i = u.favorites.indexOf(fid);
        if (i > -1) u.favorites.splice(i, 1);
        else u.favorites.push(fid);
        await saveDb();
        return send(200, { favorites: u.favorites });
      }
    }
    return send(404, { error: 'Not found' });
  } catch (e) {
    console.error(e);
    return send(500, { error: 'Server error' });
  }
});

loadDb()
  .then(() => server.listen(PORT, '0.0.0.0', () => {
  console.log('\nPlaynex API ajillaj baina: port ' + PORT);
  console.log('Utas deer ashiglah URL (config.js dotor API_URL-d oruulna):');
  const nets = os.networkInterfaces();
  Object.values(nets).flat().forEach((n) => {
    if (n && n.family === 'IPv4' && !n.internal) console.log('   http://' + n.address + ':' + PORT);
  });
  console.log('\nZogsooh: Ctrl+C\n');
}))
  .catch((e) => {
    console.error('Firebase holbogdoj chadsangui:', e.message);
    process.exit(1);
  });
