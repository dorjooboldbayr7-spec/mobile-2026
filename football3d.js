// 3D talbai, togloch, bumbug (three.js). Zurag (texture) ashiglahgui - bugd geometry.
// Engine -> 3D: three.x = H - y (bid baruun tiish dovtolno), three.z = x, three.y = undur.
export const toX = (H, y) => H - y;

export function buildPitch(THREE, W, H, GOAL_L, GOAL_R, BAR) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9cc4de);
  scene.fog = new THREE.Fog(0x9cc4de, 120, 260);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x3a6b2a, 0.95));
  const sun = new THREE.DirectionalLight(0xffffff, 0.75);
  sun.position.set(-30, 80, 50);
  scene.add(sun);

  const mat = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
  const flat = (w, d, c, x, z, y = 0, o) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(c, o));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    scene.add(m);
    return m;
  };
  // gazar (gadna talbainuud)
  flat(420, 320, 0x5aa843, H / 2, W / 2, -0.02);
  // talbain zuraas (urtaashaa 10 negjeer)
  for (let i = 0; i < 12; i++) flat(10, W + 10, i % 2 ? 0x55ad45 : 0x62bb50, -5 + i * 10 + 5, W / 2, 0);
  // hajuu talyn busad talbai (FC Mobile-iin bodlyn talbai shig)
  for (let i = 0; i < 14; i++) flat(10, 40, i % 2 ? 0x52a645 : 0x5cb04d, -20 + i * 10, W + 34, -0.01);
  for (let i = 0; i < 14; i++) flat(10, 40, i % 2 ? 0x52a645 : 0x5cb04d, -20 + i * 10, -34, -0.01);

  // ---- tsagaan shugam ----
  const white = mat(0xffffff);
  const L = 0.22;
  const line = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(len, L), white);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = -Math.atan2(z1 - z0, x1 - x0);
    m.position.set((x0 + x1) / 2, 0.02, (z0 + z1) / 2);
    scene.add(m);
  };
  const ring = (x, z, r, a0 = 0, a1 = Math.PI * 2) => {
    const m = new THREE.Mesh(new THREE.RingGeometry(r - L / 2, r + L / 2, 64, 1, a0, a1 - a0), white);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.02, z);
    scene.add(m);
  };
  line(0, 0, H, 0);
  line(0, W, H, W);
  line(0, 0, 0, W);
  line(H, 0, H, W);
  line(H / 2, 0, H / 2, W);
  ring(H / 2, W / 2, 8);
  ring(H / 2, W / 2, 0.35, 0, Math.PI * 2);
  for (const end of [0, H]) {
    const s = end === 0 ? 1 : -1;
    line(end, 15, end + s * 12, 15);
    line(end, 45, end + s * 12, 45);
    line(end + s * 12, 15, end + s * 12, 45);
    line(end, 21, end + s * 4.5, 21);
    line(end, 39, end + s * 4.5, 39);
    line(end + s * 4.5, 21, end + s * 4.5, 39);
    const spot = end + s * 9;
    ring(spot, W / 2, 0.3);
    // "D" arc
    const a = Math.acos(3 / 8);
    if (s > 0) ring(spot, W / 2, 8, -a, a);
    else ring(spot, W / 2, 8, Math.PI - a, Math.PI + a);
  }

  // ---- haalga + tor ----
  const postM = mat(0xffffff);
  const cyl = (r, h) => new THREE.CylinderGeometry(r, r, h, 10);
  const netM = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 });
  for (const end of [0, H]) {
    const s = end === 0 ? -1 : 1; // tor talbain gadna
    const g = new THREE.Group();
    for (const z of [GOAL_L, GOAL_R]) {
      const p = new THREE.Mesh(cyl(0.12, BAR), postM);
      p.position.set(end, BAR / 2, z);
      g.add(p);
    }
    const bar = new THREE.Mesh(cyl(0.12, GOAL_R - GOAL_L), postM);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(end, BAR, (GOAL_L + GOAL_R) / 2);
    g.add(bar);
    // tor: ar, deed, hajuu taluud
    const D = 2.4;
    const pts = [];
    const step = 0.5;
    for (let z = GOAL_L; z <= GOAL_R + 0.01; z += step) {
      pts.push(end, BAR, z, end + s * D, BAR * 0.85, z); // deed
      pts.push(end + s * D, BAR * 0.85, z, end + s * D, 0, z); // ar
    }
    for (let y = 0; y <= BAR * 0.85 + 0.01; y += step) pts.push(end + s * D, y, GOAL_L, end + s * D, y, GOAL_R);
    for (let d = 0; d <= D + 0.01; d += step) {
      const yy = BAR - (BAR * 0.15 * d) / D;
      pts.push(end + s * d, yy, GOAL_L, end + s * d, yy, GOAL_R);
      for (const z of [GOAL_L, GOAL_R]) pts.push(end + s * d, 0, z, end + s * d, yy, z);
    }
    for (const z of [GOAL_L, GOAL_R]) for (let y = 0; y <= BAR; y += step) pts.push(end, y, z, end + s * D, Math.min(y, BAR * 0.85), z);
    const ng = new THREE.BufferGeometry();
    ng.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    g.add(new THREE.LineSegments(ng, netM));
    scene.add(g);
  }

  // ---- tor hashaa, sandal, konus (bodlyn talbai) ----
  const poleM = mat(0x9aa3ad);
  const padM = mat(0x1f3a8a);
  const fenceM = new THREE.LineBasicMaterial({ color: 0xc7ced6, transparent: true, opacity: 0.35 });
  const fence = (x0, z0, x1, z1, h) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.ceil(len / 6);
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = x0 + (x1 - x0) * t;
      const z = z0 + (z1 - z0) * t;
      const p = new THREE.Mesh(cyl(0.12, h), poleM);
      p.position.set(x, h / 2, z);
      scene.add(p);
      if (i % 3 === 0) {
        const pad = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.8, 0.7), padM);
        pad.position.set(x, 0.9, z);
        scene.add(pad);
      }
    }
    for (let y = 0.6; y <= h; y += 0.6) pts.push(x0, y, z0, x1, y, z1);
    for (let i = 0; i <= len / 0.8; i++) {
      const t = (i * 0.8) / len;
      pts.push(x0 + (x1 - x0) * t, 0, z0 + (z1 - z0) * t, x0 + (x1 - x0) * t, h, z0 + (z1 - z0) * t);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    scene.add(new THREE.LineSegments(g, fenceM));
    const top = new THREE.Mesh(cyl(0.08, len), poleM);
    top.rotation.z = Math.PI / 2;
    top.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    top.position.set((x0 + x1) / 2, h, (z0 + z1) / 2);
    scene.add(top);
  };
  fence(-12, -9, H + 12, -9, 7);
  fence(-12, -9, -12, W + 9, 7);
  fence(H + 12, -9, H + 12, W + 9, 7);
  // sandal
  const benchM = mat(0x8a5a2b);
  for (let x = 6; x < H; x += 18) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.25, 0.8), benchM);
    b.position.set(x, 0.75, -7.4);
    scene.add(b);
    const back = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.7, 0.15), benchM);
    back.position.set(x, 1.2, -7.85);
    scene.add(back);
    for (const dx of [-1.3, 1.3]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.75, 0.7), mat(0x2b2f3a));
      leg.position.set(x + dx, 0.37, -7.4);
      scene.add(leg);
    }
  }
  // konus
  const coneG = new THREE.ConeGeometry(0.35, 0.8, 10);
  const coneM = mat(0xff7a1a);
  const cones = [
    [-6, 8], [-6, 20], [-6, 40], [-6, 52], [H + 6, 10], [H + 6, 30], [H + 6, 50], [30, -4], [42, -4], [70, -4], [84, -4], [30, W + 5], [55, W + 5], [80, W + 5],
  ];
  cones.forEach(([x, z]) => {
    const c = new THREE.Mesh(coneG, coneM);
    c.position.set(x, 0.4, z);
    scene.add(c);
  });
  // korneriin tug
  for (const [x, z] of [[0, 0], [H, 0], [0, W], [H, W]]) {
    const p = new THREE.Mesh(cyl(0.05, 1.6), mat(0xffffff));
    p.position.set(x, 0.8, z);
    scene.add(p);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.4), mat(0xffd34d, { side: THREE.DoubleSide }));
    f.position.set(x + 0.3, 1.4, z);
    scene.add(f);
  }
  // reklam samar (ar tal)
  const adCols = [0x0b1030, 0x2bd47d, 0x0b1030, 0x5b5bf0];
  for (let i = 0; i < 8; i++) {
    const a = new THREE.Mesh(new THREE.BoxGeometry(11, 1.1, 0.2), mat(adCols[i % 4]));
    a.position.set(4 + i * 12.5, 0.55, -5.2);
    scene.add(a);
  }
  return scene;
}

// ---------------- Togloch (low-poly hun) ----------------
export function makePlayer(THREE, kit, keeper) {
  const S = 1.25;
  const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
  const skin = mat(0xc68863);
  const shirt = mat(keeper ? kit.gk : kit.color);
  const shorts = mat(kit.shorts);
  const socks = mat(keeper ? kit.gk : kit.socks);
  const boot = mat(0x15171f);
  const hair = mat(0x1d1510);
  const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w * S, h * S, d * S), m);
  const cyl = (r0, r1, h, m) => new THREE.Mesh(new THREE.CylinderGeometry(r0 * S, r1 * S, h * S, 8), m);

  const root = new THREE.Group();
  const body = new THREE.Group(); // bugd (dive, slide-d ergene)
  root.add(body);
  const hips = new THREE.Group();
  hips.position.y = 0.98 * S;
  body.add(hips);
  const torso = box(0.5, 0.6, 0.27, shirt);
  const chest = box(0.54, 0.26, 0.29, shirt);
  chest.position.y = 0.55 * S;
  hips.add(chest);
  torso.position.y = 0.36 * S;
  hips.add(torso);
  const sh = box(0.5, 0.2, 0.32, shorts);
  sh.position.y = 0.0;
  hips.add(sh);
  const neck = cyl(0.07, 0.07, 0.1, skin);
  neck.position.y = 0.72 * S;
  hips.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.135 * S, 14, 12), skin);
  head.scale.set(0.9, 1.08, 0.95);
  head.position.y = 0.86 * S;
  hips.add(head);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.135 * S, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2.2), hair);
  cap.scale.set(0.95, 1, 1);
  cap.position.y = 0.9 * S;
  cap.rotation.x = -0.25;
  hips.add(cap);

  const limb = (len, r0, r1, mUp, mLow, lowLen, lowR, foot) => {
    const g = new THREE.Group();
    const up = cyl(r0, r1, len, mUp);
    up.position.y = (-len * S) / 2;
    g.add(up);
    const knee = new THREE.Group();
    knee.position.y = -len * S;
    g.add(knee);
    const low = cyl(lowR, lowR * 0.85, lowLen, mLow);
    low.position.y = (-lowLen * S) / 2;
    knee.add(low);
    if (foot) {
      const f = box(0.13, 0.08, 0.26, boot);
      f.position.set(0, -lowLen * S - 0.02 * S, 0.06 * S);
      knee.add(f);
    }
    return { g, knee };
  };
  const legL = limb(0.48, 0.1, 0.085, skin, socks, 0.46, 0.075, true);
  const legR = limb(0.48, 0.1, 0.085, skin, socks, 0.46, 0.075, true);
  legL.g.position.set(-0.13 * S, -0.04 * S, 0);
  legR.g.position.set(0.13 * S, -0.04 * S, 0);
  hips.add(legL.g, legR.g);
  const armL = limb(0.28, 0.07, 0.06, shirt, skin, 0.3, 0.05, false);
  const armR = limb(0.28, 0.07, 0.06, shirt, skin, 0.3, 0.05, false);
  armL.g.position.set(-0.36 * S, 0.62 * S, 0);
  armR.g.position.set(0.36 * S, 0.62 * S, 0);
  hips.add(armL.g, armR.g);

  // suuder
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.55 * S, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28 }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  return { root, body, hips, legL, legR, armL, armR, shadow, S };
}

// Pose: guilt, ushiglelt, gulsalt, usreh, bayarlah. Zorilgyn untsug tootsoolood zoolon shiljuulne (blend).
const ease = (x) => x * x * (3 - 2 * x);
export function posePlayer(m, o) {
  const { phase = 0, amp = 0, kick = -1, slide = false, dive = 0, diveDir = 1, celebrate = 0, stun = false, t = 0, dt = 0.016 } = o;
  const T = {
    hipY: 0.98 * m.S, lean: 0, bodyX: 0, bodyY: 0, bodyZ: 0, bodyRX: 0, bodyRZ: 0,
    lT: 0, lK: 0.08, rT: 0, rK: 0.08, laS: 0.1, laE: -0.25, raS: -0.1, raE: -0.25, laZ: 0.1, raZ: -0.1,
  };
  const sw = Math.sin(phase);
  const a = Math.min(1, amp);
  // --- guilt ---
  if (a > 0.02) {
    T.lT = sw * 0.85 * a;
    T.rT = -sw * 0.85 * a;
    // ard hol nugarna (hol hoish yavah uyd)
    T.lK = 0.1 + Math.max(0, -Math.cos(phase - 0.6)) * 1.25 * a;
    T.rK = 0.1 + Math.max(0, Math.cos(phase - 0.6)) * 1.25 * a;
    T.laS = -sw * 0.75 * a;
    T.raS = sw * 0.75 * a;
    T.laE = -0.4 - 0.9 * a; // tohoi nugalah
    T.raE = -0.4 - 0.9 * a;
    T.lean = 0.12 + 0.2 * a;
    T.hipY = 0.98 * m.S - 0.04 * a + Math.abs(Math.cos(phase)) * 0.09 * a;
  } else {
    // amarch zogsoh (amisgal)
    T.hipY = 0.97 * m.S + Math.sin(t * 2.2) * 0.012;
    T.lK = T.rK = 0.12;
    T.lean = 0.05;
  }
  // --- ushiglelt (0..1): hoish savlah -> hurdan urgsh -> urgeljluulel ---
  if (kick >= 0) {
    const k = kick;
    const back = k < 0.3 ? ease(k / 0.3) : 1 - ease(Math.min(1, (k - 0.3) / 0.25));
    const fwd = k < 0.3 ? 0 : ease(Math.min(1, (k - 0.3) / 0.35));
    T.rT = 0.9 * back - 1.5 * fwd * (1 - Math.max(0, (k - 0.75) / 0.25) * 0.6);
    T.rK = 1.4 * back + 0.1;
    T.lT = -0.15;
    T.lK = 0.35;
    T.lean = -0.18 * fwd + 0.1;
    T.laS = -0.9;
    T.laZ = 0.9;
    T.raS = 0.5;
    T.raZ = -0.6;
    T.laE = T.raE = -0.5;
  }
  if (slide) {
    T.bodyRX = -1.15;
    T.bodyY = 0.45;
    T.rT = -1.45;
    T.rK = 0;
    T.lT = -0.5;
    T.lK = 1.3;
    T.laS = -0.4;
    T.laZ = 0.9;
    T.raZ = -0.9;
  }
  if (dive > 0) {
    T.bodyRZ = -diveDir * 1.4 * dive;
    T.bodyY = 1.0 * dive;
    T.bodyX = diveDir * 1.0 * dive;
    T.laS = T.raS = -3.0;
    T.laE = T.raE = 0;
    T.lT = 0.3;
    T.rT = -0.2;
  }
  if (stun) {
    T.bodyRX = 1.45;
    T.bodyY = 0.32;
    T.laS = -1.2;
    T.raS = -1.4;
  }
  if (celebrate) {
    const j = Math.abs(Math.sin(t * 7));
    T.laS = T.raS = -2.9;
    T.laZ = 0.5;
    T.raZ = -0.5;
    T.laE = T.raE = 0;
    T.bodyY = j * 0.8;
    T.lK = T.rK = 0.3 + (1 - j) * 0.6;
    T.lT = T.rT = -0.2;
    T.lean = -0.1;
  }
  // --- zoolon shiljuuleh ---
  const c = m.cur || (m.cur = { ...T });
  const f = 1 - Math.pow(0.0005, dt); // ~ 12/sec
  Object.keys(T).forEach((k) => (c[k] += (T[k] - c[k]) * (kick >= 0 && k[0] !== 'b' ? Math.min(1, f * 2.2) : f)));
  m.legL.g.rotation.x = c.lT;
  m.legR.g.rotation.x = c.rT;
  m.legL.knee.rotation.x = c.lK;
  m.legR.knee.rotation.x = c.rK;
  m.armL.g.rotation.x = c.laS;
  m.armR.g.rotation.x = c.raS;
  m.armL.g.rotation.z = c.laZ;
  m.armR.g.rotation.z = c.raZ;
  m.armL.knee.rotation.x = c.laE;
  m.armR.knee.rotation.x = c.raE;
  m.hips.rotation.x = c.lean;
  m.hips.position.y = c.hipY;
  m.body.rotation.set(c.bodyRX, 0, c.bodyRZ);
  m.body.position.set(c.bodyX, c.bodyY, 0);
}

// Hondlon tsagaan-har bumbug (vertex color)
export function makeBall(THREE) {
  const g = new THREE.IcosahedronGeometry(0.34, 3);
  const p = (1 + Math.sqrt(5)) / 2;
  const V = [];
  for (const a of [-1, 1]) for (const b of [-p, p]) V.push([0, a, b], [a, b, 0], [b, 0, a]);
  const cs = V.map((v) => new THREE.Vector3(...v).normalize());
  const pos = g.attributes.position;
  const col = [];
  const n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    n.set(0, 0, 0);
    for (let j = 0; j < 3; j++) n.add(new THREE.Vector3(pos.getX(i + j), pos.getY(i + j), pos.getZ(i + j)));
    n.normalize();
    let best = -2;
    cs.forEach((c) => (best = Math.max(best, n.dot(c))));
    const black = best > 0.93;
    for (let j = 0; j < 3; j++) col.push(black ? 0.08 : 0.97, black ? 0.08 : 0.97, black ? 0.1 : 0.98);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const ball = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.4, 14), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3 }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  return { ball, shadow };
}
