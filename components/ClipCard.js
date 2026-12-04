// Video kart: zurag (durslel) haragdana, darahad tuun dotor duutai toglono
import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { mmss, ago, sportIcon } from '../liveSports';
import VideoPlayer from './VideoPlayer';

// item: { id, title, thumb, duration?, league?, sport?, published? }
// state: null | 'loading' | { mp4 } | 'error'
export default function ClipCard({ item, state, onPlay, badge, big = true }) {
  const playing = state && typeof state === 'object' && state.mp4;
  return (
    <View style={[s.card, !big && { width: 260 }]}>
      <View style={s.media}>
        {playing ? (
          <VideoPlayer key={state.mp4} uri={state.mp4} style={s.fill} />
        ) : (
          <TouchableOpacity activeOpacity={0.9} onPress={onPlay} style={s.fill}>
            {item.thumb ? <Image source={{ uri: item.thumb }} style={s.fill} /> : <View style={[s.fill, { backgroundColor: colors.border }]} />}
            <LinearGradient colors={['rgba(0,0,0,0.05)', 'rgba(0,0,0,0.55)']} style={s.cover} />
            <View style={s.center}>
              {state === 'loading' ? (
                <ActivityIndicator color="#fff" size="large" />
              ) : (
                <View style={[s.play, !big && { width: 48, height: 48, borderRadius: 24 }]}>
                  <Ionicons name="play" size={big ? 30 : 22} color="#fff" style={{ marginLeft: 3 }} />
                </View>
              )}
            </View>
            {!!badge && (
              <View style={s.badge}>
                <Ionicons name="videocam" size={12} color="#fff" />
                <Text style={s.badgeT}>{badge}</Text>
              </View>
            )}
            {!!item.duration && <Text style={s.dur}>{mmss(item.duration)}</Text>}
            {state === 'error' && <Text style={s.errT}>Video togluulj chadsangui</Text>}
          </TouchableOpacity>
        )}
      </View>
      <View style={s.info}>
        {(!!item.league || !!item.published) && (
          <View style={s.metaRow}>
            {!!item.sport && <Ionicons name={sportIcon(item.sport)} size={12} color={colors.muted} />}
            <Text style={s.meta} numberOfLines={1}>
              {[item.league, item.published ? ago(item.published) : ''].filter(Boolean).join('  ·  ')}
            </Text>
          </View>
        )}
        <Text style={[s.title, !big && { fontSize: 13 }]} numberOfLines={2}>{item.title}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: colors.border, marginBottom: 14 },
  media: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000' },
  fill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  cover: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  play: { width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(91,91,240,0.92)', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)' },
  badge: { position: 'absolute', left: 10, top: 10, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  badgeT: { color: '#fff', fontSize: 11, fontWeight: '800' },
  dur: { position: 'absolute', right: 10, bottom: 10, color: '#fff', fontSize: 12, fontWeight: '700', backgroundColor: 'rgba(0,0,0,0.65)', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  errT: { position: 'absolute', bottom: 10, left: 10, color: '#FFB3C0', fontWeight: '700' },
  info: { padding: 12 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  meta: { color: colors.muted, fontSize: 12, flexShrink: 1 },
  title: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
