// Level (XP), odor buriin daalgavar (Daily Missions), medal (Badges), taamaglal (Match Predictor).
import AsyncStorage from '@react-native-async-storage/async-storage';

const K = (uid) => 'playnex_progress_' + (uid || 'guest');
const today = () => new Date().toISOString().slice(0, 10);
const EMPTY = () => ({ xp: 0, c: { live: 0, goals: 0, fbWins: 0, hat: 0, quizRight: 0, best3pt: 0, predicts: 0, predictOk: 0, packs: 0, games: 0 }, badges: {}, day: '', daily: {}, claimed: {} });

export async function getProgress(uid) {
  try {
    const s = await AsyncStorage.getItem(K(uid));
    const p = s ? { ...EMPTY(), ...JSON.parse(s) } : EMPTY();
    p.c = { ...EMPTY().c, ...p.c };
    if (p.day !== today()) {
      p.day = today();
      p.daily = {};
      p.claimed = {};
    }
    return p;
  } catch (e) {
    return EMPTY();
  }
}
async function save(uid, p) {
  try {
    await AsyncStorage.setItem(K(uid), JSON.stringify(p));
  } catch (e) {}
}

// ---- Level ----
export const levelOf = (xp) => Math.floor((1 + Math.sqrt(1 + (8 * xp) / 100)) / 2);
export const xpFor = (lvl) => (100 * lvl * (lvl - 1)) / 2;

// ---- Daalgavar (odor bur 3-yg songono) ----
export const MISSIONS = [
  { id: 'live1', text: 'Watch 1 live match', ev: 'live', goal: 1, reward: 30, icon: 'tv' },
  { id: 'quiz5', text: 'Get 5 correct answers in Quiz', ev: 'quiz', goal: 5, reward: 30, icon: 'help-circle' },
  { id: '3pt20', text: 'Score 20+ in 3-Point Contest', ev: '3pt', goal: 20, max: true, reward: 40, icon: 'basketball' },
  { id: 'fb2', text: 'Score 2 goals in Ultimate 3v3', ev: 'goals', goal: 2, reward: 40, icon: 'football' },
  { id: 'fbwin', text: 'Win an Ultimate 3v3 match', ev: 'fbwin', goal: 1, reward: 50, icon: 'trophy' },
  { id: 'pred1', text: 'Make 1 match prediction', ev: 'predict', goal: 1, reward: 20, icon: 'analytics' },
  { id: 'play3', text: 'Play 3 games', ev: 'games', goal: 3, reward: 30, icon: 'game-controller' },
];
export function todaysMissions() {
  const d = today();
  let h = 0;
  for (let i = 0; i < d.length; i++) h = (h * 31 + d.charCodeAt(i)) >>> 0;
  const pool = MISSIONS.slice();
  const out = [];
  while (out.length < 3) out.push(pool.splice(h % pool.length, 1)[0]), (h = (h * 1103515245 + 12345) >>> 0);
  return out;
}

// ---- Medal ----
export const BADGES = [
  { id: 'first_goal', name: 'First Goal', desc: '3v3-d anhnii gol', icon: 'football', test: (c) => c.goals >= 1 },
  { id: 'hat_trick', name: 'Hat-trick', desc: 'Neg toglooltod 3 gol', icon: 'flame', test: (c) => c.hat >= 1 },
  { id: 'sharp', name: 'Sharpshooter', desc: '3-Point-d 25+ onoo', icon: 'basketball', test: (c) => c.best3pt >= 25 },
  { id: 'live_fan', name: 'Live Fan', desc: '5 live uzsen', icon: 'tv', test: (c) => c.live >= 5 },
  { id: 'oracle', name: 'Oracle', desc: '3 zuv taamaglal', icon: 'eye', test: (c) => c.predictOk >= 3 },
  { id: 'quiz_master', name: 'Quiz Master', desc: '50 zuv hariult', icon: 'school', test: (c) => c.quizRight >= 50 },
  { id: 'champion', name: 'Champion', desc: '10 udaa 3v3 hojson', icon: 'trophy', test: (c) => c.fbWins >= 10 },
  { id: 'collector', name: 'Collector', desc: '5 pack neesen', icon: 'albums', test: (c) => c.packs >= 5 },
];

// Uil yavdal burtgene. Shine medaliudyg butsaana.
// ev: live | quiz (val = zuv) | 3pt (val = onoo) | fb (val = { goals, win }) | predict | predictOk | pack
export async function track(uid, ev, val = 1) {
  const p = await getProgress(uid);
  const c = p.c;
  const bump = (k, v) => (p.daily[k] = (p.daily[k] || 0) + v);
  if (ev === 'live') {
    c.live++;
    p.xp += 20;
    bump('live', 1);
  } else if (ev === 'quiz') {
    c.quizRight += val;
    c.games++;
    p.xp += 5 * val + 10;
    bump('quiz', val);
    bump('games', 1);
  } else if (ev === '3pt') {
    c.best3pt = Math.max(c.best3pt, val);
    c.games++;
    p.xp += 2 * val + 10;
    p.daily['3pt'] = Math.max(p.daily['3pt'] || 0, val);
    bump('games', 1);
  } else if (ev === 'fb') {
    c.goals += val.goals;
    c.games++;
    if (val.goals >= 3) c.hat++;
    if (val.win) {
      c.fbWins++;
      bump('fbwin', 1);
    }
    p.xp += 10 * val.goals + (val.win ? 30 : 10);
    bump('goals', val.goals);
    bump('games', 1);
  } else if (ev === 'predict') {
    c.predicts++;
    p.xp += 5;
    bump('predict', 1);
  } else if (ev === 'predictOk') {
    c.predictOk++;
    p.xp += 25;
  } else if (ev === 'game') {
    c.games++;
    p.xp += 10 + 5 * val;
    bump('games', 1);
  } else if (ev === 'pack') {
    c.packs++;
    p.xp += 15;
  }
  const fresh = [];
  BADGES.forEach((b) => {
    if (!p.badges[b.id] && b.test(c)) {
      p.badges[b.id] = Date.now();
      fresh.push(b);
    }
  });
  await save(uid, p);
  return fresh;
}

export const missionValue = (p, m) => Math.min(m.goal, p.daily[m.ev] || 0);
export async function markClaimed(uid, id) {
  const p = await getProgress(uid);
  if (p.claimed[id]) return false;
  p.claimed[id] = true;
  await save(uid, p);
  return true;
}

// ---- Match Predictor (unegui) ----
const PK = (uid) => 'playnex_predictions_' + (uid || 'guest');
export async function getPredictions(uid) {
  try {
    const s = await AsyncStorage.getItem(PK(uid));
    return s ? JSON.parse(s) : {};
  } catch (e) {
    return {};
  }
}
async function savePred(uid, all) {
  try {
    await AsyncStorage.setItem(PK(uid), JSON.stringify(all));
  } catch (e) {}
}
// pick: 'home' | 'draw' | 'away', h/a: taamaglasan onoo, stake: tavisan point (aldahgui)
export async function predict(uid, g, pick, h, a, stake = 0) {
  const all = await getPredictions(uid);
  const first = !all[g.id];
  all[g.id] = { id: g.id, pick, h, a, stake, at: Date.now(), title: g.away.abbr + ' @ ' + g.home.abbr, league: g.league, date: g.date, game: { id: g.id, eventId: g.eventId, path: g.path, league: g.league, sport: g.sport, demo: g.demo, home: g.home, away: g.away, date: g.date, state: g.state }, status: 'pending' };
  await savePred(uid, all);
  if (first) await track(uid, 'predict');
  return all[g.id];
}
export const PRED_WIN = 30;
export const PRED_EXACT = 100;
// Duussan togloltoor shalgana. { pts } butsaana (0 = buruu)
export async function resolvePrediction(uid, game) {
  const all = await getPredictions(uid);
  const pr = all[game.id];
  if (!pr || pr.status !== 'pending' || game.state !== 'post') return null;
  const hs = parseInt(game.home.score, 10);
  const as = parseInt(game.away.score, 10);
  if (isNaN(hs) || isNaN(as)) return null;
  const res = hs > as ? 'home' : hs < as ? 'away' : 'draw';
  const exact = pr.h === hs && pr.a === as;
  const right = pr.pick === res;
  const stake = pr.stake || 0;
  // Hojvol: stake x2 (tentsee x3) + bonus. Hojigdvol: stake-ee butsaaj avna (aldahgui)
  const pts = right ? stake * (res === 'draw' ? 3 : 2) + (exact ? PRED_EXACT : PRED_WIN) : stake;
  pr.status = right ? 'won' : 'lost';
  pr.final = as + '-' + hs;
  pr.pts = pts;
  pr.refund = right ? 0 : stake;
  pr.exact = exact;
  await savePred(uid, all);
  if (right) await track(uid, 'predictOk');
  return pr;
}

// DEMO: huuramch (demo) togloltyn ur dung simulyatsi hiine
export function demoFinal(pr) {
  let h = 7;
  for (let i = 0; i < pr.id.length; i++) h = (h * 31 + pr.id.charCodeAt(i)) >>> 0;
  const basket = pr.game.sport === 'basketball';
  const a = basket ? 95 + (h % 30) : h % 4;
  const b = basket ? 95 + ((h >> 5) % 30) : (h >> 3) % 4;
  return { ...pr.game, id: pr.id, state: 'post', away: { ...pr.game.away, score: String(a) }, home: { ...pr.game.home, score: String(b) } };
}
export const payoutOf = (pick, stake) => stake * (pick === 'draw' ? 3 : 2) + PRED_WIN;
