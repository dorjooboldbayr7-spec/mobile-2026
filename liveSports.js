// Buh sportiin LIVE: ESPN-iin public scoreboard (key shaardahgui, ungui).
// state: 'in' = LIVE yvj bga, 'pre' = ehleegui, 'post' = duussan
import { DEMO_MODE } from './config';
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
    logo: t.logo || (t.logos && t.logos[0] && t.logos[0].href) || (a.flag && a.flag.href) || null,
    score: c.score !== undefined && c.score !== null ? String(c.score) : '',
    winner: !!c.winner,
    teamId: t.id ? String(t.id) : '',
  };
};

// Neg tuluv bolgoj ESPN-iin event/competition-iig tsewerhen object bolgono
function normalize(ev, comp, league, sportKey, path) {
  const cs = comp.competitors || [];
  if (cs.length < 2) return null;
  const home = cs.find((c) => c.homeAway === 'home') || cs[0];
  const away = cs.find((c) => c.homeAway === 'away') || cs[1];
  const st = comp.status || ev.status || {};
  const type = st.type || {};
  return {
    id: String(comp.id || ev.id) + ':' + league,
    eventId: String(ev.id || comp.id),
    path,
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

export async function fetchLeague(path, leagueName, sportKey, dates) {
  const d = await getJson(BASE + path + '/scoreboard' + (dates ? '?dates=' + dates : ''));
  const out = [];
  (d.events || []).forEach((ev) => {
    const comps = ev.competitions || [];
    comps.forEach((comp) => {
      const g = normalize(ev, comp, leagueName, sportKey, path);
      if (g) out.push(g);
    });
  });
  return out;
}

// sportKey = 'all' esvel 'basketball' g.m. Neg league aldaatai bolbol busad ni ajillana.
// key: 'all', 'basketball' esvel ['basketball','hockey'] (durtai sportuud)
const pickSports = (key) => {
  const list = Array.isArray(key) ? key : [key];
  return SPORTS.filter((s) => s.leagues && (list.includes('all') || list.includes(s.key)));
};

export async function fetchGames(sportKey = 'all') {
  const sports = pickSports(sportKey);
  const jobs = [];
  sports.forEach((s) => s.leagues.forEach(([path, name]) => jobs.push(fetchLeague(path, name, s.key))));
  // DEMO: ochigdriin (duussan) togloltuudiig ch avna - tednees LIVE hiine
  if (DEMO_MODE) sports.forEach((s) => s.leagues.slice(0, 2).forEach(([path, name]) => jobs.push(fetchLeague(path, name, s.key, ymd(-1)))));
  const res = await Promise.allSettled(jobs);
  let games = [];
  let failed = 0;
  res.forEach((r) => (r.status === 'fulfilled' ? games.push(...r.value) : failed++));
  if (DEMO_MODE) games = demoize(games, sports);
  else if (games.length === 0 && failed === res.length) throw new Error('Internet holbolt alga esvel live service ajillahgui bna');
  const rank = { in: 0, pre: 1, post: 2 };
  games.sort((a, b) => rank[a.state] - rank[b.state] || String(a.date).localeCompare(String(b.date)));
  return games;
}

// ================== DEMO (huuramch live) ==================
function ymd(dayOffset) {
  const d = new Date(Date.now() + dayOffset * 86400000 - 5 * 3600000); // ESPN = AN-iin tsag
  return d.getUTCFullYear() + String(d.getUTCMonth() + 1).padStart(2, '0') + String(d.getUTCDate()).padStart(2, '0');
}
const hash = (str) => {
  let h = 7;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h;
};
const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'];
const mss = (sec) => Math.floor(sec / 60) + ':' + String(Math.floor(sec % 60)).padStart(2, '0');

// Tsag yavj bgaa met: odoogiin tsagaas hamaarch sekund tutam uurchlugdunu
function demoClock(sport, seed) {
  const t = (Date.now() / 1000 + (seed % 3000)) % 3000; // 50 min-d neg toirno
  const f = t / 3000;
  if (sport === 'basketball') { const q = Math.floor(f * 4); return { period: q + 1, clock: mss(720 - (f * 4 - q) * 720), detail: 'Q' + (q + 1) + ' ' + mss(720 - (f * 4 - q) * 720) }; }
  if (sport === 'amfootball') { const q = Math.floor(f * 4); return { period: q + 1, clock: mss(900 - (f * 4 - q) * 900), detail: 'Q' + (q + 1) + ' ' + mss(900 - (f * 4 - q) * 900) }; }
  if (sport === 'hockey') { const p = Math.floor(f * 3); return { period: p + 1, clock: mss(1200 - (f * 3 - p) * 1200), detail: ORD[p] + ' ' + mss(1200 - (f * 3 - p) * 1200) }; }
  if (sport === 'baseball') { const i = Math.floor(f * 9); return { period: i + 1, clock: '', detail: (f * 18) % 2 < 1 ? 'Top ' + ORD[i] : 'Bot ' + ORD[i] }; }
  if (sport === 'mma') { const r = Math.floor(f * 3); return { period: r + 1, clock: mss(300 - (f * 3 - r) * 300), detail: 'R' + (r + 1) + ' ' + mss(300 - (f * 3 - r) * 300) }; }
  const m = Math.floor(f * 90) + 1; // hulbumbug
  return { period: m > 45 ? 2 : 1, clock: m + "'", detail: m + "'" };
}

// Onoo: duussan onoonoos tsag yavsnii hereer osno
function demoScore(final, sport, seed) {
  const n = parseInt(final, 10);
  if (isNaN(n)) return final;
  const f = ((Date.now() / 1000 + (seed % 3000)) % 3000) / 3000;
  const k = sport === 'basketball' || sport === 'amfootball' ? 0.12 + 0.88 * f : 0.4 + 0.6 * f;
  return String(Math.round(n * k));
}

const FAKE_TEAMS = [
  ['Los Angeles Lakers', 'LAL', 'lal'], ['Golden State Warriors', 'GS', 'gs'], ['Boston Celtics', 'BOS', 'bos'], ['Miami Heat', 'MIA', 'mia'],
  ['Denver Nuggets', 'DEN', 'den'], ['Phoenix Suns', 'PHX', 'phx'], ['New York Knicks', 'NY', 'ny'], ['Dallas Mavericks', 'DAL', 'dal'],
];
// Internet/ESPN-ees yu ch irehgui bol (offline) bugd huuramch NBA togloom
function fakeNba() {
  const out = [];
  for (let i = 0; i < FAKE_TEAMS.length; i += 2) {
    const mk = ([name, abbr, k]) => ({ name, abbr, logo: 'https://a.espncdn.com/i/teamlogos/nba/500/' + k + '.png', score: '', winner: false, teamId: '' });
    const base = { path: 'basketball/nba', league: 'NBA', sport: 'basketball', fake: true, eventId: 'fake' + i };
    out.push({ ...base, id: 'fake-live-' + i, state: 'post', detail: 'Final', home: { ...mk(FAKE_TEAMS[i]), score: String(100 + ((i * 7) % 20)) }, away: { ...mk(FAKE_TEAMS[i + 1]), score: String(96 + ((i * 11) % 22)) }, date: new Date().toISOString() });
  }
  return out;
}

function demoize(games, sports) {
  const seen = new Set();
  let list = games.filter((g) => (seen.has(g.id) ? false : seen.add(g.id)));
  if (!list.length) list = fakeNba();
  // 1) LIVE: sport bureesee 2 duussan togloom (togtvortoi songolt) -> LIVE
  const post = list.filter((g) => g.state === 'post').sort((a, b) => hash(a.id) - hash(b.id));
  const perSport = {};
  const liveIds = new Set();
  post.forEach((g) => {
    perSport[g.sport] = perSport[g.sport] || 0;
    if (perSport[g.sport] < 2 && liveIds.size < 8) { perSport[g.sport]++; liveIds.add(g.id); }
  });
  list = list.map((g) => {
    if (!liveIds.has(g.id)) return g;
    const seed = hash(g.id);
    return { ...g, demo: 'live', state: 'in', ...demoClock(g.sport, seed), finalHome: g.home.score, finalAway: g.away.score,
      home: { ...g.home, winner: false, score: demoScore(g.home.score, g.sport, seed) }, away: { ...g.away, winner: false, score: demoScore(g.away.score, g.sport, seed + 1) } };
  });
  // 2) Udahgui: ehleegui togloom 6-aas tsuuhun bol huuramch tov nemne (ticket-d)
  const pre = list.filter((g) => g.state === 'pre');
  if (pre.length < 6) {
    const src = list.filter((g) => g.state !== 'pre');
    for (let i = 0; i < src.length && pre.length + i < 8; i++) {
      const g = src[i];
      const when = new Date(Date.now() + (i + 1) * 86400000);
      when.setUTCHours(11 + (i % 3), 30, 0, 0); // UB-iin 19:30-21:30 orchim
      list.push({ ...g, id: g.id + ':next', demo: 'pre', state: 'pre', detail: '', clock: '', period: 0, date: when.toISOString(),
        home: { ...g.away, score: '', winner: false }, away: { ...g.home, score: '', winner: false } });
    }
  }
  return list;
}

export const sportIcon = (key) => (sportOf(key) ? sportOf(key).icon : 'trophy');

// ---------- Neg togloltiin delgerengui: live onoo, highlight video, uil yavdal ----------
const clipOf = (v) => {
  const src = (v.links && v.links.source) || {};
  const mp4 = (src.HD && src.HD.href) || src.href || '';
  return {
    id: String(v.id),
    title: v.headline || v.title || '',
    thumb: v.thumbnail || (v.images && v.images[0] && v.images[0].url) || null,
    duration: v.duration || 0,
    mp4: /\.mp4($|\?)/.test(mp4) ? mp4 : '',
    web: (v.links && v.links.web && v.links.web.href) || '',
  };
};

export async function fetchSummary(g) {
  if (g.fake) return { game: g, videos: [], plays: [], box: [], leaders: [], venue: { name: 'Crypto.com Arena', city: 'Los Angeles, CA' } };
  if (g.demo === 'pre') {
    // Huuramch udahgui togloom: zuvhun talbain medeelel heregtei
    const d = await getJson(BASE + g.path + '/summary?event=' + g.eventId, 15000).catch(() => ({}));
    const v = (d.gameInfo && d.gameInfo.venue) || {};
    const venue = v.fullName ? { name: v.fullName, city: [v.address && v.address.city, v.address && v.address.state].filter(Boolean).join(', ') } : null;
    return { game: g, videos: [], plays: [], box: [], leaders: [], venue };
  }
  if (g.demo === 'live') {
    const r = await fetchSummary({ ...g, demo: null });
    const seed = hash(g.id);
    const game = { ...r.game, ...demoClock(g.sport, seed), id: g.id, demo: 'live', state: 'in',
      home: { ...r.game.home, winner: false, score: demoScore(g.finalHome, g.sport, seed) }, away: { ...r.game.away, winner: false, score: demoScore(g.finalAway, g.sport, seed + 1) } };
    return { ...r, game };
  }
  const d = await getJson(BASE + g.path + '/summary?event=' + g.eventId, 15000);
  let game = g;
  const h = d.header;
  if (h && h.competitions && h.competitions[0]) {
    const n = normalize(h, h.competitions[0], g.league, g.sport, g.path);
    if (n) game = { ...n, id: g.id, date: n.date || g.date };
  }
  const videos = (d.videos || []).map(clipOf).filter((v) => v.mp4);
  const raw = (d.keyEvents && d.keyEvents.length && d.keyEvents) || (d.scoringPlays && d.scoringPlays.length && d.scoringPlays) || d.plays || [];
  const plays = raw
    .slice(-25)
    .reverse()
    .map((p, i) => ({
      id: String(p.id || i),
      text: p.text || (p.type && p.type.text) || '',
      clock: (p.clock && p.clock.displayValue) || '',
      period: (p.period && (p.period.displayValue || (p.period.number ? 'P' + p.period.number : ''))) || '',
      score: p.awayScore !== undefined && p.homeScore !== undefined ? p.awayScore + ' - ' + p.homeScore : '',
      scoring: !!(p.scoringPlay || (p.type && /goal|touchdown|field goal|home run/i.test(p.type.text || ''))),
    }))
    .filter((p) => p.text);
  const v = (d.gameInfo && d.gameInfo.venue) || {};
  const venue = v.fullName ? { name: v.fullName, city: [v.address && v.address.city, v.address && v.address.state].filter(Boolean).join(', ') } : null;
  return { game, videos, plays, box: parseBox(d), leaders: parseLeaders(d), venue };
}

// ---------- Box score: bag burees, buleg burees togloch nariin statistik ----------
const athleteOf = (a) => ({
  id: String(a.id || ''),
  name: a.displayName || a.fullName || '',
  short: a.shortName || a.displayName || '',
  pos: (a.position && a.position.abbreviation) || '',
  headshot: (a.headshot && a.headshot.href) || null,
});
const teamOf = (t) => ({ name: t.displayName || '', abbr: t.abbreviation || '', logo: t.logo || (t.logos && t.logos[0] && t.logos[0].href) || null });
const cap = (x) => (x ? x.charAt(0).toUpperCase() + x.slice(1) : '');

function parseBox(d) {
  const out = [];
  const bp = (d.boxscore && d.boxscore.players) || [];
  bp.forEach((t) => {
    const groups = [];
    (t.statistics || []).forEach((st) => {
      const rows = (st.athletes || []).map((x) => ({ ...athleteOf(x.athlete || {}), pos: x.position ? x.position.abbreviation : athleteOf(x.athlete || {}).pos, starter: !!x.starter, dnp: !!x.didNotPlay, stats: x.stats || [] }));
      if (!rows.length) return;
      const labels = st.labels || st.names || [];
      const mixed = rows.some((r) => r.starter) && rows.some((r) => !r.starter);
      if (mixed) {
        groups.push({ name: 'Starters', labels, rows: rows.filter((r) => r.starter) });
        groups.push({ name: 'Bench', labels, rows: rows.filter((r) => !r.starter) });
      } else groups.push({ name: cap(st.name || st.text || 'Players'), labels, rows });
    });
    if (groups.length) out.push({ team: teamOf(t.team || {}), groups });
  });
  if (out.length) return out;
  // Hulbumbug: rosters (negtgel)
  (d.rosters || []).forEach((t) => {
    const roster = t.roster || [];
    if (!roster.length) return;
    const first = (roster.find((r) => r.stats && r.stats.length) || {}).stats || [];
    const PREF = ['totalGoals', 'goalAssists', 'totalShots', 'shotsOnTarget', 'saves', 'foulsCommitted', 'yellowCards', 'redCards'];
    let pick = PREF.map((k) => first.find((x) => x.name === k)).filter(Boolean);
    if (pick.length < 3) pick = first.slice(0, 7);
    const keys = pick.map((x) => x.name);
    const labels = pick.map((x) => x.abbreviation || x.shortDisplayName || x.name);
    const row = (r) => {
      const m = {};
      (r.stats || []).forEach((x) => (m[x.name] = x.displayValue));
      return { ...athleteOf(r.athlete || {}), pos: (r.position && r.position.abbreviation) || '', starter: !!r.starter, stats: keys.map((k) => (m[k] !== undefined ? m[k] : '-')) };
    };
    const groups = [
      { name: 'Starters', labels, rows: roster.filter((r) => r.starter).map(row) },
      { name: 'Subs', labels, rows: roster.filter((r) => !r.starter).map(row) },
    ].filter((g) => g.rows.length);
    if (groups.length) out.push({ team: teamOf(t.team || {}), groups });
  });
  return out;
}

// Togloltiin shildeg togloch (Points, Rebounds g.m.)
function parseLeaders(d) {
  const out = [];
  (d.leaders || []).forEach((t) => {
    (t.leaders || []).slice(0, 3).forEach((cat) => {
      const l = cat.leaders && cat.leaders[0];
      if (!l || !l.athlete) return;
      out.push({ cat: cat.displayName || cat.name || '', value: l.displayValue || '', team: teamOf(t.team || {}), player: athleteOf(l.athlete) });
    });
  });
  return out;
}

// ---------- Toglochiin huviin medeelel ----------
export async function fetchAthlete(path, id) {
  const d = await getJson('https://site.web.api.espn.com/apis/common/v3/sports/' + path + '/athletes/' + id, 12000);
  const a = d.athlete || {};
  const info = [
    ['Team', a.team && a.team.displayName],
    ['Position', a.position && a.position.displayName],
    ['Age', a.age],
    ['Born', a.displayDOB],
    ['Birthplace', a.displayBirthPlace],
    ['Height', a.displayHeight],
    ['Weight', a.displayWeight],
    ['College', a.college && a.college.name],
    ['Experience', a.displayExperience],
    ['Draft', a.displayDraft],
  ].filter(([, v]) => v !== undefined && v !== null && v !== '');
  const ss = a.statsSummary || {};
  return {
    name: a.displayName || '',
    jersey: a.displayJersey || (a.jersey ? '#' + a.jersey : ''),
    position: (a.position && a.position.abbreviation) || '',
    headshot: (a.headshot && a.headshot.href) || null,
    teamLogo: (a.team && a.team.logos && a.team.logos[0] && a.team.logos[0].href) || null,
    teamColor: a.team && a.team.color ? '#' + a.team.color : null,
    info,
    statsTitle: ss.displayName || 'Season stats',
    stats: (ss.statistics || []).slice(0, 6).map((x) => ({ label: x.abbreviation || x.shortDisplayName, value: x.displayValue, rank: x.rankDisplayValue || '' })),
  };
}

// ---------- Highlights tab: ESPN-iin albanii video medee (liga burees) ----------
export async function fetchHighlights(sportKey = 'all') {
  const sports = pickSports(sportKey);
  const jobs = [];
  sports.forEach((s) =>
    s.leagues.forEach(([path, name]) =>
      jobs.push(
        getJson(BASE + path + '/news?limit=40').then((d) =>
          (d.articles || [])
            .filter((a) => a.type === 'Media' && a.images && a.images.length)
            .slice(0, 8)
            .map((a) => ({
              id: String(a.id),
              title: a.headline || '',
              thumb: a.images[0].url,
              published: a.published || '',
              league: name,
              sport: s.key,
              web: (a.links && a.links.web && a.links.web.href) || '',
            }))
        )
      )
    )
  );
  const res = await Promise.allSettled(jobs);
  const seen = new Set();
  const out = [];
  res.forEach((r) => r.status === 'fulfilled' && r.value.forEach((x) => !seen.has(x.id) && (seen.add(x.id), out.push(x))));
  if (out.length === 0 && res.every((r) => r.status === 'rejected')) throw new Error('Internet holbolt alga baina');
  out.sort((a, b) => String(b.published).localeCompare(String(a.published)));
  return out.slice(0, 60);
}

// Neg klipiin mp4 hayag (Highlights tab deer darah uyd)
export async function fetchClip(id) {
  const d = await getJson('https://content.core.api.espn.com/v1/video/clips/' + id, 12000);
  const v = (d.videos && d.videos[0]) || d;
  return clipOf(v);
}

export const ago = (iso) => {
  const t = new Date(iso).getTime();
  if (!t) return '';
  const m = Math.max(1, Math.round((Date.now() - t) / 60000));
  if (m < 60) return m + 'm ago';
  if (m < 1440) return Math.round(m / 60) + 'h ago';
  return Math.round(m / 1440) + 'd ago';
};
export const mmss = (s) => (s ? Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0') : '');

// Togloltod klip baihgui bol tuhain ligiin suuliin highlight video (mp4-tai)
export async function fetchLeagueClips(path, n = 5) {
  const d = await getJson(BASE + path + '/news?limit=40');
  const media = (d.articles || []).filter((a) => a.type === 'Media').slice(0, n);
  const res = await Promise.allSettled(media.map((a) => fetchClip(a.id)));
  return res.filter((r) => r.status === 'fulfilled' && r.value.mp4).map((r) => r.value);
}

// ---------- Durtai bag songoh ----------
export const TEAM_LEAGUES = {
  basketball: [['basketball/nba', 'NBA'], ['basketball/wnba', 'WNBA']],
  football: [['soccer/eng.1', 'Premier League'], ['soccer/esp.1', 'La Liga'], ['soccer/ger.1', 'Bundesliga'], ['soccer/ita.1', 'Serie A'], ['soccer/fra.1', 'Ligue 1'], ['soccer/usa.1', 'MLS']],
  amfootball: [['football/nfl', 'NFL']],
  baseball: [['baseball/mlb', 'MLB']],
  hockey: [['hockey/nhl', 'NHL']],
};

export async function fetchTeams(path) {
  const d = await getJson(BASE + path + '/teams?limit=400');
  const lg = (d.sports && d.sports[0] && d.sports[0].leagues && d.sports[0].leagues[0]) || {};
  return (lg.teams || [])
    .map((x) => x.team || {})
    .map((t) => ({
      key: path + ':' + t.id,
      id: String(t.id),
      path,
      name: t.displayName || '',
      abbr: t.abbreviation || '',
      logo: (t.logos && t.logos[0] && t.logos[0].href) || null,
      color: t.color ? '#' + t.color : null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

// Togloltod durtai bag orolstson uu
export const hasTeam = (g, keys) => keys.has(g.path + ':' + g.home.teamId) || keys.has(g.path + ':' + g.away.teamId);
