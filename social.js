// Reels: like, comment, share + hogjiltei comment bichdeg BOT
import AsyncStorage from '@react-native-async-storage/async-storage';

const LK = 'playnex_likes';
const CK = (id) => 'playnex_comments_' + id;

const hash = (s) => {
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
};
const rng = (seed) => {
  let x = seed || 1;
  return () => ((x = (x * 1103515245 + 12345) >>> 0) / 4294967296);
};
export const fmtCount = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(n >= 1e4 ? 0 : 1) + 'K' : String(n));

// ---- Like ----
export async function getLikes() {
  try {
    const s = await AsyncStorage.getItem(LK);
    return s ? JSON.parse(s) : {};
  } catch (e) {
    return {};
  }
}
export async function toggleLike(id, force) {
  const all = await getLikes();
  const on = force !== undefined ? force : !all[id];
  if (on) all[id] = 1;
  else delete all[id];
  try {
    await AsyncStorage.setItem(LK, JSON.stringify(all));
  } catch (e) {}
  return on;
}
export const baseLikes = (id) => 800 + (hash(id) % 96000);

// ---- BOT ----
const BOTS = ['MemeMachine', 'BanterBot', 'GoatDetector', 'HypeBot', 'SarcasmBot', 'CoachBot', 'ReplayBot', 'MongolFanBot'];
const GENERAL = [
  '{N} woke up and chose violence',
  'Defender is still looking for his ankles 😂',
  'I watched this 47 times and I am NOT ok',
  'Commentator lost his voice after this one 😭',
  'This should be illegal in at least 12 countries',
  'Ref: "I did not see anything" 👀',
  'Not me trying this in my living room and breaking a lamp 💀',
  'Physics left the chat 🚀',
  '{N} said "not today" and meant it',
  'My heart rate went from 70 to 190 real quick',
  'Ene bol jinhene GOAT 🐐',
  'Hicheel deeree uzej baigaa hun 🙋',
  'Bagsh irehees umnu dahiad neg uzye 😂',
  'Mongol fans online 🇲🇳🔥',
  'Somebody check on the other team, they are not fine',
  'Put this in a museum 🖼️',
];
const SPORT = {
  basketball: ['That rim said "come in, door is open" 🏀', 'Shot so clean it got a car wash', 'Bucket and a half from {N}', 'Defense was on vacation mode 🏖️'],
  football: ['Goalkeeper is still diving as we speak', 'Top bins, no wifi needed 📡', 'That net needs therapy after this', '{N} with the cheat code ⚽'],
  amfootball: ['That tackle had a mortgage payment in it', 'Run, Forrest, run 🏈', '{N} just ran through a brick wall'],
  hockey: ['Puck moved faster than my wifi 🏒', 'Goalie saw his whole life flash before his eyes'],
  baseball: ['That ball is still in orbit 🛰️', 'NASA called, they want their rocket back ⚾'],
  mma: ['Lights out. Somebody call his mom 📞', 'He felt that in his next life 🥊'],
};
const REPLIES = ['Facts 💯', 'You get it 👏', 'Agreed. Also go drink some water 💧', 'Screenshot this, it is history 📸', 'Say it louder for the people in the back 📢', 'Top 1 comment, no debate', 'Zov oo! 🔥'];
const KEY_REPLIES = [
  [/goat|🐐/i, 'GOAT debate again? 🐐 Bring snacks, this will take a while'],
  [/messi|ronaldo|cr7/i, 'Messi vs Ronaldo? I am a bot and even I am tired 🏃'],
  [/lebron|curry|jordan/i, 'Ring count discussion incoming in 3... 2... 💍'],
  [/haha|lol|lmao|😂|💀/i, 'Glad I am not the only one crying 😂'],
  [/goy|saihan|gaigui|hu+ |ymar|yamar/i, 'Uneheer goy! Dahiad 10 udaa uzne 🔥'],
  [/\?/, 'Great question. I am just a bot, I only know vibes ✨'],
  [/bad|muu|boring|uiddtai/i, 'Respectfully... rewatch it in slow motion 👀'],
];

// Garchignaas nerees olno (jish: "LeBron James", "Lamine Yamal")
function nameFrom(title) {
  const m = (title || '').match(/\b([A-Z][a-zA-Z'.-]+(?:\s[A-Z][a-zA-Z'.-]+)+)\b/);
  return m ? m[1] : 'This guy';
}

export function botComments(item, n = 6) {
  const r = rng(hash(item.id));
  const N = nameFrom(item.title);
  const pool = [...(SPORT[item.sport] || []), ...GENERAL];
  const out = [];
  const used = new Set();
  while (out.length < n && used.size < pool.length) {
    const k = Math.floor(r() * pool.length);
    if (used.has(k)) continue;
    used.add(k);
    out.push({ id: 'b' + k, bot: true, user: BOTS[Math.floor(r() * BOTS.length)], text: pool[k].replace('{N}', N), likes: Math.floor(r() * 4000), ago: 1 + Math.floor(r() * 23) + 'h' });
  }
  return out.sort((a, b) => b.likes - a.likes);
}

export function botReply(text) {
  for (const [re, t] of KEY_REPLIES) if (re.test(text)) return t;
  return REPLIES[Math.floor(Math.random() * REPLIES.length)];
}

// ---- Hereglegchiin comment ----
export async function getComments(id) {
  try {
    const s = await AsyncStorage.getItem(CK(id));
    return s ? JSON.parse(s) : [];
  } catch (e) {
    return [];
  }
}
export async function addComment(id, c) {
  const list = await getComments(id);
  list.unshift(c);
  try {
    await AsyncStorage.setItem(CK(id), JSON.stringify(list.slice(0, 100)));
  } catch (e) {}
  return list;
}
