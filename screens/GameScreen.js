// Togloltiin huudas (NBA app shig): deed onoo, video, Summary / Box Score / Highlights / Plays
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator, RefreshControl, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { fetchSummary, fetchLeagueClips, fetchGames } from '../liveSports';
import { MiniCard } from '../components/GameCard';
import ClipCard from '../components/ClipCard';
import BoxScore from '../components/BoxScore';
import PlayerSheet from '../components/PlayerSheet';
import TicketScreen from './TicketScreen';
import PointShopScreen from './PointShopScreen';
import { PredictCard } from '../components/ProgressUI';
import { LinearGradient } from 'expo-linear-gradient';
import { getWallet, isUnlocked, unlockLive, LIVE_PRICE } from '../points';
import { Modal } from 'react-native';

const GREEN = '#2BD47D';
const TABS = ['Summary', 'Box Score', 'Highlights', 'Plays'];

export default function GameScreen({ game, onBack, starred, onStar, onOpenGame, uid, onGoGames }) {
  const [venue, setVenue] = useState(null);
  const [tix, setTix] = useState(false); // tasalbar
  const [g, setG] = useState(game);
  const [clips, setClips] = useState([]);
  const [fromLeague, setFromLeague] = useState(false);
  const [plays, setPlays] = useState([]);
  const [box, setBox] = useState([]);
  const [leaders, setLeaders] = useState([]);
  const [others, setOthers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState('');
  const [active, setActive] = useState(null); // togloj bui klip
  const [tab, setTab] = useState('Summary');
  const [player, setPlayer] = useState(null); // neesen togloch
  // LIVE uzeh erh (point-oor)
  const [unlocked, setUnlocked] = useState(false);
  const [points, setPoints] = useState(0);
  const [shop, setShop] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  useEffect(() => {
    isUnlocked(uid, game.id).then(setUnlocked);
    getWallet(uid).then((w) => setPoints(w.points));
  }, [uid, game.id, shop]);
  const unlock = async () => {
    setUnlocking(true);
    const r = await unlockLive(uid, game.id);
    setUnlocking(false);
    if (r.wallet) setPoints(r.wallet.points);
    if (r.ok) setUnlocked(true);
    else setShop(true);
  };
  const alive = useRef(true);
  const gotClips = useRef(false);

  const load = useCallback(async () => {
    try {
      const r = await fetchSummary(game);
      if (!alive.current) return;
      setG(r.game);
      setPlays(r.plays);
      setBox(r.box);
      setLeaders(r.leaders);
      if (r.venue) setVenue(r.venue);
      setErr('');
      if (r.videos.length) {
        gotClips.current = true;
        setClips(r.videos);
        setFromLeague(false);
      } else if (!gotClips.current) {
        const lc = await fetchLeagueClips(game.path).catch(() => []);
        if (alive.current && lc.length) {
          gotClips.current = true;
          setClips(lc);
          setFromLeague(true);
        }
      }
    } catch (e) {
      if (alive.current) setErr('Medeelel achaalj chadsangui. Internetee shalgana uu.');
    }
    if (alive.current) {
      setLoading(false);
      setRefreshing(false);
    }
  }, [game]);

  // Live bol 30 sec tutamd shinechlegdene
  useEffect(() => {
    alive.current = true;
    load();
    const t = game.state === 'in' ? setInterval(load, 30000) : null;
    return () => {
      alive.current = false;
      if (t) clearInterval(t);
    };
  }, [load, game.state]);

  // Busad live togloom
  useEffect(() => {
    fetchGames('all')
      .then((all) => {
        const live = all.filter((x) => x.state === 'in' && x.id !== game.id);
        live.sort((a, b) => (b.league === game.league) - (a.league === game.league) || (b.sport === game.sport) - (a.sport === game.sport));
        if (alive.current) setOthers(live.slice(0, 12));
      })
      .catch(() => {});
  }, [game]);

  const main = clips[0];
  const st = (c) => (active === c.id ? { mp4: c.mp4 } : null);
  const live = g.state === 'in';
  const locked = live && !unlocked;

  const Team = ({ t }) => (
    <View style={s.hTeam}>
      {t.logo ? <Image source={{ uri: t.logo }} style={s.hLogo} /> : <View style={[s.hLogo, { borderRadius: 14, backgroundColor: colors.border }]} />}
      <Text style={s.hAbbr} numberOfLines={1}>{t.abbr || t.name}</Text>
    </View>
  );

  const PlayRow = ({ p }) => (
    <View style={[s.play, p.scoring && { borderLeftColor: GREEN }]}>
      <View style={s.when}>
        <Text style={s.clock}>{p.clock}</Text>
        <Text style={s.period} numberOfLines={1}>{p.period}</Text>
      </View>
      <Text style={[s.playT, p.scoring && { fontWeight: '700', color: '#fff' }]}>{p.text}</Text>
      {!!p.score && <Text style={s.pScore}>{p.score}</Text>}
    </View>
  );


  // Tugjeetei LIVE: point-oor neene
  const Lock = ({ small }) => (
    <LinearGradient colors={['#1A1F5E', '#0B0F2E']} style={[small ? s.lockSmall : s.lock]}>
      <View style={s.lockBadge}><View style={s.liveDot} /><Text style={s.lockBadgeT}>LIVE</Text></View>
      <Ionicons name="lock-closed" size={small ? 24 : 34} color="#F2B01E" />
      <Text style={s.lockT}>Watch live with points</Text>
      <Text style={s.lockS}>Video, highlights, plays · {LIVE_PRICE} pts · Tanid {points} pts bii</Text>
      {points >= LIVE_PRICE ? (
        <TouchableOpacity style={s.unlockBtn} disabled={unlocking} onPress={unlock}>
          {unlocking ? <ActivityIndicator color="#05071A" /> : <><Ionicons name="play" size={16} color="#05071A" /><Text style={s.unlockT}>Unlock for {LIVE_PRICE} pts</Text></>}
        </TouchableOpacity>
      ) : (
        <TouchableOpacity style={s.unlockBtn} onPress={() => setShop(true)}>
          <Ionicons name="add-circle" size={16} color="#05071A" />
          <Text style={s.unlockT}>Get points ({LIVE_PRICE - points} more)</Text>
        </TouchableOpacity>
      )}
    </LinearGradient>
  );

  let body = null;
  if (tab === 'Summary') {
    body = (
      <>
        {leaders.length > 0 && (
          <>
            <Text style={s.h2}>Game leaders</Text>
            <View style={s.box}>
              {leaders.map((l, i) => (
                <TouchableOpacity key={i} style={[s.lead, i > 0 && { borderTopWidth: 1, borderColor: colors.border }]} onPress={() => setPlayer(l.player)}>
                  {l.player.headshot ? <Image source={{ uri: l.player.headshot }} style={s.leadImg} /> : <View style={[s.leadImg, { backgroundColor: colors.border }]} />}
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={s.leadName} numberOfLines={1}>{l.player.name}</Text>
                    <Text style={s.leadCat}>{l.cat}</Text>
                  </View>
                  <Text style={s.leadVal}>{l.value}</Text>
                  {l.team.logo && <Image source={{ uri: l.team.logo }} style={{ width: 20, height: 20, marginLeft: 10 }} />}
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}
        {others.length > 0 && (
          <>
            <View style={s.secHead}><View style={s.dot} /><Text style={[s.h2, { marginVertical: 0 }]}>Live now</Text></View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}>
              {others.map((x) => <MiniCard key={x.id} g={x} onPress={() => onOpenGame && onOpenGame(x)} />)}
            </ScrollView>
          </>
        )}
        <View style={s.secHead}>
          <Text style={[s.h2, { marginVertical: 0 }]}>{live ? 'Latest plays' : 'Key plays'}</Text>
          {plays.length > 5 && (
            <TouchableOpacity style={{ marginLeft: 'auto' }} onPress={() => setTab('Plays')}><Text style={s.more}>See all</Text></TouchableOpacity>
          )}
        </View>
        {plays.length === 0 && <Text style={s.none}>{g.state === 'pre' ? 'Togloom ehleegui baina.' : 'Uil yavdal odoogoor alga.'}</Text>}
        {locked ? <Lock small /> : plays.slice(0, 5).map((p) => <PlayRow key={p.id} p={p} />)}
      </>
    );
  } else if (tab === 'Box Score') {
    body = <BoxScore box={box} onPlayer={setPlayer} />;
  } else if (locked && (tab === 'Highlights' || tab === 'Plays')) {
    body = <Lock small />;
  } else if (tab === 'Highlights') {
    body = clips.length ? clips.map((c) => <ClipCard key={c.id} item={c} state={st(c)} onPlay={() => setActive(c.id)} />) : <Text style={s.none}>Video odoogoor alga.</Text>;
  } else {
    body = plays.length ? plays.map((p) => <PlayRow key={p.id} p={p} />) : <Text style={s.none}>Uil yavdal odoogoor alga.</Text>;
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* deed onoo (NBA app shig) */}
      <View style={s.head}>
        <TouchableOpacity onPress={onBack} style={s.round}>
          <Ionicons name="chevron-back" size={22} color="#fff" />
        </TouchableOpacity>
        <View style={s.score}>
          <Team t={g.away} />
          <Text style={[s.hScore, g.state === 'post' && !g.away.winner && { color: colors.muted }]}>{g.state === 'pre' ? '' : g.away.score}</Text>
          <View style={{ alignItems: 'center', minWidth: 70 }}>
            {live && <View style={s.liveDot} />}
            <Text style={s.hStatus} numberOfLines={2}>{g.detail}</Text>
          </View>
          <Text style={[s.hScore, g.state === 'post' && !g.home.winner && { color: colors.muted }]}>{g.state === 'pre' ? '' : g.home.score}</Text>
          <Team t={g.home} />
        </View>
        <TouchableOpacity onPress={onStar} style={s.round}>
          <Ionicons name={starred ? 'star' : 'star-outline'} size={19} color={starred ? '#F2B01E' : '#fff'} />
        </TouchableOpacity>
      </View>

      <ScrollView
        stickyHeaderIndices={[2]}
        contentContainerStyle={{ paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={refreshing} tintColor="#fff" onRefresh={() => { setRefreshing(true); load(); }} />}
      >
        {/* video */}
        <View style={{ paddingHorizontal: 16, paddingTop: 4 }}>
          {locked ? (
            <Lock />
          ) : loading && !main ? (
            <View style={s.ph}><ActivityIndicator color="#fff" size="large" /></View>
          ) : main ? (
            <ClipCard item={main} state={st(main)} onPlay={() => setActive(main.id)} badge={fromLeague ? g.league + ' HIGHLIGHTS' : live ? 'LIVE ACCESS · ' + (unlocked ? 'UNLOCKED' : 'HIGHLIGHT') : 'GAME HIGHLIGHT'} />
          ) : (
            <View style={s.ph}>
              <Ionicons name="videocam-off-outline" size={34} color={colors.muted} />
              <Text style={[s.none, { marginTop: 8 }]}>Video odoogoor alga</Text>
            </View>
          )}
        </View>

        {/* tasalbar */}
        <View>
        {g.state !== 'post' && (
          <TouchableOpacity style={s.tixBtn} onPress={() => setTix(true)} activeOpacity={0.85}>
            <Ionicons name="ticket" size={20} color="#05071A" />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={s.tixT}>Get tickets</Text>
              <Text style={s.tixS} numberOfLines={1}>{venue ? venue.name : 'Arena-d suudlaa songoh'} · 360° view</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#05071A" />
          </TouchableOpacity>
        )}
        {!loading && <PredictCard uid={uid} game={g} onPoints={setPoints} />}
        </View>

        {/* tabuud */}
        <View style={s.tabs}>
          {TABS.map((t) => (
            <TouchableOpacity key={t} style={s.tab} onPress={() => setTab(t)}>
              <Text style={[s.tabT, tab === t && { color: '#fff' }]}>{t}</Text>
              {tab === t && <View style={s.tabLine} />}
            </TouchableOpacity>
          ))}
        </View>

        <View style={{ paddingHorizontal: 16, paddingTop: 14 }}>
          {!!err && <Text style={s.err}>{err}</Text>}
          {loading ? <ActivityIndicator color="#fff" style={{ marginVertical: 30 }} /> : body}
        </View>
      </ScrollView>

      <PlayerSheet path={game.path} player={player} onClose={() => setPlayer(null)} />
      <Modal visible={shop} animationType="slide" onRequestClose={() => setShop(false)}>
        <PointShopScreen uid={uid} onBack={() => setShop(false)} onChange={setPoints} onPlayGames={() => { setShop(false); onGoGames ? onGoGames() : onBack(); }} />
      </Modal>
      <Modal visible={tix} animationType="slide" onRequestClose={() => setTix(false)}>
        <TicketScreen game={g} venue={venue} uid={uid} onBack={() => setTix(false)} onDone={() => { setTix(false); onBack(); }} />
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: 6, paddingBottom: 10, gap: 6 },
  round: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  score: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  hTeam: { alignItems: 'center', width: 48 },
  hLogo: { width: 28, height: 28 },
  hAbbr: { color: '#fff', fontSize: 11, fontWeight: '700', marginTop: 2 },
  hScore: { color: '#fff', fontSize: 26, fontWeight: '800', marginHorizontal: 6 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#FF4D6A', marginBottom: 3 },
  hStatus: { color: '#fff', fontSize: 12, fontWeight: '700', textAlign: 'center' },
  lock: { width: '100%', aspectRatio: 16 / 9, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginBottom: 14, borderWidth: 1, borderColor: '#2E3670', padding: 14 },
  lockSmall: { borderRadius: 16, alignItems: 'center', padding: 18, borderWidth: 1, borderColor: '#2E3670' },
  lockBadge: { position: 'absolute', top: 10, left: 12, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,77,106,0.2)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  lockBadgeT: { color: '#FF4D6A', fontWeight: '900', fontSize: 11, letterSpacing: 1 },
  lockT: { color: '#fff', fontWeight: '900', fontSize: 17, marginTop: 8 },
  lockS: { color: '#C9CDEE', fontSize: 12, marginTop: 4, textAlign: 'center' },
  unlockBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#F2B01E', borderRadius: 20, paddingHorizontal: 18, height: 40, marginTop: 12 },
  unlockT: { color: '#05071A', fontWeight: '900', fontSize: 14 },
  ph: { width: '100%', aspectRatio: 16 / 9, borderRadius: 18, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  tixBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F2B01E', borderRadius: 14, marginHorizontal: 16, marginBottom: 12, paddingHorizontal: 14, paddingVertical: 11 },
  tixT: { color: '#05071A', fontWeight: '900', fontSize: 15 },
  tixS: { color: 'rgba(5,7,26,0.7)', fontSize: 12, marginTop: 1 },
  tabs: { flexDirection: 'row', backgroundColor: colors.bg, borderBottomWidth: 1, borderColor: colors.border },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 13 },
  tabT: { color: colors.muted, fontWeight: '700', fontSize: 14 },
  tabLine: { position: 'absolute', bottom: 0, left: 12, right: 12, height: 3, borderRadius: 2, backgroundColor: '#F2B01E' },
  err: { color: '#FFB3C0', marginBottom: 10 },
  h2: { color: '#fff', fontSize: 17, fontWeight: '700', marginTop: 4, marginBottom: 10 },
  secHead: { flexDirection: 'row', alignItems: 'center', marginTop: 20, marginBottom: 10 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: GREEN, marginRight: 8 },
  more: { color: '#8B8BFF', fontWeight: '700', fontSize: 13 },
  none: { color: colors.muted },
  box: { backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12 },
  lead: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  leadImg: { width: 44, height: 44, borderRadius: 22 },
  leadName: { color: '#fff', fontWeight: '700', fontSize: 14 },
  leadCat: { color: colors.muted, fontSize: 12, marginTop: 2 },
  leadVal: { color: '#fff', fontWeight: '800', fontSize: 18 },
  play: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 12, padding: 12, marginBottom: 8, borderLeftWidth: 3, borderLeftColor: 'transparent', gap: 10 },
  when: { width: 64 },
  clock: { color: '#fff', fontWeight: '800', fontSize: 13 },
  period: { color: colors.muted, fontSize: 11, marginTop: 2 },
  playT: { flex: 1, color: '#C9CDEE', fontSize: 14 },
  pScore: { color: '#fff', fontWeight: '800', fontSize: 13 },
});
