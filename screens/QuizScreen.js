// Sports Quiz: sport songoh -> 10 asuult (15 sec) -> ur dun, point
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { SPORTS, fetchTeams } from '../liveSports';
import { QUESTIONS, LOGO_LEAGUE } from '../quizData';
import { getWallet, addPoints } from '../points';

const N = 10; // asuultiin too
const SEC = 15; // neg asuultad
const PTS = 10; // zuv hariult burt
const GREEN = '#2BD47D';
const RED = '#FF4D6A';

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

async function buildQuiz(sport) {
  const bank = shuffle(QUESTIONS[sport] || []).map((x) => ({ q: x.q, correct: x.a[0], options: shuffle(x.a) }));
  let logos = [];
  if (LOGO_LEAGUE[sport]) {
    try {
      const teams = shuffle((await fetchTeams(LOGO_LEAGUE[sport])).filter((t) => t.logo));
      logos = teams.slice(0, 3).map((t) => {
        const wrong = shuffle(teams.filter((x) => x.key !== t.key)).slice(0, 3).map((x) => x.name);
        return { q: 'Which team\'s logo is this?', img: t.logo, correct: t.name, options: shuffle([t.name, ...wrong]) };
      });
    } catch (e) {}
  }
  return shuffle([...bank.slice(0, N - logos.length), ...logos]).slice(0, N);
}

export default function QuizScreen({ uid, favSports = [], onBack, onPoints }) {
  const [phase, setPhase] = useState('pick'); // pick | loading | play | result
  const [sport, setSport] = useState(null);
  const [qs, setQs] = useState([]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(undefined); // undefined = hariulaagui, null = hugatsaa duussan
  const [right, setRight] = useState(0);
  const [left, setLeft] = useState(SEC);
  const [wallet, setWallet] = useState({ points: 0, best: {} });
  const [earned, setEarned] = useState(0);
  const timer = useRef(null);

  useEffect(() => {
    getWallet(uid).then(setWallet);
  }, [uid]);

  const order = [...SPORTS.filter((x) => x.key !== 'all' && favSports.includes(x.key)), ...SPORTS.filter((x) => x.key !== 'all' && !favSports.includes(x.key))];
  const sp = SPORTS.find((x) => x.key === sport);

  const start = async (k) => {
    setSport(k);
    setPhase('loading');
    const list = await buildQuiz(k);
    setQs(list);
    setI(0);
    setRight(0);
    setPicked(undefined);
    setLeft(SEC);
    setPhase('play');
  };

  // 15 sec tooluur
  useEffect(() => {
    if (phase !== 'play' || picked !== undefined) return;
    timer.current = setInterval(() => {
      setLeft((x) => {
        if (x <= 1) {
          clearInterval(timer.current);
          setPicked(null); // hugatsaa duussan
          return 0;
        }
        return x - 1;
      });
    }, 1000);
    return () => clearInterval(timer.current);
  }, [phase, i, picked]);

  const choose = (opt) => {
    if (picked !== undefined) return;
    clearInterval(timer.current);
    setPicked(opt);
    if (opt === qs[i].correct) setRight((r) => r + 1);
  };

  const next = async () => {
    if (i + 1 < qs.length) {
      setI(i + 1);
      setPicked(undefined);
      setLeft(SEC);
      return;
    }
    // duuslaa: point bodno (bugd zuv bol +20 bonus)
    const pts = right * PTS + (right === qs.length ? 20 : 0);
    setEarned(pts);
    const w = await addPoints(uid, pts, sport, right);
    setWallet(w);
    if (onPoints) onPoints(w.points);
    setPhase('result');
  };

  // ---------- 1. Sport songoh ----------
  if (phase === 'pick') {
    return (
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 30 }}>
        <View style={s.head}>
          <TouchableOpacity onPress={onBack} style={s.round}><Ionicons name="arrow-back" size={22} color="#fff" /></TouchableOpacity>
          <View style={s.ptsPill}><Ionicons name="trophy" size={14} color="#F2B01E" /><Text style={s.ptsPillT}>{wallet.points} pts</Text></View>
        </View>
        <Text style={s.title}>Sports Quiz</Text>
        <Text style={s.sub}>{N} asuult · asuult burt {SEC} sec · zuv hariult burt +{PTS} pts · bugd zuv bol +20 bonus</Text>
        {order.map((x) => {
          const fav = favSports.includes(x.key);
          const best = wallet.best[x.key];
          return (
            <TouchableOpacity key={x.key} activeOpacity={0.85} style={[s.sport, fav && { borderColor: colors.primary }]} onPress={() => start(x.key)}>
              <View style={[s.sIcon, fav && { backgroundColor: colors.primary }]}><Ionicons name={x.icon} size={24} color="#fff" /></View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={s.sT}>{x.label}{fav ? '  ★' : ''}</Text>
                <Text style={s.sS}>{best !== undefined ? 'Best: ' + best + '/' + N : 'Togloj uzeegui'}</Text>
              </View>
              <View style={s.go}><Text style={s.goT}>Play</Text></View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    );
  }

  if (phase === 'loading') return <ActivityIndicator color="#fff" size="large" style={{ marginTop: 120 }} />;

  // ---------- 3. Ur dun ----------
  if (phase === 'result') {
    const perfect = right === qs.length;
    return (
      <ScrollView contentContainerStyle={{ padding: 20, alignItems: 'center' }}>
        <LinearGradient colors={['#4B4BE0', '#2A2A9E']} style={s.result}>
          <Ionicons name={perfect ? 'trophy' : right >= qs.length / 2 ? 'ribbon' : 'refresh-circle'} size={64} color="#F2B01E" />
          <Text style={s.rTitle}>{perfect ? 'Perfect!' : right >= qs.length / 2 ? 'Great job!' : 'Keep trying!'}</Text>
          <Text style={s.rScore}>{right} / {qs.length}</Text>
          <Text style={s.rSub}>{sp ? sp.label : ''} quiz</Text>
          <View style={s.earn}><Ionicons name="add-circle" size={18} color={GREEN} /><Text style={s.earnT}>{earned} pts{perfect ? ' (incl. +20 bonus)' : ''}</Text></View>
          <Text style={s.total}>Total: {wallet.points} pts</Text>
        </LinearGradient>
        <TouchableOpacity style={s.btn} onPress={() => start(sport)}><Text style={s.btnT}>Play again</Text></TouchableOpacity>
        <TouchableOpacity style={[s.btn, s.btn2]} onPress={() => setPhase('pick')}><Text style={s.btnT}>Choose another sport</Text></TouchableOpacity>
        <TouchableOpacity onPress={onBack} style={{ marginTop: 14 }}><Text style={{ color: colors.muted, fontWeight: '700' }}>Back to Games</Text></TouchableOpacity>
      </ScrollView>
    );
  }

  // ---------- 2. Asuult ----------
  const q = qs[i];
  const done = picked !== undefined;
  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 30 }}>
      <View style={s.head}>
        <TouchableOpacity onPress={() => setPhase('pick')} style={s.round}><Ionicons name="close" size={22} color="#fff" /></TouchableOpacity>
        <Text style={s.count}>{i + 1} / {qs.length}</Text>
        <View style={[s.timer, left <= 5 && !done && { borderColor: RED }]}>
          <Text style={[s.timerT, left <= 5 && !done && { color: RED }]}>{left}</Text>
        </View>
      </View>
      <View style={s.prog}><View style={[s.progBar, { width: ((i + (done ? 1 : 0)) / qs.length) * 100 + '%' }]} /></View>

      <View style={s.qCard}>
        {sp && <View style={s.qTag}><Ionicons name={sp.icon} size={12} color="#fff" /><Text style={s.qTagT}>{sp.label}</Text></View>}
        {q.img && <Image source={{ uri: q.img }} style={s.qImg} resizeMode="contain" />}
        <Text style={s.q}>{q.q}</Text>
      </View>

      {q.options.map((o) => {
        const isRight = done && o === q.correct;
        const isWrong = done && o === picked && o !== q.correct;
        return (
          <TouchableOpacity key={o} activeOpacity={0.85} onPress={() => choose(o)} style={[s.opt, isRight && { borderColor: GREEN, backgroundColor: 'rgba(43,212,125,0.15)' }, isWrong && { borderColor: RED, backgroundColor: 'rgba(255,77,106,0.15)' }]}>
            <Text style={s.optT}>{o}</Text>
            {isRight && <Ionicons name="checkmark-circle" size={22} color={GREEN} />}
            {isWrong && <Ionicons name="close-circle" size={22} color={RED} />}
          </TouchableOpacity>
        );
      })}

      {done && (
        <>
          <Text style={[s.fb, { color: picked === q.correct ? GREEN : RED }]}>
            {picked === q.correct ? 'Correct! +' + PTS + ' pts' : picked === null ? 'Time\'s up! Answer: ' + q.correct : 'Wrong. Answer: ' + q.correct}
          </Text>
          <TouchableOpacity style={s.btn} onPress={next}><Text style={s.btnT}>{i + 1 < qs.length ? 'Next' : 'See result'}</Text></TouchableOpacity>
        </>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  round: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  ptsPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 7 },
  ptsPillT: { color: '#fff', fontWeight: '800' },
  title: { color: '#fff', fontSize: 26, fontWeight: '800' },
  sub: { color: colors.muted, fontSize: 13, marginTop: 4, marginBottom: 18 },
  sport: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.border, borderRadius: 16, padding: 14, marginBottom: 10 },
  sIcon: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  sT: { color: '#fff', fontSize: 16, fontWeight: '800' },
  sS: { color: colors.muted, fontSize: 12, marginTop: 2 },
  go: { backgroundColor: colors.primary, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 7 },
  goT: { color: '#fff', fontWeight: '800' },
  count: { color: '#fff', fontWeight: '800', fontSize: 16 },
  timer: { width: 44, height: 44, borderRadius: 22, borderWidth: 3, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  timerT: { color: '#fff', fontWeight: '900', fontSize: 16 },
  prog: { height: 6, borderRadius: 3, backgroundColor: colors.border, marginBottom: 18, overflow: 'hidden' },
  progBar: { height: 6, backgroundColor: colors.primary },
  qCard: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 20, padding: 20, marginBottom: 16, alignItems: 'center' },
  qTag: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', backgroundColor: colors.primary, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 3, marginBottom: 12 },
  qTagT: { color: '#fff', fontSize: 11, fontWeight: '800' },
  qImg: { width: 120, height: 120, marginBottom: 12 },
  q: { color: '#fff', fontSize: 20, fontWeight: '800', textAlign: 'center', lineHeight: 27 },
  opt: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.border, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 15, marginBottom: 10 },
  optT: { color: '#fff', fontSize: 16, fontWeight: '600', flex: 1 },
  fb: { textAlign: 'center', fontWeight: '800', fontSize: 15, marginTop: 6 },
  btn: { alignSelf: 'stretch', backgroundColor: colors.primary, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginTop: 14 },
  btn2: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  btnT: { color: '#fff', fontSize: 16, fontWeight: '800' },
  result: { alignSelf: 'stretch', borderRadius: 24, padding: 26, alignItems: 'center', marginTop: 10 },
  rTitle: { color: '#fff', fontSize: 26, fontWeight: '900', marginTop: 10 },
  rScore: { color: '#fff', fontSize: 52, fontWeight: '900', marginTop: 4 },
  rSub: { color: '#D7DAFF', fontSize: 14 },
  earn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 8, marginTop: 16 },
  earnT: { color: '#fff', fontWeight: '800', fontSize: 15 },
  total: { color: '#D7DAFF', marginTop: 10, fontWeight: '700' },
});
