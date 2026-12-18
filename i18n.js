// Hel solih (EN / MN). Zovhon apps-iin oorin bichver (tses, tovch, garchig).
// ESPN-ees irdeg public ogogdol (bag, togloltyn ner, medee) angliar hevleer uldene.
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { EN, MN, PATS } from './i18nData';

const KEY = 'playnex_lang';

const DICT = {
  en: {
    // tabs
    'tab.home': 'Home',
    'tab.live': 'Live',
    'tab.highlights': 'Highlights',
    'tab.bet': 'Bet',
    'tab.games': 'Games',
    'tab.profile': 'Profile',
    // home
    'home.hi': 'Hi, {name}',
    'home.liveNow': '{n} games live right now',
    'home.tagline': 'Live sports. Anytime. Anywhere.',
    'home.forYou': 'For You',
    'home.allSports': 'All sports',
    'home.edit': 'Edit',
    'home.seeAll': 'See all',
    'home.topHighlights': 'Top Highlights',
    'home.noGames': 'No games in this sport right now.',
    'common.error': 'Something went wrong',
    'common.soon': 'Coming soon',
    // profile
    'profile.title': 'Profile',
    'profile.favorites': 'Favorites',
    'profile.memberSince': 'Member since',
    'profile.pointsSub': 'Play games or buy points · Watch LIVE',
    'profile.getPoints': 'Get points',
    'profile.predictions': 'My predictions',
    'profile.tickets': 'My tickets',
    'profile.noTickets': 'No tickets yet. Get them on a game page or in Games → Arena Tickets.',
    'profile.appColor': 'App color',
    'profile.noTeamColor': 'Team color missing: pick your favorite teams again.',
    'profile.myTeams': 'My teams',
    'profile.noTeams': 'No teams selected',
    'profile.language': 'Language',
    'profile.favSports': 'Favorite sports & teams',
    'profile.changePhoto': 'Change photo',
    'profile.logout': 'Log out',
    'profile.photoDenied': 'Photo permission denied',
    // games
    'games.title': 'Games',
    'games.sub': 'Play to collect points · use points to watch LIVE',
    'games.myPoints': 'My points',
    'games.tickets': 'Arena Tickets',
    'games.ticketsSub': 'See your seat in 360° and buy instantly',
    'games.ticketsPick': 'Pick a game, choose your seat in the arena · view it in 360° and buy',
    'games.noUpcoming': 'No upcoming games.',
    'games.playEarn': 'Play & earn',
    'games.play': 'Play',
    'games.duo': '2 players · 1 phone',
    'games.3pt.sub': 'Curry, Durant, Kobe, LeBron · 2K shot meter, money ball',
    'games.3pt.pts': 'up to +100 pts',
    'games.fb.sub': 'Messi, Ronaldo, Mbappé... pick 3 · FIFA rules',
    'games.fb.pts': '+40 pts / win',
    'games.fk.sub': 'Swipe to curl it · beat the wall',
    'games.fk.pts': '+10 pts / point',
    'games.quiz.sub': 'NBA, football, NFL... questions & answers',
    'games.quiz.pts': '+10 pts / question',
    'games.penking.sub': 'Take turns shooting',
    'games.trivia.sub': 'Who is faster?',
    // progress
    'prog.missions': 'Daily missions',
    'prog.claim': 'Claim',
    'prog.done': 'Done',
    'prog.level': 'Level {n}',
    'prog.badges': 'Badges',
    'prog.noPredictions': 'No bets yet. Open an upcoming game and pick a winner.',
    'prog.checkResults': 'Check results',
    'pred.notFinished': '{n} game(s) not finished yet. Check again after the final whistle.',
    'pred.title': 'Who will win?',
    'pred.pickWinner': 'Pick who wins',
    'pred.notEnough': 'Not enough points: you have {n} pts',
    'pred.betSaved': 'Bet {s} pts placed! Win {w} pts if you are right',
    'pred.place': 'Bet {n} pts',
    'pred.final': 'Final: {s}',
    'pred.inProgress': 'Game in progress',
    'pred.rule': 'Bet {s} pts on the winner · Win and get {w} pts · Lose and the {s} pts go to the app pool',
    'pred.wins': 'wins',
    'pred.balance': 'You have {n} pts',
    'pred.placed': 'You bet on {t} · win {w} pts if they win',
    'pred.won': 'WON +{n}',
    'pred.lost': 'LOST -{n}',
    'pred.push': 'DRAW · +{n} back',
    'pred.pending': 'PENDING',
    'pred.myPick': 'Pick',
    'pred.house': 'App pool: {n} pts',
  },
  mn: {
    'tab.home': 'Нүүр',
    'tab.live': 'Шууд',
    'tab.highlights': 'Тойм',
    'tab.bet': 'Бооцоо',
    'tab.games': 'Тоглоом',
    'tab.profile': 'Профайл',
    'home.hi': 'Сайн уу, {name}',
    'home.liveNow': 'Яг одоо {n} тоглолт шууд явж байна',
    'home.tagline': 'Спорт шууд. Хэзээ ч. Хаана ч.',
    'home.forYou': 'Танд',
    'home.allSports': 'Бүх спорт',
    'home.edit': 'Засах',
    'home.seeAll': 'Бүгдийг',
    'home.topHighlights': 'Шилдэг тойм',
    'home.noGames': 'Энэ спортоор одоо тоглолт алга.',
    'common.error': 'Алдаа гарлаа',
    'common.soon': 'Удахгүй нэмэгдэнэ',
    'profile.title': 'Профайл',
    'profile.favorites': 'Дуртай',
    'profile.memberSince': 'Бүртгүүлсэн',
    'profile.pointsSub': 'Тоглоом тоглож эсвэл худалдаж авна · LIVE үзнэ',
    'profile.getPoints': 'Оноо авах',
    'profile.predictions': 'Миний таамаг',
    'profile.tickets': 'Миний тасалбар',
    'profile.noTickets': 'Тасалбар алга. Тоглолтын хуудас эсвэл Тоглоом → Arena Tickets-ээс авна.',
    'profile.appColor': 'Аппын өнгө',
    'profile.noTeamColor': 'Багийн өнгө алга: дуртай багаа дахин сонгоно уу.',
    'profile.myTeams': 'Миний багууд',
    'profile.noTeams': 'Баг сонгоогүй байна',
    'profile.language': 'Хэл',
    'profile.favSports': 'Дуртай спорт, баг',
    'profile.changePhoto': 'Зураг солих',
    'profile.logout': 'Гарах',
    'profile.photoDenied': 'Зургийн эрх өгөгдсөнгүй',
    'games.title': 'Тоглоом',
    'games.sub': 'Тоглож оноо цуглуул · оноогоор LIVE үзнэ',
    'games.myPoints': 'Миний оноо',
    'games.tickets': 'Arena Tickets',
    'games.ticketsSub': 'Суудлаа 360°-аар харж шууд худалдаж ав',
    'games.ticketsPick': 'Тоглолтоо сонгоод суудлаа сонгоно · 360°-аар харж худалдаж авна',
    'games.noUpcoming': 'Удахгүй болох тоглолт алга.',
    'games.playEarn': 'Тоглож оноо цуглуул',
    'games.play': 'Тоглох',
    'games.duo': '2 тоглогч · 1 утас',
    'games.3pt.sub': 'Curry, Durant, Kobe, LeBron · 2K шидэлтийн хэмжүүр, money ball',
    'games.3pt.pts': '+100 хүртэл оноо',
    'games.fb.sub': 'Messi, Ronaldo, Mbappé... 3-ыг сонго · FIFA дүрэм',
    'games.fb.pts': 'хожилд +40 оноо',
    'games.fk.sub': 'Хуруугаа гүйлгэж муруйлгаж өшиглө · ханыг давуул',
    'games.fk.pts': 'гоол бүрт +10 оноо',
    'games.quiz.sub': 'NBA, хөлбөмбөг, NFL... асуулт хариулт',
    'games.quiz.pts': 'асуулт бүрт +10 оноо',
    'games.penking.sub': 'Ээлжилж торгууль',
    'games.trivia.sub': 'Хэн нь хурдан бэ',
    'prog.missions': 'Өдрийн даалгавар',
    'prog.claim': 'Авах',
    'prog.done': 'Дууссан',
    'prog.level': 'Түвшин {n}',
    'prog.badges': 'Медаль',
    'prog.noPredictions': 'Бооцоо алга. Удахгүй болох тоглолтыг нээж хожих багаа сонгоно.',
    'prog.checkResults': 'Үр дүн шалгах',
    'pred.notFinished': '{n} тоглолт дуусаагүй байна. Дууссаны дараа дахин шалгаарай.',
    'pred.title': 'Хэн хожих вэ?',
    'pred.pickWinner': 'Хэн хожихоо сонго',
    'pred.notEnough': 'Оноо хүрэхгүй: танд {n} оноо бий',
    'pred.betSaved': '{s} оноо тавилаа! Таавал {w} оноо авна',
    'pred.place': '{n} оноо тавих',
    'pred.final': 'Эцсийн: {s}',
    'pred.inProgress': 'Тоглолт явагдаж байна',
    'pred.rule': 'Хожих багт {s} оноо тавина · Таавал {w} оноо авна · Таахгүй бол {s} оноо аппын хуримтлал руу орно',
    'pred.wins': 'хожно',
    'pred.balance': 'Танд {n} оноо бий',
    'pred.placed': 'Та {t}-д тавьсан · хожвол {w} оноо авна',
    'pred.won': 'ХОЖЛОО +{n}',
    'pred.lost': 'ХОЖИГДЛОО -{n}',
    'pred.push': 'ТЭНЦЭЭ · +{n} буцаалаа',
    'pred.pending': 'ХҮЛЭЭГДЭЖ БАЙНА',
    'pred.myPick': 'Сонголт',
    'pred.house': 'Аппын хуримтлал: {n} оноо',
  },
};

let lang = 'en';
const listeners = new Set();

export function t(key, vars) {
  let s = (DICT[lang] && DICT[lang][key]) || DICT.en[key] || key;
  if (vars) Object.keys(vars).forEach((k) => (s = s.split('{' + k + '}').join(String(vars[k]))));
  return s;
}

export const getLang = () => lang;

// ---- Delgets deer garah bichver burig orchuulna (i18nPatch.js duudna) ----
// EN: latinaar bichsen mongol -> angli. MN: angli/latin mongol -> kirill.
// Tolid baihgui bichver (ESPN-ii bag, toglogchiin ner, medee) oorchlogdohgui.
const RX = PATS.map(([rx, names, en, mn]) => [new RegExp(rx), names, en, mn]);
const cache = { en: new Map(), mn: new Map() };
const fill = (tpl, names, m) => names.reduce((s, n, i) => s.split('{' + n + '}').join(translate(m[i + 1])), tpl);
export function translate(str) {
  if (typeof str !== 'string' || !/[A-Za-z]/.test(str)) return str;
  const c = cache[lang];
  const hit = c.get(str);
  if (hit !== undefined) return hit;
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(str);
  const core = m[2];
  let out = lang === 'mn' ? MN[core] : EN[core];
  if (out === undefined) {
    for (const [rx, names, en, mn] of RX) {
      const tpl = lang === 'mn' ? mn : en;
      if (!tpl) continue;
      const mm = rx.exec(core);
      if (mm) {
        out = fill(tpl, names, mm);
        break;
      }
    }
  }
  const res = out === undefined ? str : m[1] + out + m[3];
  if (c.size > 3000) c.clear();
  c.set(str, res);
  return res;
}

export async function loadLang() {
  try {
    const v = await AsyncStorage.getItem(KEY);
    if (v === 'en' || v === 'mn') lang = v;
  } catch (e) {}
  return lang;
}

export function setLang(l) {
  if (l !== 'en' && l !== 'mn') return;
  lang = l;
  AsyncStorage.setItem(KEY, l).catch(() => {});
  listeners.forEach((fn) => fn(l));
}

// App.js: hel solihod buh delgets dahin zurna
export function useLang() {
  const [l, set] = useState(lang);
  useEffect(() => {
    listeners.add(set);
    return () => listeners.delete(set);
  }, []);
  return l;
}
