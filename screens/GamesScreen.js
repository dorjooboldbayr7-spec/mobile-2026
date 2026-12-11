// Games tab: togloom togloj point tsugluulna (daraagiin alhamd togloom bur nemegdene)
import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import QuizScreen from './QuizScreen';
import ThreePointScreen from './ThreePointScreen';
import StreetFootballScreen from './StreetFootballScreen';
import FreeKickScreen from './FreeKickScreen';
import { PenaltyKing, TriviaBattle } from './DuelScreens';
import TicketScreen from './TicketScreen';
import PointShopScreen from './PointShopScreen';
import { MissionsCard } from '../components/ProgressUI';
import GameCard from '../components/GameCard';
import { fetchGames } from '../liveSports';
import { ActivityIndicator, Modal } from 'react-native';
import { getWallet } from '../points';

const GAMES = [
  { key: '3pt', title: '3-Point Contest', sub: 'Curry, Durant, Kobe, LeBron · 2K shot meter, money ball', icon: 'basketball', colors: ['#F2994A', '#B5441F'], tag: 'NBA', pts: 'up to +100 pts' },
  { key: 'football', title: 'Ultimate 3v3', sub: 'Messi, Ronaldo, Mbappé... 3-aa songo · FIFA dureem', icon: 'football', colors: ['#2BD47D', '#147A48'], tag: 'FOOTBALL', pts: '+40 pts / win' },
  { key: 'freekick', title: 'Free Kick Challenge', sub: 'Huruugaa guilgej muruulj tsohi · hanyg dav', icon: 'flash', colors: ['#F2B01E', '#B5701F'], tag: 'SKILL', pts: '+10 pts / onoo' },
  { key: 'quiz', title: 'Sports Quiz', sub: 'NBA, hulbumbug, NFL... asuult hariult', icon: 'help-circle', colors: ['#7B6CFF', '#3B2FB0'], tag: 'QUIZ', pts: '+10 pts / asuult' },
];

export default function GamesScreen({ uid, favSports = [], onHome }) {
  const [view, setView] = useState(null); // null | 'quiz' | '3pt' | 'tickets'
  const [upcoming, setUpcoming] = useState(null);
  const [tixGame, setTixGame] = useState(null);
  const [points, setPoints] = useState(0);
  const [shop, setShop] = useState(false);

  useEffect(() => {
    getWallet(uid).then((w) => setPoints(w.points));
  }, [uid, view]);

  const open = (g) => setView(g.key);

  // Arena tasalbar: ehleegui (udahgui) togloltuud
  const openTickets = () => {
    setView('tickets');
    setUpcoming(null);
    fetchGames(favSports.length ? favSports : 'all')
      .then((g) => setUpcoming(g.filter((x) => x.state === 'pre').slice(0, 20)))
      .catch(() => setUpcoming([]));
  };

  if (view === 'tickets')
    return (
      <View style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 30 }}>
          <TouchableOpacity onPress={() => setView(null)} style={s.back}><Ionicons name="arrow-back" size={22} color="#fff" /></TouchableOpacity>
          <Text style={s.title}>Arena Tickets</Text>
          <Text style={s.sub}>Togloltoo songood arena-d suudlaa songono · 360-aar harj shuud hudaldaj avna</Text>
          {!upcoming ? <ActivityIndicator color="#fff" style={{ marginTop: 30 }} /> : upcoming.length === 0 ? <Text style={s.sub}>Udahgui boloh togloom alga.</Text> : upcoming.map((g) => <GameCard key={g.id} g={g} onPress={() => setTixGame(g)} />)}
        </ScrollView>
        <Modal visible={!!tixGame} animationType="slide" onRequestClose={() => setTixGame(null)}>
          {tixGame && <TicketScreen game={tixGame} uid={uid} onBack={() => { setTixGame(null); getWallet(uid).then((w) => setPoints(w.points)); }} onDone={() => { setTixGame(null); setView(null); if (onHome) onHome(); }} />}
        </Modal>
      </View>
    );

  if (view === 'freekick') return <FreeKickScreen uid={uid} onBack={() => setView(null)} onPoints={setPoints} />;
  if (view === 'penking') return <PenaltyKing onBack={() => setView(null)} />;
  if (view === 'trivia') return <TriviaBattle onBack={() => setView(null)} />;
  if (view === 'football') return <StreetFootballScreen uid={uid} onBack={() => setView(null)} onPoints={setPoints} />;
  if (view === '3pt') return <ThreePointScreen uid={uid} onBack={() => setView(null)} onPoints={setPoints} />;
  if (view === 'quiz') return <QuizScreen uid={uid} favSports={favSports} onBack={() => setView(null)} onPoints={setPoints} />;

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 30 }} showsVerticalScrollIndicator={false}>
      <Text style={s.title}>Games</Text>
      <Text style={s.sub}>Togloj point tsugluul · point-oor LIVE uzne</Text>

      <TouchableOpacity activeOpacity={0.9} onPress={() => setShop(true)}>
      <LinearGradient colors={['#4B4BE0', '#2A2A9E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.wallet}>
        <View style={s.coin}><Ionicons name="trophy" size={26} color="#F2B01E" /></View>
        <View style={{ flex: 1, marginLeft: 14 }}>
          <Text style={s.walletL}>My points</Text>
          <Text style={s.walletV}>{points.toLocaleString()} pts</Text>
        </View>
        <View style={s.getPts}><Ionicons name="add" size={16} color="#05071A" /><Text style={s.getPtsT}>Get points</Text></View>
      </LinearGradient>
      </TouchableOpacity>
      <Modal visible={shop} animationType="slide" onRequestClose={() => setShop(false)}>
        <PointShopScreen uid={uid} onBack={() => setShop(false)} onChange={setPoints} onPlayGames={() => setShop(false)} />
      </Modal>
      <MissionsCard uid={uid} onPoints={setPoints} refresh={String(view) + points} />

      <TouchableOpacity activeOpacity={0.9} onPress={openTickets} style={{ marginTop: 14 }}>
        <LinearGradient colors={['#F2B01E', '#B5791F']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.tix}>
          <Ionicons name="ticket" size={30} color="#05071A" />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={s.tixT}>Arena Tickets</Text>
            <Text style={s.tixS}>Arena-d suudlaa 360-aar harj hudaldaj av</Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color="#05071A" />
        </LinearGradient>
      </TouchableOpacity>

      <Text style={s.h2}>Play & earn</Text>
      {GAMES.map((g) => (
        <TouchableOpacity key={g.key} activeOpacity={0.9} onPress={() => open(g)} style={{ marginBottom: 14 }}>
          <LinearGradient colors={g.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.card}>
            <Ionicons name={g.icon} size={120} color="rgba(255,255,255,0.15)" style={s.bgIcon} />
            <View style={s.tag}><Text style={s.tagT}>{g.tag}</Text></View>
            <Text style={s.cardT}>{g.title}</Text>
            <Text style={s.cardS}>{g.sub}</Text>
            <View style={s.row}>
              <View style={s.pts}><Ionicons name="trophy" size={13} color="#F2B01E" /><Text style={s.ptsT}>{g.pts}</Text></View>
              <View style={s.play}><Text style={s.playT}>Play</Text><Ionicons name="play" size={14} color="#0B0F2E" /></View>
            </View>
          </LinearGradient>
        </TouchableOpacity>
      ))}

      <Text style={s.h2}>2 players · 1 phone</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {[
          ['penking', 'Penalty King', 'Eeljilj torguuli', 'football', ['#2F6BFF', '#E8344E']],
          ['trivia', 'Trivia Battle', 'Hen ni hurdan ve', 'flash', ['#7B6CFF', '#2BD47D']],
        ].map(([k, t, sub, ic, cl]) => (
          <TouchableOpacity key={k} activeOpacity={0.9} onPress={() => setView(k)} style={{ flex: 1 }}>
            <LinearGradient colors={cl} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.duo}>
              <Ionicons name={ic} size={26} color="#fff" />
              <Text style={s.duoT}>{t}</Text>
              <Text style={s.duoS}>{sub}</Text>
              <View style={s.vsTag}><Ionicons name="people" size={12} color="#fff" /><Text style={s.vsTagT}>2P</Text></View>
            </LinearGradient>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  title: { color: '#fff', fontSize: 26, fontWeight: '800' },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  tix: { flexDirection: 'row', alignItems: 'center', borderRadius: 18, padding: 16 },
  tixT: { color: '#05071A', fontSize: 18, fontWeight: '900' },
  tixS: { color: 'rgba(5,7,26,0.75)', fontSize: 12, marginTop: 2 },
  sub: { color: colors.muted, fontSize: 13, marginTop: 4, marginBottom: 16 },
  wallet: { flexDirection: 'row', alignItems: 'center', borderRadius: 18, padding: 16 },
  coin: { width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(0,0,0,0.25)', alignItems: 'center', justifyContent: 'center' },
  duo: { borderRadius: 18, padding: 14, minHeight: 120 },
  duoT: { color: '#fff', fontWeight: '900', fontSize: 16, marginTop: 8 },
  duoS: { color: 'rgba(255,255,255,0.85)', fontSize: 12, marginTop: 2 },
  vsTag: { position: 'absolute', top: 10, right: 10, flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 },
  vsTagT: { color: '#fff', fontWeight: '900', fontSize: 10 },
  getPts: { flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: '#F2B01E', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6 },
  getPtsT: { color: '#05071A', fontWeight: '900', fontSize: 12 },
  walletL: { color: '#D7DAFF', fontSize: 13, fontWeight: '600' },
  walletV: { color: '#fff', fontSize: 26, fontWeight: '800', marginTop: 2 },
  h2: { color: '#fff', fontSize: 17, fontWeight: '700', marginTop: 22, marginBottom: 12 },
  card: { borderRadius: 20, padding: 18, overflow: 'hidden', minHeight: 170 },
  bgIcon: { position: 'absolute', right: -14, top: -10 },
  tag: { alignSelf: 'flex-start', backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  tagT: { color: '#fff', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  cardT: { color: '#fff', fontSize: 22, fontWeight: '800', marginTop: 10 },
  cardS: { color: 'rgba(255,255,255,0.85)', fontSize: 13, marginTop: 4, maxWidth: '85%' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 },
  pts: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5 },
  ptsT: { color: '#fff', fontWeight: '800', fontSize: 12 },
  play: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#fff', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8 },
  playT: { color: '#0B0F2E', fontWeight: '800' },
});
