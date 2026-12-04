// Buh sportiin LIVE: ESPN-iin public scoreboard (key shaardahgui, ungui).
// state: 'in' = LIVE yvj bga, 'pre' = ehleegui, 'post' = duussan
const BASE = 'https://site.api.espn.com/apis/site/v2/sports/';

export const SPORTS = [
  { key: 'all', label: 'All', icon: 'apps' },
  {
    key: 'basketball', label: 'Basketball', icon: 'basketball',
    leagues: [['basketball/nba', 'NBA'], ['basketball/wnba', 'WNBA'], ['basketball/mens-college-basketball', 'NCAA M']],
  },
  {
    key: 'football', label: 'Football', icon: 'football',
    leagues: [
      ['soccer/eng.1', 'Premier League'], ['soccer/esp.1', 'La Liga'], ['soccer/ger.1', 'Bundesliga'],
      ['soccer/ita.1', 'Serie A'], ['soccer/fra.1', 'Ligue 1'], ['soccer/uefa.champions', 'Champions League'],
      ['soccer/uefa.europa', 'Europa League'], ['soccer/usa.1', 'MLS'],
    ],
  },
  { key: 'amfootball', label: 'NFL', icon: 'american-football', leagues: [['football/nfl', 'NFL'], ['football/college-football', 'NCAA Football']] },
  { key: 'baseball', label: 'Baseball', icon: 'baseball', leagues: [['baseball/mlb', 'MLB']] },
  { key: 'hockey', label: 'Hockey', icon: 'snow', leagues: [['hockey/nhl', 'NHL']] },
  { key: 'mma', label: 'MMA', icon: 'body', leagues: [['mma/ufc', 'UFC']] },
];

const sportOf = (key) => SPORTS.find((s) => s.key === key);

async function getJson(url, ms = 9000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctrl.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally {
    clearTimeout(timer);
  }
}

const side = (c) => {
  const t = c.team || {};
  const a = c.athlete || {};
  return {
    name: t.displayName || a.displayName || '?',
    abbr: t.abbreviation || a.shortName || '',
    logo: t.logo || (a.flag && a.flag.href) || null,
    score: c.score !== undefined && c.score !== null ? String(c.score) : '',
    winner: !!c.winner,
  };
};

// Neg tuluv bolgoj ESPN-iin event/competition-iig tsewerhen object bolgono
function normalize(ev, comp, league, sportKey) {
  const cs = comp.competitors || [];
  if (cs.length < 2) return null;
  const home = cs.find((c) => c.homeAway === 'home') || cs[0];
  const away = cs.find((c) => c.homeAway === 'away') || cs[1];
  const st = comp.status || ev.status || {};
  const type = st.type || {};
  return {
    id: String(comp.id || ev.id) + ':' + league,
    league,
    sport: sportKey,
    state: type.state || 'pre', // pre | in | post
    detail: type.shortDetail || type.detail || '',
    clock: st.displayClock || '',
    period: st.period || 0,
    date: comp.date || ev.date || '',
    home: side(home),
    away: side(away),
  };
}

export async function fetchLeague(path, leagueName, sportKey) {
  const d = await getJson(BASE + path + '/scoreboard');
  const out = [];
  (d.events || []).forEach((ev) => {
    const comps = ev.competitions || [];
    comps.forEach((comp) => {
      const g = normalize(ev, comp, leagueName, sportKey);
      if (g) out.push(g);
    });
  });
  return out;
}

// sportKey = 'all' esvel 'basketball' g.m. Neg league aldaatai bolbol busad ni ajillana.
export async function fetchGames(sportKey = 'all') {
  const sports = SPORTS.filter((s) => s.leagues && (sportKey === 'all' || s.key === sportKey));
  const jobs = [];
  sports.forEach((s) => s.leagues.forEach(([path, name]) => jobs.push(fetchLeague(path, name, s.key))));
  const res = await Promise.allSettled(jobs);
  const games = [];
  let failed = 0;
  res.forEach((r) => (r.status === 'fulfilled' ? games.push(...r.value) : failed++));
  if (games.length === 0 && failed === res.length) throw new Error('Internet holbolt alga esvel live service ajillahgui bna');
  const rank = { in: 0, pre: 1, post: 2 };
  games.sort((a, b) => rank[a.state] - rank[b.state] || String(a.date).localeCompare(String(b.date)));
  return games;
}

export const sportIcon = (key) => (sportOf(key) ? sportOf(key).icon : 'trophy');
