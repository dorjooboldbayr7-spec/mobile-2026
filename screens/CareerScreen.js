// Career mode: 6 toglolttoi uliral, onooni husnegt, tsom
import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { CLUBS, ROUNDS, LEVEL_BY_ROUND, getCareer, saveCareer, newSeason, standings, PRIZE } from '../career';

const clubOf = (id) => CLUBS.find((c) => c.id === id);

export default function CareerScreen({ uid, myName = 'Playnex FC', myColor = '#2F6BFF', onBack, onPlay, refresh }) {
  const [c, setC] = useState(null);
  useEffect(() => {
    getCareer(uid).then((x) => setC(x));
  }, [uid, refresh]);

  const start = async () => {
    const x = newSeason();
    await saveCareer(uid, x);
    setC(x);
  };

  const table = c ? standings(c) : [];
  const myPos = table.findIndex((r) => r.id === 'me') + 1;
  const next = c && !c.done ? clubOf(c.fixtures[c.round]) : null;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
        <View style={s.headRow}>
          <TouchableOpacity onPress={onBack} style={s.back}><Ionicons name="arrow-back" size={22} color="#fff" /></TouchableOpacity>
          <Text style={s.title}>Career</Text>
        </View>

        {!c ? (
          <View style={s.card}>
            <Ionicons name="trophy" size={48} color="#F2B01E" style={{ alignSelf: 'center' }} />
            <Text style={s.big}>Playnex League</Text>
            <Text style={s.sub}>{ROUNDS} toglolttoi uliral. Hojil = 3 onoo, tentsee = 1. Neg dugaar bairand orvol tsom + {PRIZE[0]} pts!</Text>
            <TouchableOpacity onPress={start} style={s.btn}><Text style={s.btnT}>Start season</Text></TouchableOpacity>
          </View>
        ) : (
          <>
            {c.done ? (
              <View style={[s.card, { borderColor: myPos === 1 ? '#F2B01E' : colors.border }]}>
                <Ionicons name={myPos === 1 ? 'trophy' : 'medal'} size={56} color={myPos === 1 ? '#F2B01E' : '#C9CDEE'} style={{ alignSelf: 'center' }} />
                <Text style={s.big}>{myPos === 1 ? 'CHAMPIONS!' : 'Season over · #' + myPos}</Text>
                <Text style={s.sub}>{myPos === 1 ? 'Playnex League-iin avarga bolloo!' : 'Daraagiin uliral ilu sain toglono!'}</Text>
                <Text style={[s.sub, { color: '#F2B01E', fontWeight: '900' }]}>+{PRIZE[myPos - 1] || 0} pts {c.paid ? 'avsan' : ''}</Text>
                <TouchableOpacity onPress={start} style={s.btn}><Text style={s.btnT}>New season</Text></TouchableOpacity>
              </View>
            ) : (
              <View style={s.card}>
                <Text style={s.round}>ROUND {c.round + 1}/{ROUNDS} · {LEVEL_BY_ROUND[c.round].toUpperCase()}</Text>
                <View style={s.vs}>
                  <View style={s.team}><View style={[s.crest, { backgroundColor: myColor }]}><Ionicons name="shield" size={26} color="#fff" /></View><Text style={s.tName}>{myName}</Text></View>
                  <Text style={s.vsT}>VS</Text>
                  <View style={s.team}><View style={[s.crest, { backgroundColor: next.color }]}><Ionicons name="shield-half" size={26} color="#fff" /></View><Text style={s.tName}>{next.name}</Text></View>
                </View>
                <TouchableOpacity onPress={() => onPlay(next, LEVEL_BY_ROUND[c.round])} style={s.btn}><Ionicons name="football" size={18} color="#05071A" /><Text style={s.btnT}>Play match</Text></TouchableOpacity>
              </View>
            )}

            <Text style={s.h2}>Table</Text>
            <View style={s.tbl}>
              <View style={[s.tr, { borderTopWidth: 0 }]}>
                {['#', 'Club', 'P', 'W', 'D', 'L', 'GD', 'Pts'].map((h, i) => <Text key={h} style={[s.th, i === 1 && { flex: 1, textAlign: 'left' }]}>{h}</Text>)}
              </View>
              {table.map((r, i) => {
                const cl = r.id === 'me' ? { name: myName, color: myColor } : clubOf(r.id);
                return (
                  <View key={r.id} style={[s.tr, r.id === 'me' && { backgroundColor: 'rgba(91,91,240,0.18)' }]}>
                    <Text style={[s.td, i === 0 && { color: '#F2B01E' }]}>{i + 1}</Text>
                    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <View style={[s.dot, { backgroundColor: cl.color }]} />
                      <Text style={[s.td, { textAlign: 'left', width: 'auto', fontWeight: r.id === 'me' ? '900' : '600' }]} numberOfLines={1}>{cl.name}</Text>
                    </View>
                    {[r.p, r.w, r.d, r.l, r.gd > 0 ? '+' + r.gd : r.gd].map((v, k) => <Text key={k} style={s.td}>{v}</Text>)}
                    <Text style={[s.td, { fontWeight: '900', color: '#fff' }]}>{r.pts}</Text>
                  </View>
                );
              })}
            </View>

            {c.results.length > 0 && (
              <>
                <Text style={s.h2}>Results</Text>
                {c.results.map((r) => {
                  const [a, b] = r.score.split('-').map(Number);
                  const col = a > b ? '#2BD47D' : a === b ? '#F2B01E' : '#FF8A8A';
                  return (
                    <View key={r.round} style={s.res}>
                      <Text style={s.resR}>R{r.round}</Text>
                      <Text style={s.resN}>vs {clubOf(r.opp).name}</Text>
                      <Text style={[s.resS, { color: col }]}>{r.score} {a > b ? 'W' : a === b ? 'D' : 'L'}</Text>
                    </View>
                  );
                })}
              </>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  title: { color: '#fff', fontSize: 26, fontWeight: '900' },
  card: { backgroundColor: colors.card, borderRadius: 18, borderWidth: 1, borderColor: colors.border, padding: 18 },
  big: { color: '#fff', fontSize: 24, fontWeight: '900', textAlign: 'center', marginTop: 10 },
  sub: { color: '#C9CDEE', textAlign: 'center', marginTop: 6, lineHeight: 20 },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#F2B01E', borderRadius: 24, height: 50, marginTop: 16 },
  btnT: { color: '#05071A', fontWeight: '900', fontSize: 16 },
  round: { color: '#F2B01E', fontWeight: '900', letterSpacing: 1, textAlign: 'center' },
  vs: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', marginTop: 14 },
  team: { alignItems: 'center', width: 120 },
  crest: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  tName: { color: '#fff', fontWeight: '800', marginTop: 6, textAlign: 'center' },
  vsT: { color: colors.muted, fontWeight: '900', fontSize: 18 },
  h2: { color: '#fff', fontSize: 17, fontWeight: '800', marginTop: 22, marginBottom: 10 },
  tbl: { backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  tr: { flexDirection: 'row', alignItems: 'center', paddingVertical: 9, paddingHorizontal: 10, borderTopWidth: 1, borderColor: colors.border },
  th: { color: colors.muted, fontWeight: '800', fontSize: 11, width: 28, textAlign: 'center' },
  td: { color: '#C9CDEE', fontSize: 13, width: 28, textAlign: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5 },
  res: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 12, padding: 12, marginBottom: 8 },
  resR: { color: colors.muted, fontWeight: '800', width: 32 },
  resN: { color: '#fff', fontWeight: '700', flex: 1 },
  resS: { fontWeight: '900' },
});
