// Point (hereglegch burd utsan dotor)
import AsyncStorage from '@react-native-async-storage/async-storage';
import { track } from './progress';

const K = (uid) => 'playnex_points_' + (uid || 'guest');

export async function getWallet(uid) {
  try {
    const s = await AsyncStorage.getItem(K(uid));
    const w = s ? JSON.parse(s) : null;
    return w && typeof w.points === 'number' ? w : { points: 0, best: {} };
  } catch (e) {
    return { points: 0, best: {} };
  }
}

// Point nemne, sport burd hamgiin undur onoog hadgalna
export async function addPoints(uid, n, sport, score) {
  const w = await getWallet(uid);
  w.points += n;
  if (sport && (w.best[sport] || 0) < score) w.best[sport] = score;
  try {
    await AsyncStorage.setItem(K(uid), JSON.stringify(w));
  } catch (e) {}
  // Level, daalgavar, medal-d burtgene (togloom duusahad)
  if (sport) {
    try {
      if (sport.indexOf('3pt-') === 0) await track(uid, '3pt', score);
      else if (sport === 'football-goals') await track(uid, 'fb', { goals: score || 0, win: n >= 30 });
      else if (sport === 'freekick') await track(uid, 'game', score || 0);
      else await track(uid, 'quiz', score || 0);
    } catch (e) {}
  }
  return w;
}

// Point zartsuulah (ticket). Hureltsehgui bol { ok: false }
export async function spendPoints(uid, n) {
  const w = await getWallet(uid);
  if (w.points < n) return { ok: false, wallet: w };
  w.points -= n;
  try {
    await AsyncStorage.setItem(K(uid), JSON.stringify(w));
  } catch (e) {}
  return { ok: true, wallet: w };
}

// ---- Tasalbar (ticket) ----
const T = (uid) => 'playnex_tickets_' + (uid || 'guest');
export async function getTickets(uid) {
  try {
    const s = await AsyncStorage.getItem(T(uid));
    return s ? JSON.parse(s) : [];
  } catch (e) {
    return [];
  }
}
export async function addTicket(uid, t) {
  const list = await getTickets(uid);
  list.unshift(t);
  try {
    await AsyncStorage.setItem(T(uid), JSON.stringify(list));
  } catch (e) {}
  return list;
}

// ---- Live uzeh erh (point-oor) ----
export const LIVE_PRICE = 50; // neg live togloltyg neeh une
const U = (uid) => 'playnex_unlocks_' + (uid || 'guest');
export async function getUnlocks(uid) {
  try {
    const s = await AsyncStorage.getItem(U(uid));
    return s ? JSON.parse(s) : {};
  } catch (e) {
    return {};
  }
}
export async function isUnlocked(uid, gameId) {
  const u = await getUnlocks(uid);
  return !!u[gameId];
}
// Point zartsuulj live-iig neene. { ok, wallet }
export async function unlockLive(uid, gameId, price = LIVE_PRICE) {
  if (await isUnlocked(uid, gameId)) return { ok: true, wallet: await getWallet(uid) };
  const r = await spendPoints(uid, price);
  if (!r.ok) return r;
  const u = await getUnlocks(uid);
  u[gameId] = Date.now();
  try {
    await AsyncStorage.setItem(U(uid), JSON.stringify(u));
  } catch (e) {}
  try {
    await track(uid, 'live');
  } catch (e) {}
  return r;
}

// ---- Point Shop: point hudaldaj avah (jinhene mungu tatahgui) ----
export const PACKS = [
  { id: 'p100', pts: 100, bonus: 0, price: 1900 },
  { id: 'p300', pts: 300, bonus: 30, price: 4900 },
  { id: 'p750', pts: 750, bonus: 100, price: 9900, tag: 'POPULAR' },
  { id: 'p2000', pts: 2000, bonus: 400, price: 19900, tag: 'BEST VALUE' },
];
const P = (uid) => 'playnex_purchases_' + (uid || 'guest');
export async function getPurchases(uid) {
  try {
    const s = await AsyncStorage.getItem(P(uid));
    return s ? JSON.parse(s) : [];
  } catch (e) {
    return [];
  }
}
export async function buyPack(uid, pack, method) {
  const w = await addPoints(uid, pack.pts + pack.bonus);
  const list = await getPurchases(uid);
  list.unshift({ id: 'B' + Date.now(), pack: pack.id, pts: pack.pts + pack.bonus, price: pack.price, method, at: new Date().toISOString() });
  try {
    await AsyncStorage.setItem(P(uid), JSON.stringify(list.slice(0, 50)));
  } catch (e) {}
  return w;
}

// ---- Odor buriin unegui bonus ----
export const DAILY_BONUS = 20;
const D = (uid) => 'playnex_daily_' + (uid || 'guest');
const today = () => new Date().toISOString().slice(0, 10);
export async function canClaimDaily(uid) {
  try {
    return (await AsyncStorage.getItem(D(uid))) !== today();
  } catch (e) {
    return false;
  }
}
export async function claimDaily(uid) {
  if (!(await canClaimDaily(uid))) return null;
  try {
    await AsyncStorage.setItem(D(uid), today());
  } catch (e) {}
  return addPoints(uid, DAILY_BONUS);
}

// Apps-iin huraamj: bootsoond hojigdson onoo end tsugluulna (buh hereglegchiin niit)
const HOUSE = 'playnex_house';
export async function getHouse() {
  try {
    return parseInt((await AsyncStorage.getItem(HOUSE)) || '0', 10) || 0;
  } catch (e) {
    return 0;
  }
}
export async function addHouse(n) {
  const v = (await getHouse()) + n;
  await AsyncStorage.setItem(HOUSE, String(v)).catch(() => {});
  return v;
}
