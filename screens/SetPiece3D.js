// 3D bumbug tsohilt (Free kick, Penalty): kamer bumbugiin ard, han, haalgach, tsohigch (motion-capture).
// ref.current.kick({ aimX, height, curl }) -> Promise<{ result, corner }>
import React, { useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
import { View } from 'react-native';
import { GLView } from 'expo-gl';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { buildPitch, makeBall, makePlayer, posePlayer } from '../football3d';
import { b64ToBuffer, loadXbot, makeXPlayer, updateXPlayer } from '../footballX';
import XBOT from '../xbotData';

const W = 60;
const H = 100;
const GL_ = 23;
const GR = 37;
const BAR = 2.5;
const GC = (GL_ + GR) / 2;

const SetPiece3D = forwardRef(function SetPiece3D({ style, mode = 'freekick', spot = { x: 21, z: 30 }, kits, onError }, ref) {
  const st = useRef({ ready: false, anim: null, keeperDir: 0, t: 0 }).current;
  const props = useRef({ mode, spot, kits });
  props.current = { mode, spot, kits };

  const place = () => {
    if (!st.ready) return;
    const { spot: sp, mode: md } = props.current;
    st.ball.ball.position.set(sp.x, 0.34, sp.z);
    st.ball.shadow.position.set(sp.x, 0.025, sp.z);
    // tsohigch bumbugiin ard
    st.shooter.root.position.set(sp.x + 2.6, 0, sp.z + 1.2);
    // haalgach
    st.keeper.root.position.set(0.8, 0, GC);
    st.keeper.root.rotation.y = Math.PI / 2;
    // han: bumbug -> haalganii tuv shugam deer 9 negjid
    const dx = 0 - sp.x;
    const dz = GC - sp.z;
    const L = Math.hypot(dx, dz);
    const wx = sp.x + (dx / L) * 9;
    const wz = sp.z + (dz / L) * 9;
    st.wallInfo = { x: wx, z: wz, nx: -dz / L, nz: dx / L, t: 9 / L };
    st.shooter.root.rotation.y = Math.atan2(dx, dz);
    st.wall.forEach((m, i) => {
      m.root.visible = md === 'freekick';
      const off = (i - 1.5) * 0.85;
      m.root.position.set(wx + st.wallInfo.nx * off, 0, wz + st.wallInfo.nz * off);
      m.root.rotation.y = Math.atan2(-dx, -dz);
    });
    st.anim = null;
    st.keeperDir = 0;
    st.jump = 0;
    // kamer: bumbugiin ard, deer
    st.cam.set(sp.x + 7.5 * (-dx / L), 3.2, sp.z + 7.5 * (-dz / L));
    st.look.set(0, 1.4, GC);
  };

  useImperativeHandle(ref, () => ({
    reset: place,
    // aimX: -1 (zuun bagana) .. 1 (baruun), height: 0..1.3 (1 ilu = hondlon deguur), curl: -1..1, keeperDir: -1|0|1|undefined (AI)
    kick: ({ aimX, height, curl = 0, keeperDir, keeperSkill = 0.6 }) =>
      new Promise((res) => {
        if (!st.ready) return res({ result: 'goal', corner: false });
        const { spot: sp, mode: md } = props.current;
        const tz = GC + aimX * 7.4;
        const ty = Math.max(0.3, height * BAR);
        const over = ty > BAR - 0.1;
        const wide = tz < GL_ + 0.3 || tz > GR - 0.3;
        const corner = Math.abs(aimX) > 0.7 && height > 0.72 && !over && !wide;
        const kd = keeperDir !== undefined ? keeperDir : Math.random() < 0.5 ? -1 : 1;
        st.keeperDir = kd;
        // han deerh bumbugiin undur
        const wi = st.wallInfo;
        const arc = 1.2 + height * 1.6;
        const yAt = (t) => 0.34 + (ty - 0.34) * t + arc * Math.sin(Math.PI * t) * (1 - t * 0.4);
        const zAt = (t) => sp.z + (tz - sp.z) * t + curl * 3.2 * Math.sin(Math.PI * t);
        const xAt = (t) => sp.x * (1 - t);
        let result = over ? 'over' : wide ? 'wide' : 'goal';
        let endT = 1;
        if (md === 'freekick' && wi) {
          const zw = zAt(wi.t);
          const dz = Math.abs(zw - wi.z);
          if (dz < 1.9 && yAt(wi.t) < 2.35) {
            result = 'wall';
            endT = wi.t;
          }
        }
        if (result === 'goal') {
          // haalgach: zuv tal ruu usrevel, bulan bish bol barih bolomjtoi
          const side = Math.sign(tz - GC) || 0;
          const reach = side === kd || (Math.abs(tz - GC) < 1.6 && kd === 0);
          if (reach && !corner && Math.random() < keeperSkill) result = 'save';
          else if (!reach && Math.abs(tz - GC) < 1.0 && Math.random() < 0.5) result = 'save';
        }
        st.anim = { t0: st.t, run: 0.55, fly: 0.75 - height * 0.12, xAt, yAt, zAt, endT, result, res, corner, done: false, kd };
      }),
  }));

  const onContextCreate = (gl) => {
    try {
      if (!gl.getContextAttributes) gl.getContextAttributes = () => ({ alpha: true, antialias: false, depth: true, stencil: true, premultipliedAlpha: true, preserveDrawingBuffer: false });
      const w = gl.drawingBufferWidth;
      const h = gl.drawingBufferHeight;
      const canvas = { width: w, height: h, style: {}, clientWidth: w, clientHeight: h, addEventListener: () => {}, removeEventListener: () => {}, getContext: () => gl };
      const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: false });
      renderer.setPixelRatio(1);
      renderer.setSize(w, h, false);
      const scene = buildPitch(THREE, W, H, GL_, GR, BAR);
      const camera = new THREE.PerspectiveCamera(52, w / h, 0.1, 500);
      const k = props.current.kits || {};
      const kitS = k.shooter || { color: 0x2f6bff, shorts: 0x173c9e, socks: 0x2f6bff, trim: 0x173c9e, gk: 0xe8ff3d };
      const kitD = k.defender || { color: 0xe8344e, shorts: 0x1b1f2a, socks: 0xe8344e, trim: 0x1b1f2a, gk: 0x5ce1e6 };
      const mk = (kit, gk) => {
        const m = makePlayer(THREE, kit, gk);
        scene.add(m.root);
        return m;
      };
      const ball = makeBall(THREE);
      scene.add(ball.ball, ball.shadow);
      Object.assign(st, { gl, renderer, scene, camera, ball, shooter: mk(kitS, false), keeper: mk(kitD, true), wall: [0, 1, 2, 3].map(() => mk(kitD, false)), cam: new THREE.Vector3(), look: new THREE.Vector3(), ready: true });
      place();
      // motion-capture zagvar
      setTimeout(() => {
        try {
          loadXbot(GLTFLoader, b64ToBuffer(XBOT))
            .then((gltf) => {
              const swap = (old, kit, gk) => {
                const m = makeXPlayer(THREE, SkeletonUtils, gltf, kit, gk);
                m.root.position.copy(old.root.position);
                m.root.rotation.copy(old.root.rotation);
                m.root.visible = old.root.visible;
                scene.remove(old.root);
                scene.add(m.root);
                return m;
              };
              st.shooter = swap(st.shooter, kitS, false);
              st.keeper = swap(st.keeper, kitD, true);
              st.wall = st.wall.map((m) => swap(m, kitD, false));
            })
            .catch(() => {});
        } catch (e) {}
      }, 50);
      let last = Date.now();
      const loop = () => {
        st.raf = requestAnimationFrame(loop);
        const now = Date.now();
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        st.t += dt;
        const bw = gl.drawingBufferWidth;
        const bh = gl.drawingBufferHeight;
        if (bw !== st.bw || bh !== st.bh) {
          st.bw = bw;
          st.bh = bh;
          renderer.setSize(bw, bh, false);
          camera.aspect = bw / bh;
          camera.updateProjectionMatrix();
        }
        const a = st.anim;
        let shooterSpeed = 0;
        let kick = -1;
        let dive = 0;
        let jump = 0;
        if (a) {
          const e = st.t - a.t0;
          const sp = props.current.spot;
          if (e < a.run) {
            // guij ireh
            const q = e / a.run;
            st.shooter.root.position.set(sp.x + 2.6 * (1 - q) + 0.6 * q, 0, sp.z + 1.2 * (1 - q) + 0.5 * q);
            shooterSpeed = 7;
          } else {
            const fe = e - a.run;
            kick = Math.min(1, fe / 0.3);
            const t = Math.min(a.endT, fe / a.fly);
            const bx = a.xAt(t);
            const by = a.yAt(t);
            const bz = a.zAt(t);
            ball.ball.position.set(bx, by, bz);
            ball.shadow.position.set(bx, 0.025, bz);
            ball.ball.rotation.x += dt * 14;
            ball.ball.rotation.y += dt * 9;
            dive = Math.min(1, Math.max(0, (fe - a.fly * 0.35) / (a.fly * 0.45)));
            jump = Math.sin(Math.min(1, fe / (a.fly * 0.6)) * Math.PI);
            if (t >= a.endT && !a.done) {
              a.done = true;
              // gol bol tor ruu jaahan, save bol haalgach-aas oino
              if (a.result === 'save') ball.ball.position.x = 1.6;
              setTimeout(() => a.res({ result: a.result, corner: a.corner }), 250);
            }
          }
          // kamer bumbugiig dagana
          const bp = ball.ball.position;
          st.look.lerp(new THREE.Vector3(bp.x * 0.5, 1.2 + bp.y * 0.3, (bp.z + GC) / 2), 0.08);
        }
        const upd = (m, o) => (m.mixer ? updateXPlayer(m, { dt, ...o }) : posePlayer(m, { dt, amp: Math.min(1, (o.speed || 0) / 10), phase: st.t * 9, ...o }));
        upd(st.shooter, { speed: shooterSpeed, kick, t: st.t });
        upd(st.keeper, { speed: 0, dive: a && a.kd !== 0 ? dive : 0, diveDir: a ? -a.kd : 1, t: st.t });
        st.wall.forEach((m) => {
          upd(m, { speed: 0, t: st.t });
          m.root.position.y = jump * 0.55;
        });
        camera.position.copy(st.cam);
        camera.lookAt(st.look);
        renderer.render(scene, camera);
        gl.endFrameEXP();
      };
      loop();
    } catch (e) {
      onError && onError(e);
    }
  };

  useEffect(() => {
    place();
  }, [spot.x, spot.z, mode]);
  useEffect(() => () => st.raf && cancelAnimationFrame(st.raf), []);

  return (
    <View style={style}>
      <GLView style={{ flex: 1 }} onContextCreate={onContextCreate} />
    </View>
  );
});

export default SetPiece3D;
