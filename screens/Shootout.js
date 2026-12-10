// Torguuliin tsuvral (tentsvel): 3 tsohilt, tentsvel neg negeer.
// Chi tsohihod: haalganii bulan songoh -> huchnii meter -> SHOOT. Opponent tsohihod: haalgach bolj zuun/dund/baruun ruu usarna.
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Easing, Image, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { initials } from '../footballPlayers';

const BALL_IMG = require('../assets/football/ball.png');
const COLS = [-1, 0, 1];

export default function Shootout({ home, away, level, onDone }) {
  const { width: sw } = useWindowDimensions();
  const GW = Math.min(sw - 32, 420);
  const GH = GW * 0.42;
  const [kicks, setKicks] = useState([[], []]);
  const [turn, setTurn] = useState(0); // 0 = chi tsohino, 1 = opponent
  const [phase, setPhase] = useState('aim'); // aim | power | fly | dive | shown
  const [zone, setZone] = useState(null); // { c: -1|0|1, r: 0 (dood)|1 (deed) }
  const [msg, setMsg] = useState(null);
  const [timer, setTimer] = useState(0);
  const meter = useRef(new Animated.Value(0)).current;
  const meterVal = useRef(0);
  const ballX = useRef(new Animated.Value(0)).current;
  const ballY = useRef(new Animated.Value(0)).current;
  const ballS = useRef(new Animated.Value(1)).current;
  const gkX = useRef(new Animated.Value(0)).current;
  const gkR = useRef(new Animated.Value(0)).current;
  const loopRef = useRef(null);
  const diveRef = useRef(null);
  const keen = level === 'hard' ? 0.45 : level === 'easy' ? 0.25 : 0.35; // AI haalgach zuv tal taah

  useEffect(() => {
    const id = meter.addListener(({ value }) => (meterVal.current = value));
    return () => meter.removeListener(id);
  }, [meter]);

  const n0 = kicks[0].length;
  const n1 = kicks[1].length;
  const g0 = kicks[0].filter(Boolean).length;
  const g1 = kicks[1].filter(Boolean).length;
  const taker = turn === 0 ? home.players[n0 % 3] : away.players[n1 % 3];
  const keeper = turn === 0 ? away.players[2] : home.players[2];
  const shootTeam = turn === 0 ? home : away;
  const keepTeam = turn === 0 ? away : home;

  // Ehnii 3-iin daraa shiidegdsen esehiig shalgana
  const decided = (k) => {
    const a = k[0].length;
    const b = k[1].length;
    const ga = k[0].filter(Boolean).length;
    const gb = k[1].filter(Boolean).length;
    if (a <= 3 && b <= 3) {
      if (ga > gb + (3 - b)) return 0;
      if (gb > ga + (3 - a)) return 1;
      if (a === 3 && b === 3 && ga !== gb) return ga > gb ? 0 : 1;
      return null;
    }
    if (a === b && ga !== gb) return ga > gb ? 0 : 1;
    return null;
  };

  // Opponent tsohih uyd: 1.6 sec-iin dotor usrah tal songono
  useEffect(() => {
    if (turn === 1 && phase === 'aim') {
      diveRef.current = null;
      setTimer(16);
      setPhase('dive');
    }
  }, [turn, phase]);
  useEffect(() => {
    if (phase !== 'dive') return;
    const iv = setInterval(() => setTimer((t) => t - 1), 100);
    const to = setTimeout(() => {
      clearInterval(iv);
      cpuShoot();
    }, 1600);
    return () => {
      clearInterval(iv);
      clearTimeout(to);
    };
  }, [phase]);

  const startPower = (c, r) => {
    if (phase !== 'aim' || turn !== 0) return;
    setZone({ c, r });
    setPhase('power');
    meter.setValue(0);
    loopRef.current = Animated.loop(
      Animated.sequence([
        Animated.timing(meter, { toValue: 1, duration: 750, easing: Easing.linear, useNativeDriver: false }),
        Animated.timing(meter, { toValue: 0, duration: 750, easing: Easing.linear, useNativeDriver: false }),
      ])
    );
    loopRef.current.start();
  };

  const fly = (c, r, gkCol, result, wide) => {
    setPhase('fly');
    ballX.setValue(0);
    ballY.setValue(0);
    ballS.setValue(1);
    gkX.setValue(0);
    gkR.setValue(0);
    const tx = (wide ? c * 1.25 : c * 0.36) * GW;
    const ty = -(GH * (r === 1 ? (result === 'over' ? 1.2 : 0.72) : 0.3)) - 70;
    Animated.parallel([
      Animated.timing(ballX, { toValue: tx, duration: 560, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(ballY, { toValue: ty, duration: 560, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(ballS, { toValue: 0.55, duration: 560, useNativeDriver: true }),
      Animated.timing(gkX, { toValue: gkCol * GW * 0.3, duration: 380, delay: 90, useNativeDriver: true }),
      Animated.timing(gkR, { toValue: gkCol, duration: 380, delay: 90, useNativeDriver: true }),
    ]).start(() => {
      const ok = result === 'goal';
      setMsg(ok ? 'GOAL!' : result === 'save' ? 'SAVED!' : result === 'over' ? 'OVER THE BAR' : 'WIDE!');
      setPhase('shown');
      setTimeout(() => {
        const nk = [kicks[0].slice(), kicks[1].slice()];
        nk[turn].push(ok);
        setKicks(nk);
        setMsg(null);
        setZone(null);
        const w = decided(nk);
        if (w !== null) return setTimeout(() => onDone({ home: nk[0].filter(Boolean).length, away: nk[1].filter(Boolean).length, winner: w }), 600);
        setTurn(turn === 0 ? 1 : 0);
        setPhase('aim');
      }, 1100);
    });
  };

  const userShoot = () => {
    if (phase !== 'power') return;
    loopRef.current && loopRef.current.stop();
    const pw = meterVal.current;
    const { c, r } = zone;
    // AI haalgach: zarim ued zuv tal taana
    const gkCol = Math.random() < keen ? c : COLS[Math.floor(Math.random() * 3)];
    let result = 'goal';
    if (pw > 0.9 && r === 1) result = 'over';
    else if (pw > 0.95) result = Math.random() < 0.5 ? 'over' : 'goal';
    else if (gkCol === c) {
      const saveP = (r === 1 && c !== 0 ? 0.35 : 0.75) + (pw < 0.35 ? 0.2 : 0) - (pw > 0.6 && pw < 0.9 ? 0.15 : 0);
      if (Math.random() < saveP) result = 'save';
    }
    fly(c, r, gkCol, result);
  };

  const cpuShoot = () => {
    const c = COLS[Math.floor(Math.random() * 3)];
    const r = Math.random() < 0.4 ? 1 : 0;
    const gkCol = diveRef.current === null ? 0 : diveRef.current;
    let result = 'goal';
    const wide = Math.random() < 0.08;
    if (wide) result = 'wide';
    else if (gkCol === c && Math.random() < (r === 1 && c !== 0 ? 0.55 : 0.8)) result = 'save';
    fly(c, r, gkCol, result, wide);
  };

  const dive = (c) => {
    if (phase !== 'dive') return;
    diveRef.current = c;
  };

  const Face = ({ p, size, color }) => (
    <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 3, borderColor: color, overflow: 'hidden', backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
      {p.photo ? <Image source={p.photo} style={{ width: '100%', height: '100%' }} /> : <Text style={{ color: '#fff', fontWeight: '900', fontSize: size * 0.38 }}>{initials(p)}</Text>}
    </View>
  );

  const Row = ({ team, list, idx }) => {
    const n = Math.max(3, list.length + (turn === idx ? 1 : 0));
    return (
      <View style={st.row}>
        <View style={[st.kit, { backgroundColor: team.color }]} />
        <Text style={st.rowT}>{team.short}</Text>
        {Array.from({ length: n }, (_, i) => (
          <View key={i} style={[st.dot, i < list.length && { backgroundColor: list[i] ? '#2BD47D' : '#FF4D6A', borderColor: 'transparent' }]}>
            {i < list.length && <Ionicons name={list[i] ? 'checkmark' : 'close'} size={12} color="#05071A" />}
          </View>
        ))}
        <Text style={st.rowS}>{idx === 0 ? g0 : g1}</Text>
      </View>
    );
  };

  const zoneLabel = (c, r) => (r === 1 ? 'TOP ' : 'LOW ') + (c === -1 ? 'LEFT' : c === 1 ? 'RIGHT' : 'MIDDLE');

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#04140C' }}>
      <Text style={st.title}>PENALTY SHOOTOUT</Text>
      <Row team={home} list={kicks[0]} idx={0} />
      <Row team={away} list={kicks[1]} idx={1} />

      {/* Haalga (urdaas) */}
      <View style={{ alignItems: 'center', marginTop: 24 }}>
        <View style={{ width: GW + 20, height: GH + 140, alignItems: 'center' }}>
          <View style={[st.goal, { width: GW, height: GH }]}>
            {Array.from({ length: 13 }, (_, i) => <View key={'v' + i} style={[st.netV, { left: (i * GW) / 12 }]} />)}
            {Array.from({ length: 6 }, (_, i) => <View key={'h' + i} style={[st.netH, { top: (i * GH) / 5 }]} />)}
            {/* bulanguud (chi tsohihod) */}
            {turn === 0 &&
              phase === 'aim' &&
              [1, 0].map((r) =>
                COLS.map((c) => (
                  <TouchableOpacity key={r + '_' + c} onPress={() => startPower(c, r)} style={[st.zone, { left: ((c + 1) * GW) / 3 + 4, top: (r === 1 ? 0 : GH / 2) + 4, width: GW / 3 - 8, height: GH / 2 - 8 }]}>
                    <Ionicons name="locate" size={20} color="rgba(255,255,255,0.8)" />
                  </TouchableOpacity>
                ))
              )}
            {zone && turn === 0 && <View pointerEvents="none" style={[st.zoneOn, { left: ((zone.c + 1) * GW) / 3 + 4, top: (zone.r === 1 ? 0 : GH / 2) + 4, width: GW / 3 - 8, height: GH / 2 - 8 }]} />}
          </View>
          {/* haalgach */}
          <Animated.View
            pointerEvents="none"
            style={[
              st.gk,
              {
                top: GH * 0.22,
                transform: [
                  { translateX: gkX },
                  { rotate: gkR.interpolate({ inputRange: [-1, 0, 1], outputRange: ['-70deg', '0deg', '70deg'] }) },
                ],
              },
            ]}
          >
            <Face p={keeper} size={40} color={keepTeam.color} />
            <View style={[st.gkBody, { backgroundColor: '#E8FF3D' }]} />
          </Animated.View>
          <View style={[st.grass, { width: GW + 80 }]} />
          {/* bumbug */}
          <Animated.Image source={BALL_IMG} style={[st.ball, { top: GH + 96, transform: [{ translateX: ballX }, { translateY: ballY }, { scale: ballS }] }]} />
        </View>
      </View>

      {msg && <Text style={[st.msg, { color: msg === 'GOAL!' ? shootTeam.color : '#fff' }]}>{msg}</Text>}

      {/* Tsohigch */}
      <View style={st.taker}>
        <Face p={taker} size={54} color={shootTeam.color} />
        <View style={{ marginLeft: 12, flex: 1 }}>
          <Text style={st.takerN}>{taker.full}</Text>
          <Text style={st.takerS}>{turn === 0 ? 'Your kick' : shootTeam.name + ' to shoot'}</Text>
        </View>
      </View>

      {turn === 0 && phase === 'aim' && <Text style={st.hint}>Haalganii ali bulan ruu tsohihoo songo</Text>}
      {turn === 0 && phase === 'power' && (
        <View style={{ paddingHorizontal: 20 }}>
          <Text style={st.hint}>{zoneLabel(zone.c, zone.r)} · NOGOON deer SHOOT dar!</Text>
          <View style={st.meter}>
            <View style={[st.mSeg, { flex: 35, backgroundColor: '#FFD34D' }]} />
            <View style={[st.mSeg, { flex: 55, backgroundColor: '#2BD47D' }]} />
            <View style={[st.mSeg, { flex: 10, backgroundColor: '#FF4D6A' }]} />
            <Animated.View style={[st.mNeedle, { left: meter.interpolate({ inputRange: [0, 1], outputRange: ['0%', '98%'] }) }]} />
          </View>
          <TouchableOpacity onPress={userShoot} style={[st.shoot, { backgroundColor: home.color }]}><Ionicons name="football" size={22} color="#05071A" /><Text style={st.shootT}>SHOOT</Text></TouchableOpacity>
        </View>
      )}
      {turn === 1 && phase === 'dive' && (
        <View style={{ paddingHorizontal: 20 }}>
          <Text style={st.hint}>Haalgach bol! Usrah talaa songo · {(Math.max(0, timer) / 10).toFixed(1)}s</Text>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
            {[
              [-1, 'arrow-back', 'LEFT'],
              [0, 'remove', 'STAY'],
              [1, 'arrow-forward', 'RIGHT'],
            ].map(([c, ic, l]) => (
              <TouchableOpacity key={l} onPress={() => dive(c)} style={[st.dive, diveRef.current === c && { backgroundColor: home.color, borderColor: home.color }]}>
                <Ionicons name={ic} size={24} color="#fff" />
                <Text style={st.diveT}>{l}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  title: { color: '#fff', fontSize: 22, fontWeight: '900', letterSpacing: 2, textAlign: 'center', marginTop: 10, marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 20, marginTop: 6, backgroundColor: '#0B1030', borderRadius: 10, padding: 8, gap: 6 },
  kit: { width: 6, height: 22, borderRadius: 3 },
  rowT: { color: '#fff', fontWeight: '900', width: 44, letterSpacing: 1 },
  dot: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#3A4180', alignItems: 'center', justifyContent: 'center' },
  rowS: { marginLeft: 'auto', color: '#fff', fontWeight: '900', fontSize: 18 },
  goal: { borderWidth: 6, borderBottomWidth: 0, borderColor: '#fff', backgroundColor: 'rgba(255,255,255,0.06)', overflow: 'hidden' },
  netV: { position: 'absolute', top: 0, bottom: 0, width: 1, backgroundColor: 'rgba(255,255,255,0.22)' },
  netH: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: 'rgba(255,255,255,0.22)' },
  zone: { position: 'absolute', borderRadius: 10, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.45)', borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  zoneOn: { position: 'absolute', borderRadius: 10, borderWidth: 3, borderColor: '#FFD34D', backgroundColor: 'rgba(255,211,77,0.15)' },
  gk: { position: 'absolute', alignItems: 'center' },
  gkBody: { width: 34, height: 44, borderRadius: 10, marginTop: -4 },
  grass: { height: 140, backgroundColor: '#2E8B3E', marginTop: 0, borderTopWidth: 3, borderColor: '#fff' },
  ball: { position: 'absolute', width: 40, height: 40 },
  msg: { position: 'absolute', top: '42%', alignSelf: 'center', fontSize: 48, fontWeight: '900', fontStyle: 'italic', textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 8 },
  taker: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 20, marginTop: 8 },
  takerN: { color: '#fff', fontWeight: '900', fontSize: 17 },
  takerS: { color: '#9EA4CC', fontWeight: '700', marginTop: 2 },
  hint: { color: '#E6E8FF', textAlign: 'center', fontWeight: '800', marginTop: 14 },
  meter: { flexDirection: 'row', height: 18, borderRadius: 9, overflow: 'hidden', marginTop: 12 },
  mSeg: { height: '100%' },
  mNeedle: { position: 'absolute', top: -2, bottom: -2, width: 5, backgroundColor: '#fff', borderRadius: 2 },
  shoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 54, borderRadius: 27, marginTop: 14 },
  shootT: { color: '#05071A', fontWeight: '900', fontSize: 18 },
  dive: { flex: 1, height: 70, borderRadius: 16, borderWidth: 2, borderColor: '#3A4180', backgroundColor: '#0B1030', alignItems: 'center', justifyContent: 'center' },
  diveT: { color: '#fff', fontWeight: '900', fontSize: 12, marginTop: 4 },
});
