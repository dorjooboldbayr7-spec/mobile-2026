// Togloch deer darahad: zurag + huviin medeelel + ulirliin statistik
import React, { useEffect, useState } from 'react';
import { View, Text, Image, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator, Modal } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { fetchAthlete } from '../liveSports';

export default function PlayerSheet({ path, player, onClose }) {
  const [a, setA] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!player) return;
    let on = true;
    setA(null);
    setErr('');
    fetchAthlete(path, player.id)
      .then((r) => on && setA(r))
      .catch(() => on && setErr('Medeelel achaalj chadsangui'));
    return () => {
      on = false;
    };
  }, [path, player]);

  const photo = (a && a.headshot) || (player && player.headshot);
  const top = (a && a.teamColor) || colors.primary;

  return (
    <Modal visible={!!player} animationType="slide" transparent onRequestClose={onClose}>
      <View style={s.backdrop}>
        <TouchableOpacity style={{ flex: 1 }} onPress={onClose} />
        <View style={s.sheet}>
          <LinearGradient colors={[top, colors.card]} style={s.hero}>
            <TouchableOpacity onPress={onClose} style={s.close}>
              <Ionicons name="close" size={22} color="#fff" />
            </TouchableOpacity>
            {a && a.teamLogo && <Image source={{ uri: a.teamLogo }} style={s.bgLogo} />}
            <View style={s.heroRow}>
              {photo ? (
                <Image source={{ uri: photo }} style={s.photo} resizeMode="cover" />
              ) : (
                <View style={[s.photo, s.noPhoto]}><Ionicons name="person" size={60} color={colors.muted} /></View>
              )}
              <View style={{ flex: 1, marginLeft: 14, paddingBottom: 14 }}>
                <Text style={s.jersey}>{(a && a.jersey) || ''} {a && a.position ? '· ' + a.position : player && player.pos ? '· ' + player.pos : ''}</Text>
                <Text style={s.name}>{(a && a.name) || (player && player.name)}</Text>
              </View>
            </View>
          </LinearGradient>

          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
            {!a && !err && <ActivityIndicator color="#fff" style={{ marginVertical: 30 }} />}
            {!!err && <Text style={{ color: '#FFB3C0' }}>{err}</Text>}
            {a && (
              <>
                {a.stats.length > 0 && (
                  <>
                    <Text style={s.h}>{a.statsTitle}</Text>
                    <View style={s.stats}>
                      {a.stats.map((x) => (
                        <View key={x.label} style={s.stat}>
                          <Text style={s.statV}>{x.value}</Text>
                          <Text style={s.statL}>{x.label}</Text>
                          {!!x.rank && <Text style={s.rank}>{x.rank}</Text>}
                        </View>
                      ))}
                    </View>
                  </>
                )}
                <Text style={s.h}>Profile</Text>
                <View style={s.info}>
                  {a.info.map(([k, v], i) => (
                    <View key={k} style={[s.row, i > 0 && { borderTopWidth: 1, borderColor: colors.border }]}>
                      <Text style={s.k}>{k}</Text>
                      <Text style={s.v}>{String(v)}</Text>
                    </View>
                  ))}
                </View>
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: { height: '82%', backgroundColor: colors.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' },
  hero: { height: 190, paddingHorizontal: 16, justifyContent: 'flex-end' },
  close: { position: 'absolute', right: 14, top: 14, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center', zIndex: 2 },
  bgLogo: { position: 'absolute', right: -20, top: 10, width: 170, height: 170, opacity: 0.18 },
  heroRow: { flexDirection: 'row', alignItems: 'flex-end' },
  photo: { width: 140, height: 104 },
  noPhoto: { alignItems: 'center', justifyContent: 'center' },
  jersey: { color: 'rgba(255,255,255,0.8)', fontWeight: '700', fontSize: 13 },
  name: { color: '#fff', fontSize: 24, fontWeight: '800', marginTop: 2 },
  h: { color: '#fff', fontSize: 15, fontWeight: '800', marginTop: 10, marginBottom: 10 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stat: { width: '31%', backgroundColor: colors.card, borderRadius: 12, borderWidth: 1, borderColor: colors.border, paddingVertical: 12, alignItems: 'center' },
  statV: { color: '#fff', fontSize: 20, fontWeight: '800' },
  statL: { color: colors.muted, fontSize: 11, fontWeight: '700', marginTop: 2 },
  rank: { color: '#8B8BFF', fontSize: 10, marginTop: 2 },
  info: { backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12 },
  k: { color: colors.muted, fontSize: 14 },
  v: { color: '#fff', fontSize: 14, fontWeight: '600', flexShrink: 1, textAlign: 'right', marginLeft: 12 },
});
