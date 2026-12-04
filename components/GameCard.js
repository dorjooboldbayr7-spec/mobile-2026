// Neg togloltiin kart (Home, Live 2-t ijil design)
import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { sportIcon } from '../liveSports';

const LIVE = '#2BD47D'; // live = nogoon
const SOON = '#8B8BFF'; // udahgui = tsenher

const timeText = (iso) => {
  const d = new Date(iso);
  if (isNaN(d)) return '';
  const pad = (n) => String(n).padStart(2, '0');
  const today = new Date();
  const same = d.toDateString() === today.toDateString();
  return (same ? 'Today ' : d.getMonth() + 1 + '/' + d.getDate() + ' ') + pad(d.getHours()) + ':' + pad(d.getMinutes());
};

export function StatusPill({ g, light }) {
  if (g.state === 'in')
    return (
      <View style={[s.pill, { backgroundColor: light ? 'rgba(255,255,255,0.18)' : 'rgba(43,212,125,0.14)' }]}>
        <View style={[s.dot, { backgroundColor: light ? '#fff' : LIVE }]} />
        <Text style={[s.pillT, { color: light ? '#fff' : LIVE }]}>LIVE  {g.detail}</Text>
      </View>
    );
  if (g.state === 'post')
    return (
      <View style={[s.pill, { backgroundColor: light ? 'rgba(255,255,255,0.18)' : 'rgba(138,144,184,0.14)' }]}>
        <Text style={[s.pillT, { color: light ? '#fff' : colors.muted }]}>{g.detail || 'Final'}</Text>
      </View>
    );
  return (
    <View style={[s.pill, { backgroundColor: light ? 'rgba(255,255,255,0.18)' : 'rgba(139,139,255,0.14)' }]}>
      <Ionicons name="time-outline" size={12} color={light ? '#fff' : SOON} />
      <Text style={[s.pillT, { color: light ? '#fff' : SOON, marginLeft: 4 }]}>{timeText(g.date) || g.detail}</Text>
    </View>
  );
}

const Logo = ({ uri, size = 30 }) =>
  uri ? (
    <Image source={{ uri }} style={{ width: size, height: size }} resizeMode="contain" />
  ) : (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.border }} />
  );

function TeamRow({ t, other, g }) {
  const lose = g.state === 'post' && other.winner;
  const win = g.state === 'post' && t.winner;
  return (
    <View style={s.teamRow}>
      <Logo uri={t.logo} />
      <Text style={[s.team, lose && { color: colors.muted }]} numberOfLines={1}>{t.name}</Text>
      {win && <Ionicons name="caret-back" size={12} color="#fff" style={{ marginRight: 4 }} />}
      <Text style={[s.score, lose && { color: colors.muted }]}>{g.state === 'pre' ? '' : t.score}</Text>
    </View>
  );
}

export default function GameCard({ g, starred, onStar, onPress }) {
  return (
    <TouchableOpacity activeOpacity={0.85} onPress={onPress} disabled={!onPress} style={s.card}>
      <View style={s.head}>
        <Ionicons name={sportIcon(g.sport)} size={13} color={colors.muted} />
        <Text style={s.lg} numberOfLines={1}>{g.league}</Text>
        <View style={{ flex: 1 }} />
        <StatusPill g={g} />
        {onStar && (
          <TouchableOpacity onPress={onStar} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} style={{ marginLeft: 10 }}>
            <Ionicons name={starred ? 'star' : 'star-outline'} size={18} color={starred ? '#F2B01E' : colors.muted} />
          </TouchableOpacity>
        )}
      </View>
      <TeamRow t={g.away} other={g.home} g={g} />
      <TeamRow t={g.home} other={g.away} g={g} />
    </TouchableOpacity>
  );
}

// Home deerh tom kart
export function FeaturedCard({ g, starred, onStar, onPress }) {
  const Side = ({ t }) => (
    <View style={s.fSide}>
      <View style={s.fLogo}><Logo uri={t.logo} size={44} /></View>
      <Text style={s.fName} numberOfLines={2}>{t.name}</Text>
    </View>
  );
  return (
    <TouchableOpacity activeOpacity={0.9} onPress={onPress} disabled={!onPress}>
    <LinearGradient colors={['#4B4BE0', '#2A2A9E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.feat}>
      <View style={s.fTop}>
        <Text style={s.fLg}>{g.league}</Text>
        {onStar && (
          <TouchableOpacity onPress={onStar} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons name={starred ? 'star' : 'star-outline'} size={20} color={starred ? '#F2B01E' : '#fff'} />
          </TouchableOpacity>
        )}
      </View>
      <View style={s.fMid}>
        <Side t={g.away} />
        <View style={{ alignItems: 'center', minWidth: 96 }}>
          {g.state === 'pre' ? (
            <Text style={s.fVs}>VS</Text>
          ) : (
            <Text style={s.fScore}>{g.away.score} - {g.home.score}</Text>
          )}
          <View style={{ marginTop: 6 }}><StatusPill g={g} light /></View>
        </View>
        <Side t={g.home} />
      </View>
      {!!onPress && <Text style={s.fMore}>Highlights & events  ›</Text>}
    </LinearGradient>
    </TouchableOpacity>
  );
}

// Togloltiin huudasnii jijig onoonii mur (neg mur)
export function ScoreBar({ g }) {
  const Team = ({ t, right }) => (
    <View style={[s.bTeam, right && { flexDirection: 'row-reverse' }]}>
      <Logo uri={t.logo} size={22} />
      <Text style={[s.bAbbr, right ? { marginRight: 6 } : { marginLeft: 6 }]} numberOfLines={1}>{t.abbr || t.name}</Text>
      <View style={{ flex: 1 }} />
      <Text style={[s.bScore, g.state === 'post' && !t.winner && { color: colors.muted }]}>{g.state === 'pre' ? '' : t.score}</Text>
    </View>
  );
  return (
    <View style={s.bar}>
      <Team t={g.away} />
      <View style={{ paddingHorizontal: 8 }}><StatusPill g={g} /></View>
      <Team t={g.home} right />
    </View>
  );
}

// Busad live togloom (jijig, hajuu tiish guilgene)
export function MiniCard({ g, onPress }) {
  const Row = ({ t }) => (
    <View style={s.mRow}>
      <Logo uri={t.logo} size={18} />
      <Text style={s.mAbbr} numberOfLines={1}>{t.abbr || t.name}</Text>
      <Text style={s.mScore}>{g.state === 'pre' ? '' : t.score}</Text>
    </View>
  );
  return (
    <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={s.mini}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
        <Text style={s.mLg} numberOfLines={1}>{g.league}</Text>
      </View>
      <Row t={g.away} />
      <Row t={g.home} />
      <View style={{ marginTop: 8, alignSelf: 'flex-start' }}><StatusPill g={g} /></View>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 14, marginBottom: 10 },
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 6 },
  lg: { color: colors.muted, fontSize: 12, fontWeight: '600', flexShrink: 1 },
  pill: { flexDirection: 'row', alignItems: 'center', borderRadius: 20, paddingHorizontal: 9, paddingVertical: 3 },
  dot: { width: 6, height: 6, borderRadius: 3, marginRight: 6 },
  pillT: { fontSize: 11, fontWeight: '800' },
  teamRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 5 },
  team: { flex: 1, color: '#fff', fontWeight: '600', fontSize: 15, marginLeft: 12 },
  score: { color: '#fff', fontWeight: '800', fontSize: 18, minWidth: 36, textAlign: 'right' },
  feat: { borderRadius: 20, padding: 18 },
  fTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  fLg: { color: '#D7DAFF', fontSize: 13, fontWeight: '700' },
  fMid: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  fSide: { flex: 1, alignItems: 'center' },
  fLogo: { width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  fName: { color: '#fff', fontWeight: '700', fontSize: 13, textAlign: 'center', marginTop: 8 },
  fScore: { color: '#fff', fontSize: 34, fontWeight: '800' },
  fVs: { color: '#fff', fontSize: 26, fontWeight: '800' },
  bar: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: colors.border, paddingVertical: 10, marginBottom: 4 },
  bTeam: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  bAbbr: { color: '#fff', fontWeight: '700', fontSize: 13 },
  bScore: { color: '#fff', fontWeight: '800', fontSize: 18 },
  mini: { width: 150, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 10 },
  mLg: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  mRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 3 },
  mAbbr: { flex: 1, color: '#fff', fontWeight: '700', fontSize: 13, marginLeft: 8 },
  mScore: { color: '#fff', fontWeight: '800', fontSize: 14 },
  fMore: { color: '#D7DAFF', fontSize: 12, fontWeight: '700', textAlign: 'center', marginTop: 14 },
});
