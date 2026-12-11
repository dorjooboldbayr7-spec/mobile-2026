// Player Packs: point-oor bagts neej shine toglogch avna. Davhardval point butsaana.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ALL_PLAYERS, STARTERS } from './footballPlayers';
import { spendPoints, addPoints } from './points';
import { track } from './progress';

const K = (uid) => 'playnex_owned_' + (uid || 'guest');
export const PACK_TYPES = [
  { id: 'gold', name: 'Gold Pack', price: 100, desc: '1 toglogch · 86+', odds: { gold: 0.7, rare: 0.25, icon: 0.05 }, colors: ['#F2DFA0', '#9A6B12'] },
  { id: 'premium', name: 'Premium Pack', price: 250, desc: '1 toglogch · 88+ bolomj ondor', odds: { gold: 0.3, rare: 0.5, icon: 0.2 }, colors: ['#FFF2C4', '#C98A1A'] },
  { id: 'icon', name: 'Icon Pack', price: 600, desc: 'Bataltai 90+', odds: { gold: 0, rare: 0, icon: 1 }, colors: ['#E9D6FF', '#5B2FB0'] },
];
export const DUP_REFUND = 30;

export async function getOwned(uid) {
  try {
    const s = await AsyncStorage.getItem(K(uid));
    return s ? JSON.parse(s) : STARTERS.slice();
  } catch (e) {
    return STARTERS.slice();
  }
}

const tier = (p) => (p.ovr >= 90 ? 'icon' : p.ovr >= 88 ? 'rare' : 'gold');

// { ok, player, dup, wallet } esvel { ok: false, wallet }
export async function openPack(uid, type) {
  const r = await spendPoints(uid, type.price);
  if (!r.ok) return r;
  const roll = Math.random();
  const t = roll < type.odds.icon ? 'icon' : roll < type.odds.icon + type.odds.rare ? 'rare' : 'gold';
  let pool = ALL_PLAYERS.filter((p) => tier(p) === t);
  if (!pool.length) pool = ALL_PLAYERS;
  const owned = await getOwned(uid);
  // shine toglogchid ilu bolomjtoi
  const fresh = pool.filter((p) => !owned.includes(p.id));
  const src = fresh.length && Math.random() < 0.75 ? fresh : pool;
  const player = src[Math.floor(Math.random() * src.length)];
  const dup = owned.includes(player.id);
  let wallet = r.wallet;
  if (dup) wallet = await addPoints(uid, DUP_REFUND);
  else {
    owned.push(player.id);
    try {
      await AsyncStorage.setItem(K(uid), JSON.stringify(owned));
    } catch (e) {}
  }
  try {
    await track(uid, 'pack');
  } catch (e) {}
  return { ok: true, player, dup, wallet };
}
