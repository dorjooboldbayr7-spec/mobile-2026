// 3D arena-iin tais (three.js). RN bolon hotoch deer adilhan ajillana.
// Sektor: courtside F1-F4, lower 101-114, upper 201-220 (TicketScreen-tei ijil)

export const SECTION_COLORS = { court: 0xf2b01e, lower: 0x2d6bff, upper: 0x1fb86a };
const SEAT_BASE = { court: 0xd9822b, lower: 0x2457d6, upper: 0x2a4fb8 };
const HI = 0xff8a2a; // songoson sektor (ulbar shar)
const SOLD = 0x3a3f5c;

const TAU = Math.PI * 2;
const secIndex = (theta, n) => {
  // 2D zurgiin "deed tal" (z-) = 101 / 201, tsagiin zuuni daguu
  let a = (theta + Math.PI / 2) % TAU;
  if (a < 0) a += TAU;
  return Math.floor((a / TAU) * n);
};
const frac = (theta, n) => {
  let a = (theta + Math.PI / 2) % TAU;
  if (a < 0) a += TAU;
  const x = (a / TAU) * n;
  return x - Math.floor(x);
};

// Boorunhii buluntai tegsh untsugt (superellipse) zamiin tseguud, ijil zaitai
export function loop(rx, rz, step) {
  const pts = [];
  const M = 720;
  for (let i = 0; i <= M; i++) {
    const t = (i / M) * TAU;
    const c = Math.cos(t);
    const sn = Math.sin(t);
    pts.push([rx * Math.sign(c) * Math.pow(Math.abs(c), 0.55), rz * Math.sign(sn) * Math.pow(Math.abs(sn), 0.55)]);
  }
  if (!step) return pts;
  const out = [];
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const [x0, z0] = pts[i - 1];
    const [x1, z1] = pts[i];
    const d = Math.hypot(x1 - x0, z1 - z0);
    acc += d;
    while (acc >= step) {
      acc -= step;
      const f = 1 - acc / d;
      out.push([x0 + (x1 - x0) * f, z0 + (z1 - z0) * f]);
    }
  }
  return out;
}

// suudluudiin bairlal (seat = {x,y,z,rot,section,tier,row})
export function layoutSeats() {
  const seats = [];
  // courtside: talbain 4 tal (2 egnee)
  for (let r = 0; r < 2; r++) {
    const off = 1.4 + r * 0.9;
    for (let x = -11.5; x <= 11.5; x += 0.7) {
      seats.push({ x, y: 0.25 + r * 0.25, z: -(7.5 + off), rot: 0, section: 'F1', tier: 'court', row: r });
      seats.push({ x, y: 0.25 + r * 0.25, z: 7.5 + off, rot: Math.PI, section: 'F2', tier: 'court', row: r });
    }
    for (let z = -5.5; z <= 5.5; z += 0.7) {
      seats.push({ x: -(14 + off), y: 0.25 + r * 0.25, z, rot: Math.PI / 2, section: 'F3', tier: 'court', row: r });
      seats.push({ x: 14 + off, y: 0.25 + r * 0.25, z, rot: -Math.PI / 2, section: 'F4', tier: 'court', row: r });
    }
  }
  const ring = (rows, rx0, rz0, y0, rise, n, start, tier) => {
    for (let r = 0; r < rows; r++) {
      const y = y0 + r * rise;
      loop(rx0 + r * 0.85, rz0 + r * 0.85, 0.62).forEach(([x, z]) => {
        const th = Math.atan2(z, x);
        const f = frac(th, n);
        if (f < 0.035 || f > 0.965) return; // shatnii zam (aisle)
        seats.push({ x, y, z, rot: Math.atan2(x, z) + Math.PI, section: String(start + secIndex(th, n)), tier, row: r });
      });
    }
  };
  ring(14, 19.5, 13, 0.7, 0.45, 14, 101, 'lower');
  ring(12, 34, 27.5, 10.5, 0.6, 20, 201, 'upper');
  return seats;
}

// Tais uusgene. THREE-g gadnaas damjuulna.
export function buildArena(THREE) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05071a);
  scene.fog = new THREE.Fog(0x05071a, 110, 210);

  scene.add(new THREE.AmbientLight(0xffffff, 0.7));
  const sun = new THREE.DirectionalLight(0xffffff, 0.9);
  sun.position.set(10, 40, 20);
  scene.add(sun);
  const warm = new THREE.PointLight(0xfff1d6, 1.2, 70);
  warm.position.set(0, 16, 0);
  scene.add(warm);

  // shal + talbai
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(130, 110), new THREE.MeshLambertMaterial({ color: 0x0d1230 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.02;
  scene.add(floor);
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(34, 21), new THREE.MeshLambertMaterial({ color: 0x14306e }));
  apron.rotation.x = -Math.PI / 2;
  apron.position.y = -0.01;
  scene.add(apron);
  const court = new THREE.Mesh(new THREE.PlaneGeometry(28, 15), new THREE.MeshLambertMaterial({ color: 0xc98a4b }));
  court.rotation.x = -Math.PI / 2;
  scene.add(court);
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const paintM = new THREE.MeshLambertMaterial({ color: 0x1d428a });
  const line = (w, d, x, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), white);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.01, z);
    scene.add(m);
  };
  const ringLine = (r, x, start, len) => {
    const m = new THREE.Mesh(new THREE.RingGeometry(r - 0.08, r, 48, 1, start, len), white);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.012, 0);
    scene.add(m);
  };
  line(0.1, 15, 0, 0); // dund shugam
  line(28, 0.1, 0, -7.5);
  line(28, 0.1, 0, 7.5);
  line(0.1, 15, -14, 0);
  line(0.1, 15, 14, 0);
  ringLine(1.8, 0, 0, TAU);
  [-1, 1].forEach((sd) => {
    const paint = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 4.9), paintM);
    paint.rotation.x = -Math.PI / 2;
    paint.position.set(sd * (14 - 2.9), 0.005, 0);
    scene.add(paint);
    ringLine(1.8, sd * 8.2, 0, TAU);
    // 3 onoonii shugam
    ringLine(7.2, sd * 12.6, sd > 0 ? Math.PI / 2 + 0.2 : -Math.PI / 2 + 0.2, Math.PI - 0.4);
    line(1.4, 0.1, sd * 13.3, 6.6);
    line(1.4, 0.1, sd * 13.3, -6.6);
    // sags
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4, 0.3), new THREE.MeshLambertMaterial({ color: 0x222a44 }));
    pole.position.set(sd * 15.4, 2, 0);
    scene.add(pole);
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.1, 1.8), new THREE.MeshLambertMaterial({ color: 0xe8ecff, transparent: true, opacity: 0.85 }));
    board.position.set(sd * 13.9, 3.4, 0);
    scene.add(board);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.15, 0.2), new THREE.MeshLambertMaterial({ color: 0x222a44 }));
    arm.position.set(sd * 14.6, 3.4, 0);
    scene.add(arm);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.04, 6, 16), new THREE.MeshLambertMaterial({ color: 0xff5a1a }));
    rim.rotation.x = Math.PI / 2;
    rim.position.set(sd * 13.6, 3.05, 0);
    scene.add(rim);
  });

  // suudal + shat (instanced)
  const seats = layoutSeats();
  const N = seats.length;
  const seatGeo = new THREE.BoxGeometry(0.5, 0.16, 0.42);
  const stepGeo = new THREE.BoxGeometry(0.66, 0.5, 0.95);
  const seatMesh = new THREE.InstancedMesh(seatGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), N);
  const backGeo = new THREE.BoxGeometry(0.5, 0.55, 0.1);
  const backMesh = new THREE.InstancedMesh(backGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), N);
  const stepMesh = new THREE.InstancedMesh(stepGeo, new THREE.MeshLambertMaterial({ color: 0x1b2040 }), N);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const one = new THREE.Vector3(1, 1, 1);
  seats.forEach((st, i) => {
    q.setFromAxisAngle(up, st.rot);
    m4.compose(new THREE.Vector3(st.x, st.y + 0.12, st.z), q, one);
    seatMesh.setMatrixAt(i, m4);
    // tushleg: suudliin ard (talbaigaas holdoh chigleld)
    const bx = st.x + Math.sin(st.rot) * -0.2;
    const bz = st.z + Math.cos(st.rot) * -0.2;
    m4.compose(new THREE.Vector3(bx, st.y + 0.42, bz), q, one);
    backMesh.setMatrixAt(i, m4);
    m4.compose(new THREE.Vector3(st.x, st.y - 0.25, st.z), q, new THREE.Vector3(1, 1 + st.y * 0.0, 1));
    stepMesh.setMatrixAt(i, m4);
  });
  scene.add(stepMesh);
  scene.add(seatMesh);
  scene.add(backMesh);

  // LED tuuz (dood, deed davhar hoorond) + suite davhar
  const band = (rx, rz, y, h, color, emissive) => {
    const pts = loop(rx, rz, 0);
    const pos = [];
    const idx = [];
    pts.forEach(([x, z], i) => {
      pos.push(x, y - h / 2, z, x, y + h / 2, z);
      if (i > 0) {
        const a = (i - 1) * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color, emissive, side: THREE.DoubleSide })));
  };
  band(31.4, 24.9, 7.6, 1.4, 0x0c1240, 0x1a3cff); // LED ribbon (dood davhriin deed)
  band(30.9, 24.4, 6.6, 1.0, 0x10163a, 0x000000);
  band(44.2, 37.7, 17.9, 1.0, 0x0c1240, 0x6a1aff); // deed ribbon

  // onoonii sambar (dund)
  const sb = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(7, 3.4, 5), new THREE.MeshLambertMaterial({ color: 0x111633 }));
  sb.add(body);
  const screenM = new THREE.MeshLambertMaterial({ color: 0x0b1a5e, emissive: 0x2a5cff, emissiveIntensity: 0.8 });
  [[0, 0, 2.51, 0], [0, 0, -2.51, Math.PI], [3.51, 0, 0, Math.PI / 2], [-3.51, 0, 0, -Math.PI / 2]].forEach(([x, y, z, r], k) => {
    const w = k < 2 ? 6.6 : 4.6;
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(w, 3), screenM);
    sc.position.set(x, y, z);
    sc.rotation.y = r;
    sb.add(sc);
  });
  const ringL = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 0.4, 48, 1, true), new THREE.MeshLambertMaterial({ color: 0x111633, emissive: 0xff2a6a, side: THREE.DoubleSide }));
  ringL.position.y = -2.1;
  sb.add(ringL);
  sb.position.y = 17;
  scene.add(sb);

  // gerel (deed tald jijig tseguud)
  const lightGeo = new THREE.SphereGeometry(0.35, 6, 6);
  const lightM = new THREE.MeshBasicMaterial({ color: 0xfff6dd });
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * TAU;
    const l = new THREE.Mesh(lightGeo, lightM);
    l.position.set(30 * Math.cos(a), 25, 24 * Math.sin(a));
    scene.add(l);
  }

  // ongo budah: tier, songoson, duussan
  const col = new THREE.Color();
  const paint = (selected, soldOut) => {
    seats.forEach((st, i) => {
      let c = SEAT_BASE[st.tier];
      if (soldOut && soldOut.has(st.section)) c = SOLD;
      if (selected && st.section === selected) c = HI;
      col.setHex(c);
      seatMesh.setColorAt(i, col);
      col.multiplyScalar(0.8);
      backMesh.setColorAt(i, col);
    });
    seatMesh.instanceColor.needsUpdate = true;
    backMesh.instanceColor.needsUpdate = true;
  };
  paint(null, null);

  // sektoriin dund suudal (360 haraltad)
  const eyeOf = (section) => {
    const list = seats.filter((s) => s.section === section);
    if (!list.length) return null;
    const rows = Math.max(...list.map((s) => s.row));
    const midRow = list.filter((s) => s.row === Math.floor(rows / 2));
    const pick = midRow[Math.floor(midRow.length / 2)] || list[0];
    return { x: pick.x, y: pick.y + 1.15, z: pick.z };
  };

  return { scene, seats, seatMesh, stepMesh, backMesh, paint, eyeOf };
}
