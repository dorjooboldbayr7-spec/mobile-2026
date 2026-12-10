// Football 3v3 - togloomiin "tarhi": fizik, AI, FIFA shig dureem.
// Talbai W x H. Team 0 (bid) dooroos deesh (y=0 haalga ruu) dovtolno.
// Dureem: 2 hagas, aut (throw-in), korner, haalganii tsohilt, foul -> free kick, torguuli (penalty).
export const W = 60;
export const H = 100;
export const GOAL_L = 23;
export const GOAL_R = 37;
export const BAR = 2.5;
export const HALF_SECONDS = 75; // neg hagas (bodit sekund)
export const BOX = { x0: 15, x1: 45, d: 12 }; // torguuliin talbai
export const SPOT = 9; // torguuliin tseg haalganaas

export const DIFF = {
  easy: { speed: 0.86, tackle: 0.24, err: 0.15, range: 20, react: 0.55, myTackle: 0.85, save: 0.75 },
  normal: { speed: 0.95, tackle: 0.34, err: 0.1, range: 24, react: 0.35, myTackle: 0.72, save: 1 },
  hard: { speed: 1.02, tackle: 0.44, err: 0.065, range: 27, react: 0.2, myTackle: 0.62, save: 1.15 },
};

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
export const attackY = (team) => (team === 0 ? 0 : H);
export const ownY = (team) => (team === 0 ? H : 0);
const fwd = (team) => (team === 0 ? -1 : 1);
export const inBox = (team, x, y) => x > BOX.x0 && x < BOX.x1 && Math.abs(y - ownY(team)) < BOX.d; // team-iin OOROO talbai

// k: 0 = FWD, 1 = MID, 2 = GK
const HOME = [
  { x: 30, y: 56 },
  { x: 17, y: 72 },
  { x: 30, y: 94 },
];
const homeOf = (team, k) => (team === 0 ? HOME[k] : { x: W - HOME[k].x, y: H - HOME[k].y });

// roster: [[3 toglogch], [3 toglogch]]: { id, name, num, spd, sho, pas, def }
export function createMatch(diff = 'normal', roster, rnd = Math.random) {
  const s = {
    diff: DIFF[diff] || DIFF.normal,
    rnd,
    t: 0,
    half: 1,
    clock: 0, // ene hagast ongorson sekund
    phase: 'kickoff', // kickoff | play | goal | restart | half | end
    phaseT: 1.4,
    score: [0, 0],
    players: [],
    ball: { x: W / 2, y: H / 2, z: 0, vx: 0, vy: 0, vz: 0, owner: null, kicker: -1, kickT: -9, spin: 0, lastTeam: 0, curve: 0 },
    ctrl: 0,
    shootHold: 0,
    events: [],
    lastScorer: null,
    kickoffTeam: 0,
    restart: null, // { type, team, x, y }
    idleT: 0,
    stats: { shots: [0, 0], onTarget: [0, 0], tackles: [0, 0], fouls: [0, 0], corners: [0, 0] },
  };
  for (let team = 0; team < 2; team++)
    for (let k = 0; k < 3; k++) {
      const h = homeOf(team, k);
      const r = (roster && roster[team] && roster[team][k]) || { id: 't' + team + k, name: 'P' + k, num: [9, 7, 1][k], spd: 80, sho: 75, pas: 75, def: 50 };
      s.players.push({
        ...r,
        i: team * 3 + k,
        team,
        k,
        gk: k === 2 ? clamp(55 + r.def * 0.45, 55, 90) : 40,
        x: h.x,
        y: h.y,
        vx: 0,
        vy: 0,
        dir: team === 0 ? -Math.PI / 2 : Math.PI / 2,
        kickCd: 0,
        tackleCd: 0,
        stun: 0,
        dash: 0,
        dashX: 0,
        dashY: 0,
        decideCd: 0,
        saveCd: 0,
        dive: 0,
        diveDir: 1,
        stamina: 1,
        sprint: false,
        fouls: 0,
        yellow: false,
        goals: 0,
        kickT: -9,
      });
    }
  resetKickoff(s, 0);
  return s;
}

function place(s) {
  s.players.forEach((p) => {
    const h = homeOf(p.team, p.k);
    p.x = h.x;
    p.y = h.y;
    p.vx = p.vy = 0;
    p.stun = p.dash = p.kickCd = 0;
    p.dir = p.team === 0 ? -Math.PI / 2 : Math.PI / 2;
  });
}

function resetKickoff(s, team) {
  place(s);
  const f = s.players[team * 3];
  f.x = W / 2;
  f.y = H / 2 + (team === 0 ? 1.6 : -1.6);
  giveBall(s, f);
  s.ball.x = W / 2;
  s.ball.y = H / 2;
  s.kickoffTeam = team;
  s.shootHold = 0;
  s.restart = null;
  s.phase = 'kickoff';
  s.phaseT = 1.4;
  if (team === 0) s.ctrl = f.i;
}

function giveBall(s, p) {
  const b = s.ball;
  Object.assign(b, { owner: p.i, z: 0, vx: 0, vy: 0, vz: 0, kicker: -1, lastTeam: p.team, curve: 0 });
}

// ---------------- Toglolt dahin ehluuleh (aut, korner, free kick, penalty) ----------------
function setRestart(s, type, team, x, y) {
  const b = s.ball;
  b.vx = b.vy = b.vz = 0;
  b.z = 0;
  b.owner = null;
  let taker;
  const mates = s.players.filter((p) => p.team === team);
  if (type === 'goalkick') taker = mates[2];
  else if (type === 'penalty') taker = mates.slice().sort((a, c) => c.sho - a.sho)[0];
  else {
    taker = mates.filter((p) => p.k !== 2 || type === 'freekick').sort((a, c) => dist(a.x, a.y, x, y) - dist(c.x, c.y, x, y))[0];
  }
  taker.x = x;
  taker.y = y;
  taker.vx = taker.vy = 0;
  taker.stun = 0;
  // haalga ruu harna
  taker.dir = Math.atan2(attackY(team) - y, W / 2 - x);
  if (type === 'throw') taker.dir = x < W / 2 ? 0 : Math.PI;
  giveBall(s, taker);
  b.x = x + Math.cos(taker.dir) * 1.5;
  b.y = y + Math.sin(taker.dir) * 1.5;
  // opponent-uud 6 negjees hol
  s.players.forEach((p) => {
    if (p.team === team) return;
    const d = dist(p.x, p.y, x, y);
    if (d < 7) {
      const ux = d > 0.1 ? (p.x - x) / d : 0;
      const uy = d > 0.1 ? (p.y - y) / d : fwd(team) * -1;
      p.x = clamp(x + ux * 7, 1, W - 1);
      p.y = clamp(y + uy * 7, 1, H - 1);
    }
    p.vx = p.vy = 0;
  });
  if (type === 'penalty') {
    // haalgach shugam deer, busad ni talbain gadna
    const gk = s.players.find((p) => p.team !== team && p.k === 2);
    gk.x = W / 2;
    gk.y = ownY(gk.team) + (gk.team === 0 ? -0.8 : 0.8);
    s.players.forEach((p) => {
      if (p === taker || p === gk) return;
      p.x = clamp(p.x, 6, W - 6);
      p.y = ownY(1 - team) + fwd(team) * -(BOX.d + 6 + p.k * 3);
      p.vx = p.vy = 0;
    });
  }
  if (team === 0) s.ctrl = taker.i;
  s.restart = { type, team, x, y, taker: taker.i };
  s.phase = 'restart';
  s.phaseT = type === 'penalty' ? 1.6 : 1.1;
  s.shootHold = 0;
  if (type === 'corner') s.stats.corners[team]++;
  s.events.push({ type: 'restart', kind: type, team });
}

// ---------------- Ulgeeh, tsohih ----------------
function release(s, p, tx, ty, speed, vz, curve = 0) {
  const b = s.ball;
  const d = Math.max(0.01, dist(p.x, p.y, tx, ty));
  b.owner = null;
  b.vx = ((tx - p.x) / d) * speed;
  b.vy = ((ty - p.y) / d) * speed;
  b.vz = vz;
  b.z = 0.2;
  b.kicker = p.i;
  b.kickT = s.t;
  b.lastTeam = p.team;
  b.curve = curve;
  p.kickCd = 0.35;
  p.kickT = s.t;
  if (s.restart) s.restart = null;
}

function passTo(s, p, q, through) {
  const lead = through ? 0.75 : 0.35;
  const tx = q.x + q.vx * lead + (through ? 0 : 0);
  const ty = q.y + q.vy * lead + (through ? fwd(q.team) * 4 : 0);
  const d = dist(p.x, p.y, tx, ty);
  const lob = d > 26;
  const err = (1 - p.pas / 100) * 0.12 * (s.rnd() - 0.5);
  const ang = Math.atan2(ty - p.y, tx - p.x) + err;
  release(s, p, p.x + Math.cos(ang) * d, p.y + Math.sin(ang) * d, clamp(13 + d * 0.85, 15, 31), lob ? 7 : 1);
  s.events.push({ type: 'pass', team: p.team, from: p.i, to: q.i });
}

// power 0..1, aimX: haalganii ali tseg ruu
function shoot(s, p, power, aimX, err) {
  const gy = attackY(p.team);
  const d = dist(p.x, p.y, aimX, gy);
  const skill = 1.35 - p.sho / 100; // sho 90 -> 0.45
  const noise = (s.rnd() - 0.5) * 2 * (err * skill * 1.6 + d * 0.002);
  const ang = Math.atan2(gy - p.y, aimX - p.x) + noise;
  const speed = 22 + 20 * power * (0.85 + p.sho / 600);
  const curve = (aimX < W / 2 ? 1 : -1) * fwd(p.team) * -1 * (p.pas > 88 ? 5 : 2) * (1 - power * 0.5);
  release(s, p, p.x + Math.cos(ang) * 10, p.y + Math.sin(ang) * 10, speed, 2 + 12 * power * power, curve);
  s.stats.shots[p.team]++;
  s.events.push({ type: 'shot', team: p.team, from: p.i, power });
}

export function pickAim(s, p) {
  const opp = s.players.filter((o) => o.team !== p.team);
  const gy = attackY(p.team);
  let best = W / 2;
  let bestScore = -1;
  for (const ax of [GOAL_L + 2.2, W / 2, GOAL_R - 2.2]) {
    let m = 99;
    opp.forEach((o) => (m = Math.min(m, segDist(o.x, o.y, p.x, p.y, ax, gy))));
    const sc = m + (ax === W / 2 ? 0 : 0.6);
    if (sc > bestScore) {
      bestScore = sc;
      best = ax;
    }
  }
  return { x: best, clear: bestScore };
}

function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const L = dx * dx + dy * dy || 1;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / L, 0, 1);
  return dist(px, py, ax + dx * t, ay + dy * t);
}

const openness = (s, q) => {
  let m = 99;
  s.players.forEach((o) => o.team !== q.team && (m = Math.min(m, dist(o.x, o.y, q.x, q.y))));
  return m;
};

export function bestPass(s, p, dirX, dirY) {
  let best = null;
  let bs = -1e9;
  s.players.forEach((q) => {
    if (q.team !== p.team || q.i === p.i) return;
    const d = dist(p.x, p.y, q.x, q.y);
    let sc = openness(s, q) * 1.2 - d * 0.15 + (q.y - p.y) * fwd(p.team) * 0.25;
    if (dirX !== undefined) {
      const ang = Math.acos(clamp(((q.x - p.x) * dirX + (q.y - p.y) * dirY) / (d * Math.hypot(dirX, dirY) || 1), -1, 1));
      sc -= ang * 9;
    }
    s.players.forEach((o) => {
      if (o.team !== p.team && segDist(o.x, o.y, p.x, p.y, q.x, q.y) < 1.8) sc -= 8;
    });
    if (sc > bs) {
      bs = sc;
      best = q;
    }
  });
  return best;
}

// ---------------- AI ----------------
function nearestTo(s, team, x, y, exclude) {
  let best = null;
  let bd = 1e9;
  s.players.forEach((p) => {
    if (p.team !== team || p.i === exclude || p.stun > 0) return;
    const d = dist(p.x, p.y, x, y);
    if (d < bd) {
      bd = d;
      best = p;
    }
  });
  return best;
}

export function isKeeper(s, p) {
  const b = s.ball;
  if (p.k !== 2) return false;
  const owner = b.owner !== null ? s.players[b.owner] : null;
  if (owner && owner.team === p.team) return false;
  return Math.abs(b.y - ownY(p.team)) < 60;
}

function aiCarrier(s, p, dt) {
  const D = p.team === 1 ? s.diff : DIFF.normal;
  const gy = attackY(p.team);
  const dGoal = dist(p.x, p.y, W / 2, gy);
  const opp = nearestTo(s, 1 - p.team, p.x, p.y);
  const dn = opp ? dist(opp.x, opp.y, p.x, p.y) : 99;
  const rs = s.restart;
  p.decideCd -= dt;
  if (p.decideCd <= 0 && p.kickCd <= 0) {
    p.decideCd = 0.25 + D.react * 0.5;
    const aim = pickAim(s, p);
    // korner, aut, goal kick: zaaval damjuulna
    if (rs && (rs.type === 'throw' || rs.type === 'corner' || rs.type === 'goalkick')) {
      const q = bestPass(s, p);
      if (q) passTo(s, p, q);
      return { tx: p.x, ty: p.y, sp: 0 };
    }
    const range = D.range * (0.8 + p.sho / 400);
    if (dGoal < 12 || (dGoal < range && aim.clear > 1.8 && s.rnd() < 0.6) || (dGoal < range + 5 && s.rnd() < 0.12)) {
      shoot(s, p, clamp(0.55 + s.rnd() * 0.3 - (dGoal < 12 ? 0.15 : 0), 0.3, 0.9), aim.x, D.err);
      return { tx: p.x, ty: p.y, sp: 0.4 };
    }
    if (dn < 3 && s.rnd() < 0.25 + p.pas / 400) {
      const q = bestPass(s, p);
      if (q && openness(s, q) > dn + 4 && (q.y - p.y) * fwd(p.team) > -6) {
        passTo(s, p, q);
        return { tx: p.x, ty: p.y, sp: 0.4 };
      }
    }
    if (s.rnd() < 0.03) {
      const q = bestPass(s, p);
      if (q && openness(s, q) > 9 && (q.y - p.y) * fwd(p.team) > 4) passTo(s, p, q, true);
    }
  }
  let dx = W / 2 - p.x;
  let dy = gy - p.y;
  const L = Math.hypot(dx, dy) || 1;
  dx /= L;
  dy /= L;
  if (opp && dn < 7) {
    const ax = p.x - opp.x;
    const ay = p.y - opp.y;
    const side = Math.sign(-dy * ax + dx * ay) || 1;
    const w = (7 - dn) / 7;
    dx += -dy * side * w * 1.6;
    dy += dx * side * w * 0.2;
  }
  // talbain zahaas holdoh
  if (p.x < 6) dx += 0.6;
  if (p.x > W - 6) dx -= 0.6;
  return { tx: p.x + dx * 10, ty: p.y + dy * 10, sp: 0.9 };
}

function aiTarget(s, p, dt) {
  const b = s.ball;
  const owner = b.owner !== null ? s.players[b.owner] : null;
  if (owner === p) return aiCarrier(s, p, dt);
  const team = p.team;
  const oy = ownY(team);
  if (isKeeper(s, p)) {
    const gx = clamp(W / 2 + (b.x - W / 2) * 0.35, GOAL_L + 1.5, GOAL_R - 1.5);
    // oir sul bumbug baival garch avna
    if (!owner && Math.abs(b.y - oy) < 10 && Math.abs(b.x - W / 2) < 14 && Math.hypot(b.vx, b.vy) < 12) return { tx: b.x, ty: b.y, sp: 1 };
    return { tx: gx, ty: oy + (team === 0 ? -2.2 : 2.2), sp: 1 };
  }
  // haalgach hezee ch hol yavahgui: oorin talbain hoid hesegt zogsono
  if (p.k === 2 && !(owner && owner.team === team && b.owner === p.i)) {
    if (!owner && dist(p.x, p.y, b.x, b.y) < 5) return { tx: b.x, ty: b.y, sp: 1 };
    return { tx: clamp(W / 2 + (b.x - W / 2) * 0.3, 14, W - 14), ty: oy + (team === 0 ? -16 : 16), sp: 0.8 };
  }
  if (owner && owner.team === team) {
    const mates = s.players.filter((q) => q.team === team && q !== owner).sort((a, c) => a.k - c.k);
    const idx = mates.indexOf(p);
    const side = owner.x < W / 2 ? 1 : -1;
    const spot = idx === 0 ? { x: W / 2 + side * 15, y: owner.y + fwd(team) * 13 } : { x: W / 2 - side * 8, y: owner.y - fwd(team) * 11 };
    return { tx: clamp(spot.x, 5, W - 5), ty: clamp(spot.y, 8, H - 8), sp: 0.85 };
  }
  if (!owner) {
    const px = b.x + b.vx * 0.3;
    const py = b.y + b.vy * 0.3;
    const near = nearestTo(s, team, px, py);
    if (near === p || dist(p.x, p.y, px, py) < 6) return { tx: px, ty: py, sp: 1 };
    return { tx: (b.x + W / 2) / 2 + (p.k === 1 ? -8 : 8), ty: b.y + (oy - b.y) * (p.k === 2 ? 0.6 : 0.35), sp: 0.8 };
  }
  const kp = s.players.find((q) => q.team === team && isKeeper(s, q));
  const presser = nearestTo(s, team, owner.x, owner.y, kp ? kp.i : undefined);
  if (presser === p) {
    const L = dist(owner.x, owner.y, W / 2, oy) || 1;
    return { tx: owner.x + ((W / 2 - owner.x) / L) * 1.2, ty: owner.y + ((oy - owner.y) / L) * 1.2, sp: 1 };
  }
  const foes = s.players.filter((o) => o.team !== team && o !== owner);
  let m = foes[0];
  foes.forEach((o) => Math.abs(o.y - oy) < Math.abs(m.y - oy) && (m = o));
  return { tx: m.x + (W / 2 - m.x) * 0.15, ty: m.y + (oy - m.y) * 0.18, sp: 0.9 };
}

// ---------------- Neg alham ----------------
// input: { jx, jy, pass, through, shootDown, shootUp, tackle, sw, sprint, auto }
export function step(s, dt, input = {}) {
  s.events = [];
  dt = Math.min(dt, 0.05);
  s.t += dt;
  if (s.phase === 'end') return s;
  if (s.phase === 'kickoff' || s.phase === 'restart') {
    s.phaseT -= dt;
    if (s.phaseT <= 0) s.phase = 'play';
    else return s;
  }
  if (s.phase === 'half') {
    s.phaseT -= dt;
    if (s.phaseT <= 0) {
      s.half = 2;
      s.clock = 0;
      resetKickoff(s, 1);
    }
    return s;
  }
  if (s.phase === 'goal') {
    s.phaseT -= dt;
    moveBall(s, dt, true);
    if (s.phaseT <= 0) {
      if (s.clock >= HALF_SECONDS) return endHalf(s);
      resetKickoff(s, s.lastScorer === 0 ? 1 : 0);
    }
    return s;
  }
  // tsag: penalty / free kick deer zogsohgui, gehdee hagas dutsahad bumbug togloltond baival
  s.clock += dt;
  if (s.clock >= HALF_SECONDS && !s.restart) return endHalf(s);

  const b = s.ball;
  const human = input.auto ? -1 : s.ctrl;
  if (!input.auto) switchCtrl(s, input, dt);

  s.players.forEach((p) => {
    p.kickCd = Math.max(0, p.kickCd - dt);
    p.tackleCd = Math.max(0, p.tackleCd - dt);
    if (p.dive > 0) p.dive -= dt;
    let tvx = 0;
    let tvy = 0;
    const base = 10.5 + p.spd * 0.045;
    let max = base * (p.team === 1 ? s.diff.speed : 1);
    if (p.stun > 0) {
      p.stun -= dt;
      max *= 0.2;
    }
    if (p.i === human) {
      const jx = input.jx || 0;
      const jy = input.jy || 0;
      const m = Math.min(1, Math.hypot(jx, jy));
      p.sprint = !!input.sprint && p.stamina > 0.05 && m > 0.2;
      if (p.sprint) {
        max *= 1.28;
        p.stamina = Math.max(0, p.stamina - dt * 0.32);
      } else p.stamina = Math.min(1, p.stamina + dt * 0.14);
      if (m > 0.08) {
        tvx = (jx / Math.hypot(jx, jy)) * m * max;
        tvy = (jy / Math.hypot(jx, jy)) * m * max;
      }
      if (b.owner === p.i) {
        tvx *= 0.9;
        tvy *= 0.9;
        if (s.restart && s.restart.type !== 'freekick' && s.restart.type !== 'penalty') tvx = tvy = 0; // aut, korner: zuvhun damjuulna
        if (s.restart && s.restart.type === 'penalty') tvx = tvy = 0;
        const dirX = m > 0.2 ? jx : Math.cos(p.dir);
        const dirY = m > 0.2 ? jy : Math.sin(p.dir);
        if ((input.pass || input.through) && p.kickCd <= 0) {
          const q = bestPass(s, p, dirX, dirY);
          if (q) passTo(s, p, q, input.through);
        } else if (input.shootDown) s.shootHold = Math.min(1, s.shootHold + dt / 0.9);
        else if (input.shootUp && p.kickCd <= 0) {
          const pw = Math.max(0.25, s.shootHold);
          const aimX = m > 0.3 ? clamp(W / 2 + (jx / m) * 9, GOAL_L + 1.2, GOAL_R - 1.2) : pickAim(s, p).x;
          shoot(s, p, pw, aimX, 0.045);
          s.shootHold = 0;
        }
      } else {
        s.shootHold = 0;
        if (input.tackle && p.tackleCd <= 0 && p.stun <= 0) {
          const tx = b.x - p.x;
          const ty = b.y - p.y;
          const L = Math.hypot(tx, ty) || 1;
          p.dash = 0.28;
          p.dashX = (tx / L) * 25;
          p.dashY = (ty / L) * 25;
          p.tackleCd = 0.9;
          p.tackling = true;
          s.events.push({ type: 'slide', team: 0, from: p.i });
        }
      }
    } else {
      p.stamina = Math.min(1, p.stamina + dt * 0.1);
      const tg = aiTarget(s, p, dt);
      const dx = tg.tx - p.x;
      const dy = tg.ty - p.y;
      const L = Math.hypot(dx, dy);
      const sp = max * tg.sp * (L < 2 ? L / 2 : 1);
      if (L > 0.05) {
        tvx = (dx / L) * sp;
        tvy = (dy / L) * sp;
      }
      if (b.owner === p.i) {
        tvx *= 0.9;
        tvy *= 0.9;
      }
    }
    if (p.dash > 0) {
      p.dash -= dt;
      tvx = p.dashX;
      tvy = p.dashY;
      if (p.dash <= 0) p.tackling = false;
    }
    const a = Math.min(1, dt * (p.dash > 0 ? 20 : 7));
    p.vx += (tvx - p.vx) * a;
    p.vy += (tvy - p.vy) * a;
    p.x = clamp(p.x + p.vx * dt, 0.8, W - 0.8);
    p.y = clamp(p.y + p.vy * dt, 0.8, H - 0.8);
    if (Math.hypot(p.vx, p.vy) > 1.2) p.dir = Math.atan2(p.vy, p.vx);
  });

  for (let i = 0; i < 6; i++)
    for (let j = i + 1; j < 6; j++) {
      const p = s.players[i];
      const q = s.players[j];
      const d = dist(p.x, p.y, q.x, q.y);
      if (d < 2 && d > 0.001) {
        const push = (2 - d) / 2;
        const ux = (p.x - q.x) / d;
        const uy = (p.y - q.y) / d;
        p.x += ux * push;
        p.y += uy * push;
        q.x -= ux * push;
        q.y -= uy * push;
      }
    }

  tackles(s, human);
  if (s.phase === 'play') moveBall(s, dt, false);
  return s;
}

function switchCtrl(s, input, dt) {
  const b = s.ball;
  const owner = b.owner !== null ? s.players[b.owner] : null;
  if (owner && owner.team === 0) s.ctrl = owner.i;
  else if (input.sw) {
    const n = nearestTo(s, 0, b.x, b.y, s.ctrl);
    if (n) s.ctrl = n.i;
  } else {
    const mag = Math.hypot(input.jx || 0, input.jy || 0);
    s.idleT = mag < 0.2 ? s.idleT + dt : 0;
    if (!owner && b.lastTeam === 0 && b.kicker >= 0 && s.t - b.kickT < 1.2 && s.players[b.kicker].team === 0) {
      const n = nearestTo(s, 0, b.x + b.vx * 0.5, b.y + b.vy * 0.5, b.kicker);
      if (n) s.ctrl = n.i;
    } else if (s.idleT > 0.4) {
      const n = nearestTo(s, 0, b.x, b.y);
      const c = s.players[s.ctrl];
      if (n && dist(n.x, n.y, b.x, b.y) + 4 < dist(c.x, c.y, b.x, b.y)) s.ctrl = n.i;
    }
  }
}

function foul(s, p, victim) {
  p.fouls++;
  s.stats.fouls[p.team]++;
  const card = p.fouls >= 2 && !p.yellow;
  if (card) p.yellow = true;
  s.events.push({ type: 'foul', team: p.team, from: p.i, victim: victim.i, card });
  const pen = inBox(p.team, victim.x, victim.y);
  if (pen) setRestart(s, 'penalty', victim.team, W / 2, attackY(victim.team) + fwd(victim.team) * -SPOT);
  else setRestart(s, 'freekick', victim.team, clamp(victim.x, 2, W - 2), clamp(victim.y, 2, H - 2));
}

function tackles(s, human) {
  const b = s.ball;
  if (b.owner === null || s.phase !== 'play') return;
  const c = s.players[b.owner];
  for (const p of s.players) {
    if (p.team === c.team || p.stun > 0) continue;
    const d = dist(p.x, p.y, c.x, c.y);
    if (p.i === human) {
      if (p.tackling && d < 2.4) {
        p.tackling = false;
        p.dash = 0;
        const prob = s.diff.myTackle * (0.7 + p.def / 170);
        if (s.rnd() < prob) win(s, p, c);
        else if (s.rnd() < 0.4) return foul(s, p, c);
        else {
          p.stun = 0.55;
          s.events.push({ type: 'miss', team: p.team, from: p.i });
        }
      }
      continue;
    }
    if (d < 2.35 && p.tackleCd <= 0) {
      p.tackleCd = 0.75;
      const prob = (p.team === 1 ? s.diff.tackle : 0.36) * (0.75 + p.def / 200);
      if (s.rnd() < prob) win(s, p, c);
      else if (s.rnd() < 0.08) return foul(s, p, c);
    }
  }
}

function win(s, p, c) {
  const b = s.ball;
  c.stun = 0.5;
  c.kickCd = 0.5;
  b.owner = p.i;
  b.lastTeam = p.team;
  s.stats.tackles[p.team]++;
  s.events.push({ type: 'tackle', team: p.team, from: p.i, victim: c.i });
}

function moveBall(s, dt, frozen) {
  const b = s.ball;
  if (b.owner !== null) {
    const p = s.players[b.owner];
    b.x = clamp(p.x + Math.cos(p.dir) * 1.5, 0.3, W - 0.3);
    b.y = clamp(p.y + Math.sin(p.dir) * 1.5, 0.3, H - 0.3);
    b.z = 0;
    b.vx = p.vx;
    b.vy = p.vy;
    b.spin += Math.hypot(p.vx, p.vy) * dt * 0.8;
    return;
  }
  // muruitsult (curve)
  if (b.curve && b.z > 0) {
    const sp0 = Math.hypot(b.vx, b.vy) || 1;
    const nx = -b.vy / sp0;
    const ny = b.vx / sp0;
    b.vx += nx * b.curve * dt;
    b.vy += ny * b.curve * dt;
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.z += b.vz * dt;
  b.vz -= 28 * dt;
  if (b.z <= 0) {
    b.z = 0;
    b.vz = Math.abs(b.vz) > 2.5 ? -b.vz * 0.45 : 0;
    b.curve *= 0.5;
  }
  const f = Math.exp(-(b.z > 0 ? 0.2 : 1.15) * dt);
  b.vx *= f;
  b.vy *= f;
  const sp = Math.hypot(b.vx, b.vy);
  b.spin += sp * dt * 0.8;

  if (frozen) return;
  // ---- haalga ----
  for (const end of [0, 1]) {
    const crossed = end === 0 ? b.y < 0 : b.y > H;
    if (!crossed) continue;
    const inMouth = b.x > GOAL_L + 0.5 && b.x < GOAL_R - 0.5;
    const post = !inMouth && b.x > GOAL_L - 0.6 && b.x < GOAL_R + 0.6 && b.z < BAR;
    if (inMouth && b.z < BAR) {
      const team = end === 0 ? 0 : 1;
      s.score[team]++;
      s.lastScorer = team;
      s.phase = 'goal';
      s.phaseT = 3;
      const kicker = b.kicker >= 0 ? s.players[b.kicker] : null;
      const scorer = kicker && kicker.team === team ? kicker : null;
      if (scorer) scorer.goals++;
      s.events.push({ type: 'goal', team, scorer: scorer ? scorer.i : null, own: !!(kicker && kicker.team !== team) });
      b.vx *= 0.25;
      b.vy *= 0.25;
      b.y = end === 0 ? -1.5 : H + 1.5;
      return;
    }
    if (post) {
      s.events.push({ type: 'post' });
      b.y = end === 0 ? 0.2 : H - 0.2;
      b.vy = (end === 0 ? 1 : -1) * Math.abs(b.vy) * 0.6;
      b.vx += (s.rnd() - 0.5) * 6;
      continue;
    }
    // haalganii shugamaas garsan: korner esvel haalganii tsohilt
    const defTeam = end === 0 ? 1 : 0; // ene haalgyg hamgaalagch bag
    if (inMouth) s.events.push({ type: 'bar' });
    if (b.lastTeam === defTeam) setRestart(s, 'corner', 1 - defTeam, b.x < W / 2 ? 1 : W - 1, end === 0 ? 1 : H - 1);
    else setRestart(s, 'goalkick', defTeam, W / 2, end === 0 ? 6 : H - 6);
    return;
  }
  // ---- hajuu shugam: aut ----
  if (b.x < 0 || b.x > W) {
    setRestart(s, 'throw', 1 - b.lastTeam, b.x < 0 ? 0.9 : W - 0.9, clamp(b.y, 3, H - 3));
    return;
  }
  // ---- haalgach ----
  if (sp > 13 && b.z < BAR + 0.6 && s.t - b.kickT > 0.05) {
    for (const p of s.players) {
      if (p.team === b.lastTeam || p.stun > 0 || p.k !== 2 || p.saveCd > s.t) continue;
      const towardGoal = (ownY(p.team) - b.y) * b.vy > 0;
      if (!towardGoal || Math.abs(b.y - ownY(p.team)) > 9) continue;
      if (dist(p.x, p.y, b.x, b.y) < 2.7) {
        p.saveCd = s.t + 0.6;
        p.dive = 0.45;
        p.diveDir = Math.sign(b.x - p.x) || 1;
        const humanGk = s.ctrl === p.i && p.team === 0;
        let prob = (p.gk / 100) * 0.62 * (p.team === 1 ? s.diff.save : 1) + (humanGk ? 0.08 : 0);
        if (sp > 36) prob *= 0.75;
        s.stats.onTarget[b.lastTeam]++;
        if (s.rnd() < prob) {
          if (sp < 26 && s.rnd() < 0.5) {
            giveBall(s, p);
          } else {
            b.vy = -b.vy * 0.45;
            b.vx = (b.x < W / 2 ? -1 : 1) * (8 + s.rnd() * 8);
            b.vz = 4;
            b.lastTeam = p.team;
            b.kicker = p.i;
            b.kickT = s.t;
          }
          s.events.push({ type: 'save', team: p.team, from: p.i });
          return;
        }
      }
    }
  }
  // ---- block ----
  if (sp > 16 && b.z < 1.8 && s.t - b.kickT > 0.08) {
    for (const p of s.players) {
      if (p.i === b.kicker || p.team === b.lastTeam) continue;
      if (dist(p.x, p.y, b.x, b.y) < 1.3) {
        b.vx = -b.vx * 0.3 + (s.rnd() - 0.5) * 8;
        b.vy = -b.vy * 0.3;
        b.lastTeam = p.team;
        b.kicker = p.i;
        b.kickT = s.t;
        s.events.push({ type: 'block', team: p.team, from: p.i });
        return;
      }
    }
  }
  // ---- huleen avah ----
  if (b.z < 1.5) {
    let best = null;
    let bd = 1.8;
    s.players.forEach((p) => {
      if (p.kickCd > 0 || p.stun > 0) return;
      const d = dist(p.x, p.y, b.x, b.y);
      if (d < bd) {
        bd = d;
        best = p;
      }
    });
    if (best && (sp < 30 || s.rnd() < 0.5)) {
      b.owner = best.i;
      b.lastTeam = best.team;
      b.vz = 0;
      b.curve = 0;
      best.dir = Math.atan2(b.y - best.y, b.x - best.x);
    }
  }
}

function endHalf(s) {
  if (s.half === 1) {
    s.phase = 'half';
    s.phaseT = 3;
    s.events.push({ type: 'halftime' });
    return s;
  }
  s.phase = 'end';
  s.events.push({ type: 'whistle' });
  return s;
}

// FIFA shig minut: 0'..90'
export const matchMinute = (s) => Math.min(45, Math.floor((s.clock / HALF_SECONDS) * 45)) + (s.half === 2 ? 45 : 0);
