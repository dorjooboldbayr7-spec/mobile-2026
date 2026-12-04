// Burtguulsnii daraa: 1) durtai sport  2) durtai bag
import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator, Image, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { SPORTS, TEAM_LEAGUES, fetchTeams } from '../liveSports';

const ALL = SPORTS.filter((x) => x.key !== 'all');

export default function OnboardingScreen({ name, initial, onDone }) {
  const [step, setStep] = useState(1);
  const [sports, setSports] = useState((initial && initial.sports) || []);
  const [teams, setTeams] = useState((initial && initial.teams) || []);
  const [sp, setSp] = useState(null); // 2-r alhamd songoson sport
  const [lg, setLg] = useState(null); // league path
  const [cache, setCache] = useState({}); // path -> teams
  const [q, setQ] = useState('');

  const teamSports = sports.filter((k) => TEAM_LEAGUES[k]);

  const toggleSport = (k) => setSports((a) => (a.includes(k) ? a.filter((x) => x !== k) : [...a, k]));
  const toggleTeam = (t) =>
    setTeams((a) => (a.some((x) => x.key === t.key) ? a.filter((x) => x.key !== t.key) : [...a, { key: t.key, id: t.id, path: t.path, name: t.name, abbr: t.abbr, logo: t.logo, color: t.color }]));

  const next = () => {
    if (teamSports.length === 0) return finish();
    setSp(teamSports[0]);
    setStep(2);
  };
  const finish = () => onDone({ sports: sports.length ? sports : ALL.map((x) => x.key), teams });

  // sport soligdohod ehnii ligiig songono
  useEffect(() => {
    if (sp && TEAM_LEAGUES[sp]) setLg(TEAM_LEAGUES[sp][0][0]);
    setQ('');
  }, [sp]);

  // ligiin bagiig achaalna
  useEffect(() => {
    if (!lg || cache[lg]) return;
    fetchTeams(lg)
      .then((r) => setCache((c) => ({ ...c, [lg]: r })))
      .catch(() => setCache((c) => ({ ...c, [lg]: 'error' })));
  }, [lg, cache]);

  const list = lg && Array.isArray(cache[lg]) ? cache[lg].filter((t) => !q || (t.name + ' ' + t.abbr).toLowerCase().includes(q.toLowerCase())) : [];

  return (
    <LinearGradient colors={['#0E1250', '#070A24', '#04061A']} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={s.top}>
          {step === 2 ? (
            <TouchableOpacity onPress={() => setStep(1)} style={s.round}><Ionicons name="arrow-back" size={22} color="#fff" /></TouchableOpacity>
          ) : (
            <View style={{ width: 40 }} />
          )}
          <View style={s.steps}>
            <View style={[s.stepDot, { backgroundColor: colors.primary }]} />
            <View style={[s.stepDot, step === 2 && { backgroundColor: colors.primary }]} />
          </View>
          <TouchableOpacity onPress={step === 1 ? next : finish}><Text style={s.skip}>Skip</Text></TouchableOpacity>
        </View>

        {step === 1 ? (
          <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 120 }}>
            <Text style={s.title}>Welcome{name ? ', ' + name.split(' ')[0] : ''}!</Text>
            <Text style={s.sub}>Ali sportiig dagadag ve? Olniig songoj bolno.</Text>
            <View style={s.grid}>
              {ALL.map((x) => {
                const on = sports.includes(x.key);
                return (
                  <TouchableOpacity key={x.key} activeOpacity={0.85} onPress={() => toggleSport(x.key)} style={[s.tile, on && s.tileOn]}>
                    <View style={[s.tileIcon, on && { backgroundColor: colors.primary }]}>
                      <Ionicons name={x.icon} size={30} color="#fff" />
                    </View>
                    <Text style={s.tileT}>{x.label}</Text>
                    <Text style={s.tileS} numberOfLines={1}>{x.leagues.map((l) => l[1]).slice(0, 2).join(', ')}</Text>
                    {on && <View style={s.check}><Ionicons name="checkmark" size={14} color="#fff" /></View>}
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
        ) : (
          <View style={{ flex: 1 }}>
            <View style={{ paddingHorizontal: 20 }}>
              <Text style={s.title}>Durtai bagaa songo</Text>
              <Text style={s.sub}>{teams.length ? teams.length + ' bag songoson' : 'Tednii togloltiig ehend ni haruulna'}</Text>
            </View>
            {/* sport */}
            <View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
                {teamSports.map((k) => {
                  const x = SPORTS.find((y) => y.key === k);
                  const on = sp === k;
                  return (
                    <TouchableOpacity key={k} onPress={() => setSp(k)} style={[s.chip, on && s.chipOn]}>
                      <Ionicons name={x.icon} size={14} color="#fff" />
                      <Text style={[s.chipT, on && { fontWeight: '800' }]}>{x.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
            {/* liga */}
            {sp && TEAM_LEAGUES[sp].length > 1 && (
              <View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[s.chips, { paddingTop: 0 }]}>
                  {TEAM_LEAGUES[sp].map(([p, n]) => (
                    <TouchableOpacity key={p} onPress={() => { setLg(p); setQ(''); }} style={[s.lgChip, lg === p && s.lgOn]}>
                      <Text style={[s.lgT, lg === p && { color: '#fff' }]}>{n}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
            <View style={s.search}>
              <Ionicons name="search" size={18} color={colors.muted} />
              <TextInput value={q} onChangeText={setQ} placeholder="Bag haih" placeholderTextColor="#5A6190" style={s.searchIn} autoCorrect={false} />
            </View>
            <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120 }}>
              {!cache[lg] && <ActivityIndicator color="#fff" style={{ marginTop: 30 }} />}
              {cache[lg] === 'error' && <Text style={s.sub}>Bagiin jagsaalt achaalj chadsangui.</Text>}
              <View style={s.teamGrid}>
                {list.map((t) => {
                  const on = teams.some((x) => x.key === t.key);
                  return (
                    <TouchableOpacity key={t.key} activeOpacity={0.85} onPress={() => toggleTeam(t)} style={[s.team, on && { borderColor: colors.primary, backgroundColor: 'rgba(91,91,240,0.18)' }]}>
                      {t.logo ? <Image source={{ uri: t.logo }} style={s.teamLogo} /> : <View style={[s.teamLogo, { borderRadius: 24, backgroundColor: colors.border }]} />}
                      <Text style={s.teamT} numberOfLines={2}>{t.name}</Text>
                      {on && <View style={s.check}><Ionicons name="checkmark" size={14} color="#fff" /></View>}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
          </View>
        )}

        <View style={s.footer}>
          <TouchableOpacity
            activeOpacity={0.85}
            disabled={step === 1 && sports.length === 0}
            onPress={step === 1 ? next : finish}
            style={[s.btn, step === 1 && sports.length === 0 && { opacity: 0.5 }]}
          >
            <Text style={s.btnT}>{step === 1 ? (sports.length ? 'Continue (' + sports.length + ')' : 'Sport songono uu') : 'Done'}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 6, paddingBottom: 10 },
  round: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  steps: { flexDirection: 'row', gap: 6 },
  stepDot: { width: 28, height: 5, borderRadius: 3, backgroundColor: colors.border },
  skip: { color: colors.muted, fontWeight: '700', width: 40, textAlign: 'right' },
  title: { color: '#fff', fontSize: 28, fontWeight: '800' },
  sub: { color: colors.muted, fontSize: 14, marginTop: 6, marginBottom: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  tile: { width: '48%', backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.border, borderRadius: 18, padding: 16 },
  tileOn: { borderColor: colors.primary, backgroundColor: 'rgba(91,91,240,0.15)' },
  tileIcon: { width: 54, height: 54, borderRadius: 27, backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  tileT: { color: '#fff', fontSize: 16, fontWeight: '800' },
  tileS: { color: colors.muted, fontSize: 12, marginTop: 2 },
  check: { position: 'absolute', top: 10, right: 10, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  chips: { paddingHorizontal: 20, paddingVertical: 8, gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 18, paddingHorizontal: 14, height: 36 },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipT: { color: '#fff' },
  lgChip: { paddingHorizontal: 12, height: 30, borderRadius: 15, justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  lgOn: { backgroundColor: colors.border },
  lgT: { color: colors.muted, fontWeight: '700', fontSize: 12 },
  search: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginVertical: 8, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 12, height: 44 },
  searchIn: { flex: 1, color: '#fff', marginLeft: 8, fontSize: 15 },
  teamGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, marginTop: 6 },
  team: { width: '31.5%', alignItems: 'center', backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.border, borderRadius: 14, paddingVertical: 14, paddingHorizontal: 6 },
  teamLogo: { width: 48, height: 48 },
  teamT: { color: '#fff', fontSize: 12, fontWeight: '600', textAlign: 'center', marginTop: 8, minHeight: 30 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 20, paddingBottom: 34, backgroundColor: 'rgba(4,6,26,0.92)' },
  btn: { backgroundColor: colors.primary, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center' },
  btnT: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
