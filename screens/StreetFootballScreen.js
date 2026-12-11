// Football 3v3: 6 tomoo togloch -> 3-iig songoj bagaa burduulne, uldsen 3 = opponent.
// FIFA shig: 2 hagas, aut, korner, foul, free kick, penalty, sprint; tentsvel torguuliin tsuvral.
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Easing, ScrollView, Image } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { getWallet, addPoints } from '../points';
import { PLAYERS, ALL_PLAYERS, ROLES, initials } from '../footballPlayers';
import { getOwned } from '../packs';
import { getCareer, saveCareer, recordRound, standings, PRIZE, clubSquad } from '../career';
import PackScreen from './PackScreen';
import CareerScreen from './CareerScreen';
import FootballMatch from './FootballMatch';
import FootballMatch3D from './FootballMatch3D';
import Shootout from './Shootout';

const KITS = [
  { key: 'blue', color: '#2F6BFF', dark: '#173C9E' },
  { key: 'red', color: '#E8344E', dark: '#8E1528' },
  { key: 'orange', color: '#F2994A', dark: '#9A4E16' },
  { key: 'green', color: '#20B26B', dark: '#0E6B3E' },
];
const LEVELS = [
  { key: 'easy', label: 'Easy' },
  { key: 'normal', label: 'Normal' },
  { key: 'hard', label: 'Hard' },
];
const REWARD = { win: 40, penWin: 30, penLoss: 15, loss: 5 };
const TUT_KEY = 'playnex_fb_tutorial';
const BEST_KEY = 'football-goals';

// Opponent: hamgiin sain hamgaalagch = GK, hamgiin sain tsohigch = FWD
const rivalOrder = (list) => {
  const gk = list.slice().sort((a, b) => b.def - a.def)[0];
  const rest = list.filter((p) => p !== gk).sort((a, b) => b.sho - a.sho);
  return [rest[0], rest[1], gk];
};

export default function StreetFootballScreen({ uid, onBack, onPoints }) {
  const [picked, setPicked] = useState([]); // songoson id-uud (daraalal = FWD, MID, GK)
  const [kit, setKit] = useState(KITS[0]);
  const [level, setLevel] = useState('normal');
  const [wallet, setWallet] = useState({ points: 0, best: {} });
  const [view, setView] = useState('squad'); // squad | tutorial | match | shootout | result
  const [teams, setTeams] = useState(null);
  const [match, setMatch] = useState(null);
  const [result, setResult] = useState(null);
  const [use2D, setUse2D] = useState(false); // 3D ajillahgui bol 2D
  const [owned, setOwned] = useState(PLAYERS.map((p) => p.id));
  const [careerCtx, setCareerCtx] = useState(null); // { club, level }
  const [careerRefresh, setCareerRefresh] = useState(0);
  const [note, setNote] = useState('');
  useEffect(() => {
    getOwned(uid).then(setOwned);
  }, [uid, view]);
  const findP = (id) => ALL_PLAYERS.find((p) => p.id === id);

  useEffect(() => {
    getWallet(uid).then(setWallet);
  }, [uid, view]);

  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 3 ? p : [...p, id]));

  const buildTeams = () => {
    const mine = picked.map(findP);
    const rest = owned.length === 6 ? ALL_PLAYERS.filter((p) => owned.includes(p.id) && !picked.includes(p.id)) : ALL_PLAYERS.filter((p) => !picked.includes(p.id)).sort(() => Math.random() - 0.5).slice(0, 3);
    const rivals = rivalOrder(rest);
    const rk = KITS.find((k) => k.key !== kit.key && (kit.key === 'red' ? k.key !== 'orange' : true) && (kit.key === 'orange' ? k.key !== 'red' : true));
    return {
      home: { name: 'Playnex FC', short: 'PLX', color: kit.color, dark: kit.dark, players: mine },
      away: { name: 'Rivals', short: 'RIV', color: rk.color, dark: rk.dark, players: rivals },
    };
  };

  const play = async () => {
    if (picked.length < 3) return;
    setTeams(buildTeams());
    let seen = null;
    try {
      seen = await AsyncStorage.getItem(TUT_KEY);
    } catch (e) {}
    setView(seen ? 'match' : 'tutorial');
  };

  const finish = async (score, pens, match) => {
    const [me, cpu] = score;
    let outcome = me > cpu ? 'win' : me < cpu ? 'loss' : pens && pens.winner === 0 ? 'penWin' : 'penLoss';
    const prevBest = wallet.best[BEST_KEY];
    const w = await addPoints(uid, REWARD[outcome], BEST_KEY, me);
    setWallet(w);
    if (onPoints) onPoints(w.points);
    const motm = match ? match.players.filter((p) => p.team === 0).sort((a, b) => b.goals - a.goals || b.ovr - a.ovr)[0] : null;
    setResult({ outcome, me, cpu, pens, pts: REWARD[outcome], total: w.points, record: me > 0 && (prevBest === undefined || me > prevBest), stats: match ? match.stats : null, motm, scorers: match ? match.players.filter((p) => p.goals > 0) : [] });
    setView('result');
  };

  const onMatchEnd = async (st) => {
    if (careerCtx) {
      // Career: onoog burtgene, uliral duusval shagnal
      const [me, cpu] = st.score;
      const w = await addPoints(uid, me > cpu ? REWARD.win : me === cpu ? REWARD.penLoss : REWARD.loss, BEST_KEY, me);
      let c = await getCareer(uid);
      if (c && !c.done) {
        c = recordRound(c, me, cpu);
        if (c.done && !c.paid) {
          const pos = standings(c).findIndex((r) => r.id === 'me');
          const w2 = await addPoints(uid, PRIZE[pos] || 0);
          c.paid = true;
          if (onPoints) onPoints(w2.points);
        } else if (onPoints) onPoints(w.points);
        await saveCareer(uid, c);
      }
      setCareerCtx(null);
      setCareerRefresh((n) => n + 1);
      setView('career');
      return;
    }
    setMatch(st);
    if (st.score[0] === st.score[1]) setView('shootout');
    else finish(st.score, null, st);
  };

  if (view === 'tutorial')
    return (
      <Tutorial
        kit={kit}
        onBack={() => setView('squad')}
        onStart={() => {
          AsyncStorage.setItem(TUT_KEY, '1').catch(() => {});
          setView(teams ? 'match' : 'squad');
        }}
      />
    );
  if (view === 'packs') return <PackScreen uid={uid} onBack={() => setView('squad')} onPoints={onPoints} />;
  if (view === 'career')
    return (
      <CareerScreen
        uid={uid}
        myColor={kit.color}
        refresh={careerRefresh}
        onBack={() => setView('squad')}
        onPlay={(club, lvl) => {
          if (picked.length < 3) {
            setNote('Career toglohyn omno 3 toglogchoo songo');
            return setView('squad');
          }
          const mine = picked.map(findP);
          const rk = KITS.find((k) => k.key !== kit.key);
          setTeams({ home: { name: 'Playnex FC', short: 'PLX', color: kit.color, dark: kit.dark, players: mine }, away: { name: club.name, short: club.short, color: club.color, dark: club.dark, players: clubSquad(club, picked) } });
          setCareerCtx({ club, level: lvl });
          setView('match');
        }}
      />
    );
  if (view === 'match' && teams)
    return use2D ? (
      <FootballMatch home={teams.home} away={teams.away} level={careerCtx ? careerCtx.level : level} onQuit={() => setView('squad')} onEnd={onMatchEnd} />
    ) : (
      <FootballMatch3D home={teams.home} away={teams.away} level={careerCtx ? careerCtx.level : level} onQuit={() => setView('squad')} onEnd={onMatchEnd} onError={() => setUse2D(true)} />
    );
  if (view === 'shootout' && teams) return <Shootout home={teams.home} away={teams.away} level={level} onDone={(p) => finish(match.score, p, match)} />;
  if (view === 'result' && result) return <Result r={result} teams={teams} onAgain={() => setView('match')} onMenu={() => setView('squad')} />;

  const best = wallet.best[BEST_KEY];
  const mine = picked.map(findP);
  const rivals = picked.length === 3 && owned.length === 6 ? rivalOrder(ALL_PLAYERS.filter((p) => owned.includes(p.id) && !picked.includes(p.id))) : [];
  const avg = (list) => (list.length ? Math.round(list.reduce((a, p) => a + p.ovr, 0) / list.length) : '-');

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
      <TouchableOpacity onPress={onBack} style={m.back}><Ionicons name="arrow-back" size={22} color="#fff" /></TouchableOpacity>
      <LinearGradient colors={['#1F8A4C', '#0A3D24']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={m.hero}>
        <Image source={require('../assets/football/ball.png')} style={{ width: 64, height: 64 }} />
        <View style={{ flex: 1, marginLeft: 14 }}>
          <View style={m.tag}><Text style={m.tagT}>FOOTBALL · 3v3</Text></View>
          <Text style={m.title}>Ultimate 3v3</Text>
          <Text style={m.sub}>3 toglogchoo songoj bagaa burduul · uldsen 3 ni opponent</Text>
        </View>
      </LinearGradient>

      {/* Horvoo: Packs, Career */}
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
        <TouchableOpacity activeOpacity={0.88} onPress={() => setView('packs')} style={{ flex: 1 }}>
          <LinearGradient colors={['#FFF2C4', '#C98A1A']} style={m.mode}>
            <Ionicons name="albums" size={24} color="#2A1E05" />
            <Text style={m.modeT}>Player Packs</Text>
            <Text style={m.modeS}>{owned.length}/{ALL_PLAYERS.length} players</Text>
          </LinearGradient>
        </TouchableOpacity>
        <TouchableOpacity activeOpacity={0.88} onPress={() => { setNote(''); setView('career'); }} style={{ flex: 1 }}>
          <LinearGradient colors={['#5B5BF0', '#2A2A9E']} style={m.mode}>
            <Ionicons name="trophy" size={24} color="#F2B01E" />
            <Text style={[m.modeT, { color: '#fff' }]}>Career</Text>
            <Text style={[m.modeS, { color: '#D7DAFF' }]}>6-match season</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
      {!!note && <Text style={{ color: '#FFB3C0', marginTop: 10, fontWeight: '700' }}>{note}</Text>}

      <View style={m.h2Row}>
        <Text style={m.h2}>Pick your 3</Text>
        <Text style={m.h2s}>{picked.length}/3 · 1 = FWD, 2 = MID, 3 = GK</Text>
      </View>
      <View style={m.grid}>
        {ALL_PLAYERS.filter((p) => owned.includes(p.id)).map((p) => {
          const idx = picked.indexOf(p.id);
          return <Card key={p.id} p={p} idx={idx} onPress={() => toggle(p.id)} kit={kit} dim={picked.length === 3 && idx < 0} />;
        })}
      </View>

      {picked.length === 3 && (
        <View style={m.vs}>
          <TeamCol title="Playnex FC" color={kit.color} list={mine} ovr={avg(mine)} />
          <Text style={m.vsT}>VS</Text>
          <TeamCol title="Rivals" color="#9EA4CC" list={rivals} ovr={avg(rivals)} right />
        </View>
      )}

      <Text style={m.h2}>Kit</Text>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {KITS.map((k) => (
          <TouchableOpacity key={k.key} onPress={() => setKit(k)} style={[m.kitB, { backgroundColor: k.color, borderColor: kit.key === k.key ? '#fff' : 'transparent' }]}>
            {kit.key === k.key && <Ionicons name="checkmark" size={20} color="#fff" />}
          </TouchableOpacity>
        ))}
      </View>

      <Text style={m.h2}>Difficulty</Text>
      <View style={m.seg}>
        {LEVELS.map((l) => (
          <TouchableOpacity key={l.key} onPress={() => setLevel(l.key)} style={[m.segB, level === l.key && { backgroundColor: kit.color }]}>
            <Text style={[m.segT, level === l.key && { color: '#fff' }]}>{l.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={m.info}>
        <View style={m.infoC}><Text style={m.infoV}>+{REWARD.win}</Text><Text style={m.infoL}>WIN</Text></View>
        <View style={m.infoC}><Text style={m.infoV}>+{REWARD.penWin}</Text><Text style={m.infoL}>PENS WIN</Text></View>
        <View style={m.infoC}><Text style={m.infoV}>{best !== undefined ? best : '-'}</Text><Text style={m.infoL}>BEST GOALS</Text></View>
      </View>

      <TouchableOpacity activeOpacity={0.9} disabled={picked.length < 3} onPress={play} style={[m.play, { backgroundColor: kit.color, opacity: picked.length < 3 ? 0.4 : 1 }]}>
        <Ionicons name="football" size={22} color="#fff" />
        <Text style={m.playT}>{picked.length < 3 ? 'Pick ' + (3 - picked.length) + ' more' : 'Kick off'}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => setView('tutorial')} style={{ alignSelf: 'center', marginTop: 14 }}>
        <Text style={{ color: colors.muted, fontWeight: '700' }}>How to play</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

// FIFA Ultimate Team shig alt kart
function Card({ p, idx, onPress, kit, dim }) {
  const on = idx >= 0;
  return (
    <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={[m.cardW, dim && { opacity: 0.55 }]}>
      <LinearGradient colors={on ? ['#FFE9A8', '#E8B84A', '#A6761E'] : ['#F2DFA0', '#CFA44A', '#8A6420']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[m.card, on && { borderColor: kit.color, borderWidth: 3 }]}>
        <View style={m.cardTop}>
          <View>
            <Text style={m.ovr}>{p.ovr}</Text>
            <Text style={m.pos}>{p.pos}</Text>
            <Text style={m.nat}>{p.nat}</Text>
          </View>
          <View style={m.face}>
            {p.photo ? <Image source={p.photo} style={{ width: '100%', height: '100%' }} /> : <LinearGradient colors={[p.color, '#1B1F2A']} style={m.faceInit}><Text style={m.faceT}>{initials(p)}</Text></LinearGradient>}
          </View>
        </View>
        <Text style={m.cName} numberOfLines={1}>{p.name.toUpperCase()}</Text>
        <View style={m.stats}>
          {[
            ['PAC', p.spd],
            ['SHO', p.sho],
            ['PAS', p.pas],
            ['DEF', p.def],
          ].map(([l, v]) => (
            <View key={l} style={{ alignItems: 'center' }}>
              <Text style={m.stV}>{v}</Text>
              <Text style={m.stL}>{l}</Text>
            </View>
          ))}
        </View>
        {on && (
          <View style={[m.badge, { backgroundColor: kit.color }]}>
            <Text style={m.badgeT}>{idx + 1} · {ROLES[idx]}</Text>
          </View>
        )}
      </LinearGradient>
    </TouchableOpacity>
  );
}

function TeamCol({ title, color, list, ovr, right }) {
  return (
    <View style={{ flex: 1, alignItems: right ? 'flex-end' : 'flex-start' }}>
      <Text style={[m.tcT, { color }]}>{title}</Text>
      <Text style={m.tcO}>OVR {ovr}</Text>
      {list.map((p, i) => (
        <View key={p.id} style={[m.tcRow, right && { flexDirection: 'row-reverse' }]}>
          <View style={[m.tcFace, { borderColor: color }]}>{p.photo ? <Image source={p.photo} style={{ width: '100%', height: '100%' }} /> : <Text style={m.tcInit}>{initials(p)}</Text>}</View>
          <Text style={m.tcN} numberOfLines={1}>{p.name}</Text>
          <Text style={m.tcR}>{ROLES[i]}</Text>
        </View>
      ))}
    </View>
  );
}

// ---------------- Zaavar ----------------
function Tutorial({ kit, onStart, onBack }) {
  const [i, setI] = useState(0);
  const STEPS = [
    { icon: 'move', title: 'MOVE', text: 'Zuun talaar delgets deer huruugaa tavij chirne = joystick. Shar duguitai togloch bol chi.' },
    { icon: 'flash', title: 'SPRINT', text: 'SPRINT-iig darj barival hurdan guine. Huch (tsenher shugam) duussan bol amarna.' },
    { icon: 'arrow-redo', title: 'PASS', text: 'PASS = harj bui zug ruu chuluutei naiz ruu damjuulna. Bumbug avsan togloch ruu udirdlaga shiljine.' },
    { icon: 'football', title: 'SHOOT', text: 'SHOOT-iig darj barina, huch duurne. NOGOON hesegt suliluul! Ulaan = hondlon deguur. Joystick-oor zuun/baruun bulan ruu chiglene.' },
    { icon: 'hand-left', title: 'DEFEND', text: 'Bumbug opponent-d baival TACKLE darj buliaj avna. Buruu tsag deer = FOUL! Torguuliin talbaid foul = PENALTY. SWITCH = oir togloch ruu shiljine.' },
    { icon: 'trophy', title: 'RULES', text: '2 hagas (0-90 minut). Bumbug hajuugaar garval AUT, haalganii shugamaar garval KORNER esvel GOAL KICK. Tentsvel torguuliin tsuvral. 3 dahi songoson togloch chin haalgach.' },
  ];
  const st = STEPS[i];
  const last = i === STEPS.length - 1;
  return (
    <View style={{ flex: 1, padding: 20 }}>
      <TouchableOpacity onPress={onBack} style={m.back}><Ionicons name="arrow-back" size={22} color="#fff" /></TouchableOpacity>
      <Text style={m.title}>How to play</Text>
      <View style={m.dots}>{STEPS.map((_, j) => <View key={j} style={[m.dotS, j === i && { backgroundColor: kit.color, width: 22 }]} />)}</View>
      <View style={m.tCard}>
        <View style={[m.tIcon, { backgroundColor: kit.color }]}><Ionicons name={st.icon} size={40} color="#fff" /></View>
        <Text style={m.tTitle}>{st.title}</Text>
        <Text style={m.tText}>{st.text}</Text>
        {st.title === 'SHOOT' && (
          <View style={m.tMeter}>
            <View style={{ flex: 45, backgroundColor: '#FFD34D' }} />
            <View style={{ flex: 40, backgroundColor: '#2BD47D' }} />
            <View style={{ flex: 15, backgroundColor: '#FF4D6A' }} />
          </View>
        )}
      </View>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 'auto' }}>
        {i > 0 && (
          <TouchableOpacity onPress={() => setI(i - 1)} style={[m.play, { flex: 1, backgroundColor: 'transparent', borderWidth: 1, borderColor: '#5A6190' }]}><Text style={m.playT}>Back</Text></TouchableOpacity>
        )}
        <TouchableOpacity onPress={() => (last ? onStart() : setI(i + 1))} style={[m.play, { flex: 2, backgroundColor: kit.color }]}>
          <Text style={m.playT}>{last ? "Let's play" : 'Next'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ---------------- Ur dun ----------------
function Result({ r, teams, onAgain, onMenu }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(a, { toValue: 1, duration: 700, easing: Easing.out(Easing.back(1.6)), useNativeDriver: true }).start();
  }, [a]);
  const won = r.outcome === 'win' || r.outcome === 'penWin';
  const title = won ? 'YOU WIN!' : 'YOU LOSE';
  const tc = won ? teams.home.color : '#FF8A8A';
  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <Animated.View style={{ alignItems: 'center', marginTop: 24, opacity: a, transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] }}>
        <Ionicons name={won ? 'trophy' : 'sad'} size={60} color={won ? '#F2B01E' : tc} />
        <Text style={[m.resT, { color: tc }]}>{title}</Text>
        <View style={m.resRow}>
          <Text style={[m.resTeam, { color: teams.home.color }]}>{teams.home.short}</Text>
          <Text style={m.resScore}>{r.me} - {r.cpu}</Text>
          <Text style={[m.resTeam, { color: teams.away.color }]}>{teams.away.short}</Text>
        </View>
        {r.pens && <Text style={m.pens}>Penalties {r.pens.home} - {r.pens.away}</Text>}
        {r.scorers.length > 0 && <Text style={m.scorers}>⚽ {r.scorers.map((p) => p.name + (p.goals > 1 ? ' x' + p.goals : '')).join(', ')}</Text>}
        {r.record && <View style={[m.rec, { backgroundColor: teams.home.color }]}><Text style={m.recT}>NEW RECORD · {r.me} goals</Text></View>}
      </Animated.View>

      {r.motm && (
        <View style={m.motm}>
          <View style={[m.tcFace, { width: 56, height: 56, borderRadius: 28, borderColor: '#F2B01E' }]}>{r.motm.photo ? <Image source={r.motm.photo} style={{ width: '100%', height: '100%' }} /> : <Text style={m.tcInit}>{initials(r.motm)}</Text>}</View>
          <View style={{ marginLeft: 12 }}>
            <Text style={m.motmL}>PLAYER OF THE MATCH</Text>
            <Text style={m.motmN}>{r.motm.full}</Text>
          </View>
        </View>
      )}

      {r.stats && (
        <View style={m.info}>
          <View style={m.infoC}><Text style={m.infoV}>{r.stats.shots[0]}-{r.stats.shots[1]}</Text><Text style={m.infoL}>SHOTS</Text></View>
          <View style={m.infoC}><Text style={m.infoV}>{r.stats.tackles[0]}-{r.stats.tackles[1]}</Text><Text style={m.infoL}>TACKLES</Text></View>
          <View style={m.infoC}><Text style={m.infoV}>{r.stats.fouls[0]}-{r.stats.fouls[1]}</Text><Text style={m.infoL}>FOULS</Text></View>
        </View>
      )}
      <View style={[m.info, { marginTop: 10 }]}>
        <View style={m.infoC}><Text style={[m.infoV, { color: '#F2B01E' }]}>+{r.pts}</Text><Text style={m.infoL}>POINTS</Text></View>
        <View style={m.infoC}><Text style={m.infoV}>{r.total}</Text><Text style={m.infoL}>TOTAL PTS</Text></View>
      </View>
      <TouchableOpacity onPress={onAgain} style={[m.play, { backgroundColor: teams.home.color, marginTop: 24 }]}><Ionicons name="refresh" size={20} color="#fff" /><Text style={m.playT}>Rematch</Text></TouchableOpacity>
      <TouchableOpacity onPress={onMenu} style={{ alignSelf: 'center', marginTop: 14 }}><Text style={{ color: colors.muted, fontWeight: '700' }}>Change squad</Text></TouchableOpacity>
    </ScrollView>
  );
}

const m = StyleSheet.create({
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  hero: { flexDirection: 'row', alignItems: 'center', borderRadius: 20, padding: 16 },
  tag: { alignSelf: 'flex-start', backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  tagT: { color: '#fff', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  title: { color: '#fff', fontSize: 26, fontWeight: '900', marginTop: 6 },
  sub: { color: 'rgba(255,255,255,0.85)', fontSize: 13, marginTop: 4 },
  mode: { borderRadius: 16, padding: 14 },
  modeT: { color: '#2A1E05', fontWeight: '900', fontSize: 16, marginTop: 6 },
  modeS: { color: 'rgba(42,30,5,0.75)', fontWeight: '700', fontSize: 12, marginTop: 2 },
  h2Row: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  h2: { color: '#fff', fontSize: 17, fontWeight: '800', marginTop: 22, marginBottom: 10 },
  h2s: { color: colors.muted, fontSize: 11, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  cardW: { width: '48.5%' },
  card: { borderRadius: 16, padding: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between' },
  ovr: { color: '#2A1E05', fontSize: 28, fontWeight: '900', lineHeight: 30 },
  pos: { color: '#2A1E05', fontWeight: '900', fontSize: 13 },
  nat: { color: '#4A3608', fontWeight: '800', fontSize: 11, marginTop: 4 },
  face: { width: 86, height: 86, borderRadius: 12, overflow: 'hidden', backgroundColor: '#1B1F2A' },
  faceInit: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  faceT: { color: '#fff', fontSize: 30, fontWeight: '900' },
  cName: { color: '#2A1E05', fontWeight: '900', fontSize: 15, textAlign: 'center', marginTop: 6, letterSpacing: 0.5 },
  stats: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6, borderTopWidth: 1, borderColor: 'rgba(42,30,5,0.25)', paddingTop: 6 },
  stV: { color: '#2A1E05', fontWeight: '900', fontSize: 13 },
  stL: { color: '#4A3608', fontWeight: '800', fontSize: 9 },
  badge: { position: 'absolute', top: -8, alignSelf: 'center', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 3, borderWidth: 2, borderColor: '#fff' },
  badgeT: { color: '#fff', fontWeight: '900', fontSize: 11, letterSpacing: 1 },
  vs: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 12, marginTop: 16 },
  vsT: { color: '#fff', fontWeight: '900', fontSize: 18, marginHorizontal: 8 },
  tcT: { fontWeight: '900', fontSize: 14 },
  tcO: { color: colors.muted, fontWeight: '800', fontSize: 11, marginBottom: 6 },
  tcRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  tcFace: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, overflow: 'hidden', backgroundColor: '#1B1F2A', alignItems: 'center', justifyContent: 'center' },
  tcInit: { color: '#fff', fontWeight: '900', fontSize: 10 },
  tcN: { color: '#fff', fontWeight: '700', fontSize: 12, maxWidth: 80 },
  tcR: { color: colors.muted, fontWeight: '800', fontSize: 10 },
  kitB: { width: 44, height: 44, borderRadius: 22, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  seg: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: 14, padding: 4, borderWidth: 1, borderColor: colors.border },
  segB: { flex: 1, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  segT: { color: '#fff', fontWeight: '800' },
  info: { flexDirection: 'row', gap: 10, marginTop: 20 },
  infoC: { flex: 1, backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.border, paddingVertical: 12, alignItems: 'center' },
  infoV: { color: '#fff', fontSize: 20, fontWeight: '900' },
  infoL: { color: colors.muted, fontSize: 10, fontWeight: '800', letterSpacing: 1, marginTop: 2 },
  play: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 56, borderRadius: 28, marginTop: 22 },
  playT: { color: '#fff', fontSize: 17, fontWeight: '900' },
  dots: { flexDirection: 'row', gap: 6, marginTop: 14 },
  dotS: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.border },
  tCard: { backgroundColor: colors.card, borderRadius: 22, borderWidth: 1, borderColor: colors.border, padding: 22, marginTop: 20, alignItems: 'center' },
  tIcon: { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center' },
  tTitle: { color: '#fff', fontSize: 24, fontWeight: '900', marginTop: 16, letterSpacing: 1 },
  tText: { color: '#D7DAFF', fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 10 },
  tMeter: { flexDirection: 'row', width: '100%', height: 14, borderRadius: 7, overflow: 'hidden', marginTop: 18 },
  resT: { fontSize: 40, fontWeight: '900', marginTop: 8, letterSpacing: 1 },
  resRow: { flexDirection: 'row', alignItems: 'center', marginTop: 14, gap: 18 },
  resTeam: { fontWeight: '900', fontSize: 20, letterSpacing: 1 },
  resScore: { color: '#fff', fontSize: 46, fontWeight: '900' },
  pens: { color: '#FFD34D', fontWeight: '800', marginTop: 4 },
  scorers: { color: '#D7DAFF', marginTop: 8, fontWeight: '700', textAlign: 'center' },
  rec: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 6, marginTop: 14 },
  recT: { color: '#fff', fontWeight: '900', letterSpacing: 1 },
  motm: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: '#F2B01E', padding: 12, marginTop: 20 },
  motmL: { color: '#F2B01E', fontWeight: '900', fontSize: 11, letterSpacing: 1 },
  motmN: { color: '#fff', fontWeight: '900', fontSize: 17, marginTop: 2 },
});
