// Career mode: 6 toglolttoi uliral. Hojil 3, tentsee 1. Busad toglolt simulyatsi.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ALL_PLAYERS } from './footballPlayers';

const K = (uid) => 'playnex_career_' + (uid || 'guest');
export const CLUBS = [
  { id: 'wolves', name: 'North Wolves', short: 'NWO', color: '#6B7A99', dark: '#2E3648' },
  { id: 'eagles', name: 'Steppe Eagles', short: 'STE', color: '#C9A227', dark: '#6B5410' },
  { id: 'gobi', name: 'Gobi FC', short: 'GOB', color: '#D9773B', dark: '#7A3A15' },
  { id: 'river', name: 'River Kings', short: 'RVK', color: '#2BB3C0', dark: '#0F5A61' },
  { id: 'altai', name: 'Altai United', short: 'ALT', color: '#7E57C2', dark: '#3B2470' },
  { id: 'sky', name: 'Blue Sky FC', short: 'BSK', color: '#4D8BF5', dark: '#1D3F94' },
];
export const ROUNDS = 6;
export const LEVEL_BY_ROUND = ['easy', 'easy', 'normal', 'normal', 'hard', 'hard'];

const hash = (s) => {
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
};

// Club burt 3 toglogch (tuunii bolon oorchlogdohgui)
export function clubSquad(club, exclude = []) {
  const pool = ALL_PLAYERS.filter((p) => !exclude.includes(p.id));
  const h = hash(club.id);
  const pick = [];
  for (let i = 0; pick.length < 3 && i < 50; i++) {
    const p = pool[(h + i * 7) % pool.length];
    if (!pick.includes(p)) pick.push(p);
  }
  const gk = pick.slice().sort((a, b) => b.def - a.def)[0];
  const rest = pick.filter((p) => p !== gk).sort((a, b) => b.sho - a.sho);
  return [rest[0], rest[1], gk];
}

export function newSeason() {
  const order = CLUBS.slice().sort(() => Math.random() - 0.5);
  const table = {};
  ['me', ...CLUBS.map((c) => c.id)].forEach((id) => (table[id] = { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }));
  return { round: 0, fixtures: order.map((c) => c.id), table, results: [], done: false, started: Date.now() };
}

export async function getCareer(uid) {
  try {
    const s = await AsyncStorage.getItem(K(uid));
    return s ? JSON.parse(s) : null;
  } catch (e) {
    return null;
  }
}
export async function saveCareer(uid, c) {
  try {
    await AsyncStorage.setItem(K(uid), JSON.stringify(c));
  } catch (e) {}
}

const rec = (t, gf, ga) => {
  t.p++;
  t.gf += gf;
  t.ga += ga;
  if (gf > ga) {
    t.w++;
    t.pts += 3;
  } else if (gf === ga) {
    t.d++;
    t.pts += 1;
  } else t.l++;
};
const sim = () => {
  const g = () => [0, 0, 1, 1, 1, 2, 2, 3, 4][Math.floor(Math.random() * 9)];
  return [g(), g()];
};

// Minii toglolt + busad clubuudyn toglolt (simulyatsi)
export function recordRound(c, myGoals, oppGoals) {
  const opp = c.fixtures[c.round];
  rec(c.table.me, myGoals, oppGoals);
  rec(c.table[opp], oppGoals, myGoals);
  c.results.push({ round: c.round + 1, opp, score: myGoals + '-' + oppGoals });
  const others = CLUBS.map((x) => x.id).filter((id) => id !== opp);
  // 5 club -> 2 toglolt, 1 ni amarna
  const sh = others.sort(() => Math.random() - 0.5);
  for (let i = 0; i + 1 < sh.length; i += 2) {
    const [a, b] = sim();
    rec(c.table[sh[i]], a, b);
    rec(c.table[sh[i + 1]], b, a);
  }
  c.round++;
  if (c.round >= ROUNDS) c.done = true;
  return c;
}

export function standings(c) {
  return Object.entries(c.table)
    .map(([id, t]) => ({ id, ...t, gd: t.gf - t.ga }))
    .sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf);
}
export const PRIZE = [200, 120, 80, 40, 20, 10, 5];
