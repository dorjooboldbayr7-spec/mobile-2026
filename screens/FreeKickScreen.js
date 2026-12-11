// Free Kick Challenge (3D): bumbug deer huruugaa guilgej tsohino. Muruigaar guilgevel bumbug muruina.
// 5 tsohilt. Deed bulan = 3 onoo, busad gol = 1. Han, haalgach saad bolno.
import React, { useState, useRef, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, PanResponder } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { addPoints } from '../points';
import SetPiece3D from './SetPiece3D';

const KICKS = 5;
const SPOTS = [
  { x: 21, z: 30 },
  { x: 22, z: 22 },
  { x: 20, z: 38 },
  { x: 24, z: 27 },
  { x: 19, z: 34 },
];
const KITS = {
  shooter: { color: 0x2f6bff, shorts: 0xffffff, socks: 0x2f6bff, trim: 0x173c9e, gk: 0xe8ff3d },
  defender: { color: 0xe8344e, shorts: 0x1b1f2a, socks: 0xe8344e, trim: 0x1b1f2a, gk: 0x5ce1e6 },
};

export default function FreeKickScreen({ uid, onBack, onPoints }) {
  const [n, setN] = useState(0);
  const [score, setScore] = useState(0);
  const [log, setLog] = useState([]);
  const [msg, setMsg] = useState('Huruugaa dooroos deesh haalga ruu guilge! Muruigaar = curl');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const [path, setPath] = useState([]);
  const sp = useRef(null);
  const trail = useRef([]);

  const shoot = async (pts, dt) => {
    if (pts.length < 3) return;
    const a = pts[0];
    const b = pts[pts.length - 1];
    const dy = a.y - b.y;
    if (dy < 50) return;
    setBusy(true);
    setMsg('');
    const m = pts[Math.floor(pts.length / 2)];
    const mx = a.x + (b.x - a.x) * ((a.y - m.y) / (dy || 1));
    const curlScreen = Math.max(-1, Math.min(1, (m.x - mx) / 50));
    const speed = Math.min(1.5, dy / Math.max(90, dt));
    // delgetsiin baruun = 3D-iin -z (haalganii zuun bagana ruu)
    const aimX = Math.max(-1.4, Math.min(1.4, -((b.x - a.x) / (dy * 0.55)) + curlScreen * 0.35));
    const height = Math.min(1.35, 0.3 + speed * 0.62);
    const r = await sp.current.kick({ aimX, height, curl: -curlScreen, keeperSkill: 0.65 });
    const p2 = r.result === 'goal' ? (r.corner ? 3 : 1) : 0;
    setScore((s) => s + p2);
    setLog((l) => [...l, p2]);
    setMsg(r.result === 'goal' ? (r.corner ? 'TOP BINS! +3 🔥' : 'GOAL! +1') : r.result === 'wall' ? 'Hand oilloo 🧱' : r.result === 'save' ? 'Haalgach barilaa! 🧤' : r.result === 'over' ? 'Hondlon deguur!' : 'Haalganaas garlaa');
    setTimeout(() => {
      setPath([]);
      setBusy(false);
      if (n + 1 >= KICKS) finish(score + p2);
      else {
        setN(n + 1);
        setMsg('Daraagiin tsohilt · ' + (n + 2) + '/' + KICKS);
      }
    }, 1400);
  };
  const finish = async (total) => {
    const w = await addPoints(uid, total * 10, 'freekick', total);
    onPoints && onPoints(w.points);
    setDone({ total, pts: total * 10 });
  };
  const shootRef = useRef(shoot);
  shootRef.current = busy || done ? () => {} : shoot;

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderGrant: (e) => (trail.current = [{ x: e.nativeEvent.pageX, y: e.nativeEvent.pageY, t: Date.now() }]),
        onPanResponderMove: (e) => {
          trail.current.push({ x: e.nativeEvent.pageX, y: e.nativeEvent.pageY, t: Date.now() });
          if (trail.current.length % 2 === 0) setPath(trail.current.slice());
        },
        onPanResponderRelease: () => {
          const t = trail.current;
          if (t.length > 2) shootRef.current(t, t[t.length - 1].t - t[0].t);
        },
      }),
    []
  );

  const restart = () => {
    setN(0);
    setScore(0);
    setLog([]);
    setDone(null);
    setMsg('Huruugaa dooroos deesh haalga ruu guilge!');
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#5aa843' }}>
      <SetPiece3D ref={sp} style={StyleSheet.absoluteFill} mode="freekick" spot={SPOTS[n % SPOTS.length]} kits={KITS} />
      <View style={StyleSheet.absoluteFill} {...pan.panHandlers}>
        {path.map((p, i) => i % 2 === 0 && <View key={i} style={[st.dot, { left: p.x - 5, top: p.y - 5, opacity: 0.25 + (i / path.length) * 0.7 }]} />)}
      </View>
      <SafeAreaView style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <View style={st.top} pointerEvents="box-none">
          <TouchableOpacity onPress={onBack} style={st.back}><Ionicons name="arrow-back" size={22} color="#fff" /></TouchableOpacity>
          <View style={st.board} pointerEvents="none">
            <Text style={st.bL}>FREE KICK</Text>
            <Text style={st.bV}>{Math.min(n + 1, KICKS)}/{KICKS}</Text>
            <View style={st.sep} />
            <Text style={st.bL}>POINTS</Text>
            <Text style={[st.bV, { color: '#2BD47D' }]}>{score}</Text>
          </View>
        </View>
        <View style={st.logRow} pointerEvents="none">
          {Array.from({ length: KICKS }, (_, i) => <View key={i} style={[st.logDot, i < log.length && { backgroundColor: log[i] === 3 ? '#F2B01E' : log[i] ? '#2BD47D' : '#FF4D6A' }]} />)}
        </View>
        {!!msg && <Text style={st.msg} pointerEvents="none">{msg}</Text>}
      </SafeAreaView>
      {done && (
        <View style={st.dim}>
          <Ionicons name="trophy" size={56} color="#F2B01E" />
          <Text style={st.doneT}>{done.total} points</Text>
          <Text style={st.doneS}>+{done.pts} pts · top bin = 3, gol = 1</Text>
          <TouchableOpacity onPress={restart} style={st.btn}><Text style={st.btnT}>Play again</Text></TouchableOpacity>
          <TouchableOpacity onPress={onBack} style={{ marginTop: 14 }}><Text style={{ color: '#C9CDEE', fontWeight: '700' }}>Back</Text></TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  dot: { position: 'absolute', width: 10, height: 10, borderRadius: 5, backgroundColor: '#fff' },
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 6, gap: 10 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(15,20,28,0.75)', alignItems: 'center', justifyContent: 'center' },
  board: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(15,20,28,0.85)', borderRadius: 6, paddingHorizontal: 12, paddingVertical: 7, gap: 6 },
  sep: { width: 1, height: 18, backgroundColor: 'rgba(255,255,255,0.3)', marginHorizontal: 4 },
  bL: { color: '#2BD47D', fontWeight: '800', fontSize: 11, letterSpacing: 1 },
  bV: { color: '#fff', fontWeight: '900', fontSize: 16 },
  logRow: { flexDirection: 'row', gap: 6, alignSelf: 'center', position: 'absolute', bottom: 110 },
  logDot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: 'rgba(255,255,255,0.8)', backgroundColor: 'rgba(0,0,0,0.25)' },
  msg: { position: 'absolute', bottom: 60, left: 20, right: 20, textAlign: 'center', color: '#fff', fontWeight: '900', fontSize: 17, textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 5 },
  dim: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(5,7,26,0.85)', alignItems: 'center', justifyContent: 'center' },
  doneT: { color: '#fff', fontSize: 34, fontWeight: '900', marginTop: 10 },
  doneS: { color: '#C9CDEE', marginTop: 6 },
  btn: { backgroundColor: '#F2B01E', borderRadius: 24, paddingHorizontal: 40, height: 50, justifyContent: 'center', marginTop: 20 },
  btnT: { color: '#05071A', fontWeight: '900', fontSize: 16 },
});
