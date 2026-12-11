// 2 hunii togloom (neg utas): Penalty King, Trivia Battle
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Easing, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { QUESTIONS } from '../quizData';
import SetPiece3D from './SetPiece3D';

const P1 = { name: 'Player 1', color: '#2F6BFF' };
const P2 = { name: 'Player 2', color: '#E8344E' };
const BALL_IMG = require('../assets/football/ball.png');

// ================= Penalty King =================
// Eelj: tsohigch bulan songono -> utsaa nogoo hund ogno -> haalgach tal songono -> ur dun
export function PenaltyKing({ onBack }) {
  const [kicks, setKicks] = useState([[], []]);
  const [shooter, setShooter] = useState(0);
  const [phase, setPhase] = useState('aim'); // aim | pass | dive | fly | result | end
  const [aim, setAim] = useState(null);
  const [dive, setDive] = useState(null);
  const [goal, setGoal] = useState(false);
  const sp = useRef(null);
  const P = [P1, P2];
  const hex = (c) => parseInt(c.slice(1), 16);
  const kits = {
    shooter: { color: hex(P[shooter].color), shorts: 0xffffff, socks: hex(P[shooter].color), trim: 0x1b1f2a, gk: 0xe8ff3d },
    defender: { color: hex(P[1 - shooter].color), shorts: 0x1b1f2a, socks: hex(P[1 - shooter].color), trim: 0x1b1f2a, gk: hex(P[1 - shooter].color) },
  };
  const keeper = 1 - shooter;

  const decided = (k) => {
    const a = k[0].length;
    const b = k[1].length;
    const ga = k[0].filter(Boolean).length;
    const gb = k[1].filter(Boolean).length;
    if (a <= 5 && b <= 5) {
      if (ga > gb + (5 - b)) return 0;
      if (gb > ga + (5 - a)) return 1;
      if (a === 5 && b === 5 && ga !== gb) return ga > gb ? 0 : 1;
      return null;
    }
    return a === b && ga !== gb ? (ga > gb ? 0 : 1) : null;
  };

  const pickAim = (c) => {
    setAim(c);
    setPhase('pass');
  };
  const pickDive = async (c) => {
    setDive(c);
    setPhase('fly');
    // delgetsiin zuun (-1) = 3D-iin +z
    const r = sp.current ? await sp.current.kick({ aimX: -aim * 0.8, height: 0.45, curl: 0, keeperDir: -c, keeperSkill: 0.8 }) : { result: c !== aim ? 'goal' : 'save' };
    const scored = r.result === 'goal';
    setGoal(scored);
    setPhase('result');
    setTimeout(() => {
      const nk = [kicks[0].slice(), kicks[1].slice()];
      nk[shooter].push(scored);
      setKicks(nk);
      setAim(null);
      setDive(null);
      sp.current && sp.current.reset();
      if (decided(nk) !== null) setPhase('end');
      else {
        setShooter(1 - shooter);
        setPhase('aim');
      }
    }, 1300);
  };

  const win = decided(kicks);
  const Row = ({ i }) => (
    <View style={pk.row}>
      <View style={[pk.kit, { backgroundColor: P[i].color }]} />
      <Text style={pk.rowT}>{P[i].name}</Text>
      {Array.from({ length: Math.max(5, kicks[i].length) }, (_, j) => (
        <View key={j} style={[pk.dot, j < kicks[i].length && { backgroundColor: kicks[i][j] ? '#2BD47D' : '#FF4D6A', borderColor: 'transparent' }]} />
      ))}
      <Text style={pk.rowS}>{kicks[i].filter(Boolean).length}</Text>
    </View>
  );
  const COLS = [-1, 0, 1];
  const label = (c) => (c === -1 ? 'LEFT' : c === 1 ? 'RIGHT' : 'MIDDLE');

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#04140C' }}>
      <View style={pk.head}>
        <TouchableOpacity onPress={onBack} style={pk.back}><Ionicons name="arrow-back" size={22} color="#fff" /></TouchableOpacity>
        <Text style={pk.title}>PENALTY KING</Text>
      </View>
      <Row i={0} />
      <Row i={1} />

      <View style={pk.stage3d}>
        <SetPiece3D key={shooter} ref={sp} style={{ flex: 1 }} mode="penalty" spot={{ x: 9, z: 30 }} kits={kits} />
      </View>

      {phase === 'result' && <Text style={[pk.res, { color: goal ? '#2BD47D' : '#FF8A8A' }]}>{goal ? 'GOAL!' : 'SAVED!'}</Text>}

      {phase === 'aim' && (
        <View style={pk.panel}>
          <Text style={[pk.who, { color: P[shooter].color }]}>{P[shooter].name} · SHOOT</Text>
          <Text style={pk.hint}>{P[keeper].name} bitgii hara! 🙈 Bulangaa songo</Text>
          <View style={pk.btns}>{COLS.map((c) => <TouchableOpacity key={c} onPress={() => pickAim(c)} style={[pk.btn, { borderColor: P[shooter].color }]}><Text style={pk.btnT}>{label(c)}</Text></TouchableOpacity>)}</View>
        </View>
      )}
      {phase === 'pass' && (
        <View style={pk.panel}>
          <Ionicons name="phone-portrait" size={36} color="#fff" style={{ alignSelf: 'center' }} />
          <Text style={pk.who}>Utsaa {P[keeper].name}-d ogno uu</Text>
          <TouchableOpacity onPress={() => setPhase('dive')} style={[pk.btn, { alignSelf: 'center', paddingHorizontal: 30, borderColor: P[keeper].color }]}><Text style={pk.btnT}>I'm {P[keeper].name} - ready</Text></TouchableOpacity>
        </View>
      )}
      {phase === 'dive' && (
        <View style={pk.panel}>
          <Text style={[pk.who, { color: P[keeper].color }]}>{P[keeper].name} · KEEPER</Text>
          <Text style={pk.hint}>Ali tiish usrah ve?</Text>
          <View style={pk.btns}>{COLS.map((c) => <TouchableOpacity key={c} onPress={() => pickDive(c)} style={[pk.btn, { borderColor: P[keeper].color }]}><Text style={pk.btnT}>{label(c)}</Text></TouchableOpacity>)}</View>
        </View>
      )}
      {phase === 'end' && (
        <View style={pk.panel}>
          <Ionicons name="trophy" size={48} color="#F2B01E" style={{ alignSelf: 'center' }} />
          <Text style={[pk.who, { color: P[win].color, fontSize: 26 }]}>{P[win].name} WINS!</Text>
          <TouchableOpacity onPress={() => { setKicks([[], []]); setShooter(0); setPhase('aim'); }} style={[pk.btn, { alignSelf: 'center', paddingHorizontal: 30, borderColor: '#F2B01E' }]}><Text style={pk.btnT}>Rematch</Text></TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

// ================= Trivia Battle =================
// Utsyg shiree deer tavina: deed tal (180° ergesen) = Player 2, dood = Player 1. Turuulj zuv darsan ni onoo avna.
const ALLQ = Object.values(QUESTIONS).flat();
const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((x) => x[1]);
const ROUNDS_TB = 10;

export function TriviaBattle({ onBack }) {
  const [qs, setQs] = useState(() => shuffle(ALLQ).slice(0, ROUNDS_TB).map((x) => ({ q: x.q, correct: x.a[0], options: shuffle(x.a) })));
  const [i, setI] = useState(0);
  const [score, setScore] = useState([0, 0]);
  const [ans, setAns] = useState(null); // { who, opt, ok }
  const [locked, setLocked] = useState([false, false]);
  const q = qs[i];
  const over = i >= ROUNDS_TB;

  const tap = (who, opt) => {
    if (ans || locked[who] || over) return;
    const ok = opt === q.correct;
    if (!ok) {
      // buruu bol ene asuultad dahin darah erhgui
      const l = locked.slice();
      l[who] = true;
      setLocked(l);
      if (l[0] && l[1]) next({ who: -1 });
      return;
    }
    const s2 = score.slice();
    s2[who]++;
    setScore(s2);
    next({ who, opt, ok });
  };
  const next = (a) => {
    setAns(a);
    setTimeout(() => {
      setAns(null);
      setLocked([false, false]);
      setI((n) => n + 1);
    }, 1300);
  };
  const again = () => {
    setQs(shuffle(ALLQ).slice(0, ROUNDS_TB).map((x) => ({ q: x.q, correct: x.a[0], options: shuffle(x.a) })));
    setI(0);
    setScore([0, 0]);
  };

  const Half = ({ who }) => {
    const P = who === 0 ? P1 : P2;
    return (
      <View style={[tb.half, who === 1 && { transform: [{ rotate: '180deg' }] }, { borderColor: P.color }]}>
        <View style={tb.hHead}>
          <Text style={[tb.pName, { color: P.color }]}>{P.name}</Text>
          <Text style={tb.pScore}>{score[who]}</Text>
        </View>
        {over ? (
          <Text style={tb.q}>{score[who] > score[1 - who] ? 'YOU WIN! 🏆' : score[who] === score[1 - who] ? 'DRAW 🤝' : 'You lose 😅'}</Text>
        ) : (
          <>
            <Text style={tb.q}>{q.q}</Text>
            <View style={tb.opts}>
              {q.options.map((o) => {
                const show = ans && o === q.correct;
                const mine = ans && ans.who === who && o === q.correct;
                return (
                  <TouchableOpacity key={o} disabled={!!ans || locked[who]} onPress={() => tap(who, o)} style={[tb.opt, locked[who] && { opacity: 0.4 }, show && { borderColor: '#2BD47D', backgroundColor: 'rgba(43,212,125,0.15)' }]}>
                    <Text style={tb.optT}>{o}{mine ? ' ✓' : ''}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {locked[who] && !ans && <Text style={tb.lockT}>Buruu! Ene asuultand dahin darj chadahgui</Text>}
          </>
        )}
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Half who={1} />
      <View style={tb.mid}>
        <TouchableOpacity onPress={onBack} style={tb.back}><Ionicons name="close" size={20} color="#fff" /></TouchableOpacity>
        <Text style={tb.midT}>{over ? 'GAME OVER' : 'Q ' + (i + 1) + '/' + ROUNDS_TB}</Text>
        {over && <TouchableOpacity onPress={again} style={tb.again}><Text style={tb.againT}>Again</Text></TouchableOpacity>}
      </View>
      <Half who={0} />
    </View>
  );
}

const pk = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  title: { color: '#fff', fontSize: 22, fontWeight: '900', letterSpacing: 2 },
  row: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginTop: 6, backgroundColor: '#0B1030', borderRadius: 10, padding: 8, gap: 6 },
  kit: { width: 6, height: 22, borderRadius: 3 },
  rowT: { color: '#fff', fontWeight: '900', width: 72 },
  dot: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: '#3A4180' },
  rowS: { marginLeft: 'auto', color: '#fff', fontWeight: '900', fontSize: 18 },
  stage3d: { height: 300, marginTop: 12, marginHorizontal: 12, borderRadius: 16, overflow: 'hidden' },
  goal: { width: 300, height: 120, borderWidth: 6, borderBottomWidth: 0, borderColor: '#fff', backgroundColor: 'rgba(255,255,255,0.06)', alignItems: 'center', overflow: 'visible' },
  netV: { position: 'absolute', top: 0, bottom: 0, width: 1, backgroundColor: 'rgba(255,255,255,0.22)' },
  gk: { position: 'absolute', top: 24, alignItems: 'center' },
  gkHead: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#C68863' },
  gkBody: { width: 40, height: 52, borderRadius: 10, marginTop: 2 },
  grass: { width: 360, height: 140, backgroundColor: '#2E8B3E', borderTopWidth: 3, borderColor: '#fff' },
  ball: { position: 'absolute', bottom: 40, width: 40, height: 40 },
  res: { textAlign: 'center', fontSize: 44, fontWeight: '900', fontStyle: 'italic', marginTop: -60, textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 6 },
  panel: { margin: 16, backgroundColor: colors.card, borderRadius: 18, padding: 16, borderWidth: 1, borderColor: colors.border },
  who: { color: '#fff', fontWeight: '900', fontSize: 18, textAlign: 'center', marginTop: 6 },
  hint: { color: '#C9CDEE', textAlign: 'center', marginTop: 4 },
  btns: { flexDirection: 'row', gap: 10, marginTop: 14 },
  btn: { flex: 0, minWidth: 90, flexGrow: 1, height: 56, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0B1030', marginTop: 10 },
  btnT: { color: '#fff', fontWeight: '900' },
});
const tb = StyleSheet.create({
  half: { flex: 1, padding: 16, borderWidth: 2, margin: 6, borderRadius: 18, justifyContent: 'center' },
  hHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pName: { fontWeight: '900', fontSize: 16 },
  pScore: { color: '#fff', fontWeight: '900', fontSize: 28 },
  q: { color: '#fff', fontWeight: '800', fontSize: 17, marginTop: 8, textAlign: 'center' },
  opts: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8, marginTop: 12 },
  opt: { width: '48.5%', minHeight: 48, borderRadius: 12, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', padding: 6 },
  optT: { color: '#fff', fontWeight: '700', textAlign: 'center' },
  lockT: { color: '#FF8A8A', textAlign: 'center', marginTop: 8, fontWeight: '700', fontSize: 12 },
  mid: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, paddingVertical: 2 },
  back: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  midT: { color: '#F2B01E', fontWeight: '900', letterSpacing: 2 },
  again: { backgroundColor: '#F2B01E', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 5 },
  againT: { color: '#05071A', fontWeight: '900' },
});
