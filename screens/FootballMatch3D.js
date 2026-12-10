// Football 3v3 - FC Mobile shig 3D toglolt (hevtee delgets). three.js + expo-gl.
// Engine (soccerEngine) hevtee: 3D zurag, kamer, nereer haruulah, udirdlaga, duu, replay.
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, AppState, Vibration, Modal, Image } from 'react-native';
import { GLView } from 'expo-gl';
import * as THREE from 'three';
import * as ScreenOrientation from 'expo-screen-orientation';
import { Ionicons } from '@expo/vector-icons';
import { createMatch, step, matchMinute, W, H, GOAL_L, GOAL_R, BAR } from '../soccerEngine';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { buildPitch, makePlayer, posePlayer, makeBall, toX } from '../football3d';
import { b64ToBuffer, loadXbot, makeXPlayer, updateXPlayer } from '../footballX';
import XBOT from '../xbotData';
import { sfxInit, play, crowd, sfxStop } from '../sfx';
import { RESTART_TEXT } from './FootballMatch';

const hex = (c) => parseInt(c.replace('#', ''), 16);

export default function FootballMatch3D({ home, away, level, onQuit, onEnd, onError }) {
  const sRef = useRef(null);
  if (!sRef.current) sRef.current = createMatch(level, [home.players, away.players]);
  const s = sRef.current;
  const teams = [home, away];
  const [, setFrame] = useState(0);
  const [paused, setPaused] = useState(false);
  const [size, setSize] = useState(null);
  const [comm, setComm] = useState({ text: 'Welcome to the match!', t: 0 });
  const [goal, setGoal] = useState(null);
  const [banner, setBanner] = useState(null);
  const goalAnim = useRef(new Animated.Value(0)).current;
  const bannerAnim = useRef(new Animated.Value(0)).current;
  const input = useRef({ jx: 0, jy: 0, pass: false, shootDown: false, shootUp: false, tackle: false, sw: false, sprint: false }).current;
  const g3 = useRef({ ready: false }).current; // three.js obektuud
  const pausedRef = useRef(false);
  pausedRef.current = paused;
  const ended = useRef(false);
  const replayRef = useRef(null);
  const framesRef = useRef([]);
  const pops = useRef([]);
  const shakeRef = useRef({ until: 0, amp: 0 });
  const lastOwnerRef = useRef({ team: -1, t: 0 });
  const prevPhase = useRef(s.phase);
  const labels = useRef([]); // delgets deerh togloguudiin bairlal
  const sizeRef = useRef(null);
  sizeRef.current = size;

  const say = (text) => setComm({ text, t: Date.now() });
  const buzz = (pat) => {
    try {
      Vibration.vibrate(pat);
    } catch (e) {}
  };
  const showBanner = (text, sub, color) => {
    setBanner({ text, sub, color });
    bannerAnim.setValue(0);
    Animated.sequence([
      Animated.spring(bannerAnim, { toValue: 1, friction: 6, useNativeDriver: true }),
      Animated.delay(900),
      Animated.timing(bannerAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]).start();
  };

  // Hevtee delgets + duu
  useEffect(() => {
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE).catch(() => {});
    sfxInit();
    crowd(true, 0.3);
    const sub = AppState.addEventListener('change', (st) => st !== 'active' && setPaused(true));
    return () => {
      sub.remove();
      sfxStop();
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
      g3.stop && g3.stop();
    };
  }, []);

  const pop = (text, p, color) => pops.current.push({ text, i: p ? p.i : -1, color, t0: s.t });
  const onEvent = (e) => {
    const p = e.from !== undefined ? s.players[e.from] : null;
    const nm = p ? p.name : '';
    if (e.type === 'goal') {
      setGoal(e);
      goalAnim.setValue(0);
      Animated.spring(goalAnim, { toValue: 1, friction: 5, tension: 50, useNativeDriver: true }).start();
      play('cheer', e.team === 0 ? 1 : 0.6);
      if (e.team === 0) buzz([0, 80, 60, 160]);
      const sc = e.scorer !== null ? s.players[e.scorer] : null;
      say(sc ? 'GOOOAL! ' + sc.full + ' finds the net! ' + s.score[0] + '-' + s.score[1] : 'GOAL! ' + teams[e.team].name + ' score!');
      const tg = s.t;
      setTimeout(() => {
        const frames = framesRef.current.filter((f) => f.t >= tg - 2.6 && f.t <= tg + 0.4);
        if (frames.length > 20) replayRef.current = { frames, pos: frames[0].t, end: frames[frames.length - 1].t };
      }, 1800);
      return;
    }
    if (e.type === 'shot' && p) {
      play(e.power > 0.7 ? 'kickHard' : 'kick', 0.9);
      if (e.power > 0.7) shakeRef.current = { until: s.t + 0.25, amp: 0.35 };
      if (p.team === 0) buzz(e.power > 0.7 ? 35 : 15);
      if (Math.random() < 0.7) say(nm + (e.power > 0.7 ? ' unleashes a rocket!' : ' shoots!'));
    } else if (e.type === 'pass') play('kick', 0.45);
    else if (e.type === 'save' || e.type === 'post' || e.type === 'bar') play('ooh', 0.9);
    if (e.type === 'save' && p) {
      say('What a save by ' + nm + '!');
      pop('SAVE!', p, '#7FD3FF');
    } else if (e.type === 'post') {
      say('Off the post! So close!');
      pop('POST!', null, '#FFD34D');
    } else if (e.type === 'bar') say('Over the bar!');
    else if (e.type === 'tackle' && p) {
      if (p.team === 0 || (e.victim !== undefined && s.players[e.victim].team === 0)) buzz(25);
      say(p.team === 0 ? 'Great tackle from ' + nm + '!' : nm + ' steals it!');
      pop(p.team === 0 ? 'TACKLE!' : 'LOST IT', p, p.team === 0 ? '#2BD47D' : '#FF8A8A');
    } else if (e.type === 'block' && p) pop('BLOCK', p, '#E6E8FF');
    else if (e.type === 'miss' && p) pop('MISSED', p, '#FF8A8A');
    else if (e.type === 'foul' && p) {
      play('whistle', 0.8);
      say('Foul by ' + nm + (e.card ? ' - yellow card!' : '.'));
      pop('FOUL!', p, '#FFD34D');
      if (e.card) setTimeout(() => showBanner('YELLOW CARD', p.name, '#FFD34D'), 50);
    } else if (e.type === 'restart') {
      const t = teams[e.team];
      showBanner(RESTART_TEXT[e.kind], t.name, e.kind === 'penalty' ? '#FF4D6A' : t.color);
      if (e.kind === 'corner') say('Corner kick for ' + t.name + '.');
      if (e.kind === 'penalty') say('PENALTY! The referee points to the spot!');
    } else if (e.type === 'halftime' || e.type === 'whistle') {
      play('whistleEnd', 0.8);
      if (e.type === 'halftime') showBanner('HALF TIME', home.short + ' ' + s.score[0] + ' - ' + s.score[1] + ' ' + away.short, '#fff');
      say(e.type === 'halftime' ? 'Half time. ' + s.score[0] + '-' + s.score[1] : 'Full time! ' + s.score[0] + '-' + s.score[1]);
    }
  };

  // ---------- 3D ----------
  const onContextCreate = (gl) => {
    try {
      if (!gl.getContextAttributes) gl.getContextAttributes = () => ({ alpha: true, antialias: false, depth: true, stencil: true, premultipliedAlpha: true, preserveDrawingBuffer: false });
      const w = gl.drawingBufferWidth;
      const h = gl.drawingBufferHeight;
      const canvas = { width: w, height: h, style: {}, clientWidth: w, clientHeight: h, addEventListener: () => {}, removeEventListener: () => {}, getContext: () => gl };
      const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: false });
      renderer.setPixelRatio(1);
      renderer.setSize(w, h, false);
      const scene = buildPitch(THREE, W, H, GOAL_L, GOAL_R, BAR);
      const kitOf = (t) => ({ color: hex(t.color), shorts: hex(t.dark), socks: hex(t.color), trim: hex(t.dark), gk: t === home ? 0xe8ff3d : 0x5ce1e6 });
      const models = s.players.map((p) => {
        const m = makePlayer(THREE, kitOf(teams[p.team]), p.k === 2);
        scene.add(m.root);
        return m;
      });
      const ball = makeBall(THREE);
      scene.add(ball.ball, ball.shadow);
      const camera = new THREE.PerspectiveCamera(40, w / h, 0.5, 600);
      Object.assign(g3, { gl, renderer, scene, models, ball, camera, cam: new THREE.Vector3(H / 2, 17, W / 2 + 26), look: new THREE.Vector3(H / 2, 0, W / 2), phase: [0, 0, 0, 0, 0, 0], ready: true });
      // Motion-capture toglogchid (X Bot) achaalna; boloogui bol engiin zagvar uldene
      setTimeout(() => {
        let buf;
        try {
          buf = b64ToBuffer(XBOT);
        } catch (e) {
          g3.xerr = 'decode: ' + e.message;
          return;
        }
        loadXbot(GLTFLoader, buf)
          .then((gltf) => {
            let xs;
            try {
              xs = s.players.map((p) => makeXPlayer(THREE, SkeletonUtils, gltf, kitOf(teams[p.team]), p.k === 2));
            } catch (e) {
              g3.xerr = 'make: ' + e.message;
              return;
            }
            g3.models.forEach((m) => scene.remove(m.root));
            xs.forEach((m) => scene.add(m.root));
            g3.models = xs;
            g3.xready = true;
          })
          .catch((e) => {
            g3.xerr = String((e && e.message) || e).slice(0, 120);
          });
      }, 50);
    } catch (e) {
      if (onError) onError(e);
    }
  };

  const tmp = new THREE.Vector3();
  const draw = (V, dt) => {
    if (!g3.ready) return;
    const { renderer, scene, ball, camera, gl } = g3;
    // delgetsiin hemjee oorchlogdvol (ergeh) kamer, renderer-iig tohiruulna
    const bw = gl.drawingBufferWidth;
    const bh = gl.drawingBufferHeight;
    if (bw !== g3.bw || bh !== g3.bh) {
      g3.bw = bw;
      g3.bh = bh;
      renderer.setSize(bw, bh, false);
      camera.aspect = bw / bh;
      camera.updateProjectionMatrix();
    }
    const models = g3.models;
    const rp = replayRef.current;
    V.players.forEach((p, i) => {
      const m = models[i];
      m.root.position.set(toX(H, p.y), 0, p.x);
      const d3x = -Math.sin(p.dir);
      const d3z = Math.cos(p.dir);
      // zoolon ergeh
      const ty = Math.atan2(d3x, d3z);
      let dy = ty - (m.yaw === undefined ? ty : m.yaw);
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      m.yaw = (m.yaw === undefined ? ty : m.yaw) + dy * Math.min(1, dt * 12);
      m.root.rotation.y = m.yaw;
      const sp = Math.hypot(p.vx, p.vy);
      g3.phase[i] += sp * dt * 0.75;
      const kt = V.t - p.kickT;
      const o = {
        phase: g3.phase[i],
        amp: Math.min(1, sp / 12),
        speed: sp,
        kick: kt >= 0 && kt < 0.3 ? kt / 0.3 : -1,
        slide: p.dash > 0,
        dive: p.dive > 0 ? Math.sin((p.dive / 0.45) * Math.PI) : 0,
        diveDir: p.diveDir * (p.team === 0 ? 1 : -1),
        stun: p.stun > 0.25,
        celebrate: s.phase === 'goal' && !rp && goal && goal.scorer === p.i ? 1 : 0,
        t: V.t,
        dt,
      };
      if (m.mixer) updateXPlayer(m, o);
      else posePlayer(m, o);
    });
    const b = V.ball;
    const bx = toX(H, b.y);
    ball.ball.position.set(bx, 0.34 + b.z, b.x);
    ball.shadow.position.set(bx, 0.025, b.x);
    ball.ball.rotation.x += b.vx * dt * 2.5;
    ball.ball.rotation.z += b.vy * dt * 2.5;
    // Kamer: FC Mobile shig hajuu talaas ondoroos, bumbug dagana
    const goalCam = s.phase === 'goal' && !rp;
    const hgt = rp ? 6 : goalCam ? 10 : 13.5;
    const dist = rp ? 11 : goalCam ? 16 : 20;
    const lx = Math.min(Math.max(bx, 14), H - 14);
    const lz = b.x * 0.55 + (W / 2) * 0.45;
    const sideX = rp ? -9 : -5;
    tmp.set(lx + sideX, hgt, lz + dist);
    g3.cam.lerp(tmp, rp ? 0.12 : 0.06);
    tmp.set(lx, 0, lz);
    g3.look.lerp(tmp, rp ? 0.15 : 0.08);
    const sh = shakeRef.current;
    const shake = s.t < sh.until ? sh.amp * ((sh.until - s.t) / 0.25) : 0;
    camera.position.set(g3.cam.x + Math.sin(s.t * 90) * shake, g3.cam.y + Math.cos(s.t * 70) * shake, g3.cam.z);
    camera.lookAt(g3.look);
    renderer.render(scene, camera);
    gl.endFrameEXP();
    // nereer haruulah bairlaluud (delgets deer)
    const sz = sizeRef.current;
    if (sz) {
      labels.current = V.players.map((p, i) => {
        const r = models[i].root.position;
        tmp.set(r.x, 0, r.z).project(camera);
        const fx = ((tmp.x + 1) / 2) * sz.w;
        const fy = ((1 - tmp.y) / 2) * sz.h;
        tmp.set(r.x, 3.1, r.z).project(camera);
        return { x: fx, y: fy, hy: ((1 - tmp.y) / 2) * sz.h, vis: tmp.z < 1 };
      });
    }
  };

  // Togloomiin davtalt
  useEffect(() => {
    let raf;
    let last = Date.now();
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const now = Date.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (pausedRef.current) return;
      const rp = replayRef.current;
      if (rp) {
        rp.pos += dt * 0.5;
        if (rp.pos >= rp.end) replayRef.current = null;
        const fr = rp.frames;
        let i = 0;
        while (i < fr.length - 1 && fr[i + 1].t <= rp.pos) i++;
        draw(fr[i], dt * 0.5);
        setFrame((f) => (f + 1) % 100000);
        return;
      }
      if (ended.current) {
        draw(s, dt);
        return;
      }
      step(s, dt, input);
      input.pass = input.shootUp = input.tackle = input.sw = false;
      s.events.forEach(onEvent);
      const fr = framesRef.current;
      fr.push({ t: s.t, players: s.players.map((q) => ({ ...q })), ball: { ...s.ball } });
      if (fr.length > 240) fr.shift();
      if (prevPhase.current !== 'play' && s.phase === 'play' && (prevPhase.current === 'kickoff' || prevPhase.current === 'restart')) play('whistle', 0.5);
      prevPhase.current = s.phase;
      const b = s.ball;
      if (b.owner !== null) {
        const o = s.players[b.owner];
        const lo = lastOwnerRef.current;
        if (o.team !== lo.team && s.t - lo.t > 2.5 && s.phase === 'play') {
          say(o.name + (o.team === 0 ? ' on the ball for ' + home.name : ' picks it up for ' + away.name));
          lastOwnerRef.current = { team: o.team, t: s.t };
        } else if (o.team !== lo.team) lastOwnerRef.current = { team: o.team, t: lo.t };
      }
      if (Math.floor(s.t * 4) !== Math.floor((s.t - dt) * 4)) crowd(true, 0.22 + 0.33 * Math.max(0, 1 - Math.min(b.y, H - b.y) / 30));
      if (s.phase === 'end' && !ended.current) {
        ended.current = true;
        setTimeout(() => onEnd(s), 2000);
      }
      draw(s, dt);
      setFrame((f) => (f + 1) % 100000);
    };
    raf = requestAnimationFrame(loop);
    g3.stop = () => cancelAnimationFrame(raf);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (s.phase !== 'goal' && goal) setGoal(null);
  });

  // ---------- Udirdlaga (multi-touch) ----------
  const ctl = useRef({ joyId: null, joyX: 0, joyY: 0, shootId: null, sprintId: null, knobX: 0, knobY: 0 }).current;
  const JOY_R = 80;
  const sw = size ? size.w : 800;
  const shH = size ? size.h : 380;
  const bShoot = { x: sw - 92, y: shH - 92, r: 52 };
  const bPass = { x: sw - 200, y: shH - 58, r: 36 };
  const bSprint = { x: sw - 186, y: shH - 150, r: 32 };
  const hit = (b, x, y) => Math.hypot(x - b.x, y - b.y) < b.r + 14;
  const ours = () => s.ball.owner !== null && s.players[s.ball.owner].team === 0;
  const onStart = (e) => {
    if (replayRef.current) {
      replayRef.current = null;
      return;
    }
    Array.from(e.nativeEvent.changedTouches || []).forEach((t) => {
      const x = t.pageX;
      const y = t.pageY;
      if (hit(bShoot, x, y)) {
        if (ours()) {
          ctl.shootId = t.identifier;
          input.shootDown = true;
        } else input.tackle = true;
      } else if (hit(bPass, x, y)) {
        if (ours()) input.pass = true;
        else input.sw = true;
      } else if (hit(bSprint, x, y)) {
        ctl.sprintId = t.identifier;
        input.sprint = true;
      } else if (x < sw * 0.45 && y > shH * 0.25 && ctl.joyId === null) {
        ctl.joyId = t.identifier;
        ctl.joyX = x;
        ctl.joyY = y;
        ctl.knobX = ctl.knobY = 0;
      }
    });
  };
  const onMove = (e) => {
    Array.from(e.nativeEvent.touches || []).forEach((t) => {
      if (t.identifier !== ctl.joyId) return;
      let dx = t.pageX - ctl.joyX;
      let dy = t.pageY - ctl.joyY;
      const L = Math.hypot(dx, dy);
      if (L > JOY_R) {
        dx = (dx / L) * JOY_R;
        dy = (dy / L) * JOY_R;
      }
      ctl.knobX = dx;
      ctl.knobY = dy;
      // delgets -> talbai: baruun = haalga ruu (engine -y), deesh = kameraas holdoh (engine -x)
      // mertsgii baga: ehnii 15% hodolgoongui, daraa ni zooloon osno
      const mag = Math.hypot(dx, dy) / JOY_R;
      const eff = mag < 0.15 ? 0 : Math.pow((mag - 0.15) / 0.85, 1.5);
      const k = mag > 0 ? eff / mag : 0;
      input.jx = (dy / JOY_R) * k;
      input.jy = (-dx / JOY_R) * k;
    });
  };
  const onEndT = (e) => {
    Array.from(e.nativeEvent.changedTouches || []).forEach((t) => {
      if (t.identifier === ctl.joyId) {
        ctl.joyId = null;
        ctl.knobX = ctl.knobY = 0;
        input.jx = input.jy = 0;
      }
      if (t.identifier === ctl.shootId) {
        ctl.shootId = null;
        input.shootDown = false;
        input.shootUp = true;
      }
      if (t.identifier === ctl.sprintId) {
        ctl.sprintId = null;
        input.sprint = false;
      }
    });
  };

  const rp = replayRef.current;
  const attacking = ours();
  const hold = s.shootHold;
  const holdColor = hold > 0.85 ? '#FF4D6A' : hold > 0.45 ? '#2BD47D' : '#FFD34D';
  const me = s.players[s.ctrl];
  const lab = labels.current;
  const kickoffText = s.phase === 'kickoff' ? (s.phaseT > 0.55 ? (s.half === 2 && s.clock === 0 ? '2ND HALF' : 'READY') : 'GO!') : null;
  const scorer = goal && goal.scorer !== null ? s.players[goal.scorer] : null;

  return (
    <Modal visible animationType="fade" supportedOrientations={['landscape', 'landscape-left', 'landscape-right', 'portrait']} onRequestClose={() => setPaused(true)}>
      <View style={{ flex: 1, backgroundColor: '#5aa843' }} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        {size && size.w > size.h && <GLView style={StyleSheet.absoluteFill} onContextCreate={onContextCreate} />}
        {g3.xerr ? <Text style={st.xerr}>3D players: {g3.xerr}</Text> : !g3.xready && g3.ready ? <Text style={st.xerr}>Loading players...</Text> : null}

        {/* Toglogchiin ner, shar gurvaljin, huch (FC Mobile shig) */}
        {size &&
          !rp &&
          lab.map((q, i) => {
            if (!q || !q.vis) return null;
            const p = s.players[i];
            const isMe = i === s.ctrl && s.phase !== 'end';
            if (!isMe && p.team === 1 && s.ball.owner !== i) return null;
            return (
              <View key={i} pointerEvents="none" style={{ position: 'absolute', left: q.x - 60, top: q.y + 4, width: 120, alignItems: 'center' }}>
                {isMe && hold > 0 && (
                  <View style={st.power}>
                    <View style={[st.powerFill, { width: hold * 64, backgroundColor: holdColor }]} />
                    <View style={[st.powerZone, { left: 0.45 * 64, width: 0.4 * 64 }]} />
                  </View>
                )}
                {isMe && hold === 0 && (me.sprint || me.stamina < 0.98) && (
                  <View style={st.stam}><View style={{ width: me.stamina * 46, height: '100%', backgroundColor: me.stamina > 0.3 ? '#2BD47D' : '#FF8A8A' }} /></View>
                )}
                <Text style={[st.name, isMe && { color: '#fff', fontWeight: '900' }]}>{p.name}</Text>
              </View>
            );
          })}
        {size && !rp && me && lab[s.ctrl] && lab[s.ctrl].vis && s.phase !== 'end' && (
          <View pointerEvents="none" style={[st.tri, { left: lab[s.ctrl].x - 8, top: lab[s.ctrl].hy - 18 }]} />
        )}
        {size &&
          pops.current
            .filter((q) => s.t - q.t0 < 0.9)
            .map((q, i) => {
              const l = q.i >= 0 ? lab[q.i] : { x: size.w / 2, hy: size.h * 0.35 };
              if (!l) return null;
              return (
                <Text key={q.t0 + q.text + i} pointerEvents="none" style={[st.pop, { color: q.color, left: l.x - 60, top: l.hy - 30 - (s.t - q.t0) * 30, opacity: 1 - (s.t - q.t0) / 0.9 }]}>
                  {q.text}
                </Text>
              );
            })}

        {/* Onoonii samar (deed tuv) */}
        <View pointerEvents="none" style={st.hud}>
          <View style={st.board}>
            <View style={[st.kit, { backgroundColor: home.color }]} />
            <Text style={st.abbr}>{home.short}</Text>
            <View style={st.scoreBox}><Text style={st.score}>{s.score[0]} - {s.score[1]}</Text></View>
            <Text style={st.abbr}>{away.short}</Text>
            <View style={[st.kit, { backgroundColor: away.color }]} />
          </View>
          <View style={st.clock}><Text style={st.clockT}>{matchMinute(s)}'</Text></View>
        </View>
        <View pointerEvents="none" style={st.commBox}>
          <Ionicons name="mic" size={12} color="#7FD3FF" />
          <Text style={[st.comm, { opacity: Date.now() - comm.t < 4500 ? 1 : 0.5 }]} numberOfLines={1}>{comm.text}</Text>
        </View>
        <Radar s={rp ? { ...s, ...replayFrame(rp) } : s} teams={teams} />

        {kickoffText && (
          <View style={st.center} pointerEvents="none">
            <Text style={[st.big, kickoffText === 'GO!' && { color: '#2BD47D' }]}>{kickoffText}</Text>
            {kickoffText !== 'GO!' && <Text style={st.sub}>{teams[s.kickoffTeam].name} kick off</Text>}
          </View>
        )}
        {banner && (
          <Animated.View pointerEvents="none" style={[st.banner, { opacity: bannerAnim, transform: [{ scale: bannerAnim.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }] }]}>
            <View style={[st.bannerBar, { backgroundColor: banner.color }]} />
            <View style={{ paddingHorizontal: 16 }}>
              <Text style={st.bannerT}>{banner.text}</Text>
              {!!banner.sub && <Text style={st.bannerS}>{banner.sub}</Text>}
            </View>
          </Animated.View>
        )}
        {rp && (
          <>
            <View pointerEvents="none" style={[st.letter, { top: 0 }]} />
            <View pointerEvents="none" style={[st.letter, { bottom: 0 }]} />
            <View pointerEvents="none" style={st.replay}><View style={st.recDot} /><Text style={st.replayT}>REPLAY</Text><Text style={st.skipT}>tap to skip</Text></View>
          </>
        )}
        {goal && !rp && (
          <View style={st.dim} pointerEvents="none">
            <Animated.View style={{ flexDirection: 'row', alignItems: 'center', transform: [{ scale: goalAnim.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }}>
              {scorer && (
                <View style={{ alignItems: 'center', marginRight: 18 }}>
                  <View style={[st.gPhoto, { borderColor: teams[goal.team].color }]}>
                    {scorer.photo ? <Image source={scorer.photo} style={{ width: '100%', height: '100%' }} /> : <Text style={{ color: '#fff', fontSize: 30, fontWeight: '900' }}>{scorer.name.slice(0, 2).toUpperCase()}</Text>}
                  </View>
                  <View style={[st.celeb, { backgroundColor: teams[goal.team].color }]}><Text style={st.celebT}>{scorer.celeb}</Text></View>
                </View>
              )}
              <View>
                <Text style={[st.goalT, { color: goal.team === 0 ? '#fff' : '#FFB3BF' }]}>GOAL!</Text>
                <Text style={st.sub}>{goal.own ? 'Own goal' : scorer ? scorer.full : teams[goal.team].name}</Text>
                <Text style={[st.sub, { fontSize: 20 }]}>{s.score[0]} - {s.score[1]}</Text>
              </View>
            </Animated.View>
          </View>
        )}
        {(s.phase === 'half' || s.phase === 'end') && (
          <View style={st.dim} pointerEvents="none">
            <Text style={st.big}>{s.phase === 'half' ? 'HALF TIME' : 'FULL TIME'}</Text>
            <Text style={st.sub}>{home.short} {s.score[0]} - {s.score[1]} {away.short}</Text>
            {s.phase === 'end' && s.score[0] === s.score[1] && <Text style={[st.sub, { color: '#FFD34D' }]}>Penalty shootout!</Text>}
          </View>
        )}

        {/* Udirdlaga: buten delgets touch */}
        <View style={StyleSheet.absoluteFill} onTouchStart={onStart} onTouchMove={onMove} onTouchEnd={onEndT} onTouchCancel={onEndT}>
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <View style={[st.joy, ctl.joyId !== null ? { left: ctl.joyX - JOY_R, top: ctl.joyY - JOY_R } : { left: 30, top: shH - 190 }]}>
              <View style={[st.knob, { transform: [{ translateX: ctl.knobX }, { translateY: ctl.knobY }] }]}>
                <Ionicons name="football" size={22} color="rgba(0,0,0,0.25)" />
              </View>
            </View>
            <RoundBtn b={bSprint} label={'SPRINT'} active={input.sprint} ring="#2BD47D" />
            <RoundBtn b={bPass} label={attacking ? 'PASS' : 'SWITCH'} ring="#7FD3FF" />
            <View style={[st.btn, { left: bShoot.x - bShoot.r, top: bShoot.y - bShoot.r, width: bShoot.r * 2, height: bShoot.r * 2, borderRadius: bShoot.r, borderColor: attacking ? '#F2994A' : '#FF4D6A' }]}>
              {hold > 0 && <View style={[st.btnFill, { height: hold * bShoot.r * 2, backgroundColor: holdColor }]} />}
              <Text style={st.btnBig}>{attacking ? 'SHOOT' : 'TACKLE'}</Text>
            </View>
          </View>
        </View>
        <TouchableOpacity onPress={() => setPaused(true)} style={st.pause}><Ionicons name="pause" size={20} color="#fff" /></TouchableOpacity>

        {paused && (
          <View style={st.pauseBg}>
            <Text style={st.big}>PAUSED</Text>
            <Text style={st.sub}>{home.short} {s.score[0]} - {s.score[1]} {away.short} · {matchMinute(s)}'</Text>
            <View style={{ flexDirection: 'row', gap: 12, marginTop: 10 }}>
              <TouchableOpacity style={[st.pBtn, { backgroundColor: '#2BD47D' }]} onPress={() => setPaused(false)}><Text style={st.pBtnT}>Resume</Text></TouchableOpacity>
              <TouchableOpacity style={[st.pBtn, { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#fff' }]} onPress={onQuit}><Text style={[st.pBtnT, { color: '#fff' }]}>Quit match</Text></TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

const replayFrame = (rp) => {
  const fr = rp.frames;
  let i = 0;
  while (i < fr.length - 1 && fr[i + 1].t <= rp.pos) i++;
  return { players: fr[i].players, ball: fr[i].ball };
};

function RoundBtn({ b, label, active, ring }) {
  return (
    <View style={[st.btn, { left: b.x - b.r, top: b.y - b.r, width: b.r * 2, height: b.r * 2, borderRadius: b.r, borderColor: ring }, active && { backgroundColor: 'rgba(43,212,125,0.35)' }]}>
      <Text style={st.btnT}>{label}</Text>
    </View>
  );
}

// Radar (zuun deed): talbai hevtee
function Radar({ s, teams }) {
  const RW = 100;
  const RH = 60;
  return (
    <View pointerEvents="none" style={st.radar}>
      <View style={{ position: 'absolute', top: 0, bottom: 0, left: RW / 2, width: 1, backgroundColor: 'rgba(255,255,255,0.4)' }} />
      {s.players.map((p) => (
        <View key={p.i} style={{ position: 'absolute', left: ((H - p.y) / H) * RW - 3, top: (p.x / W) * RH - 3, width: 6, height: 6, borderRadius: 3, backgroundColor: teams[p.team].color, borderWidth: p.i === s.ctrl ? 1.5 : 0, borderColor: '#FFD34D' }} />
      ))}
      <View style={{ position: 'absolute', left: ((H - s.ball.y) / H) * RW - 2, top: (s.ball.x / W) * RH - 2, width: 4, height: 4, borderRadius: 2, backgroundColor: '#fff' }} />
    </View>
  );
}

const st = StyleSheet.create({
  xerr: { position: 'absolute', bottom: 6, alignSelf: 'center', color: '#fff', fontSize: 11, fontWeight: '700', backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  gPhoto: { width: 96, height: 96, borderRadius: 48, borderWidth: 4, overflow: 'hidden', backgroundColor: '#0B1030', alignItems: 'center', justifyContent: 'center' },
  celeb: { marginTop: -12, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 3 },
  celebT: { color: '#05071A', fontWeight: '900', fontSize: 14, letterSpacing: 1 },
  goalT: { fontSize: 64, fontWeight: '900', fontStyle: 'italic', letterSpacing: 2, textShadowColor: 'rgba(0,0,0,0.75)', textShadowRadius: 10 },
  hud: { position: 'absolute', top: 10, alignSelf: 'center', flexDirection: 'row', alignItems: 'center' },
  board: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(15,20,28,0.88)', height: 36, overflow: 'hidden', borderTopLeftRadius: 4, borderBottomLeftRadius: 4 },
  kit: { width: 5, height: '100%' },
  abbr: { color: '#fff', fontWeight: '900', letterSpacing: 1, paddingHorizontal: 10, fontSize: 14 },
  scoreBox: { backgroundColor: '#2BD47D', paddingHorizontal: 12, height: '100%', justifyContent: 'center' },
  score: { color: '#0B1220', fontWeight: '900', fontSize: 18 },
  clock: { backgroundColor: 'rgba(15,20,28,0.88)', height: 36, justifyContent: 'center', paddingHorizontal: 12, borderLeftWidth: 1, borderColor: '#2BD47D', borderTopRightRadius: 4, borderBottomRightRadius: 4 },
  clockT: { color: '#2BD47D', fontWeight: '900', fontSize: 16 },
  commBox: { position: 'absolute', top: 52, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(15,20,28,0.6)', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3, maxWidth: '60%' },
  comm: { color: '#fff', fontSize: 12, fontWeight: '700' },
  radar: { position: 'absolute', top: 10, left: 12, width: 100, height: 60, backgroundColor: 'rgba(15,20,28,0.55)', borderRadius: 4, borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)' },
  name: { color: 'rgba(255,255,255,0.92)', fontSize: 12, fontWeight: '700', textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 3, marginTop: 2 },
  tri: { position: 'absolute', width: 0, height: 0, borderLeftWidth: 8, borderRightWidth: 8, borderTopWidth: 11, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: '#3FE0C5' },
  power: { width: 64, height: 7, backgroundColor: 'rgba(0,0,0,0.65)', borderRadius: 2, overflow: 'hidden' },
  powerFill: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  powerZone: { position: 'absolute', top: 0, bottom: 0, borderWidth: 1, borderColor: 'rgba(255,255,255,0.85)' },
  stam: { width: 46, height: 5, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 2, overflow: 'hidden' },
  pop: { position: 'absolute', width: 120, textAlign: 'center', fontWeight: '900', fontSize: 16, textShadowColor: 'rgba(0,0,0,0.85)', textShadowRadius: 4 },
  center: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  dim: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.45)' },
  big: { color: '#fff', fontSize: 40, fontWeight: '900', letterSpacing: 2, textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 8 },
  sub: { color: '#fff', fontWeight: '800', marginTop: 6, fontSize: 15, textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 4 },
  banner: { position: 'absolute', top: '30%', alignSelf: 'center', flexDirection: 'row', backgroundColor: 'rgba(15,20,28,0.92)', borderRadius: 6, overflow: 'hidden', paddingVertical: 10, paddingRight: 6 },
  bannerBar: { width: 6, marginVertical: -10 },
  bannerT: { color: '#fff', fontSize: 24, fontWeight: '900', letterSpacing: 2 },
  bannerS: { color: '#C9CCE8', fontWeight: '700', marginTop: 2 },
  letter: { position: 'absolute', left: 0, right: 0, height: 30, backgroundColor: '#000' },
  replay: { position: 'absolute', top: 40, left: 16, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4 },
  recDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#FF4D6A' },
  replayT: { color: '#fff', fontWeight: '900', letterSpacing: 2, fontSize: 13 },
  skipT: { color: 'rgba(255,255,255,0.6)', fontSize: 10, fontWeight: '700', marginLeft: 6 },
  joy: { position: 'absolute', width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(0,0,0,0.18)', alignItems: 'center', justifyContent: 'center' },
  knob: { width: 66, height: 66, borderRadius: 33, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'rgba(255,255,255,0.5)' },
  btn: { position: 'absolute', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(20,24,30,0.55)', borderWidth: 3, overflow: 'hidden' },
  btnFill: { position: 'absolute', left: 0, right: 0, bottom: 0, opacity: 0.55 },
  btnT: { color: '#fff', fontWeight: '900', fontSize: 11, letterSpacing: 0.5 },
  btnBig: { color: '#fff', fontWeight: '900', fontSize: 17, letterSpacing: 1 },
  pause: { position: 'absolute', top: 10, right: 14, width: 40, height: 40, borderRadius: 4, backgroundColor: 'rgba(15,20,28,0.75)', alignItems: 'center', justifyContent: 'center' },
  pauseBg: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(5,7,26,0.88)', alignItems: 'center', justifyContent: 'center' },
  pBtn: { width: 180, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  pBtnT: { color: '#05071A', fontWeight: '900', fontSize: 16 },
});
