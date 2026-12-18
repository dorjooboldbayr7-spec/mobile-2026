// "Who will win?" bootsoo: udahgui boloh togloltuud deer 50 onoo tavina.
// Zov bol 200 onoo, buruu bol 50 ni apps-iin huraamj, tentsvel butsaana.
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import GameCard from '../components/GameCard';
import { PredictCard, PredictionsList } from '../components/ProgressUI';
import { fetchGames } from '../liveSports';
import { getWallet, getHouse } from '../points';
import { getPredictions, BET_STAKE, BET_WIN } from '../progress';

const GOLD = '#F2B01E';

export default function BetScreen({ uid, favSports = [], onBack, onPoints }) {
  const [tab, setTab] = useState('games'); // games | mine
  const [games, setGames] = useState(null);
  const [points, setPoints] = useState(0);
  const [house, setHouse] = useState(0);
  const [stats, setStats] = useState({ open: 0, won: 0, lost: 0 });
  const [rev, setRev] = useState(0);

  const refresh = useCallback(async () => {
    setPoints((await getWallet(uid)).points);
    setHouse(await getHouse());
    const all = Object.values(await getPredictions(uid));
    setStats({
      open: all.filter((x) => x.status === 'pending').length,
      won: all.filter((x) => x.status === 'won').length,
      lost: all.filter((x) => x.status === 'lost').length,
    });
  }, [uid]);

  useEffect(() => {
    refresh();
    fetchGames(favSports.length ? favSports : 'all')
      .then((g) => setGames(g.filter((x) => x.state === 'pre').slice(0, 15)))
      .catch(() => setGames([]));
  }, [uid]);

  const changed = (p) => {
    setPoints(p);
    onPoints && onPoints(p);
    refresh();
    setRev((r) => r + 1);
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
      {!!onBack && (
        <TouchableOpacity onPress={onBack} style={s.back}>
          <Ionicons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
      )}
      <Text style={s.title}>Who will win?</Text>
      <Text style={s.sub}>Pick a team and bet 50 pts. Right = 200 pts. Wrong = your 50 pts go to the app pool. Draw = refund.</Text>

      <LinearGradient colors={['#F2B01E', '#B5791F']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.hero}>
        <View style={s.heroCol}>
          <Text style={s.heroL}>My points</Text>
          <Text style={s.heroV}>{points.toLocaleString()}</Text>
        </View>
        <View style={s.heroDiv} />
        <View style={s.heroCol}>
          <Text style={s.heroL}>Bet</Text>
          <Text style={s.heroV}>{BET_STAKE}</Text>
        </View>
        <Ionicons name="arrow-forward" size={18} color="#05071A" />
        <View style={s.heroCol}>
          <Text style={s.heroL}>Win</Text>
          <Text style={s.heroV}>{BET_WIN}</Text>
        </View>
      </LinearGradient>

      <View style={s.stats}>
        <Stat n={stats.open} l="Open" c={GOLD} />
        <Stat n={stats.won} l="Won" c="#2BD47D" />
        <Stat n={stats.lost} l="Lost" c="#FF8A8A" />
        <Stat n={house.toLocaleString()} l="App pool" c="#C9CDEE" />
      </View>

      <View style={s.tabs}>
        {[
          ['games', 'Upcoming games'],
          ['mine', 'My bets'],
        ].map(([k, l]) => (
          <TouchableOpacity key={k} onPress={() => setTab(k)} style={[s.tab, tab === k && { backgroundColor: colors.primary }]}>
            <Text style={[s.tabT, tab === k && { color: '#fff' }]}>{l}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'games' &&
        (!games ? (
          <ActivityIndicator color="#fff" style={{ marginTop: 30 }} />
        ) : games.length === 0 ? (
          <Text style={s.empty}>No upcoming games right now.</Text>
        ) : (
          games.map((g) => (
            <View key={g.id} style={{ marginBottom: 18 }}>
              <GameCard g={g} />
              <View style={{ marginHorizontal: -16, marginTop: -4 }}>
                <PredictCard key={g.id + ':' + rev} uid={uid} game={g} onPoints={changed} />
              </View>
            </View>
          ))
        ))}

      {tab === 'mine' && <PredictionsList key={rev} uid={uid} onPoints={changed} />}
    </ScrollView>
  );
}

function Stat({ n, l, c }) {
  return (
    <View style={s.stat}>
      <Text style={[s.statN, { color: c }]}>{n}</Text>
      <Text style={s.statL}>{l}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  title: { color: '#fff', fontSize: 28, fontWeight: '900' },
  sub: { color: colors.muted, fontSize: 13, marginTop: 4, marginBottom: 16, lineHeight: 19 },
  hero: { flexDirection: 'row', alignItems: 'center', borderRadius: 18, paddingVertical: 16, paddingHorizontal: 12 },
  heroCol: { flex: 1, alignItems: 'center' },
  heroDiv: { width: 1, height: 36, backgroundColor: 'rgba(0,0,0,0.2)' },
  heroL: { color: '#3A2A05', fontSize: 12, fontWeight: '700' },
  heroV: { color: '#05071A', fontSize: 24, fontWeight: '900', marginTop: 2 },
  stats: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.border, marginTop: 14, paddingVertical: 12 },
  stat: { flex: 1, alignItems: 'center' },
  statN: { fontSize: 20, fontWeight: '900' },
  statL: { color: colors.muted, fontSize: 11, marginTop: 2 },
  tabs: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: 14, padding: 4, marginTop: 16, marginBottom: 14 },
  tab: { flex: 1, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  tabT: { color: colors.muted, fontWeight: '800', fontSize: 13 },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 30 },
});
