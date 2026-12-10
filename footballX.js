// Motion-capture 3D togloch (Mixamo "X Bot" + guih/alhah/zogsoh animatsi).
// Bagiin ongoor budna. Ushiglelt, gulsalt, usreh, bayarlah - yasnuudyg nemelteer ergulne.

// base64 -> ArrayBuffer (atob-gui ajillana)
export function b64ToBuffer(b64) {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const map = new Uint8Array(256);
  for (let i = 0; i < 64; i++) map[A.charCodeAt(i)] = i;
  let len = b64.length;
  while (b64[len - 1] === '=') len--;
  const out = new Uint8Array(Math.floor((len * 3) / 4));
  let o = 0;
  for (let i = 0; i < len; i += 4) {
    const a = map[b64.charCodeAt(i)];
    const b = map[b64.charCodeAt(i + 1)];
    const c = map[b64.charCodeAt(i + 2)];
    const d = map[b64.charCodeAt(i + 3)];
    out[o++] = (a << 2) | (b >> 4);
    if (o < out.length) out[o++] = ((b & 15) << 4) | (c >> 2);
    if (o < out.length) out[o++] = ((c & 3) << 6) | d;
  }
  return out.buffer;
}

// Hermes-d TextDecoder baihgui bol (GLTFLoader-t heregtei)
if (typeof global !== 'undefined' && typeof global.TextDecoder === 'undefined') {
  global.TextDecoder = class {
    decode(a) {
      const u = a instanceof Uint8Array ? a : new Uint8Array(a.buffer || a);
      let s = '';
      for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
      try {
        return decodeURIComponent(escape(s));
      } catch (e) {
        return s;
      }
    }
  };
}

export function loadXbot(GLTFLoader, buffer) {
  return new Promise((res, rej) => new GLTFLoader().parse(buffer, '', res, rej));
}

const ease = (x) => x * x * (3 - 2 * x);

// Holbombogiin omsgol: zagvaryn (T-pose) undur, orgonoor zone-uud: gutal, oims, aris, short, tsamts, tolgoi
export function kitMaterial(THREE, c) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.02 });
  const U = {};
  Object.keys(c).forEach((k) => (U['c_' + k] = { value: new THREE.Color(c[k]) }));
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec3 vKitPos;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKitPos = position;');
    sh.fragmentShader =
      'varying vec3 vKitPos;\nuniform vec3 c_shirt;\nuniform vec3 c_shorts;\nuniform vec3 c_socks;\nuniform vec3 c_skin;\nuniform vec3 c_boot;\nuniform vec3 c_hair;\n' +
      sh.fragmentShader.replace(
        'vec4 diffuseColor = vec4( diffuse, opacity );',
        `float y = vKitPos.y; float ax = abs(vKitPos.x);
        vec3 col = c_shirt;
        if (y < 0.09) col = c_boot;
        else if (y < 0.47) col = c_socks;
        else if (y < 0.70) col = c_skin;
        else if (y < 1.0) col = c_shorts;
        else if (y < 1.47) col = (ax > 0.47) ? c_skin : c_shirt;
        else if (y < 1.70) col = c_skin;
        else col = c_hair;
        if (y >= 1.0 && y < 1.47 && ax > 0.2 && ax <= 0.47 && y < 1.2) col = c_shirt;
        vec4 diffuseColor = vec4( col, opacity );`
      );
  };
  return m;
}

export function makeXPlayer(THREE, SkeletonUtils, gltf, kit, keeper) {
  const model = SkeletonUtils.clone(gltf.scene);
  const SC = 1.35;
  model.scale.setScalar(SC);
  const mat = kitMaterial(THREE, {
    shirt: keeper ? kit.gk : kit.color,
    shorts: kit.shorts,
    socks: keeper ? kit.gk : kit.socks,
    skin: kit.skin || 0xc68863,
    boot: 0x14161c,
    hair: 0x1c140f,
  });
  model.traverse((o) => {
    if (o.isMesh) {
      o.frustumCulled = false;
      o.material = mat;
    }
  });
  const root = new THREE.Group();
  const tilt = new THREE.Group(); // gulsalt, usreh
  root.add(tilt);
  tilt.add(model);
  const mixer = new THREE.AnimationMixer(model);
  const clip = (n) => gltf.animations.find((a) => a.name === n);
  const A = { idle: mixer.clipAction(clip('idle')), walk: mixer.clipAction(clip('walk')), run: mixer.clipAction(clip('run')) };
  Object.values(A).forEach((a) => {
    a.play();
    a.setEffectiveWeight(0);
  });
  A.idle.setEffectiveWeight(1);
  A.idle.time = Math.random() * 2;
  A.run.time = Math.random();
  const bone = (n) => model.getObjectByName('mixamorig' + n);
  const B = {};
  ['Hips', 'Spine', 'Spine2', 'RightUpLeg', 'RightLeg', 'LeftUpLeg', 'LeftLeg', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm'].forEach((n) => (B[n] = bone(n)));
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.6, 18), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);
  return { root, tilt, model, mixer, A, B, w: { idle: 1, walk: 0, run: 0 } };
}

// o: { speed, dt, kick (0..1 | -1), slide, dive, diveDir, stun, celebrate, t }
export function updateXPlayer(m, o) {
  const { speed = 0, dt = 0.016, kick = -1, slide = false, dive = 0, diveDir = 1, stun = false, celebrate = 0, t = 0 } = o;
  // guih hurdnaas hamaarch idle / walk / run holino
  const target = speed < 0.8 ? { idle: 1, walk: 0, run: 0 } : speed < 6 ? { idle: 0, walk: 1 - (speed - 0.8) / 5.2, run: (speed - 0.8) / 5.2 } : { idle: 0, walk: 0, run: 1 };
  const f = Math.min(1, dt * 8);
  ['idle', 'walk', 'run'].forEach((k) => {
    m.w[k] += (target[k] - m.w[k]) * f;
    m.A[k].setEffectiveWeight(m.w[k]);
  });
  m.A.run.timeScale = Math.max(0.7, Math.min(1.5, speed / 11));
  m.A.walk.timeScale = Math.max(0.8, speed / 3);
  m.mixer.update(dt);
  const B = m.B;
  // --- ushiglelt: baruun hol hoish -> urgsh ---
  if (kick >= 0 && B.RightUpLeg) {
    const back = kick < 0.3 ? ease(kick / 0.3) : 1 - ease(Math.min(1, (kick - 0.3) / 0.25));
    const fwd = kick < 0.3 ? 0 : ease(Math.min(1, (kick - 0.3) / 0.35)) * (1 - Math.max(0, (kick - 0.75) / 0.25) * 0.7);
    B.RightUpLeg.rotation.x += 0.8 * back - 1.5 * fwd;
    B.RightLeg.rotation.x += 1.3 * back;
    B.Spine.rotation.x += -0.25 * fwd;
    B.LeftArm.rotation.z += 0.5;
    B.RightArm.rotation.z += -0.4;
  }
  // --- bayarlah: hoyr gar deesh, usreh ---
  let lift = 0;
  if (celebrate && B.LeftArm) {
    const j = Math.abs(Math.sin(t * 7));
    B.LeftArm.rotation.z += 1.6;
    B.RightArm.rotation.z -= 1.6;
    B.LeftArm.rotation.x -= 0.4;
    B.RightArm.rotation.x -= 0.4;
    lift = j * 0.7;
  }
  // --- bugd ergeh ---
  let rx = 0;
  let rz = 0;
  let y = lift;
  let x = 0;
  if (slide) {
    rx = -1.2;
    y = 0.5;
  }
  if (dive > 0) {
    rz = -diveDir * 1.35 * dive;
    y = 1.0 * dive;
    x = diveDir * 1.0 * dive;
    B.LeftArm && (B.LeftArm.rotation.z += 2.2 * dive);
    B.RightArm && (B.RightArm.rotation.z -= 2.2 * dive);
  }
  if (stun) {
    rx = 1.4;
    y = 0.35;
  }
  const c = m.tiltCur || (m.tiltCur = { rx: 0, rz: 0, y: 0, x: 0 });
  const g = Math.min(1, dt * 12);
  c.rx += (rx - c.rx) * g;
  c.rz += (rz - c.rz) * g;
  c.y += (y - c.y) * g;
  c.x += (x - c.x) * g;
  m.tilt.rotation.set(c.rx, 0, c.rz);
  m.tilt.position.set(c.x, c.y, 0);
}
