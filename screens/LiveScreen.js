import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { SPORTS, fetchGames } from '../liveSports';
import GameCard from '../components/GameCard';

const REFRESH_MS = 20000; // 20 sekund tutamd shinechlegdene
const hhmmss = (d) => d.toTimeString().slice(0, 8);

// embedded = Home-iin "Live" tab dotor (SafeArea, back tovch heregguy)
export default function LiveScreen({ onBack, embedded, onOpenGame, favSports }) {
  // Durtai sport ehend ("For You")
  const fav = favSports && favSports.length ? favSports : null;
  const favKey = fav ? fav.join(',') : '';
  const chipList = fav
    ? [{ key: 'foryou', label: 'For You', icon: 'star' }, ...SPORTS.filter((x) => fav.includes(x.key)), ...SPORTS.filter((x) => !fav.includes(x.key))]
    : SPORTS;
  const keyOf = (k) => (k === 'foryou' ? fav : k);
  const [sport, setSport] = useState(favSports && favSports.length ? 'foryou' : 'all');
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState('');
  const [updated, setUpdated] = useState(null);
  const seq = useRef(0);

  const load = useCallback(async (key, quiet) => {
    const my = ++seq.current;
    if (!quiet) setLoading(true);
    try {
      const g = await fetchGames(keyOf(key));
      if (my !== seq.current) return;
      setGames(g);
      setErr('');
      setUpdated(new Date());
    } catch (e) {
      if (my === seq.current) setErr(e.message || 'Aldaa garlaa');
    }
    if (my === seq.current) {
      setLoading(false);
      setRefreshing(false);
    }
    // eslint-disable-next-line
  }, [favKey]);

  useEffect(() => {
    load(sport, false);
    const t = setInterval(() => load(sport, true), REFRESH_MS);
    return () => {
      seq.current++;
      clearInterval(t);
    };
  }, [sport, load]);

  const live = games.filter((g) => g.state === 'in');
  const soon = games.filter((g) => g.state === 'pre');
  const done = games.filter((g) => g.state === 'post');

  const Section = ({ title, list, dot }) =>
    list.length === 0 ? null : (
      <View>
        <View style={s.secHead}>
          {dot && <View style={s.secDot} />}
          <Text style={s.h2}>{title}</Text>
          <Text style={s.count}>{list.length}</Text>
        </View>
        {list.map((g) => <GameCard key={g.id} g={g} onPress={onOpenGame ? () => onOpenGame(g) : undefined} />)}
      </View>
    );

  const Root = embedded ? View : SafeAreaView;
  return (
    <Root style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={s.head}>
        {onBack && (
          <TouchableOpacity onPress={onBack} style={[s.round, { marginRight: 12 }]}>
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </TouchableOpacity>
        )}
        <View style={{ flex: 1 }}>
          <Text style={s.title}>Live Sports</Text>
          <Text style={s.upd}>{updated ? 'Updated ' + hhmmss(updated) + ' · auto 20s' : 'Loading...'}</Text>
        </View>
        <TouchableOpacity onPress={() => load(sport, false)} style={s.round}>
          <Ionicons name="refresh" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
          {chipList.map((x) => {
            const on = sport === x.key;
            return (
              <TouchableOpacity key={x.key} onPress={() => setSport(x.key)} style={[s.chip, on && s.chipOn]}>
                <Ionicons name={x.icon} size={14} color={on ? '#fff' : colors.muted} />
                <Text style={[s.chipT, on && { color: '#fff', fontWeight: '700' }]}>{x.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={refreshing} tintColor="#fff" onRefresh={() => { setRefreshing(true); load(sport, true); }} />}
      >
        {!!err && <Text style={s.err}>{err}</Text>}
        {loading && games.length === 0 ? (
          <ActivityIndicator color="#fff" style={{ marginVertical: 40 }} />
        ) : (
          <>
            {live.length === 0 && <Text style={s.none}>Odoo live togloom alga. Daraagiin togloomuud doosh.</Text>}
            <Section title="Live now" list={live} dot />
            <Section title="Upcoming" list={soon} />
            <Section title="Finished" list={done} />
            {games.length === 0 && !err && <Text style={s.none}>Ene sportoor togloom alga.</Text>}
          </>
        )}
      </ScrollView>
    </Root>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12 },
  round: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  title: { color: '#fff', fontSize: 24, fontWeight: '800' },
  upd: { color: colors.muted, fontSize: 12, marginTop: 2 },
  chips: { paddingHorizontal: 16, paddingBottom: 6, gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, borderRadius: 20, paddingHorizontal: 14, height: 36 },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipT: { color: colors.muted, marginLeft: 6 },
  secHead: { flexDirection: 'row', alignItems: 'center', marginTop: 14, marginBottom: 10 },
  secDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#2BD47D', marginRight: 8 },
  h2: { color: '#fff', fontSize: 17, fontWeight: '700' },
  count: { color: colors.muted, fontSize: 13, marginLeft: 8, fontWeight: '600' },
  none: { color: colors.muted, marginVertical: 12 },
  err: { color: '#FFB3C0', marginBottom: 10 },
});
