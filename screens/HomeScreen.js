import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator, RefreshControl, Image, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import Logo from '../components/Logo';
import GameCard, { FeaturedCard } from '../components/GameCard';
import LiveScreen from './LiveScreen';
import GameScreen from './GameScreen';
import HighlightsScreen from './HighlightsScreen';
import GamesScreen from './GamesScreen';
import TabBar from '../components/TabBar';
import * as api from '../api';
import { fbSetFavorite, fbUploadAvatar } from '../fb';
import { SPORTS, fetchGames, fetchHighlights, fetchClip, hasTeam } from '../liveSports';
import ClipCard from '../components/ClipCard';
import { TicketCard } from './TicketScreen';
import { getTickets, getWallet } from '../points';
import PointShopScreen from './PointShopScreen';
import { LevelBadges, PredictionsList } from '../components/ProgressUI';
import { colors, applyTheme, themeColorFor, loadThemeKey, saveThemeKey, DEFAULT_PRIMARY } from '../theme';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient as Glow } from 'expo-linear-gradient';
import { t as tx, getLang, setLang } from '../i18n';

let lastTab = 'home'; // hel solihod odoo baigaa tab-aa hadgalna

const TABS = [
  ['home', 'tab.home', 'home'],
  ['live', 'tab.live', 'radio'],
  ['highlights', 'tab.highlights', 'play-circle'],
  ['games', 'tab.games', 'game-controller'],
  ['profile', 'tab.profile', 'person'],
];

export default function HomeScreen({ user, prefs, onLogout, onEditPrefs }) {
  // Durtai sport, bag (onboarding-oos)
  const favSports = prefs && prefs.sports && prefs.sports.length ? prefs.sports : SPORTS.filter((x) => x.key !== 'all').map((x) => x.key);
  const favTeams = (prefs && prefs.teams) || [];
  const teamKeys = new Set(favTeams.map((t) => t.key));
  const favKey = favSports.join(',');
  const keyOf = (k) => (k === 'foryou' ? favSports : k);
  const chipList = [
    { key: 'foryou', label: tx('home.forYou'), icon: 'star' },
    ...SPORTS.filter((x) => favSports.includes(x.key)),
    { key: 'all', label: tx('home.allSports'), icon: 'apps' },
    ...SPORTS.filter((x) => x.key !== 'all' && !favSports.includes(x.key)),
  ];

  const [tab, setTabRaw] = useState(lastTab);
  const setTab = (k) => {
    lastTab = k;
    setTabRaw(k);
  };
  // Durtai bagiin ongo (Team theme)
  const [themeKey, setThemeKey] = useState(null); // 'default' | team.key
  useEffect(() => {
    loadThemeKey().then(setThemeKey);
  }, []);
  const themeTeam = themeKey === 'default' ? null : favTeams.find((t) => t.key === themeKey && t.color) || (themeKey === 'auto' || !themeKey ? favTeams.find((t) => t.color) : null);
  // Ongiig App.js ehleed tavisan; end zovhon unshina (render-iin ued solihgui)
  const accent = colors.primary;
  const pickTheme = (k) => {
    setThemeKey(k);
    saveThemeKey(k);
    // Buh apps-iin undsen ongiig solino -> App.js dahin zurna
    applyTheme(themeColorFor(k, favTeams));
  };
  const [myPts, setMyPts] = useState(0);
  const [shop, setShop] = useState(false);
  const [sp, setSp] = useState('foryou');
  const [mine, setMine] = useState([]); // durtai sportuudiin togloom (story-d)
  const [games, setGames] = useState([]);
  const [gLoading, setGLoading] = useState(true);
  const [gErr, setGErr] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [me, setMe] = useState(user || null);
  const [favs, setFavs] = useState([]);
  const [err, setErr] = useState('');
  const [game, setGame] = useState(null); // neesen togloom
  const [hl, setHl] = useState([]); // Top Highlights video
  const [hlOn, setHlOn] = useState(null); // { id, state }
  const [tickets, setTickets] = useState([]); // minii tasalbaruud
  const seq = useRef(0);

  // 401 bol token hugatsaa duussan => garna
  const handle = useCallback(
    (e) => {
      if (e && e.status === 401) onLogout();
      else setErr(e && e.message ? e.message : tx('common.error'));
    },
    [onLogout]
  );

  // PRIVATE: /api/me, /api/favorites (token-tai)
  const loadMe = useCallback(async () => {
    if (user && user.guest) return;
    const [c, d] = await Promise.allSettled([api.getMe(), api.getFavorites()]);
    if (c.status === 'fulfilled') setMe(c.value);
    if (d.status === 'fulfilled') setFavs(d.value.favorites);
    const bad = [c, d].find((x) => x.status === 'rejected');
    if (bad) handle(bad.reason);
  }, [handle, user]);

  useEffect(() => {
    loadMe();
  }, [loadMe]);

  // Profile neehed tasalbaruudaa achaalna
  useEffect(() => {
    if (tab === 'profile' && !game) {
      getTickets((me && me.id) || (user && user.id) || 'guest').then(setTickets);
      getWallet((me && me.id) || (user && user.id) || 'guest').then((w) => setMyPts(w.points));
    }
    // eslint-disable-next-line
  }, [tab, game]);

  // Top Highlights: ESPN-iin shine video (8)
  useEffect(() => {
    fetchHighlights(favSports).then((r) => setHl(r.slice(0, 8))).catch(() => {});
    // eslint-disable-next-line
  }, [favKey]);

  const playHl = async (it) => {
    setHlOn({ id: it.id, state: 'loading' });
    try {
      const c = await fetchClip(it.id);
      if (!c.mp4) throw new Error('no mp4');
      setHlOn((a) => (a && a.id === it.id ? { id: it.id, state: { mp4: c.mp4 } } : a));
    } catch (e) {
      setHlOn((a) => (a && a.id === it.id ? { id: it.id, state: 'error' } : a));
    }
  };

  // Buh sportiin live (ESPN), 20 sec tutam shinechlegdene
  const loadGames = useCallback(async (key, quiet) => {
    // key: 'foryou' bol durtai sportuud
    const my = ++seq.current;
    if (!quiet) setGLoading(true);
    try {
      const g = await fetchGames(keyOf(key));
      if (my !== seq.current) return;
      setGames(g);
      if (key === 'foryou') setMine(g);
      setGErr('');
    } catch (e) {
      if (my === seq.current) setGErr(e.message || tx('common.error'));
    }
    if (my === seq.current) {
      setGLoading(false);
      setRefreshing(false);
    }
    // eslint-disable-next-line
  }, [favKey]);

  useEffect(() => {
    if (tab !== 'home' || game) return;
    loadGames(sp, false);
    const t = setInterval(() => loadGames(sp, true), 20000);
    return () => {
      seq.current++;
      clearInterval(t);
    };
    // eslint-disable-next-line
  }, [sp, tab, game, loadGames, favKey]);

  const toggle = async (id) => {
    if (user && user.guest) {
      setFavs((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));
      return;
    }
    try {
      const r = await api.toggleFavorite(id);
      setFavs(r.favorites);
      fbSetFavorite(id, r.favorites.includes(id)); // Firestore: users/{uid}/favorites
      setMe((m) => (m ? { ...m, favoritesCount: r.favorites.length } : m));
    } catch (e) {
      handle(e);
    }
  };

  // Storage: profile zurag
  const pickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return setErr(tx('profile.photoDenied'));
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6, allowsEditing: true, aspect: [1, 1] });
    if (res.canceled) return;
    const uri = res.assets[0].uri;
    setMe((m) => (m ? { ...m, photoURL: uri } : m)); // shuud haruulna
    const r = await fbUploadAvatar(uri);
    if (r.url) setMe((m) => (m ? { ...m, photoURL: r.url } : m));
  };

  const name = (me && me.name) || 'Fan';
  const first = name.split(' ')[0];
  const initials = name.split(' ').map((x) => x[0]).join('').slice(0, 2).toUpperCase();

  const Avatar = ({ size }) =>
    me && me.photoURL ? (
      <Image source={{ uri: me.photoURL }} style={{ width: size, height: size, borderRadius: size / 2 }} />
    ) : (
      <View style={[s.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
        <Text style={{ color: '#fff', fontWeight: '800', fontSize: size * 0.38 }}>{initials}</Text>
      </View>
    );

  // ---------- Home tab ----------
  const isFav = (g) => teamKeys.size > 0 && hasTeam(g, teamKeys);
  const favGames = games.filter(isFav);
  const rest = games.filter((g) => !isFav(g));
  const liveAll = games.filter((g) => g.state === 'in');
  const feat = favGames.find((g) => g.state === 'in') || rest.find((g) => g.state === 'in') || favGames[0] || rest.find((g) => g.state === 'pre');
  const yours = favGames.filter((g) => g !== feat);
  const liveRest = rest.filter((g) => g.state === 'in' && g !== feat);
  const upcoming = rest.filter((g) => g.state === 'pre' && g !== feat).slice(0, 8);

  // Story: durtai bag + odoogiin togloom
  const stories = favTeams.map((t) => {
    const g = mine.find((x) => x.path === t.path && (x.home.teamId === t.id || x.away.teamId === t.id));
    return { t, g };
  });

  const Section = ({ title, dot, list, more }) =>
    list.length === 0 ? null : (
      <>
        <View style={s.secHead}>
          {dot && <View style={s.secDot} />}
          <Text style={s.h2}>{title}</Text>
          {more && (
            <TouchableOpacity style={{ marginLeft: 'auto' }} onPress={() => setTab('live')}>
              <Text style={s.seeAll}>{tx('home.seeAll')}</Text>
            </TouchableOpacity>
          )}
        </View>
        {list.map((g) => (
          <GameCard key={g.id} g={g} starred={favs.includes(g.id)} onStar={() => toggle(g.id)} onPress={() => setGame(g)} />
        ))}
      </>
    );

  const homeTab = (
    <ScrollView
      contentContainerStyle={s.pad}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} tintColor="#fff" onRefresh={() => { setRefreshing(true); loadGames(sp, true); }} />}
    >
      <View style={s.head}>
        <Logo size={38} />
        <TouchableOpacity onPress={() => setTab('profile')}>
          <Avatar size={40} />
        </TouchableOpacity>
      </View>

      <Text style={s.hi}>{tx('home.hi', { name: first })}</Text>
      <Text style={s.sub}>{liveAll.length ? tx('home.liveNow', { n: liveAll.length }) : tx('home.tagline')}</Text>

      {/* Tany baguud (NBA app-iin story shig) */}
      {stories.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, marginBottom: 14 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 14 }}>
          {stories.map(({ t, g }) => {
            const isLive = g && g.state === 'in';
            return (
              <TouchableOpacity key={t.key} style={s.story} onPress={() => g && setGame(g)} activeOpacity={g ? 0.8 : 1}>
                <View style={[s.ring, { borderColor: isLive ? '#FF4D6A' : g ? colors.primary : colors.border }]}>
                  {t.logo ? <Image source={{ uri: t.logo }} style={s.storyLogo} /> : <Text style={{ color: '#fff' }}>{t.abbr}</Text>}
                </View>
                {isLive ? (
                  <View style={s.liveTag}><Text style={s.liveTagT}>LIVE</Text></View>
                ) : g ? (
                  <View style={[s.liveTag, { backgroundColor: colors.primary }]}><Text style={s.liveTagT}>{g.state === 'post' ? 'FINAL' : 'TODAY'}</Text></View>
                ) : null}
                <Text style={s.storyT} numberOfLines={1}>{t.abbr || t.name}</Text>
              </TouchableOpacity>
            );
          })}
          <TouchableOpacity style={s.story} onPress={onEditPrefs}>
            <View style={[s.ring, { borderColor: colors.border, borderStyle: 'dashed' }]}><Ionicons name="add" size={28} color={colors.muted} /></View>
            <Text style={s.storyT}>{tx('home.edit')}</Text>
          </TouchableOpacity>
        </ScrollView>
      )}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={s.chips}>
        {chipList.map((x) => {
          const on = sp === x.key;
          return (
            <TouchableOpacity key={x.key} onPress={() => setSp(x.key)} style={[s.chip, on && s.chipOn]}>
              <Ionicons name={x.icon} size={14} color={on ? '#fff' : colors.muted} />
              <Text style={[s.chipT, on && { color: '#fff', fontWeight: '700' }]}>{x.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {!!(err || gErr) && <Text style={s.err}>{err || gErr}</Text>}

      {gLoading && games.length === 0 ? (
        <ActivityIndicator color="#fff" style={{ marginVertical: 40 }} />
      ) : (
        <>
          {feat ? (
            <FeaturedCard g={feat} starred={favs.includes(feat.id)} onStar={() => toggle(feat.id)} onPress={() => setGame(feat)} />
          ) : (
            <Text style={s.none}>{tx('home.noGames')}</Text>
          )}

          <Section title="Your teams" list={yours} />
          <Section title="Live now" dot list={liveRest} more />
          {liveRest.length === 0 && <Section title="Upcoming" list={upcoming} more />}

          {hl.length > 0 && (
            <>
              <View style={s.secHead}>
                <Text style={s.h2}>{tx('home.topHighlights')}</Text>
                <TouchableOpacity style={{ marginLeft: 'auto' }} onPress={() => setTab('highlights')}>
                  <Text style={s.seeAll}>{tx('home.seeAll')}</Text>
                </TouchableOpacity>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
                {hl.map((it) => (
                  <ClipCard key={it.id} item={it} big={false} state={hlOn && hlOn.id === it.id ? hlOn.state : null} onPlay={() => playHl(it)} />
                ))}
              </ScrollView>
            </>
          )}
        </>
      )}
    </ScrollView>
  );

  // ---------- Profile tab ----------
  const profileTab = (
    <ScrollView contentContainerStyle={s.pad}>
      <Text style={s.pageT}>{tx('profile.title')}</Text>
      <View style={s.profCard}>
        <TouchableOpacity onPress={pickPhoto} activeOpacity={0.8}>
          <Avatar size={92} />
          <View style={s.camBadge}><Ionicons name="camera" size={15} color="#fff" /></View>
        </TouchableOpacity>
        <Text style={s.profName}>{name}</Text>
        {!!(me && me.id) && <Text style={{ color: colors.muted, marginTop: 2 }}>{me.id}</Text>}
        <View style={s.stats}>
          <View style={s.stat}>
            <Text style={s.statN}>{favs.length}</Text>
            <Text style={s.statL}>{tx('profile.favorites')}</Text>
          </View>
          <View style={[s.stat, { borderLeftWidth: 1, borderColor: colors.border }]}>
            <Text style={s.statN}>{me && me.createdAt ? new Date(me.createdAt).getFullYear() : '-'}</Text>
            <Text style={s.statL}>{tx('profile.memberSince')}</Text>
          </View>
        </View>
      </View>

      {!!err && <Text style={s.err}>{err}</Text>}

      {/* Point: togloom + tulbur -> LIVE uzeh */}
      <TouchableOpacity activeOpacity={0.85} onPress={() => setShop(true)} style={s.ptsCard}>
        <Ionicons name="trophy" size={26} color="#F2B01E" />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={s.ptsV}>{myPts.toLocaleString()} pts</Text>
          <Text style={s.ptsS}>{tx('profile.pointsSub')}</Text>
        </View>
        <View style={s.ptsBtn}><Text style={s.ptsBtnT}>{tx('profile.getPoints')}</Text></View>
      </TouchableOpacity>
      <Modal visible={shop} animationType="slide" onRequestClose={() => setShop(false)}>
        <PointShopScreen uid={(me && me.id) || (user && user.id) || 'guest'} onBack={() => setShop(false)} onChange={setMyPts} onPlayGames={() => { setShop(false); setTab('games'); }} />
      </Modal>

      <LevelBadges uid={(me && me.id) || (user && user.id) || 'guest'} refresh={tab + myPts} />

      <Text style={[s.h2, { marginBottom: 10 }]}>{tx('profile.predictions')}</Text>
      <PredictionsList uid={(me && me.id) || (user && user.id) || 'guest'} onPoints={setMyPts} />

      <Text style={[s.h2, { marginBottom: 10 }]}>{tx('profile.tickets')}</Text>
      {tickets.length === 0 ? (
        <Text style={[s.none, { textAlign: 'left', marginVertical: 0, marginBottom: 12 }]}>{tx('profile.noTickets')}</Text>
      ) : (
        tickets.map((t) => <TicketCard key={t.id} t={t} small />)
      )}

      <Text style={[s.h2, { marginBottom: 10 }]}>{tx('profile.language')}</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 18 }}>
        {[['en', 'English'], ['mn', 'Монгол']].map(([k, lbl]) => {
          const on = getLang() === k;
          return (
            <TouchableOpacity key={k} onPress={() => setLang(k)} style={[s.themeChip, { flex: 1, justifyContent: 'center' }, on && { borderColor: colors.primary, backgroundColor: colors.primary + '22' }]}>
              <Text style={[s.themeT, { maxWidth: 140 }]}>{lbl}</Text>
              {on && <Ionicons name="checkmark" size={14} color="#fff" />}
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={[s.h2, { marginBottom: 10 }]}>{tx('profile.appColor')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 6 }}>
        {[{ key: 'default', name: 'Playnex', color: DEFAULT_PRIMARY }, ...favTeams.filter((t) => t.color)].map((t) => {
          const on = (themeKey === 'default' && t.key === 'default') || (themeTeam && themeTeam.key === t.key);
          return (
            <TouchableOpacity key={t.key} onPress={() => pickTheme(t.key)} style={[s.themeChip, on && { borderColor: '#fff' }]}>
              <View style={[s.themeDot, { backgroundColor: t.color }]} />
              <Text style={s.themeT} numberOfLines={1}>{t.abbr || t.name}</Text>
              {on && <Ionicons name="checkmark" size={14} color="#fff" />}
            </TouchableOpacity>
          );
        })}
      </View>
      {favTeams.length > 0 && !favTeams.some((t) => t.color) && <Text style={[s.none, { textAlign: 'left', marginVertical: 0, marginBottom: 12 }]}>{tx('profile.noTeamColor')}</Text>}

      <Text style={[s.h2, { marginBottom: 10 }]}>{tx('profile.myTeams')}</Text>
      {favTeams.length === 0 ? (
        <Text style={[s.none, { textAlign: 'left', marginVertical: 0, marginBottom: 12 }]}>{tx('profile.noTeams')}</Text>
      ) : (
        <View style={s.myTeams}>
          {favTeams.map((t) => (
            <View key={t.key} style={s.myTeam}>
              {t.logo && <Image source={{ uri: t.logo }} style={{ width: 32, height: 32 }} />}
              <Text style={s.myTeamT} numberOfLines={1}>{t.abbr || t.name}</Text>
            </View>
          ))}
        </View>
      )}

      <TouchableOpacity style={s.menu} onPress={onEditPrefs}>
        <Ionicons name="heart-outline" size={20} color="#fff" />
        <Text style={s.menuT}>{tx('profile.favSports')}</Text>
        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
      </TouchableOpacity>
      <TouchableOpacity style={s.menu} onPress={pickPhoto}>
        <Ionicons name="camera-outline" size={20} color="#fff" />
        <Text style={s.menuT}>{tx('profile.changePhoto')}</Text>
        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
      </TouchableOpacity>
      <TouchableOpacity style={[s.menu, { borderColor: 'rgba(255,77,106,0.4)' }]} onPress={onLogout}>
        <Ionicons name="log-out-outline" size={20} color="#FF4D6A" />
        <Text style={[s.menuT, { color: '#FF4D6A' }]}>{tx('profile.logout')}</Text>
      </TouchableOpacity>
    </ScrollView>
  );

  const soon = (t) => (
    <View style={s.soon}>
      <Ionicons name="construct-outline" size={40} color={colors.muted} />
      <Text style={[s.h2, { marginTop: 12 }]}>{t}</Text>
      <Text style={{ color: colors.muted, marginTop: 4 }}>{tx('common.soon')}</Text>
    </View>
  );

  let body = homeTab;
  if (tab === 'live') body = <LiveScreen embedded onOpenGame={setGame} favSports={favSports} />;
  else if (tab === 'profile') body = profileTab;
  else if (tab === 'highlights') body = <HighlightsScreen favSports={favSports} userName={name} />;
  else if (tab === 'games') body = <GamesScreen uid={(me && me.id) || (user && user.id) || 'guest'} favSports={favSports} onOpenGame={setGame} onHome={() => setTab('home')} />;

  const uid = (me && me.id) || (user && user.id) || 'guest';
  if (game) return <GameScreen key={game.id} uid={uid} game={game} onBack={() => setGame(null)} onGoGames={() => { setGame(null); setTab('games'); }} starred={favs.includes(game.id)} onStar={() => toggle(game.id)} onOpenGame={setGame} />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      {tab !== 'highlights' && <Glow pointerEvents="none" colors={[accent + '55', accent + '14', 'transparent']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 320 }} />}
      <View style={{ flex: 1 }}>{body}</View>
      <SafeAreaView edges={['bottom']} style={s.tabs}>
        <TabBar tabs={TABS.map(([k, n, ic]) => ({ k, label: tx(n), icon: ic }))} active={tab} onPress={setTab} />
      </SafeAreaView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  themeChip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.card, borderRadius: 16, borderWidth: 1.5, borderColor: colors.border, paddingHorizontal: 10, paddingVertical: 7 },
  themeDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.6)' },
  themeT: { color: '#fff', fontWeight: '800', fontSize: 12, maxWidth: 90 },
  ptsCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: '#F2B01E', padding: 14, marginTop: 16 },
  ptsV: { color: '#fff', fontWeight: '900', fontSize: 20 },
  ptsS: { color: colors.muted, fontSize: 12, marginTop: 2 },
  ptsBtn: { backgroundColor: '#F2B01E', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 7 },
  ptsBtnT: { color: '#05071A', fontWeight: '900', fontSize: 12 },
  pad: { padding: 20, paddingBottom: 30 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  avatar: { backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  hi: { color: '#fff', fontSize: 28, fontWeight: '800', marginTop: 18 },
  sub: { color: colors.muted, fontSize: 14, marginBottom: 14, marginTop: 2 },
  chips: { paddingHorizontal: 20, gap: 8, paddingBottom: 16 },
  chip: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, borderRadius: 20, paddingHorizontal: 14, height: 38 },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipT: { color: colors.muted, marginLeft: 6 },
  err: { color: '#FFB3C0', marginBottom: 10 },
  none: { color: colors.muted, marginVertical: 20, textAlign: 'center' },
  secHead: { flexDirection: 'row', alignItems: 'center', marginTop: 22, marginBottom: 10 },
  secDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#2BD47D', marginRight: 8 },
  h2: { color: '#fff', fontSize: 17, fontWeight: '700' },
  seeAll: { color: '#8B8BFF', fontWeight: '700', fontSize: 13 },
  hl: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 12, marginBottom: 10 },
  thumb: { width: 70, height: 48, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  hlT: { color: '#fff', fontWeight: '600', fontSize: 14 },
  pageT: { color: '#fff', fontSize: 26, fontWeight: '800', marginBottom: 16 },
  profCard: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 20, padding: 20, alignItems: 'center', marginBottom: 16 },
  camBadge: { position: 'absolute', right: 0, bottom: 0, width: 30, height: 30, borderRadius: 15, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.card },
  profName: { color: '#fff', fontSize: 20, fontWeight: '800', marginTop: 12 },
  stats: { flexDirection: 'row', marginTop: 18, alignSelf: 'stretch', borderTopWidth: 1, borderColor: colors.border, paddingTop: 14 },
  stat: { flex: 1, alignItems: 'center' },
  statN: { color: '#fff', fontSize: 18, fontWeight: '800' },
  statL: { color: colors.muted, fontSize: 12, marginTop: 2 },
  menu: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 16, marginBottom: 10 },
  menuT: { flex: 1, color: '#fff', fontSize: 15, fontWeight: '600', marginLeft: 12 },
  soon: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  story: { alignItems: 'center', width: 66 },
  ring: { width: 64, height: 64, borderRadius: 32, borderWidth: 2.5, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  storyLogo: { width: 40, height: 40 },
  liveTag: { marginTop: -10, backgroundColor: '#FF4D6A', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 },
  liveTagT: { color: '#fff', fontSize: 9, fontWeight: '900' },
  storyT: { color: '#fff', fontSize: 11, fontWeight: '700', marginTop: 4 },
  myTeams: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  myTeam: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6 },
  myTeamT: { color: '#fff', fontWeight: '700', fontSize: 13 },
  tabs: { flexDirection: 'row', backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 6 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 4 },
});
