// Football 3v3 - togloltyn delgets: nogoon talbai, togloguudiin nuur, FIFA shig onoonii samar, udirdlaga.
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Modal, AppState, Image, Vibration } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { createMatch, step, isKeeper, matchMinute, W, H } from '../soccerEngine';
import { initials } from '../footballPlayers';
import { sfxInit, play, crowd, sfxStop } from '../sfx';

export const RESTART_TEXT = { throw: 'THROW-IN', corner: 'CORNER', goalkick: 'GOAL KICK', freekick: 'FREE KICK', penalty: 'PENALTY!' };

// home/away: { name, short, color, dark, players: [3 toglogch] }
export default function FootballMatch({ home, away, level, onQuit, onEnd }) {
  const sRef = useRef(null);
  if (!sRef.current) sRef.current = createMatch(level, [home.players, away.players]);
  const s = sRef.current;
  const [, setFrame] = useState(0);
  const [paused, setPaused] = useState(false);
  const [box, setBox] = useState(null);
  const input = useRef({ jx: 0, jy: 0, pass: false, shootDown: false, shootUp: false, tackle: false, sw: false, sprint: false }).current;
  const pops = useRef([]);
  const camRef = useRef({ x: null, y: null });
  const runRef = useRef({}); // guih alhamyn fazy
  const goalAnim = useRef(new Animated.Value(0)).current;
  const bannerAnim = useRef(new Animated.Value(0)).current;
  const [goal, setGoal] = useState(null);
  const [banner, setBanner] = useState(null); // { text, sub, color }
  const ended = useRef(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;
  const teams = [home, away];
  // Bodit medremj: tailbarlagch, replay, kamer dorgolt, bumbugiin mur
  const [comm, setComm] = useState({ text: 'Welcome to the match!', t: 0 });
  const replayRef = useRef(null); // { frames, pos, end }
  const framesRef = useRef([]);
  const shakeRef = useRef({ until: 0, amp: 0 });
  const zoomRef = useRef(1);
  const trailRef = useRef([]);
  const lastOwnerRef = useRef({ team: -1, t: 0 });
  const prevPhase = useRef(s.phase);
  const say = (text) => setComm({ text, t: Date.now() });
  const buzz = (pat) => {
    try {
      Vibration.vibrate(pat);
    } catch (e) {}
  };

  useEffect(() => {
    sfxInit();
    crowd(true, 0.3);
    return () => sfxStop();
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => st !== 'active' && setPaused(true));
    return () => sub.remove();
  }, []);

  const showBanner = (text, sub, color) => {
    setBanner({ text, sub, color });
    bannerAnim.setValue(0);
    Animated.sequence([
      Animated.spring(bannerAnim, { toValue: 1, friction: 6, useNativeDriver: true }),
      Animated.delay(900),
      Animated.timing(bannerAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]).start();
  };

  const pop = (text, x, y, color) => pops.current.push({ text, x, y, color, t0: s.t });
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
      // 1.7 sec-iin daraa udaan replay
      const tg = s.t;
      setTimeout(() => {
        const frames = framesRef.current.filter((f) => f.t >= tg - 2.4 && f.t <= tg + 0.3);
        if (frames.length > 20) replayRef.current = { frames, pos: frames[0].t, end: frames[frames.length - 1].t };
      }, 1700);
      return;
    }
    if (e.type === 'shot' && p) {
      play(e.power > 0.7 ? 'kickHard' : 'kick', 0.9);
      if (e.power > 0.7) shakeRef.current = { until: s.t + 0.25, amp: 4 };
      if (p.team === 0) buzz(e.power > 0.7 ? 35 : 15);
      if (Math.random() < 0.7) say(nm + (e.power > 0.7 ? ' unleashes a rocket!' : ' shoots!'));
    } else if (e.type === 'pass') play('kick', 0.45);
    else if (e.type === 'save' || e.type === 'post' || e.type === 'bar') play('ooh', 0.9);
    if (e.type === 'save' && p) say('What a save by ' + nm + '!');
    else if (e.type === 'post') say('Off the post! So close!');
    else if (e.type === 'bar') say('Over the bar!');
    else if (e.type === 'tackle' && p) {
      if (p.team === 0 || (e.victim !== undefined && s.players[e.victim].team === 0)) buzz(25);
      say(p.team === 0 ? 'Great tackle from ' + nm + '!' : nm + ' steals it!');
    } else if (e.type === 'foul' && p) {
      play('whistle', 0.8);
      say('Foul by ' + nm + (e.card ? ' - yellow card!' : '.'));
    } else if (e.type === 'restart' && e.kind === 'corner') say('Corner kick for ' + teams[e.team].name + '.');
    else if (e.type === 'restart' && e.kind === 'penalty') say('PENALTY! The referee points to the spot!');
    else if (e.type === 'halftime' || e.type === 'whistle') {
      play('whistleEnd', 0.8);
      say(e.type === 'halftime' ? 'Half time. ' + s.score[0] + '-' + s.score[1] : 'Full time! ' + s.score[0] + '-' + s.score[1]);
    }
    if (e.type === 'save' && p) pop('SAVE!', p.x, p.y, '#7FD3FF');
    else if (e.type === 'tackle' && p) pop(p.team === 0 ? 'TACKLE!' : 'LOST IT', p.x, p.y, p.team === 0 ? '#2BD47D' : '#FF8A8A');
    else if (e.type === 'post') pop('POST!', s.ball.x, s.ball.y, '#FFD34D');
    else if (e.type === 'bar') pop('OVER!', s.ball.x, s.ball.y, '#FFD34D');
    else if (e.type === 'block' && p) pop('BLOCK', p.x, p.y, '#E6E8FF');
    else if (e.type === 'miss' && p) pop('MISSED', p.x, p.y, '#FF8A8A');
    else if (e.type === 'foul' && p) {
      pop('FOUL!', p.x, p.y, '#FFD34D');
      if (e.card) setTimeout(() => showBanner('YELLOW CARD', p.name, '#FFD34D'), 50);
    } else if (e.type === 'restart') {
      const t = teams[e.team];
      showBanner(RESTART_TEXT[e.kind], t.name, e.kind === 'penalty' ? '#FF4D6A' : t.color);
    } else if (e.type === 'halftime') showBanner('HALF TIME', home.short + ' ' + s.score[0] + ' - ' + s.score[1] + ' ' + away.short, '#fff');
  };

  useEffect(() => {
    let raf;
    let last = Date.now();
    const loop = () => {
      const now = Date.now();
      const dt = (now - last) / 1000;
      last = now;
      const rp = replayRef.current;
      if (rp && !pausedRef.current) {
        // udaan replay (0.45x)
        rp.pos += Math.min(dt, 0.05) * 0.5;
        if (rp.pos >= rp.end) replayRef.current = null;
        setFrame((f) => (f + 1) % 100000);
      } else if (!pausedRef.current && !ended.current) {
        step(s, dt, input);
        input.pass = input.shootUp = input.tackle = input.sw = false;
        s.events.forEach(onEvent);
        // replay-d zoriulj suuliin 4 sec-iig hadgalna
        const fr = framesRef.current;
        fr.push({ t: s.t, players: s.players.map((q) => ({ ...q })), ball: { ...s.ball } });
        if (fr.length > 260) fr.shift();
        if (prevPhase.current !== 'play' && s.phase === 'play' && (prevPhase.current === 'kickoff' || prevPhase.current === 'restart')) play('whistle', 0.5);
        prevPhase.current = s.phase;
        // ezemshil solihod tailbar
        const b = s.ball;
        if (b.owner !== null) {
          const o = s.players[b.owner];
          const lo = lastOwnerRef.current;
          if (o.team !== lo.team && s.t - lo.t > 2.5 && s.phase === 'play') {
            say(o.name + (o.team === 0 ? ' on the ball for ' + home.name : ' picks it up for ' + away.name));
            lastOwnerRef.current = { team: o.team, t: s.t };
          } else if (o.team !== lo.team) lastOwnerRef.current = { team: o.team, t: lo.t };
        }
        // olon niitiin duu: haalgand oirtoh tusam chanana
        const near = Math.min(b.y, H - b.y);
        if (Math.floor(s.t * 4) !== Math.floor((s.t - dt) * 4)) crowd(true, 0.22 + 0.33 * Math.max(0, 1 - near / 30));
        if (s.phase === 'end' && !ended.current) {
          ended.current = true;
          setTimeout(() => onEnd(s), 1800);
        }
        setFrame((f) => (f + 1) % 100000);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (s.phase !== 'goal' && goal) setGoal(null);
  });

  // ----- Multi-touch: neg View bugd -----
  const ctl = useRef({ x: 0, y: 0, w: 1, h: 1, joyId: null, joyX: 0, joyY: 0, shootId: null, sprintId: null, knobX: 0, knobY: 0 }).current;
  const ctlView = useRef(null);
  const JOY_R = 56;
  const bShoot = () => ({ x: ctl.w - 66, y: ctl.h - 82, r: 48 });
  const bPass = () => ({ x: ctl.w - 160, y: ctl.h - 52, r: 34 });
  const bSprint = () => ({ x: ctl.w - 150, y: ctl.h - 140, r: 30 });
  const hit = (b, x, y) => Math.hypot(x - b.x, y - b.y) < b.r + 12;
  const local = (t) => ({ x: t.pageX - ctl.x, y: t.pageY - ctl.y });
  const ours = () => s.ball.owner !== null && s.players[s.ball.owner].team === 0;

  const onStart = (e) => {
    if (replayRef.current) {
      replayRef.current = null; // replay-g algasah
      return;
    }
    Array.from(e.nativeEvent.changedTouches || []).forEach((t) => {
      const { x, y } = local(t);
      if (hit(bShoot(), x, y)) {
        if (ours()) {
          ctl.shootId = t.identifier;
          input.shootDown = true;
        } else input.tackle = true;
      } else if (hit(bPass(), x, y)) {
        if (ours()) input.pass = true;
        else input.sw = true;
      } else if (hit(bSprint(), x, y)) {
        ctl.sprintId = t.identifier;
        input.sprint = true;
      } else if (x < ctl.w * 0.55 && ctl.joyId === null) {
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
      const { x, y } = local(t);
      let dx = x - ctl.joyX;
      let dy = y - ctl.joyY;
      const L = Math.hypot(dx, dy);
      if (L > JOY_R) {
        dx = (dx / L) * JOY_R;
        dy = (dy / L) * JOY_R;
      }
      ctl.knobX = dx;
      ctl.knobY = dy;
      input.jx = dx / JOY_R;
      input.jy = dy / JOY_R;
    });
  };
  const onTouchEndH = (e) => {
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

  // Replay bol hadgalsan frame-iig haruulna
  const rp = replayRef.current;
  let V = s;
  if (rp) {
    const fr = rp.frames;
    let i = 0;
    while (i < fr.length - 1 && fr[i + 1].t <= rp.pos) i++;
    V = fr[i];
  }
  // FIFA shig kamer: bumbugiig dagana, gol orohod oirtono
  const zTarget = rp ? 1.2 : s.phase === 'goal' ? 1.3 : 1;
  zoomRef.current += (zTarget - zoomRef.current) * 0.05;
  const k = box ? (box.w / 30) * zoomRef.current : 0;
  const cam = camRef.current;
  if (box) {
    const halfW = box.w / k / 2;
    const halfH = box.h / k / 2;
    const vb = V.ball;
    const tx = Math.min(Math.max(vb.x, -2 + halfW), W + 2 - halfW);
    const ty = Math.min(Math.max(vb.y + (vb.owner !== null && V.players[vb.owner].team === 0 ? -4 : 0) - 4, -8 + halfH * 0.6), H + 6 - halfH * 0.9);
    if (cam.x === null) {
      cam.x = tx;
      cam.y = ty;
    }
    cam.x += (tx - cam.x) * 0.08;
    cam.y += (ty - cam.y) * 0.08;
  }
  const sh = shakeRef.current;
  const shake = s.t < sh.until ? sh.amp * ((sh.until - s.t) / 0.25) : 0;
  const ox = box ? box.w / 2 - (cam.x || 0) * k + Math.sin(s.t * 90) * shake : 0;
  const oy = box ? box.h / 2 - (cam.y || 0) * k + Math.cos(s.t * 77) * shake : 0;
  // bumbugiin mur (hurdan nisehed)
  const vb2 = V.ball;
  const bsp = Math.hypot(vb2.vx, vb2.vy);
  if (!rp && vb2.owner === null && bsp > 17) {
    trailRef.current.push({ x: vb2.x, y: vb2.y, z: vb2.z });
    if (trailRef.current.length > 6) trailRef.current.shift();
  } else if (trailRef.current.length) trailRef.current.shift();
  const X = (x) => ox + x * k;
  const Y = (y) => oy + y * k;
  // TV kamer: talbai 46 gradus naluu (perspective). Gazar deerh tsegiig delgets ruu buulgana.
  const TH = (46 * Math.PI) / 180;
  const PP = box ? box.h * 1.35 : 1000;
  const cxS = box ? box.w / 2 : 0;
  const cyS = box ? box.h / 2 : 0;
  const P = (x, y) => {
    const fx = X(x);
    const dy = Y(y) - cyS;
    const sc = PP / (PP - dy * Math.sin(TH));
    return { x: cxS + (fx - cxS) * sc, y: cyS + dy * Math.cos(TH) * sc, s: sc };
  };
  const me = s.players[s.ctrl];
  const hold = s.shootHold;
  const holdColor = hold > 0.85 ? '#FF4D6A' : hold > 0.45 ? '#2BD47D' : '#FFD34D';
  const attacking = ours();
  const kickoffText = s.phase === 'kickoff' ? (s.phaseT > 0.55 ? (s.half === 2 && s.clock === 0 ? '2ND HALF' : 'READY') : 'GO!') : null;
  const scorer = goal && goal.scorer !== null ? s.players[goal.scorer] : null;

  return (
    <Modal visible animationType="fade" onRequestClose={() => setPaused(true)} supportedOrientations={['portrait']}>
      <View style={{ flex: 1, backgroundColor: '#04140C' }}>
        <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
          {/* FIFA shig onoonii samar */}
          <View style={g.hudRow}>
            <View style={g.board}>
              <View style={[g.kit, { backgroundColor: home.color }]} />
              <Text style={g.abbr}>{home.short}</Text>
              <View style={g.scoreBox}><Text style={g.score}>{s.score[0]} - {s.score[1]}</Text></View>
              <Text style={g.abbr}>{away.short}</Text>
              <View style={[g.kit, { backgroundColor: away.color }]} />
              <View style={g.minBox}><Text style={g.min}>{matchMinute(s)}'</Text></View>
            </View>
            <TouchableOpacity onPress={() => setPaused(true)} style={g.pause}><Ionicons name="pause" size={18} color="#fff" /></TouchableOpacity>
          </View>
          <View style={g.commRow}>
            <Text style={g.halfT}>{s.half === 1 ? '1ST HALF' : '2ND HALF'}</Text>
            <Ionicons name="mic" size={12} color="#7FD3FF" style={{ marginLeft: 10 }} />
            <Text style={[g.comm, { opacity: Date.now() - comm.t < 4500 ? 1 : 0.45 }]} numberOfLines={1}>{comm.text}</Text>
          </View>

          {/* Talbai */}
          <View style={{ flex: 1, overflow: 'hidden', backgroundColor: '#1E6B2E' }} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
            {box && k > 0 && (
              <>
                <View pointerEvents="none" style={[StyleSheet.absoluteFill, { transform: [{ perspective: PP }, { rotateX: '46deg' }] }]}>
                  <Pitch k={k} ox={ox} oy={oy} />
                  {trailRef.current.map((q, i) => (
                    <View key={'tr' + i} style={{ position: 'absolute', left: X(q.x) - k * 0.8, top: Y(q.y) - k * 0.8, width: k * 1.6, height: k * 1.6, borderRadius: k, backgroundColor: '#fff', opacity: (i + 1) * 0.07 }} />
                  ))}
                </View>
                {[...V.players].sort((a, b) => a.y - b.y).map((p) => {
                  const sp = Math.hypot(p.vx, p.vy);
                  runRef.current[p.i] = (runRef.current[p.i] || 0) + sp * 0.045;
                  const celebrating = s.phase === 'goal' && goal && goal.scorer === p.i;
                  const q = P(p.x, p.y);
                  return <Runner key={p.i} p={p} k={k * q.s} sx={q.x} sy={q.y} team={teams[p.team]} ctrl={p.i === s.ctrl && s.phase !== 'end'} keeper={p.k === 2} phase={runRef.current[p.i]} speed={sp} t={V.t} celebrating={celebrating && !rp} sad={s.phase === 'goal' && goal && goal.team !== p.team} />;
                })}
                <Radar s={V === s ? s : { ...s, players: V.players, ball: V.ball }} teams={teams} />
                <Ball b={V.ball} k={k} P={P} />
                {me && hold > 0 && (
                  <View style={[g.power, { left: P(me.x, me.y).x - 30, top: P(me.x, me.y).y + 8 }]}>
                    <View style={[g.powerFill, { width: hold * 60, backgroundColor: holdColor }]} />
                    <View style={[g.powerZone, { left: 0.45 * 60, width: 0.4 * 60 }]} />
                  </View>
                )}
                {me && (me.sprint || me.stamina < 0.98) && hold === 0 && (
                  <View style={[g.stam, { left: P(me.x, me.y).x - 18, top: P(me.x, me.y).y + 8 }]}>
                    <View style={{ width: me.stamina * 36, height: '100%', backgroundColor: me.stamina > 0.3 ? '#7FD3FF' : '#FF8A8A' }} />
                  </View>
                )}
                {pops.current
                  .filter((q) => s.t - q.t0 < 0.9)
                  .map((q, i) => (
                    <Text key={q.t0 + q.text + i} style={[g.pop, { color: q.color, left: P(q.x, q.y).x - 50, top: P(q.x, q.y).y - k * 7 * P(q.x, q.y).s - (s.t - q.t0) * 30, opacity: 1 - (s.t - q.t0) / 0.9 }]}>{q.text}</Text>
                  ))}
                {kickoffText && (
                  <View style={g.center} pointerEvents="none">
                    <Text style={[g.big, kickoffText === 'GO!' && { color: home.color }]}>{kickoffText}</Text>
                    {kickoffText !== 'GO!' && <Text style={g.sub}>{teams[s.kickoffTeam].name} kick off</Text>}
                  </View>
                )}
                {banner && (
                  <Animated.View pointerEvents="none" style={[g.banner, { opacity: bannerAnim, transform: [{ scale: bannerAnim.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }] }]}>
                    <View style={[g.bannerBar, { backgroundColor: banner.color }]} />
                    <View style={{ paddingHorizontal: 16 }}>
                      <Text style={g.bannerT}>{banner.text}</Text>
                      {!!banner.sub && <Text style={g.bannerS}>{banner.sub}</Text>}
                    </View>
                  </Animated.View>
                )}
                {rp && (
                  <>
                    <View pointerEvents="none" style={[g.letter, { top: 0 }]} />
                    <View pointerEvents="none" style={[g.letter, { bottom: 0 }]} />
                    <View pointerEvents="none" style={g.replay}><View style={g.recDot} /><Text style={g.replayT}>REPLAY</Text><Text style={g.skipT}>tap to skip</Text></View>
                  </>
                )}
                {goal && !rp && <GoalScreen anim={goalAnim} team={teams[goal.team]} mine={goal.team === 0} scorer={scorer} own={goal.own} score={s.score} />}
                {s.phase === 'half' && (
                  <View style={g.dim} pointerEvents="none">
                    <Text style={g.big}>HALF TIME</Text>
                    <Text style={g.sub}>{home.short} {s.score[0]} - {s.score[1]} {away.short}</Text>
                  </View>
                )}
                {s.phase === 'end' && (
                  <View style={g.dim} pointerEvents="none">
                    <Text style={g.big}>FULL TIME</Text>
                    <Text style={g.sub}>{home.short} {s.score[0]} - {s.score[1]} {away.short}</Text>
                    {s.score[0] === s.score[1] && <Text style={[g.sub, { color: '#FFD34D' }]}>Penalty shootout!</Text>}
                  </View>
                )}
              </>
            )}
          </View>

          {/* Udirdlaga */}
          <View
            ref={ctlView}
            style={g.ctl}
            onLayout={() => ctlView.current && ctlView.current.measureInWindow((x, y, w, h) => Object.assign(ctl, { x, y, w, h }))}
            onTouchStart={onStart}
            onTouchMove={onMove}
            onTouchEnd={onTouchEndH}
            onTouchCancel={onTouchEndH}
          >
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              <Text style={g.ctlName} numberOfLines={1}>{me ? me.name + (me.k === 2 ? ' · GK' : '') : ''}</Text>
              <View style={[g.joy, ctl.joyId !== null ? { left: ctl.joyX - JOY_R, top: ctl.joyY - JOY_R } : { left: 24, top: ctl.h / 2 - JOY_R + 6 }]}>
                <View style={[g.knob, { transform: [{ translateX: ctl.knobX }, { translateY: ctl.knobY }] }]} />
              </View>
              <Btn b={bSprint()} icon="flash" label="SPRINT" active={input.sprint} />
              <Btn b={bPass()} icon={attacking ? 'arrow-redo' : 'swap-horizontal'} label={attacking ? 'PASS' : 'SWITCH'} />
              <View style={[g.btn, { left: bShoot().x - 48, top: bShoot().y - 48, width: 96, height: 96, borderRadius: 48, backgroundColor: attacking ? home.color : '#FF4D6A', borderColor: 'rgba(255,255,255,0.55)' }]}>
                {hold > 0 && <View style={[g.btnFill, { height: hold * 96, backgroundColor: holdColor }]} />}
                <Ionicons name={attacking ? 'football' : 'hand-left'} size={28} color="#05071A" />
                <Text style={[g.btnT, { color: '#05071A' }]}>{attacking ? 'SHOOT' : 'TACKLE'}</Text>
              </View>
            </View>
          </View>
        </SafeAreaView>

        {paused && (
          <View style={g.pauseBg}>
            <Text style={g.big}>PAUSED</Text>
            <Text style={g.sub}>{home.short} {s.score[0]} - {s.score[1]} {away.short} · {matchMinute(s)}'</Text>
            <TouchableOpacity style={[g.pBtn, { backgroundColor: home.color }]} onPress={() => setPaused(false)}><Text style={g.pBtnT}>Resume</Text></TouchableOpacity>
            <TouchableOpacity style={[g.pBtn, { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#5A6190' }]} onPress={onQuit}><Text style={[g.pBtnT, { color: '#fff' }]}>Quit match</Text></TouchableOpacity>
          </View>
        )}
      </View>
    </Modal>
  );
}

export function Btn({ b, icon, label, active }) {
  return (
    <View style={[g.btn, { left: b.x - b.r, top: b.y - b.r, width: b.r * 2, height: b.r * 2, borderRadius: b.r }, active && { backgroundColor: 'rgba(127,211,255,0.35)', borderColor: '#7FD3FF' }]}>
      <Ionicons name={icon} size={b.r * 0.6} color="#fff" />
      <Text style={g.btnT}>{label}</Text>
    </View>
  );
}

// Bodit talbai (zurag: uvs, shugam, tor) + hajuugiin LED samar
const PITCH_IMG = require('../assets/football/pitch.jpg');
const BALL_IMG = require('../assets/football/ball.png');
const Pitch = React.memo(function Pitch({ k, ox, oy }) {
  // zurag: talbai + LED samar + tribun (talbaias 18/19 negj gadna)
  return <Image source={PITCH_IMG} style={{ position: 'absolute', left: ox - 18 * k, top: oy - 19 * k, width: (W + 36) * k, height: (H + 38) * k }} resizeMode="stretch" fadeDuration={0} />;
});

// Hodolgoontei togloch (2.5D): tolgoi = nuuriin zurag, tsamts + dugaar, guihed hol gar ni hodolno.
const rot = (deg, L) => [{ translateY: -L / 2 }, { rotate: deg + 'deg' }, { translateY: L / 2 }];
function Runner({ p, k, sx, sy, team, ctrl, keeper, phase, speed, t, celebrating, sad }) {
  const u = k * 1.05;
  const head = 2.2 * u;
  const torsoW = 1.7 * u;
  const torsoH = 1.8 * u;
  const legL = 1.5 * u;
  const armL = 1.35 * u;
  const Wc = 4.4 * u;
  const Hc = 6.6 * u;
  const feetY = Hc;
  const hipY = feetY - legL;
  const shY = hipY - torsoH;
  const cx = Wc / 2;
  const face = Math.cos(p.dir) >= 0 ? 1 : -1; // baruun/zuun tiish harna
  const amp = Math.min(1, speed / 11) * 38;
  let legA = Math.sin(phase) * amp;
  let legB = -legA;
  let armA = -legA * 0.9;
  let armB = legA * 0.9;
  let bodyRot = 0;
  let lift = 0;
  let dx = 0;
  const kicking = t - p.kickT < 0.28;
  if (kicking) {
    const q = (t - p.kickT) / 0.28;
    legA = -face * (q < 0.4 ? -35 + q * 100 : 75 - (q - 0.4) * 80);
    armA = face * 40;
    armB = -face * 30;
  }
  if (p.dash > 0) {
    bodyRot = Math.sign(p.vx || face) * 70; // gulsj buliah
    legA = -40 * face;
  }
  if (p.dive > 0) {
    const q = Math.sin((p.dive / 0.45) * Math.PI);
    bodyRot = p.diveDir * 80 * q;
    dx = p.diveDir * 1.4 * u * q;
    lift = 1.2 * u * q;
    armA = armB = p.diveDir * 150;
  }
  if (p.stun > 0) bodyRot = 85 * face;
  if (celebrating) {
    lift = Math.abs(Math.sin(t * 9)) * 1.3 * u;
    armA = 155;
    armB = -155;
    legA = 15;
    legB = -15;
  } else if (sad) {
    armA = 10;
    armB = -10;
  }
  const jersey = keeper ? (p.team === 0 ? '#E8FF3D' : '#5CE1E6') : team.color;
  const numC = keeper ? '#1B1F2A' : '#fff';
  const skin = '#C98E6A';
  const leg = (a, offX, key) => (
    <View key={key} style={{ position: 'absolute', left: cx + offX - 0.3 * u, top: hipY, width: 0.6 * u, height: legL, transform: rot(a, legL) }}>
      <View style={{ flex: 0.45, backgroundColor: team.dark, borderTopLeftRadius: 2, borderTopRightRadius: 2 }} />
      <View style={{ flex: 0.55, backgroundColor: '#F4F4F4' }} />
      <View style={{ position: 'absolute', bottom: -0.15 * u, left: face > 0 ? -0.05 * u : -0.35 * u, width: 0.95 * u, height: 0.38 * u, borderRadius: 0.2 * u, backgroundColor: '#15171F' }} />
    </View>
  );
  const arm = (a, offX, key) => (
    <View key={key} style={{ position: 'absolute', left: cx + offX - 0.25 * u, top: shY + 0.1 * u, width: 0.5 * u, height: armL, borderRadius: 0.25 * u, backgroundColor: jersey, transform: rot(a, armL), alignItems: 'center', justifyContent: 'flex-end' }}>
      <View style={{ width: 0.5 * u, height: 0.5 * u, borderRadius: 0.25 * u, backgroundColor: skin }} />
    </View>
  );
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: sx - Wc / 2, top: sy - Hc, width: Wc, height: Hc }}>
      {/* suuder */}
      <View style={{ position: 'absolute', left: cx - 1.5 * u + dx, top: feetY - 0.45 * u, width: 3 * u, height: 0.9 * u, borderRadius: 1.5 * u, backgroundColor: 'rgba(0,0,0,0.3)' }} />
      {ctrl && <View style={{ position: 'absolute', left: cx - 1.9 * u, top: feetY - 0.75 * u, width: 3.8 * u, height: 1.5 * u, borderRadius: 1.9 * u, borderWidth: 2, borderColor: '#FFD34D' }} />}
      <View style={{ position: 'absolute', left: 0, top: 0, width: Wc, height: Hc, opacity: p.stun > 0 ? 0.7 : 1, transform: [{ translateX: dx }, { translateY: -lift }, { translateY: hipY - Hc / 2 }, { rotate: bodyRot + 'deg' }, { translateY: Hc / 2 - hipY }] }}>
        {arm(armB, -torsoW * 0.5 * face, 'ab')}
        {leg(legB, -0.35 * u, 'lb')}
        {leg(legA, 0.35 * u, 'la')}
        {/* bie */}
        <View style={{ position: 'absolute', left: cx - torsoW / 2, top: shY, width: torsoW, height: torsoH, borderRadius: 0.5 * u, backgroundColor: jersey, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(0,0,0,0.25)' }}>
          <Text style={{ color: numC, fontWeight: '900', fontSize: 0.95 * u }}>{p.num}</Text>
        </View>
        {arm(armA, torsoW * 0.5 * face, 'aa')}
        {/* tolgoi */}
        <View style={{ position: 'absolute', left: cx - head / 2, top: shY - head * 0.88, width: head, height: head, borderRadius: head / 2, borderWidth: 2, borderColor: keeper ? jersey : team.color, overflow: 'hidden', backgroundColor: team.dark, alignItems: 'center', justifyContent: 'center' }}>
          {p.photo ? <Image source={p.photo} style={{ width: '100%', height: '100%' }} /> : <Text style={{ color: '#fff', fontWeight: '900', fontSize: head * 0.38 }}>{initials(p)}</Text>}
        </View>
        {p.yellow && <View style={{ position: 'absolute', left: cx + torsoW / 2 - 2, top: shY - 2, width: 6, height: 9, borderRadius: 1, backgroundColor: '#FFD34D' }} />}
      </View>
      {ctrl && (
        <View style={{ position: 'absolute', left: cx - 6, top: shY - head * 0.88 - 12 - lift, width: 0, height: 0, borderLeftWidth: 6, borderRightWidth: 6, borderTopWidth: 8, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: '#FFD34D' }} />
      )}
    </View>
  );
}

// Radar (FIFA shig): buh togloch, bumbug
function Radar({ s, teams }) {
  const RW = 54;
  const RH = 90;
  const sx = RW / W;
  const sy = RH / H;
  return (
    <View pointerEvents="none" style={g.radar}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: RH / 2, height: 1, backgroundColor: 'rgba(255,255,255,0.35)' }} />
      <View style={{ position: 'absolute', left: RW / 2 - 7, top: 0, width: 14, height: 2, backgroundColor: '#fff' }} />
      <View style={{ position: 'absolute', left: RW / 2 - 7, top: RH - 2, width: 14, height: 2, backgroundColor: '#fff' }} />
      {s.players.map((p) => (
        <View key={p.i} style={{ position: 'absolute', left: p.x * sx - 3, top: p.y * sy - 3, width: 6, height: 6, borderRadius: 3, backgroundColor: teams[p.team].color, borderWidth: p.i === s.ctrl ? 1.5 : 0, borderColor: '#FFD34D' }} />
      ))}
      <View style={{ position: 'absolute', left: s.ball.x * sx - 2, top: s.ball.y * sy - 2, width: 4, height: 4, borderRadius: 2, backgroundColor: '#fff' }} />
    </View>
  );
}

function Ball({ b, k, P }) {
  const q = P(b.x, b.y);
  const kk = k * q.s;
  const r = 1.05 * kk * (1 + b.z * 0.05);
  const lift = b.z * kk * 0.85;
  return (
    <>
      <View pointerEvents="none" style={{ position: 'absolute', left: q.x - r * 0.9, top: q.y - r * 0.35, width: r * 1.8, height: r * 0.7, borderRadius: r, backgroundColor: 'rgba(0,0,0,' + Math.max(0.12, 0.35 - b.z * 0.05) + ')' }} />
      <Image source={BALL_IMG} fadeDuration={0} style={{ position: 'absolute', left: q.x - r, top: q.y - r * 1.6 - lift, width: r * 2, height: r * 2, transform: [{ rotate: ((b.spin * 60) % 360) + 'deg' }] }} />
    </>
  );
}

// GOAL! + gol oruulsan toglogchiin zurag, uuriin celebration
export function GoalScreen({ anim, team, mine, scorer, own, score }) {
  const bits = useRef(Array.from({ length: 28 }, (_, i) => ({ x: (Math.random() - 0.5) * 340, y: -60 - Math.random() * 180, r: Math.random() * 360, c: i % 3 === 0 ? '#fff' : i % 3 === 1 ? team.color : '#FFD34D' }))).current;
  const sc = anim.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] });
  return (
    <View style={g.dim} pointerEvents="none">
      {mine && bits.map((b, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            width: 8,
            height: 14,
            borderRadius: 2,
            backgroundColor: b.c,
            opacity: anim.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0.9] }),
            transform: [{ translateX: anim.interpolate({ inputRange: [0, 1], outputRange: [0, b.x] }) }, { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [0, b.y + 260] }) }, { rotate: b.r + 'deg' }],
          }}
        />
      ))}
      {scorer && (
        <Animated.View style={{ alignItems: 'center', transform: [{ scale: sc }] }}>
          <View style={[g.gPhoto, { borderColor: team.color }]}>
            {scorer.photo ? <Image source={scorer.photo} style={{ width: '100%', height: '100%' }} /> : <Text style={{ color: '#fff', fontSize: 46, fontWeight: '900' }}>{initials(scorer)}</Text>}
          </View>
          <View style={[g.celeb, { backgroundColor: team.color }]}><Text style={g.celebT}>{scorer.celeb}</Text></View>
        </Animated.View>
      )}
      <Animated.Text style={[g.goal, { color: mine ? '#fff' : '#FFB3BF', transform: [{ scale: sc }, { rotate: anim.interpolate({ inputRange: [0, 1], outputRange: ['-12deg', '-4deg'] }) }] }]}>GOAL!</Animated.Text>
      <Text style={g.sub}>{own ? 'Own goal · ' + team.name : scorer ? scorer.full : team.name}</Text>
      <Text style={[g.sub, { fontSize: 22, color: '#fff' }]}>{score[0]} - {score[1]}</Text>
    </View>
  );
}

const g = StyleSheet.create({
  hudRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: 6, gap: 8 },
  board: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: '#0B1030', borderRadius: 8, overflow: 'hidden', height: 38, borderWidth: 1, borderColor: '#232A5C' },
  kit: { width: 6, height: '100%' },
  abbr: { color: '#fff', fontWeight: '900', letterSpacing: 1, paddingHorizontal: 10, fontSize: 14 },
  scoreBox: { backgroundColor: '#fff', paddingHorizontal: 10, height: '100%', justifyContent: 'center' },
  score: { color: '#0B1030', fontWeight: '900', fontSize: 18, fontVariant: ['tabular-nums'] },
  minBox: { marginLeft: 'auto', backgroundColor: '#2BD47D', height: '100%', justifyContent: 'center', paddingHorizontal: 10 },
  min: { color: '#05071A', fontWeight: '900', fontSize: 15, fontVariant: ['tabular-nums'] },
  halfT: { color: 'rgba(255,255,255,0.55)', fontSize: 10, fontWeight: '800', letterSpacing: 2, marginLeft: 14 },
  pause: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  power: { position: 'absolute', width: 60, height: 8, borderRadius: 4, backgroundColor: 'rgba(0,0,0,0.6)', overflow: 'hidden' },
  powerFill: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  powerZone: { position: 'absolute', top: 0, bottom: 0, borderWidth: 1, borderColor: 'rgba(255,255,255,0.85)' },
  stam: { position: 'absolute', width: 36, height: 4, borderRadius: 2, backgroundColor: 'rgba(0,0,0,0.5)', overflow: 'hidden' },
  pop: { position: 'absolute', width: 100, textAlign: 'center', fontWeight: '900', fontSize: 15, textShadowColor: 'rgba(0,0,0,0.85)', textShadowRadius: 4 },
  center: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  dim: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(4,20,12,0.55)' },
  big: { color: '#fff', fontSize: 42, fontWeight: '900', letterSpacing: 2, textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 8 },
  sub: { color: '#E6E8FF', fontWeight: '800', marginTop: 6, fontSize: 15, textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 4 },
  banner: { position: 'absolute', top: '38%', alignSelf: 'center', flexDirection: 'row', backgroundColor: 'rgba(11,16,48,0.92)', borderRadius: 10, overflow: 'hidden', paddingVertical: 10, paddingRight: 6 },
  bannerBar: { width: 6, marginVertical: -10 },
  bannerT: { color: '#fff', fontSize: 24, fontWeight: '900', letterSpacing: 2 },
  bannerS: { color: '#C9CCE8', fontWeight: '700', marginTop: 2 },
  goal: { fontSize: 72, fontWeight: '900', fontStyle: 'italic', letterSpacing: 2, textShadowColor: 'rgba(0,0,0,0.75)', textShadowRadius: 10, marginTop: 6 },
  gPhoto: { width: 130, height: 130, borderRadius: 65, borderWidth: 5, overflow: 'hidden', backgroundColor: '#0B1030', alignItems: 'center', justifyContent: 'center' },
  celeb: { marginTop: -14, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 4 },
  celebT: { color: '#05071A', fontWeight: '900', fontSize: 16, letterSpacing: 1 },
  commRow: { flexDirection: 'row', alignItems: 'center', marginTop: 5, marginBottom: 4, paddingRight: 12 },
  comm: { color: '#E6E8FF', fontSize: 12, fontWeight: '700', marginLeft: 5, flex: 1 },
  letter: { position: 'absolute', left: 0, right: 0, height: 34, backgroundColor: '#000' },
  replay: { position: 'absolute', top: 44, left: 12, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4 },
  recDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#FF4D6A' },
  replayT: { color: '#fff', fontWeight: '900', letterSpacing: 2, fontSize: 13 },
  skipT: { color: 'rgba(255,255,255,0.6)', fontSize: 10, fontWeight: '700', marginLeft: 6 },
  radar: { position: 'absolute', right: 8, top: 8, width: 54, height: 90, borderRadius: 4, backgroundColor: 'rgba(11,16,48,0.6)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)', overflow: 'hidden' },
  num: { position: 'absolute', minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 3, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#fff' },
  numT: { color: '#fff', fontSize: 9, fontWeight: '900' },
  led: { position: 'absolute', textAlign: 'center', color: '#7FD3FF', fontWeight: '900', letterSpacing: 2 },
  ctl: { height: 200 },
  ctlName: { position: 'absolute', top: 2, alignSelf: 'center', color: '#FFD34D', fontWeight: '900', letterSpacing: 1, fontSize: 13 },
  joy: { position: 'absolute', width: 112, height: 112, borderRadius: 56, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 2, borderColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  knob: { width: 50, height: 50, borderRadius: 25, backgroundColor: 'rgba(255,255,255,0.75)' },
  btn: { position: 'absolute', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 2, borderColor: 'rgba(255,255,255,0.25)', overflow: 'hidden' },
  btnFill: { position: 'absolute', left: 0, right: 0, bottom: 0, opacity: 0.55 },
  btnT: { color: '#fff', fontWeight: '900', fontSize: 10, letterSpacing: 1, marginTop: 2 },
  pauseBg: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(5,7,26,0.9)', alignItems: 'center', justifyContent: 'center', padding: 30 },
  pBtn: { width: '80%', height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  pBtnT: { color: '#05071A', fontWeight: '900', fontSize: 16 },
});
