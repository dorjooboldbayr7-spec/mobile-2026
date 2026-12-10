// Point (hereglegch burd utsan dotor)
import AsyncStorage from '@react-native-async-storage/async-storage';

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
