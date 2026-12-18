// 3-Point Contest (NBA All-Star): 5 bairlal x 5 bumbug, suuliinh n money ball (2 onoo), 70 sec.
// 2K shig shot meter: daraad barina -> nogoon hesegt tavibal 100% orno. Rating undur = nogoon tsonh urgun.
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, Pressable, ScrollView, StyleSheet, Image, Animated, Easing, Modal } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { getWallet, addPoints } from '../points';

const FILL = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 };

// Togloomiin zurag (Higgsfield-eer uusgesen)
const COURT_CENTER = require('../assets/game/court_center.jpg');
const COURT_SIDE = require('../assets/game/court_side.jpg');
const COURT_CORNER = require('../assets/game/court_corner.jpg');
const HOOP_CLOSE = require('../assets/game/hoop_close.jpg');
const HOOP_FRONT = require('../assets/game/hoop_front.png'); // obruchiin urd heseg + tor (bumbug ard n orno)
const BALL_IMG = require('../assets/game/ball.png');
const MONEY_IMG = require('../assets/game/money_ball.png');
const SPRITES = {
  curry: { idle: require('../assets/game/curry_idle.png'), shoot: require('../assets/game/curry_shoot.png'), win: require('../assets/game/curry_win.png'), celeb: require('../assets/game/curry_celeb.png') },
  durant: { idle: require('../assets/game/durant_idle.png'), shoot: require('../assets/game/durant_shoot.png'), win: require('../assets/game/durant_win.png'), celeb: require('../assets/game/durant_celeb.png') },
  kobe: { idle: require('../assets/game/kobe_idle.png'), shoot: require('../assets/game/kobe_shoot.png'), win: require('../assets/game/kobe_win.png'), celeb: require('../assets/game/kobe_celeb.png') },
  lebron: { idle: require('../assets/game/lebron_idle.png'), shoot: require('../assets/game/lebron_shoot.png'), win: require('../assets/game/lebron_win.png'), celeb: require('../assets/game/lebron_celeb.png') },
};
const SPOT_NAMES = ['LEFT CORNER', 'LEFT WING', 'TOP OF THE KEY', 'RIGHT WING', 'RIGHT CORNER'];
// mini gazriin zurag deerh 5 tseg (deed taldaa obruch)
const MAP_SPOTS = [[0.1, 0.15], [0.22, 0.68], [0.5, 0.86], [0.78, 0.68], [0.9, 0.15]];

const HS = (id) => 'https://a.espncdn.com/i/headshots/nba/players/full/' + id + '.png';
export const SHOOTERS = [
  { key: 'curry', name: 'Stephen Curry', no: '#30', rating: 99, speed: 820, img: HS(3975), colors: ['#1D428A', '#0B1F4A'], accent: '#FFC72C', celeb: 'NIGHT NIGHT', celebIcon: 'moon' },
  { key: 'durant', name: 'Kevin Durant', no: '#7', rating: 88, speed: 880, img: HS(3202), colors: ['#CE1141', '#5E0820'], accent: '#C4CED4', celeb: "CAN'T HEAR YOU", celebIcon: 'ear' },
  { key: 'kobe', name: 'Kobe Bryant', no: '#24', rating: 86, speed: 900, img: HS(110), colors: ['#552583', '#2A1242'], accent: '#FDB927', celeb: 'MAMBA MODE', celebIcon: 'flash' },
  { key: 'lebron', name: 'LeBron James', no: '#23', rating: 80, speed: 940, img: HS(1966), colors: ['#3A3A8C', '#16163F'], accent: '#F2B01E', celeb: 'KING FLEX', celebIcon: 'trophy' },
];

const SHOTS = 25;
const TIME = 70;
const GREEN = '#2BD47D';
const YELLOW = '#F2B01E';
const RED = '#FF4D6A';
const SPOTS = [
  { x: 0.1, y: 0.2, name: 'Left corner' },
  { x: 0.2, y: 0.47, name: 'Left wing' },
  { x: 0.5, y: 0.58, name: 'Top of key' },
  { x: 0.8, y: 0.47, name: 'Right wing' },
  { x: 0.9, y: 0.2, name: 'Right corner' },
];

// Nogoon tsonh: tuv 0.85, urgun n rating-aas hamaarna
const zoneOf = (rating) => {
  const w = 0.04 + ((rating - 70) / 30) * 0.1;
  return { c: 0.85, h: w / 2 };
};

// Tavisan bairlalaas ur dun: { text, color, green, chance }
function judge(v, rating) {
  const { c, h } = zoneOf(rating);
  if (v >= 1) return { text: 'Too Late', color: RED, chance: 0.02 };
  const d = v - c;
  const a = Math.abs(d);
  const side = d < 0 ? 'Early' : 'Late';
  if (a <= h * 0.35) return { text: 'PERFECT', color: GREEN, green: true, chance: 1 };
  if (a <= h) return { text: 'Excellent', color: GREEN, green: true, chance: 1 };
  if (a <= h + 0.05) return { text: 'Slightly ' + side, color: YELLOW, chance: 0.35 + (rating - 70) / 100 };
  if (a <= h + 0.15) return { text: side, color: RED, chance: 0.12 + (rating - 70) / 200 };
  return { text: 'Very ' + side, color: RED, chance: 0.02 };
}

export default function ThreePointScreen({ uid, onBack, onPoints }) {
  const [phase, setPhase] = useState('pick'); // pick | play | result
  const [p, setP] = useState(null);
  const [wallet, setWallet] = useState({ points: 0, best: {} });
  const [shooting, setShooting] = useState(false); // shidelttei zurag
  const [endAt, setEndAt] = useState(null); // tsag duusah agshin
  const [paused, setPaused] = useState(false);
  const [tutorial, setTutorial] = useState(false); // zaavar
  const [used, setUsed] = useState(0); // zartsuulsan sekund
  const [chosen, setChosen] = useState(null); // taniltsuulga
  const [celeb, setCeleb] = useState(false); // temdeglel
  const [frozen, setFrozen] = useState(false); // tsag tur zogsoh
  const [newHigh, setNewHigh] = useState(false); // shine deed onoo
  const [hsToast, setHsToast] = useState(false);
  const [shot, setShot] = useState(0); // 0..24
  const [score, setScore] = useState(0);
  const [makes, setMakes] = useState(0);
  const [greens, setGreens] = useState(0);
  const [log, setLog] = useState([]); // bumbug burt: 'make' | 'miss'
  const [time, setTime] = useState(TIME);
  const [busy, setBusy] = useState(false);
  const [fb, setFb] = useState(null); // { text, color, made }
  const [meterColor, setMeterColor] = useState('#fff');
  const [earned, setEarned] = useState(0);

  const meter = useRef(new Animated.Value(0)).current;
  const val = useRef(0);
  const holding = useRef(false);
  const run = useRef(null);
  const jump = useRef(new Animated.Value(0)).current; // 0 zogsoh,1 bohiih,2 orgil,3 gazardah
  const flight = useRef(new Animated.Value(0)).current; // 0..1 garaas -> obruchiin deer
  const fin = useRef(new Animated.Value(0)).current; // 0..1 orokh / murguh
  const spin = useRef(new Animated.Value(0)).current; // bumbugnii ergelt
  const [flying, setFlying] = useState(false);
  const [miss, setMiss] = useState(0); // -1 / 1 murguh tal
  const fbAnim = useRef(new Animated.Value(0)).current;
  const over = useRef(false);
  const scoreRef = useRef(0);
  const closeOp = useRef(new Animated.Value(0)).current; // money ball oirtoh kamer
  const closeT = useRef(new Animated.Value(0)).current;
  const closeFin = useRef(new Animated.Value(0)).current;
  const remain = useRef(TIME * 1000);
  const prevBest = useRef(0);
  const toastShown = useRef(false);

  useEffect(() => {
    getWallet(uid).then(setWallet);
    const id = meter.addListener(({ value }) => (val.current = value));
    return () => meter.removeListener(id);
  }, [uid, meter]);

  useEffect(() => {
    if (phase === 'play' && time === 0 && !busy) finish();
    // eslint-disable-next-line
  }, [time, busy, phase]);

  const start = (sh) => {
    setChosen(null);
    prevBest.current = wallet.best['3pt-' + sh.key] || 0;
    toastShown.current = false;
    setNewHigh(false);
    setHsToast(false);
    setP(sh);
    setShot(0);
    setScore(0);
    scoreRef.current = 0;
    setMakes(0);
    setGreens(0);
    setLog([]);
    setTime(TIME);
    setFb(null);
    setBusy(false);
    over.current = false;
    meter.setValue(0);
    closeOp.setValue(0);
    setEndAt(null);
    setPaused(false);
    setTutorial(true); // ehleed zaavar
    setPhase('play');
  };

  // Zaavar haasan: 70 sec ehelne
  const begin = () => {
    setTutorial(false);
    setEndAt(Date.now() + TIME * 1000);
  };
  const pause = () => {
    if (!endAt || paused) return;
    remain.current = Math.max(0, endAt - Date.now());
    setPaused(true);
  };
  const resume = () => {
    setEndAt(Date.now() + remain.current);
    setPaused(false);
  };

  const finish = async () => {
    if (over.current) return;
    over.current = true;
    holding.current = false;
    if (run.current) run.current.stop();
    setUsed(endAt ? Math.min(TIME, Math.round(TIME - Math.max(0, endAt - Date.now()) / 1000)) : TIME);
    const sc = scoreRef.current;
    const pts = sc * 3 + (sc >= 20 ? 10 : 0);
    setEarned(pts);
    setNewHigh(sc > 0 && sc > prevBest.current);
    const w = await addPoints(uid, pts, '3pt-' + p.key, sc);
    setWallet(w);
    if (onPoints) onPoints(w.points);
    setPhase('result');
  };

  // ---- shot meter ----
  const pressIn = () => {
    if (busy || over.current || shot >= SHOTS || time === 0 || paused || frozen || tutorial || !endAt) return;
    holding.current = true;
    setMeterColor('#fff');
    setFb(null);
    meter.setValue(0);
    run.current = Animated.timing(meter, { toValue: 1, duration: p.speed, easing: Easing.linear, useNativeDriver: false });
    run.current.start(({ finished }) => {
      if (finished && holding.current) release(1);
    });
  };
  const pressOut = () => {
    if (!holding.current) return;
    if (run.current) run.current.stop();
    release(val.current);
  };

  const release = (v) => {
    holding.current = false;
    setBusy(true);
    const j = judge(v, p.rating);
    const made = j.green || Math.random() < j.chance;
    const money = shot % 5 === 4;
    setMeterColor(j.color);
    setFb({ text: j.text, color: j.color, made, money });
    fbAnim.setValue(0);
    Animated.spring(fbAnim, { toValue: 1, useNativeDriver: true, friction: 5 }).start();
    setMiss(Math.random() < 0.5 ? -1 : 1);

    jump.setValue(0);
    flight.setValue(0);
    fin.setValue(0);
    spin.setValue(0);
    closeT.setValue(0);
    closeFin.setValue(0);

    // 1) bohiij hool tsugluulna -> 2) usrej ehlengut garaas bumbug garna -> 3) gazardana
    Animated.timing(jump, { toValue: 1, duration: 140, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(() => {
      setShooting(true); // gar deesh
      Animated.sequence([
        Animated.timing(jump, { toValue: 2, duration: 260, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(jump, { toValue: 3, duration: 380, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      ]).start();
      setTimeout(() => setShooting(false), 1000);
      setTimeout(() => {
      setFlying(true);
      // bumbug ergelduulne (backspin)
      Animated.timing(spin, { toValue: 1, duration: money ? 2300 : 1350, easing: Easing.linear, useNativeDriver: true }).start();
      const anim = money
        ? // money ball: deesh garmagts kamer obruchid oirtono
          Animated.sequence([
            Animated.timing(flight, { toValue: 0.42, duration: 330, easing: Easing.linear, useNativeDriver: true }),
            Animated.timing(closeOp, { toValue: 1, duration: 200, useNativeDriver: true }),
            Animated.timing(closeT, { toValue: 1, duration: 620, easing: Easing.in(Easing.quad), useNativeDriver: true }),
            Animated.timing(closeFin, { toValue: 1, duration: made ? 560 : 760, easing: made ? Easing.in(Easing.quad) : Easing.out(Easing.quad), useNativeDriver: true }),
            Animated.delay(380),
            Animated.timing(closeOp, { toValue: 0, duration: 240, useNativeDriver: true }),
          ])
        : Animated.sequence([
            Animated.timing(flight, { toValue: 1, duration: 780, easing: Easing.linear, useNativeDriver: true }),
            Animated.timing(fin, { toValue: 1, duration: made ? 420 : 650, easing: made ? Easing.in(Easing.quad) : Easing.linear, useNativeDriver: true }),
          ]);
    anim.start(() => {
      setFlying(false);
      if (made) {
        scoreRef.current += money ? 2 : 1;
        setScore(scoreRef.current);
        // togloh yavtsad deed onoog evdvel
        if (prevBest.current > 0 && scoreRef.current > prevBest.current && !toastShown.current) {
          toastShown.current = true;
          setHsToast(true);
          setTimeout(() => setHsToast(false), 2200);
        }
        setMakes((x) => x + 1);
      }
      if (j.green) setGreens((x) => x + 1);
      setLog((l) => [...l, made ? 'make' : 'miss']);
      const nx = shot + 1;
      setShot(nx);
      setTimeout(() => {
        meter.setValue(0);
        setMeterColor('#fff');
        if (nx >= SHOTS) {
          setBusy(false);
          finish();
        } else if (made && money) celebrate();
        else setBusy(false);
      }, 280);
    });
      }, 120); // usreltiin 120ms-d bumbug garaas garna
    });
  };

  // Money ball orvol: toglogchiin temdeglel (tsag zogsono)
  const celebrate = () => {
    remain.current = Math.max(0, endAt - Date.now());
    setFrozen(true);
    setCeleb(true);
    setTimeout(() => {
      setCeleb(false);
      setEndAt(Date.now() + remain.current);
      setFrozen(false);
      setBusy(false);
    }, 1700);
  };

  // ---------- 1. Toglogch songoh ----------
  if (phase === 'pick') {
    return (
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 30 }}>
        <View style={s.head}>
          <TouchableOpacity onPress={onBack} style={s.round}><Ionicons name="arrow-back" size={22} color="#fff" /></TouchableOpacity>
          <View style={s.ptsPill}><Ionicons name="trophy" size={14} color="#F2B01E" /><Text style={s.ptsPillT}>{wallet.points} pts</Text></View>
        </View>
        <Text style={s.title}>3-Point Contest</Text>
        <Text style={s.sub}>Shidegchee songo. 3PT rating undur baih tusam nogoon tsonh urgun.</Text>
        <View style={s.grid}>
          {SHOOTERS.map((sh) => {
            const best = wallet.best['3pt-' + sh.key];
            return (
              <TouchableOpacity key={sh.key} activeOpacity={0.9} onPress={() => setChosen(sh)} style={{ width: '48%' }}>
                <LinearGradient colors={sh.colors} style={s.pCard}>
                  <Text style={[s.pNo, { color: sh.accent }]}>{sh.no}</Text>
                  <Image source={{ uri: sh.img }} style={s.pImg} resizeMode="contain" />
                  <Text style={s.pName} numberOfLines={1}>{sh.name}</Text>
                  <View style={s.rRow}>
                    <Text style={s.rLbl}>3PT</Text>
                    <View style={s.rTrack}><View style={[s.rFill, { width: sh.rating + '%', backgroundColor: sh.rating >= 95 ? GREEN : sh.rating >= 85 ? YELLOW : '#8B8BFF' }]} /></View>
                    <Text style={s.rVal}>{sh.rating}</Text>
                  </View>
                  <Text style={s.pBest}>{best !== undefined ? 'Best: ' + best + '/30' : 'Not played'}</Text>
                </LinearGradient>
              </TouchableOpacity>
            );
          })}
        </View>
        {chosen && <PlayerIntro sh={chosen} best={wallet.best['3pt-' + chosen.key]} onPlay={() => start(chosen)} onClose={() => setChosen(null)} />}
        <View style={s.how}>
          <Text style={s.howT}>How to play</Text>
          <Text style={s.howS}>• SHOOT tovchiig daraad barina, meter deeshee duurne{'\n'}• Nogoon hesegt hurehed suliluul: 100% orno{'\n'}• Ert/oroi suliluulbel orh magadlal buurna{'\n'}• 5 bairlal x 5 bumbug, suuliinh n money ball = 2 onoo{'\n'}• 70 sekund, deed onoo 30 · point = onoo x3</Text>
        </View>
      </ScrollView>
    );
  }

  // ---------- 3. Ur dun ----------
  if (phase === 'result') {
    if (newHigh) return <HighScore p={p} score={score} prev={prevBest.current} earned={earned} onContinue={() => setNewHigh(false)} />;
    return (
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <LinearGradient colors={p.colors} style={s.result}>
          <Hero sh={p} size={190} fire={false} pose="win" />
          <Text style={s.rName}>{p.name}</Text>
          <Text style={s.rScore}>{score}<Text style={{ fontSize: 22, color: '#D7DAFF' }}> / 30</Text></Text>
          <View style={s.rStats}>
            <View style={s.rStat}><Text style={s.rStatV}>{makes}/{SHOTS}</Text><Text style={s.rStatL}>Makes</Text></View>
            <View style={s.rStat}><Text style={[s.rStatV, { color: GREEN }]}>{greens}</Text><Text style={s.rStatL}>Greens</Text></View>
            <View style={s.rStat}><Text style={s.rStatV}>{used}s</Text><Text style={s.rStatL}>Time</Text></View>
          </View>
          <View style={s.earn}><Ionicons name="add-circle" size={18} color={GREEN} /><Text style={s.earnT}>{earned} pts</Text></View>
          <Text style={{ color: '#D7DAFF', marginTop: 8, fontWeight: '700' }}>Best: {wallet.best['3pt-' + p.key]}/30 · Total: {wallet.points} pts</Text>
        </LinearGradient>
        <TouchableOpacity style={s.btn} onPress={() => start(p)}><Text style={s.btnT}>Play again</Text></TouchableOpacity>
        <TouchableOpacity style={[s.btn, s.btn2]} onPress={() => setPhase('pick')}><Text style={s.btnT}>Change shooter</Text></TouchableOpacity>
        <TouchableOpacity onPress={onBack} style={{ marginTop: 14, alignSelf: 'center' }}><Text style={{ color: colors.muted, fontWeight: '700' }}>Back to Games</Text></TouchableOpacity>
      </ScrollView>
    );
  }

  // ---------- 2. Togloh (buten delgets, shidegchiin arnaas) ----------
  return (
    <Modal visible animationType="fade" onRequestClose={() => setPaused(true)} supportedOrientations={['portrait']}>
      <Court
        p={p}
        shot={shot}
        score={score}
        log={log}
        busy={busy}
        fb={fb}
        fbAnim={fbAnim}
        meter={meter}
        meterColor={meterColor}
        jump={jump}
        flight={flight}
        fin={fin}
        spin={spin}
        flying={flying}
        closeOp={closeOp}
        closeT={closeT}
        closeFin={closeFin}
        miss={miss}
        shooting={shooting}
        hsToast={hsToast}
        best={wallet.best['3pt-' + p.key] || 0}
        endAt={endAt}
        paused={paused}
        frozen={frozen}
        celeb={celeb}
        onTimeUp={() => setTime(0)}
        onPressIn={pressIn}
        onPressOut={pressOut}
        onPause={pause}
        onResume={resume}
        onQuit={() => { over.current = true; setPaused(false); setEndAt(null); setPhase('pick'); }}
      />
      {tutorial && <Tutorial p={p} onStart={begin} onBack={() => setPhase('pick')} />}
    </Modal>
  );
}

// ---------- Gal (toglogchiin door) ----------
function Fire({ width = 220, height = 180, count = 16 }) {
  const parts = useRef(
    Array.from({ length: count }, (_, i) => ({
      v: new Animated.Value(0),
      x: (Math.random() - 0.5) * width * 0.8,
      size: 26 + Math.random() * 34,
      color: ['#FFE066', '#FFB020', '#FF7A1A', '#FF4D2E'][i % 4],
      dur: 700 + Math.random() * 600,
      delay: Math.random() * 800,
      drift: (Math.random() - 0.5) * 40,
    }))
  ).current;
  const glow = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loops = parts.map((q) =>
      Animated.loop(Animated.sequence([Animated.delay(q.delay), Animated.timing(q.v, { toValue: 1, duration: q.dur, easing: Easing.out(Easing.quad), useNativeDriver: true }), Animated.timing(q.v, { toValue: 0, duration: 0, useNativeDriver: true })]))
    );
    const g = Animated.loop(Animated.sequence([Animated.timing(glow, { toValue: 1, duration: 500, useNativeDriver: true }), Animated.timing(glow, { toValue: 0, duration: 500, useNativeDriver: true })]));
    loops.forEach((l) => l.start());
    g.start();
    return () => {
      loops.forEach((l) => l.stop());
      g.stop();
    };
  }, [parts, glow]);
  return (
    <View pointerEvents="none" style={{ width, height, alignItems: 'center', justifyContent: 'flex-end' }}>
      <Animated.View style={{ position: 'absolute', bottom: 0, width: width * 1.1, height: 50, borderRadius: 60, backgroundColor: '#FF7A1A', opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.7] }), transform: [{ scaleX: glow.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.1] }) }] }} />
      {parts.map((q, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            bottom: 0,
            left: width / 2 + q.x - q.size / 2,
            opacity: q.v.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0] }),
            transform: [
              { translateY: q.v.interpolate({ inputRange: [0, 1], outputRange: [10, -height] }) },
              { translateX: q.v.interpolate({ inputRange: [0, 1], outputRange: [0, q.drift] }) },
              { scale: q.v.interpolate({ inputRange: [0, 1], outputRange: [1.1, 0.25] }) },
            ],
          }}
        >
          <Ionicons name="flame" size={q.size} color={q.color} />
        </Animated.View>
      ))}
    </View>
  );
}

// ---------- Confetti (high score) ----------
function Confetti({ W, H, count = 44 }) {
  const parts = useRef(
    Array.from({ length: count }, (_, i) => ({
      v: new Animated.Value(0),
      x: Math.random() * W,
      w: 6 + Math.random() * 8,
      color: ['#FFC72C', '#2BD47D', '#5B5BF0', '#FF4D6A', '#FFFFFF', '#38BDF8'][i % 6],
      dur: 1800 + Math.random() * 1600,
      delay: Math.random() * 1200,
      sway: (Math.random() - 0.5) * 120,
      rot: (Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 720),
    }))
  ).current;
  useEffect(() => {
    const loops = parts.map((q) => Animated.loop(Animated.sequence([Animated.delay(q.delay), Animated.timing(q.v, { toValue: 1, duration: q.dur, easing: Easing.linear, useNativeDriver: true }), Animated.timing(q.v, { toValue: 0, duration: 0, useNativeDriver: true })])));
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [parts]);
  return (
    <View pointerEvents="none" style={FILL}>
      {parts.map((q, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            left: q.x,
            top: -20,
            width: q.w,
            height: q.w * 1.6,
            borderRadius: 2,
            backgroundColor: q.color,
            transform: [
              { translateY: q.v.interpolate({ inputRange: [0, 1], outputRange: [0, H + 40] }) },
              { translateX: q.v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, q.sway, 0] }) },
              { rotate: q.v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', q.rot + 'deg'] }) },
            ],
          }}
        />
      ))}
    </View>
  );
}

// Toglogch bayraa temdeglene: usren gartah + gal
function Hero({ sh, size = 340, fire = true, pose = 'celeb', intro = false, onCeleb }) {
  const pop = useRef(new Animated.Value(0)).current;
  const hop = useRef(new Animated.Value(0)).current;
  const flash = useRef(new Animated.Value(0)).current;
  const [stage, setStage] = useState(intro ? 0 : 1); // 0 = bumbugtei zogsoh, 1 = temdeglel
  useEffect(() => {
    if (!intro) return;
    setStage(0);
    const t = setTimeout(() => {
      setStage(1);
      flash.setValue(1);
      Animated.timing(flash, { toValue: 0, duration: 500, useNativeDriver: true }).start();
      if (onCeleb) onCeleb();
    }, 650);
    return () => clearTimeout(t);
    // eslint-disable-next-line
  }, [sh, intro]);
  useEffect(() => {
    pop.setValue(0);
    Animated.spring(pop, { toValue: 1, friction: 5, tension: 70, useNativeDriver: true }).start();
    const l = Animated.loop(Animated.sequence([Animated.timing(hop, { toValue: 1, duration: 380, easing: Easing.out(Easing.quad), useNativeDriver: true }), Animated.timing(hop, { toValue: 0, duration: 380, easing: Easing.in(Easing.quad), useNativeDriver: true }), Animated.delay(300)]));
    l.start();
    return () => l.stop();
  }, [sh, pop, hop]);
  const w = (size * 700) / 1200;
  return (
    <View style={{ width: Math.max(w, 240), height: size + 20, alignItems: 'center', justifyContent: 'flex-end' }}>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', bottom: size * 0.2, width: size * 0.9, height: size * 0.9, borderRadius: size, backgroundColor: sh.accent, opacity: flash.interpolate({ inputRange: [0, 1], outputRange: [0, 0.55] }), transform: [{ scale: flash.interpolate({ inputRange: [0, 1], outputRange: [1.4, 0.6] }) }] }} />
      {fire && stage === 1 && (
        <View style={{ position: 'absolute', bottom: 0 }}>
          <Fire width={w * 1.1} height={size * 0.75} />
        </View>
      )}
      <Animated.Image
        source={SPRITES[sh.key][stage === 0 ? 'idle' : pose]}
        style={{
          width: w,
          height: size,
          opacity: pop,
          transform: [{ translateY: Animated.add(pop.interpolate({ inputRange: [0, 1], outputRange: [80, 0] }), hop.interpolate({ inputRange: [0, 1], outputRange: [0, -18] })) }, { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }],
        }}
        resizeMode="contain"
      />
    </View>
  );
}

// Toglogch songohod: tom taniltsuulga
function PlayerIntro({ sh, best, onPlay, onClose }) {
  const bar = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(0)).current;
  const label = useRef(new Animated.Value(0)).current;
  const showLabel = () => {
    label.setValue(0);
    Animated.spring(label, { toValue: 1, friction: 4, tension: 70, useNativeDriver: true }).start();
  };
  useEffect(() => {
    bar.setValue(0);
    slide.setValue(0);
    label.setValue(0);
    Animated.parallel([
      Animated.timing(slide, { toValue: 1, duration: 450, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }),
      Animated.timing(bar, { toValue: sh.rating, duration: 1100, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
    ]).start();
  }, [sh, bar, slide]);
  return (
    <Modal visible animationType="fade" transparent onRequestClose={onClose}>
      <LinearGradient colors={[sh.colors[0], '#05071A']} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <Text style={[intro.no, { color: sh.accent }]}>{sh.no}</Text>
        <Animated.View pointerEvents="none" style={[intro.bigLabel, { opacity: label, transform: [{ scale: label.interpolate({ inputRange: [0, 1], outputRange: [2.2, 1] }) }, { rotate: '-6deg' }] }]}>
          <Ionicons name={sh.celebIcon} size={34} color={sh.accent} />
          <Text style={[intro.bigT, { color: sh.accent }]}>{sh.celeb}</Text>
        </Animated.View>
        <Hero sh={sh} size={360} intro onCeleb={showLabel} />
        <Animated.View style={{ alignItems: 'center', opacity: slide, transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] }}>
          <View style={intro.celeb}><Ionicons name={sh.celebIcon} size={14} color={sh.accent} /><Text style={[intro.celebT, { color: sh.accent }]}>{sh.celeb}</Text></View>
          <Text style={intro.name}>{sh.name.toUpperCase()}</Text>
          <View style={intro.rRow}>
            <Text style={intro.rL}>3PT</Text>
            <View style={intro.track}>
              <Animated.View style={[intro.fill, { backgroundColor: sh.rating >= 95 ? GREEN : sh.rating >= 85 ? YELLOW : '#8B8BFF', width: bar.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }) }]} />
            </View>
            <Text style={intro.rV}>{sh.rating}</Text>
          </View>
          <Text style={intro.best}>{best ? 'Your best: ' + best + ' / 30' : 'First time · set your record!'}</Text>
        </Animated.View>
        <TouchableOpacity style={intro.play} onPress={onPlay} activeOpacity={0.85}>
          <Ionicons name="basketball" size={24} color="#fff" />
          <Text style={intro.playT}>PLAY</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onClose} style={{ marginTop: 14 }}><Text style={{ color: 'rgba(255,255,255,0.7)', fontWeight: '800' }}>Choose another</Text></TouchableOpacity>
      </LinearGradient>
    </Modal>
  );
}

const intro = StyleSheet.create({
  no: { position: 'absolute', top: 70, fontSize: 160, fontWeight: '900', opacity: 0.18 },
  name: { color: '#fff', fontSize: 30, fontWeight: '900', fontStyle: 'italic', letterSpacing: 1, marginTop: 8 },
  rRow: { flexDirection: 'row', alignItems: 'center', gap: 10, width: 260, marginTop: 10 },
  bigLabel: { position: 'absolute', top: '13%', alignItems: 'center', zIndex: 5 },
  bigT: { fontSize: 40, fontWeight: '900', fontStyle: 'italic', letterSpacing: 2, textShadowColor: 'rgba(0,0,0,0.9)', textShadowRadius: 10, textShadowOffset: { width: 3, height: 3 } },
  celeb: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(0,0,0,0.35)', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4, marginTop: 4 },
  celebT: { fontWeight: '900', fontStyle: 'italic', letterSpacing: 1 },
  rL: { color: '#D7DAFF', fontWeight: '900' },
  track: { flex: 1, height: 10, borderRadius: 5, backgroundColor: 'rgba(0,0,0,0.4)', overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5 },
  rV: { color: '#fff', fontWeight: '900', fontSize: 24 },
  best: { color: 'rgba(255,255,255,0.75)', marginTop: 8, fontWeight: '700' },
  play: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#F26B1D', height: 60, paddingHorizontal: 60, borderRadius: 30, marginTop: 26 },
  playT: { color: '#fff', fontSize: 22, fontWeight: '900', fontStyle: 'italic', letterSpacing: 2 },
});

// ---------- Toglogchiin temdeglel (money ball orohod) ----------
function Celebration({ p }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(a, { toValue: 1, friction: 5, tension: 60, useNativeDriver: true }).start();
  }, [a]);
  return (
    <View style={[FILL, { alignItems: 'center', justifyContent: 'center' }]} pointerEvents="none">
      <LinearGradient colors={['rgba(5,7,26,0.1)', 'rgba(5,7,26,0.85)', 'rgba(5,7,26,0.95)']} style={FILL} />
      <View style={{ position: 'absolute', bottom: '8%' }}>
        <Fire width={300} height={260} />
      </View>
      <Animated.Image source={SPRITES[p.key].celeb} resizeMode="contain" style={{ width: 300, height: 514, marginTop: 120, opacity: a, transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }, { translateY: a.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }) }] }} />
      <Animated.View style={{ position: 'absolute', top: '22%', alignItems: 'center', opacity: a, transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [2, 1] }) }] }}>
        <Ionicons name={p.celebIcon} size={40} color={p.accent} />
        <Text style={[cel.t, { color: p.accent }]}>{p.celeb}</Text>
        <Text style={cel.s}>MONEY BALL! +2</Text>
      </Animated.View>
    </View>
  );
}

const cel = StyleSheet.create({
  t: { fontSize: 42, fontWeight: '900', fontStyle: 'italic', letterSpacing: 2, textShadowColor: 'rgba(0,0,0,0.9)', textShadowRadius: 10, textShadowOffset: { width: 3, height: 3 } },
  s: { color: '#fff', fontSize: 18, fontWeight: '900', fontStyle: 'italic', marginTop: 2, textShadowColor: 'rgba(0,0,0,0.9)', textShadowRadius: 6 },
});

// ---------- Shine deed onoo ----------
function HighScore({ p, score, prev, earned, onContinue }) {
  const [L, setL] = useState(null);
  const pulse = useRef(new Animated.Value(0)).current;
  const count = useRef(new Animated.Value(prev)).current;
  const [shown, setShown] = useState(prev);
  useEffect(() => {
    const l = Animated.loop(Animated.sequence([Animated.timing(pulse, { toValue: 1, duration: 450, useNativeDriver: true }), Animated.timing(pulse, { toValue: 0, duration: 450, useNativeDriver: true })]));
    l.start();
    const id = count.addListener(({ value }) => setShown(Math.round(value)));
    Animated.timing(count, { toValue: score, duration: 1400, delay: 400, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    return () => {
      l.stop();
      count.removeListener(id);
    };
  }, [pulse, count, score]);
  return (
    <LinearGradient colors={['#3A1D7A', '#120A33', '#05071A']} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 }} onLayout={(e) => setL(e.nativeEvent.layout)}>
      {L && <Confetti W={L.width} H={L.height} />}
      <Animated.Text style={[hs.title, { transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }) }] }]}>NEW HIGH SCORE!</Animated.Text>
      <Hero sh={p} size={300} />
      <Text style={hs.score}>{shown}<Text style={{ fontSize: 26, color: '#D7DAFF' }}> / 30</Text></Text>
      <Text style={hs.prev}>{prev ? 'Previous best: ' + prev : 'Your first record!'}</Text>
      <View style={hs.earn}><Ionicons name="trophy" size={18} color="#FFC72C" /><Text style={hs.earnT}>+{earned} pts</Text></View>
      <TouchableOpacity style={hs.btn} onPress={onContinue}><Text style={hs.btnT}>CONTINUE</Text></TouchableOpacity>
    </LinearGradient>
  );
}

const hs = StyleSheet.create({
  title: { color: '#FFC72C', fontSize: 34, fontWeight: '900', fontStyle: 'italic', letterSpacing: 1, textShadowColor: '#FF4D2E', textShadowRadius: 14, marginBottom: 6 },
  score: { color: '#fff', fontSize: 72, fontWeight: '900', marginTop: 6 },
  prev: { color: 'rgba(255,255,255,0.75)', fontWeight: '700' },
  earn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 8, marginTop: 14 },
  earnT: { color: '#fff', fontWeight: '900', fontSize: 16 },
  btn: { marginTop: 22, backgroundColor: '#F26B1D', height: 56, paddingHorizontal: 50, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  btnT: { color: '#fff', fontSize: 18, fontWeight: '900', fontStyle: 'italic', letterSpacing: 2 },
});

// ---------- Zaavar: ingej toglono ----------
function Tutorial({ p, onStart, onBack }) {
  const [step, setStep] = useState(0);
  const meterAnim = useRef(new Animated.Value(0)).current;
  const { c, h } = zoneOf(p.rating);
  const MH = 170;

  // meter-iin jishee: duurne -> nogoon deer zogsono -> dahin
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(meterAnim, { toValue: c, duration: p.speed * c, easing: Easing.linear, useNativeDriver: false }),
        Animated.delay(900),
        Animated.timing(meterAnim, { toValue: 0, duration: 1, useNativeDriver: false }),
        Animated.delay(300),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [meterAnim, c, p.speed]);

  const STEPS = [
    { icon: 'hand-left', title: 'HOLD TO SHOOT', text: 'Delgetsiin hamaagui hesgiig daraad barina. Zuun taliin meter dooroos deesh duurne.' },
    { icon: 'radio-button-on', title: 'RELEASE ON GREEN', text: 'Meter NOGOON hesegt hurehed huruugaa suliluul = 100% orno. ' + p.name + '-iin 3PT ' + p.rating + ' tul nogoon tsonh ' + (p.rating >= 95 ? 'urgun' : p.rating >= 85 ? 'dund' : 'naruhan') + '.' },
    { icon: 'speedometer', title: 'TIMING', text: '' },
    { icon: 'basketball', title: 'RULES', text: '' },
  ];
  const st = STEPS[step];
  const last = step === STEPS.length - 1;

  return (
    <View style={tut.bg}>
      <View style={tut.card}>
        <View style={tut.dots}>{STEPS.map((_, i) => <View key={i} style={[tut.dot, i === step && { backgroundColor: '#fff', width: 20 }]} />)}</View>
        <View style={tut.iconWrap}><Ionicons name={st.icon} size={30} color="#fff" /></View>
        <Text style={tut.title}>{st.title}</Text>

        {step <= 1 && (
          <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 14, gap: 18 }}>
            <View style={[hud.meter, { height: MH, width: 26 }]}>
              <LinearGradient colors={['#2BD47D', '#C8E04A', '#F2B01E', '#F26B1D', '#E5384F']} style={FILL} />
              <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: 0, backgroundColor: 'rgba(5,7,26,0.88)', height: meterAnim.interpolate({ inputRange: [0, 1], outputRange: [MH, 0] }) }} />
              <View style={[hud.zone, { bottom: (c - h) * MH, height: h * 2 * MH }]} />
              <Animated.View style={[hud.marker, { backgroundColor: '#fff', bottom: meterAnim.interpolate({ inputRange: [0, 1], outputRange: [0, MH - 4] }) }]} />
            </View>
            <View style={{ alignItems: 'center' }}>
              <Ionicons name={step === 0 ? 'finger-print' : 'checkmark-circle'} size={64} color={step === 0 ? '#fff' : GREEN} />
              <Text style={{ color: step === 0 ? '#fff' : GREEN, fontWeight: '900', marginTop: 6 }}>{step === 0 ? 'HOLD...' : 'RELEASE!'}</Text>
            </View>
          </View>
        )}

        {step === 2 && (
          <View style={{ alignSelf: 'stretch', marginVertical: 12 }}>
            {[['PERFECT / EXCELLENT', GREEN, '100% orno'], ['SLIGHTLY EARLY / LATE', YELLOW, 'Rating-aas hamaarch magadgui'], ['EARLY / LATE', RED, 'Orh magadlal baga'], ['VERY EARLY / TOO LATE', RED, 'Barag orohgui']].map(([a, col, b]) => (
              <View key={a} style={tut.row}>
                <View style={[tut.sw, { backgroundColor: col }]} />
                <View style={{ flex: 1 }}>
                  <Text style={[tut.rowT, { color: col }]}>{a}</Text>
                  <Text style={tut.rowS}>{b}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {step === 3 && (
          <View style={{ alignSelf: 'stretch', marginVertical: 12, gap: 10 }}>
            <View style={tut.rule}><Ionicons name="location" size={20} color="#fff" /><Text style={tut.ruleT}>5 bairlal × 5 bumbug = 25 shidelt</Text></View>
            <View style={tut.rule}><Ball size={22} /><Text style={tut.ruleT}>Engiin bumbug = 1 onoo</Text></View>
            <View style={tut.rule}><Ball size={22} money /><Text style={tut.ruleT}>MONEY BALL (suuliin bumbug) = 2 onoo · kamer tsagragt oirtono</Text></View>
            <View style={tut.rule}><Ionicons name="timer" size={20} color="#fff" /><Text style={tut.ruleT}>70 sekund · deed onoo 30</Text></View>
            <View style={tut.rule}><Ionicons name="trophy" size={20} color="#F2B01E" /><Text style={tut.ruleT}>Point = onoo × 3 (20+ bol +10 bonus)</Text></View>
          </View>
        )}

        {!!st.text && <Text style={tut.text}>{st.text}</Text>}

        <TouchableOpacity style={tut.btn} onPress={() => (last ? onStart() : setStep(step + 1))}>
          <Text style={tut.btnT}>{last ? "LET'S GO!" : 'NEXT'}</Text>
        </TouchableOpacity>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignSelf: 'stretch', marginTop: 12 }}>
          <TouchableOpacity onPress={step ? () => setStep(step - 1) : onBack}><Text style={tut.link}>{step ? 'Back' : 'Exit'}</Text></TouchableOpacity>
          {!last && <TouchableOpacity onPress={onStart}><Text style={tut.link}>Skip</Text></TouchableOpacity>}
        </View>
      </View>
    </View>
  );
}

const tut = StyleSheet.create({
  bg: { ...FILL, backgroundColor: 'rgba(4,6,26,0.82)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  card: { alignSelf: 'stretch', backgroundColor: '#141A45', borderRadius: 24, borderWidth: 1, borderColor: '#2E3670', padding: 22, alignItems: 'center' },
  dots: { flexDirection: 'row', gap: 6, marginBottom: 16 },
  dot: { width: 8, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.25)' },
  iconWrap: { width: 58, height: 58, borderRadius: 29, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  title: { color: '#fff', fontSize: 24, fontWeight: '900', fontStyle: 'italic', marginTop: 12, letterSpacing: 1 },
  text: { color: '#C9CDEE', fontSize: 15, textAlign: 'center', lineHeight: 22, marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderBottomWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  sw: { width: 14, height: 14, borderRadius: 7 },
  rowT: { fontWeight: '900', fontStyle: 'italic', fontSize: 15 },
  rowS: { color: '#C9CDEE', fontSize: 12, marginTop: 2 },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 12, padding: 12 },
  ruleT: { color: '#fff', fontWeight: '700', flex: 1 },
  btn: { alignSelf: 'stretch', height: 54, borderRadius: 27, backgroundColor: '#F26B1D', alignItems: 'center', justifyContent: 'center', marginTop: 18 },
  btnT: { color: '#fff', fontSize: 18, fontWeight: '900', fontStyle: 'italic', letterSpacing: 1 },
  link: { color: '#8A90B8', fontWeight: '800' },
});

// ---------- Talbai (zurag, HUD, meter, bumbug) ----------
const IMG_W = 752;
const IMG_H = 1344;
const VIEWS = [
  { img: COURT_CORNER, rim: [0.718, 0.35], feet: 0.912, mirror: false }, // zuun bulan
  { img: COURT_SIDE, rim: [0.661, 0.346], feet: 0.84, mirror: false }, // zuun jiguur
  { img: COURT_CENTER, rim: [0.499, 0.362], feet: 0.802, mirror: false }, // gol
  { img: COURT_SIDE, rim: [0.661, 0.346], feet: 0.84, mirror: true }, // baruun jiguur
  { img: COURT_CORNER, rim: [0.718, 0.35], feet: 0.912, mirror: true }, // baruun bulan
];
const CLOSE_RIM = [0.5, 0.554];

function Ball({ size, money }) {
  return <Image source={money ? MONEY_IMG : BALL_IMG} style={{ width: size, height: size }} />;
}

// Quadratic bezier-iin tseguud (zuulun numan zam)
const STEPS = Array.from({ length: 13 }, (_, i) => i / 12);
const bez = (a, c, b) => STEPS.map((t) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * c + t * t * b);

// LED tsag (59.28 shig)
function LedTimer({ endAt, paused, onTimeUp }) {
  const [ms, setMs] = useState(TIME * 1000);
  useEffect(() => {
    if (paused || !endAt) return;
    const t = setInterval(() => {
      const left = Math.max(0, endAt - Date.now());
      setMs(left);
      if (left <= 0) {
        clearInterval(t);
        onTimeUp();
      }
    }, 50);
    return () => clearInterval(t);
  }, [endAt, paused, onTimeUp]);
  const sec = Math.floor(ms / 1000);
  const hund = Math.floor((ms % 1000) / 10);
  return (
    <View style={[hud.led, ms <= 15000 && { borderColor: GREEN }]}>
      <Text style={hud.ledT}>{String(sec).padStart(2, '0')}.{String(hund).padStart(2, '0')}</Text>
    </View>
  );
}

function Court(props) {
  const { p, shot, score, log, busy, fb, fbAnim, meter, meterColor, jump, flight, fin, spin, flying, closeOp, closeT, closeFin, miss, shooting, hsToast, best, endAt, paused, frozen, celeb, onTimeUp, onPressIn, onPressOut, onPause, onResume, onQuit } = props;
  const [L, setL] = useState(null);
  const rack = Math.min(4, Math.floor(shot / 5));
  const inRack = shot % 5;
  const money = inRack === 4;
  const view = VIEWS[rack];
  const { c, h } = zoneOf(p.rating);

  let content = null;
  if (L) {
    const { W, H } = L;
    // fon: obruch delgetsiin 30%-d, 3 onoonii shugam (toglogchiin hul) 95%-d
    const FEET = H * 0.95;
    let imgH = (FEET - H * 0.3) / (view.feet - view.rim[1]);
    let imgW = (imgH * IMG_W) / IMG_H;
    if (imgW < W) {
      imgW = W;
      imgH = (imgW * IMG_H) / IMG_W;
    }
    const rimFx = view.mirror ? 1 - view.rim[0] : view.rim[0];
    // obruch delgetsend bagtana, zurag delgetsiig hucheh
    let left = (W - imgW) / 2;
    left = Math.min(left, W * 0.82 - rimFx * imgW);
    left = Math.max(left, W * 0.18 - rimFx * imgW);
    left = Math.min(0, Math.max(W - imgW, left));
    const top = H * 0.3 - view.rim[1] * imgH;
    const rim = { x: left + rimFx * imgW, y: H * 0.3 };
    // toglogch
    const ph = H * 0.56;
    const pw = (ph * 700) / 1200;
    const px = W / 2 - pw / 2;
    const py = FEET - ph; // hul n 3 onoonii shugam deer
    const JUMP = H * 0.06;
    const RB = W * 0.062; // tavtsan deerh bumbug
    const CART_W = RB * 5 + 10;
    const pjy = jump.interpolate({ inputRange: [0, 1, 2, 3], outputRange: [0, H * 0.015, -JUMP, 0] });
    // bumbug usreh YAVTSAD garaas garna (orgild hureh 60%)
    const rel = { x: W / 2, y: py + ph * 0.19 - JUMP * 0.6 };
    const rimW = 0.093 * imgW;
    const B = W * 0.15; // ehleh hemjee
    const sEnd = (rimW * 0.62) / B;
    const above = { x: rim.x, y: rim.y - rimW * 0.8 };
    const ctrl = { x: (rel.x + above.x) / 2, y: Math.min(rel.y, above.y) - H * 0.18 };
    const fx = bez(0, ctrl.x - rel.x, above.x - rel.x);
    const fy = bez(0, ctrl.y - rel.y, above.y - rel.y);
    const k = 1 / sEnd - 1;
    const fs = STEPS.map((t) => 1 / (1 + k * t)); // hol bolohoor jijigrene
    const made = fb && fb.made;
    const side = miss || 1;
    const ax = above.x - rel.x;
    const ay = above.y - rel.y;
    // orokh: obruchiin dund -> tor doosh ; murguh: obruchid tsohiood oino
    const finX = made ? [ax, ax, ax] : [ax, ax + side * rimW * 0.42, ax + side * rimW * 1.7, ax + side * rimW * 2.8];
    const finY = made ? [ay, ay + rimW * 0.75, ay + rimW * 1.65] : [ay, ay + rimW * 0.55, ay - rimW * 0.7, ay + H * 0.32];
    const finIn = made ? [0, 0.45, 1] : [0, 0.25, 0.55, 1];
    const tx = Animated.add(flight.interpolate({ inputRange: STEPS, outputRange: fx }), fin.interpolate({ inputRange: finIn, outputRange: finX.map((v) => v - ax) }));
    const ty = Animated.add(flight.interpolate({ inputRange: STEPS, outputRange: fy }), fin.interpolate({ inputRange: finIn, outputRange: finY.map((v) => v - ay) }));
    const sc = Animated.multiply(flight.interpolate({ inputRange: STEPS, outputRange: fs }), fin.interpolate({ inputRange: [0, 1], outputRange: [1, made ? 0.9 : 0.95] }));
    const op = fin.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, made ? 0 : 0.2] });
    const rot = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-900deg'] });
    const frontOp = made ? fin.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }) : 0;
    const swish = fin.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 0, 1] });

    // money ball: oirtoh kamer
    const cW = Math.max(W, (H * IMG_W) / IMG_H);
    const cImgH = (cW * IMG_H) / IMG_W;
    const cTop = (H - cImgH) / 2;
    const cRim = { x: W / 2, y: cTop + CLOSE_RIM[1] * cImgH };
    const CB = cW * 0.3;
    const cAbove = { x: W / 2 - CB / 2, y: cRim.y - CB * 1.35 };
    const cStart = { x: W / 2 - CB / 2 + side * cW * 0.06, y: -CB * 1.2 };
    const cfx = made ? [cAbove.x, cAbove.x, cAbove.x] : [cAbove.x, cAbove.x + side * cW * 0.3, cAbove.x + side * W * 0.75, cAbove.x + side * W * 1.15];
    const cfy = made ? [cAbove.y, cRim.y - CB * 0.55, cRim.y + CB * 0.75] : [cAbove.y, cRim.y - CB * 0.85, cRim.y - CB * 2.1, cRim.y - CB * 0.4];
    const cfi = made ? [0, 0.4, 1] : [0, 0.3, 0.7, 1];
    const cx = Animated.add(closeT.interpolate({ inputRange: [0, 1], outputRange: [cStart.x, cAbove.x] }), closeFin.interpolate({ inputRange: cfi, outputRange: cfx.map((v) => v - cAbove.x) }));
    const cy = Animated.add(closeT.interpolate({ inputRange: [0, 1], outputRange: [cStart.y, cAbove.y] }), closeFin.interpolate({ inputRange: cfi, outputRange: cfy.map((v) => v - cAbove.y) }));
    const cs = Animated.multiply(closeT.interpolate({ inputRange: [0, 1], outputRange: [1.25, 1] }), closeFin.interpolate({ inputRange: [0, 1], outputRange: [1, made ? 0.84 : 1] }));
    const shake = closeFin.interpolate({ inputRange: [0, 0.4, 0.5, 0.6, 0.7, 1], outputRange: made ? [0, 0, 5, -5, 3, 0] : [0, 0, -6, 6, 0, 0] });
    const ClosedBall = (
      <Animated.View style={{ position: 'absolute', left: 0, top: 0, transform: [{ translateX: cx }, { translateY: cy }, { scale: cs }, { rotate: rot }] }}>
        <Ball size={CB} money />
      </Animated.View>
    );

    const MH = H * 0.3;
    content = (
      <>
        <Image source={view.img} style={{ position: 'absolute', left, top, width: imgW, height: imgH, transform: view.mirror ? [{ scaleX: -1 }] : [] }} />

        {/* toglogch (arnaas): bohiij, usreed, gazardana */}
        <Animated.Image source={shooting ? SPRITES[p.key].shoot : SPRITES[p.key].idle} style={{ position: 'absolute', left: px, top: py, width: pw, height: ph, transform: [{ translateY: pjy }] }} resizeMode="contain" />

        {/* bumbugnii tavtsan (toglogchiin hajuud, talbai deer) */}
        <View pointerEvents="none" style={[hud.cart, { left: view.mirror ? 12 : W - CART_W - 12, top: FEET - RB - 24 }]}>
          <View style={{ flexDirection: 'row' }}>
            {[0, 1, 2, 3, 4].map((b) => {
              const idx = rack * 5 + b;
              return <View key={b} style={{ width: RB, height: RB }}>{idx >= shot && !(idx === shot && (busy || shooting)) && <Ball size={RB} money={b === 4} />}</View>;
            })}
          </View>
          <View style={hud.cartBar} />
          <View style={hud.cartLegs}><View style={hud.leg} /><View style={hud.leg} /></View>
        </View>

        {/* nisej bui bumbug (ergelttei, numan zamaar) */}
        {flying && !money && (
          <Animated.View pointerEvents="none" style={{ position: 'absolute', left: rel.x - B / 2, top: rel.y - B / 2, opacity: op, transform: [{ translateX: tx }, { translateY: ty }, { scale: sc }, { rotate: rot }] }}>
            <Ball size={B} />
          </Animated.View>
        )}
        {flying && money && (
          <Animated.View pointerEvents="none" style={{ position: 'absolute', left: rel.x - B / 2, top: rel.y - B / 2, opacity: closeT.interpolate({ inputRange: [0, 0.01, 1], outputRange: [1, 0, 0] }), transform: [{ translateX: tx }, { translateY: ty }, { scale: sc }, { rotate: rot }] }}>
            <Ball size={B} money />
          </Animated.View>
        )}

        {/* obruchiin urd tal: bumbug ard n orood tor ruu unana */}
        {flying && made && !money && (
          <Animated.View pointerEvents="none" style={{ position: 'absolute', left: rim.x - rimW / 2, top: rim.y - 1, width: rimW, height: rimW * 0.2, overflow: 'hidden', opacity: frontOp }}>
            <View style={{ position: 'absolute', left: 0, top: -rimW * 0.17, width: rimW, height: rimW * 0.34, borderRadius: rimW, borderWidth: Math.max(2, rimW * 0.07), borderColor: '#E8551B' }} />
          </Animated.View>
        )}
        {flying && made && !money && (
          <Animated.View pointerEvents="none" style={{ position: 'absolute', left: rim.x - rimW * 0.6, top: rim.y + rimW * 0.15, width: rimW * 1.2, height: rimW * 0.6, borderRadius: rimW, borderWidth: 2, borderColor: '#fff', opacity: swish.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.9, 0] }), transform: [{ scale: swish.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1.6] }) }] }} />
        )}

        {/* money ball: obruchid oirtson kamer (bumbug obruchiin ARD orno) */}
        <Animated.View pointerEvents="none" style={[FILL, { opacity: closeOp, transform: [{ translateX: shake }] }]}>
          <Image source={HOOP_CLOSE} style={{ position: 'absolute', left: (W - cW) / 2, top: cTop, width: cW, height: cImgH }} />
          {flying && money && made && ClosedBall}
          <Image source={HOOP_FRONT} style={{ position: 'absolute', left: (W - cW) / 2, top: cTop, width: cW, height: cImgH }} />
          {flying && money && !made && ClosedBall}
        </Animated.View>

        {/* shot meter (zuun tal) */}
        <View style={[hud.meterWrap, { top: H * 0.4, height: MH + 16 }]}>
          <View style={hud.chev}>{[0, 1, 2].map((i) => <Ionicons key={i} name="chevron-down" size={14} color="rgba(255,255,255,0.35)" />)}</View>
          <View style={[hud.meter, { height: MH }]}>
            <LinearGradient colors={['#2BD47D', '#C8E04A', '#F2B01E', '#F26B1D', '#E5384F']} style={FILL} />
            {/* duurgeegui heseg = haranhui */}
            <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: 0, backgroundColor: 'rgba(5,7,26,0.88)', height: meter.interpolate({ inputRange: [0, 1], outputRange: [MH, 0] }) }} />
            {/* nogoon tsonh */}
            <View style={[hud.zone, { bottom: (c - h) * MH, height: h * 2 * MH }]} />
            <Animated.View style={[hud.marker, { backgroundColor: meterColor, bottom: meter.interpolate({ inputRange: [0, 1], outputRange: [0, MH - 4] }) }]} />
          </View>
          <View style={hud.chev}>{[0, 1, 2].map((i) => <Ionicons key={i} name="chevron-up" size={14} color={GREEN} />)}</View>
        </View>

        {/* hariu */}
        {fb && (
          <Animated.View pointerEvents="none" style={[hud.fb, { top: H * 0.36, opacity: fbAnim, transform: [{ translateX: fbAnim.interpolate({ inputRange: [0, 1], outputRange: [-30, 0] }) }] }]}>
            <Text style={[hud.fbT, { color: fb.color }]}>{fb.text.toUpperCase()}</Text>
            {!busy && <Text style={hud.fbS}>{fb.made ? (fb.money ? 'MONEY BALL +2' : 'BUCKET +1') : 'MISS'}</Text>}
          </Animated.View>
        )}
      </>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }} onLayout={(e) => setL({ W: e.nativeEvent.layout.width, H: e.nativeEvent.layout.height })}>
      <Pressable style={FILL} onPressIn={onPressIn} onPressOut={onPressOut}>
        {content}
      </Pressable>

      {/* deed HUD */}
      <View style={hud.top} pointerEvents="box-none">
        <View>
          <View style={hud.scoreCircle}><Text style={hud.scoreT}>{score}</Text></View>
          <View style={hud.tag}><Text style={hud.tagL}>High score:</Text><View style={hud.tagR}><Text style={hud.tagV}>{best}</Text></View></View>
        </View>
        <LedTimer endAt={endAt} paused={paused || frozen} onTimeUp={onTimeUp} />
        <View style={{ alignItems: 'flex-end' }}>
          <View style={hud.plBox}>
            <View style={hud.jersey}><Ionicons name="shirt" size={34} color="#fff" /><Text style={hud.jerseyN}>{p.no.replace('#', '')}</Text></View>
            <Text style={hud.plName} numberOfLines={2}>{p.name}</Text>
          </View>
          <View style={hud.tag}><Text style={hud.tagL}>3PT rating:</Text><View style={hud.tagR}><Text style={hud.tagV}>{p.rating}</Text></View></View>
        </View>
      </View>

      {/* 5 tsegiin mini gazriin zurag */}
      <View style={hud.mapWrap} pointerEvents="none">
        <View style={hud.map}>
          <View style={hud.mapArc} />
          <View style={hud.mapRim} />
          {MAP_SPOTS.map(([x, y], i) => (
            <View key={i} style={[hud.mapDot, { left: x * 120 - 7, top: y * 66 - 7 }, i < rack && { backgroundColor: 'rgba(43,212,125,0.6)' }, i === rack && hud.mapOn]}>
              {i === rack && <Ionicons name="person" size={9} color="#05071A" />}
            </View>
          ))}
        </View>
        <Text style={hud.rackT}>{SPOT_NAMES[rack]}{money ? '  ·  MONEY BALL' : ''}</Text>
      </View>

      {/* ur dun (25 bumbug) */}
      <View style={hud.log} pointerEvents="none">
        {log.map((r, i) => <View key={i} style={[hud.logDot, { backgroundColor: r === 'make' ? GREEN : 'rgba(255,255,255,0.25)' }, i % 5 === 4 && { borderWidth: 1, borderColor: '#fff' }]} />)}
      </View>

      {celeb && <Celebration p={p} />}
      {hsToast && (
        <View style={hud.toast} pointerEvents="none">
          <Ionicons name="flame" size={22} color="#FFB020" />
          <Text style={hud.toastT}>NEW HIGH SCORE!</Text>
          <Ionicons name="flame" size={22} color="#FFB020" />
        </View>
      )}
      <TouchableOpacity style={hud.pause} onPress={onPause}><Ionicons name="pause" size={22} color="#fff" /></TouchableOpacity>
      {shot === 0 && !busy && <Text style={hud.hint} pointerEvents="none">HOLD ANYWHERE TO SHOOT</Text>}

      {paused && (
        <View style={hud.pauseBg}>
          <Text style={{ color: '#fff', fontSize: 30, fontWeight: '900', marginBottom: 24 }}>PAUSED</Text>
          <TouchableOpacity style={hud.pBtn} onPress={onResume}><Text style={hud.pBtnT}>Resume</Text></TouchableOpacity>
          <TouchableOpacity style={[hud.pBtn, { backgroundColor: '#2A2F55' }]} onPress={onQuit}><Text style={hud.pBtnT}>Quit</Text></TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const hud = StyleSheet.create({
  top: { position: 'absolute', top: 50, left: 12, right: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  scoreCircle: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#1D4FA8', borderWidth: 5, borderColor: '#9AA3B8', alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  scoreT: { color: '#fff', fontSize: 28, fontWeight: '900' },
  tag: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E6E8EE', marginTop: 4, borderRadius: 2 },
  tagL: { color: '#2A2F55', fontWeight: '900', fontSize: 12, paddingHorizontal: 6, paddingVertical: 3 },
  tagR: { backgroundColor: '#E5384F', paddingHorizontal: 10, paddingVertical: 3 },
  tagV: { color: '#fff', fontWeight: '900', fontSize: 12 },
  led: { backgroundColor: '#111', borderWidth: 3, borderColor: '#2A2A2A', borderRadius: 6, paddingHorizontal: 12, paddingVertical: 6, marginTop: 4 },
  ledT: { color: '#FF2A2A', fontSize: 30, fontWeight: '900', fontVariant: ['tabular-nums'], textShadowColor: '#FF2A2A', textShadowRadius: 8, letterSpacing: 1 },
  plBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(42,47,85,0.85)', paddingHorizontal: 8, paddingVertical: 6, borderRadius: 4, maxWidth: 150 },
  jersey: { width: 38, alignItems: 'center', justifyContent: 'center' },
  jerseyN: { position: 'absolute', color: '#2A2F55', fontWeight: '900', fontSize: 13, top: 12 },
  plName: { color: '#fff', fontWeight: '900', fontSize: 13, marginLeft: 6, flexShrink: 1 },
  rackBar: { position: 'absolute', top: 150, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  rDot: { width: 10, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.25)' },
  rackT: { position: 'absolute', top: 12, color: '#fff', fontWeight: '900', fontSize: 13, letterSpacing: 1, textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 4 },
  meterWrap: { position: 'absolute', left: 14, flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(42,47,85,0.75)', borderRadius: 10, paddingHorizontal: 4, paddingVertical: 8 },
  chev: { width: 16, alignItems: 'center' },
  meter: { width: 22, borderRadius: 11, overflow: 'hidden', borderWidth: 2, borderColor: '#0B0F2E', backgroundColor: '#0B0F2E' },
  zone: { position: 'absolute', left: -2, right: -2, borderTopWidth: 2, borderBottomWidth: 2, borderColor: '#fff', backgroundColor: 'rgba(43,212,125,0.35)' },
  marker: { position: 'absolute', left: 0, right: 0, height: 4 },
  fb: { position: 'absolute', left: 16 },
  fbT: { fontSize: 30, fontWeight: '900', fontStyle: 'italic', textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 6, textShadowOffset: { width: 2, height: 2 } },
  fbS: { color: '#fff', fontSize: 18, fontWeight: '900', fontStyle: 'italic', textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 6 },
  rack: { position: 'absolute', right: 14, bottom: 96, width: 86, height: 100, backgroundColor: 'rgba(60,64,80,0.85)', borderRadius: 10, borderWidth: 3, borderColor: '#2A2E3A' },
  log: { position: 'absolute', left: 0, right: 0, justifyContent: 'center', top: 212, flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  logDot: { width: 10, height: 10, borderRadius: 5 },
  pause: { position: 'absolute', left: 14, top: 132, width: 48, height: 44, borderRadius: 8, backgroundColor: 'rgba(42,47,85,0.9)', borderWidth: 2, borderColor: '#5A6190', alignItems: 'center', justifyContent: 'center' },
  hint: { position: 'absolute', top: '55%', left: 0, right: 0, textAlign: 'center', color: '#fff', fontWeight: '900', fontSize: 16, letterSpacing: 2, textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 6 },
  mapWrap: { position: 'absolute', top: 128, left: 0, right: 0, alignItems: 'center' },
  map: { width: 120, height: 66, borderRadius: 8, backgroundColor: 'rgba(5,7,26,0.6)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)', overflow: 'hidden' },
  mapArc: { position: 'absolute', left: 8, top: -48, width: 104, height: 104, borderRadius: 52, borderWidth: 2, borderColor: 'rgba(255,255,255,0.7)' },
  mapRim: { position: 'absolute', left: 55, top: 4, width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: '#FF6B1A' },
  mapDot: { position: 'absolute', width: 14, height: 14, borderRadius: 7, backgroundColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center' },
  mapOn: { backgroundColor: '#FFC72C', borderWidth: 2, borderColor: '#fff', transform: [{ scale: 1.3 }] },
  cart: { position: 'absolute', padding: 3, backgroundColor: 'rgba(40,44,60,0.85)', borderRadius: 6, borderWidth: 2, borderColor: '#1C1F2B' },
  cartBar: { height: 4, backgroundColor: '#8A90A8', marginTop: 2, borderRadius: 2 },
  cartLegs: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 6 },
  leg: { width: 4, height: 12, backgroundColor: '#5A6070' },
  toast: { position: 'absolute', top: 190, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(229,56,79,0.92)', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 24, borderWidth: 2, borderColor: '#FFC72C' },
  toastT: { color: '#fff', fontWeight: '900', fontStyle: 'italic', fontSize: 18, letterSpacing: 1 },
  pauseBg: { ...FILL, backgroundColor: 'rgba(4,6,26,0.85)', alignItems: 'center', justifyContent: 'center' },
  pBtn: { width: 220, height: 54, borderRadius: 27, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  pBtnT: { color: '#fff', fontSize: 17, fontWeight: '900' },
});

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  round: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  roundSm: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  ptsPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 7 },
  ptsPillT: { color: '#fff', fontWeight: '800' },
  title: { color: '#fff', fontSize: 26, fontWeight: '800' },
  sub: { color: colors.muted, fontSize: 13, marginTop: 4, marginBottom: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  pCard: { borderRadius: 18, padding: 12, alignItems: 'center', overflow: 'hidden' },
  pNo: { position: 'absolute', left: 10, top: 6, fontSize: 30, fontWeight: '900', opacity: 0.9 },
  pImg: { width: 130, height: 95, marginTop: 6 },
  pName: { color: '#fff', fontWeight: '800', fontSize: 14, marginTop: 6 },
  rRow: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', marginTop: 8, gap: 6 },
  rLbl: { color: '#D7DAFF', fontSize: 10, fontWeight: '800' },
  rTrack: { flex: 1, height: 6, borderRadius: 3, backgroundColor: 'rgba(0,0,0,0.35)', overflow: 'hidden' },
  rFill: { height: 6, borderRadius: 3 },
  rVal: { color: '#fff', fontWeight: '900', fontSize: 16 },
  pBest: { color: 'rgba(255,255,255,0.7)', fontSize: 11, marginTop: 6 },
  how: { backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 16, marginTop: 16 },
  howT: { color: '#fff', fontWeight: '800', fontSize: 15, marginBottom: 6 },
  howS: { color: colors.muted, fontSize: 13, lineHeight: 21 },
  board: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: '#05071A' },
  bBox: { flex: 1, alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingVertical: 6, backgroundColor: colors.card },
  bL: { color: colors.muted, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  bV: { color: '#fff', fontSize: 22, fontWeight: '900', fontVariant: ['tabular-nums'] },
  arc: { position: 'absolute', borderRadius: 9999, borderWidth: 3, borderColor: 'rgba(255,255,255,0.75)' },
  paint: { position: 'absolute', width: 120, backgroundColor: 'rgba(29,66,138,0.55)', borderWidth: 2, borderColor: 'rgba(255,255,255,0.75)' },
  ft: { position: 'absolute', width: 100, height: 100, borderRadius: 50, borderWidth: 2, borderColor: 'rgba(255,255,255,0.6)' },
  spot: { position: 'absolute', width: 14, height: 14, borderRadius: 7, backgroundColor: 'rgba(0,0,0,0.3)', borderWidth: 2, borderColor: 'rgba(255,255,255,0.8)' },
  backboard: { position: 'absolute', width: 140, height: 76, backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 4, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 6 },
  square: { width: 44, height: 32, borderWidth: 3, borderColor: '#E53935' },
  rim: { position: 'absolute', width: 56, height: 16, borderRadius: 8, borderWidth: 4, borderColor: '#FF6B1A' },
  net: { position: 'absolute', width: 44, height: 30, borderLeftWidth: 2, borderRightWidth: 2, borderBottomWidth: 2, borderColor: 'rgba(255,255,255,0.85)', borderBottomLeftRadius: 14, borderBottomRightRadius: 14, transform: [{ scaleX: 0.9 }] },
  shooter: { position: 'absolute', width: 68, height: 68, borderRadius: 34, borderWidth: 3, backgroundColor: 'rgba(5,7,26,0.85)', alignItems: 'center', overflow: 'hidden' },
  meter: { position: 'absolute', width: 18, borderRadius: 9, backgroundColor: 'rgba(5,7,26,0.85)', borderWidth: 2, borderColor: '#fff', overflow: 'hidden', justifyContent: 'flex-end' },
  zone: { position: 'absolute', left: 0, right: 0, backgroundColor: GREEN },
  fill: { width: '100%', opacity: 0.9 },
  ball: { position: 'absolute', width: 26, height: 26, borderRadius: 13, backgroundColor: '#F07A1A', borderWidth: 2, borderColor: '#7A3A0A', alignItems: 'center', justifyContent: 'center' },
  money: { backgroundColor: '#1E4FD8', borderColor: '#E53935' },
  moneyT: { color: '#fff', fontWeight: '900', fontSize: 13 },
  fb: { position: 'absolute', top: 180, left: 0, right: 0, alignItems: 'center' },
  fbT: { fontSize: 30, fontWeight: '900', textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 6 },
  fbS: { color: '#fff', fontSize: 18, fontWeight: '900', marginTop: 2, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 6 },
  spotName: { position: 'absolute', bottom: 8, left: 0, right: 0, textAlign: 'center', color: 'rgba(255,255,255,0.9)', fontWeight: '800', fontSize: 12, letterSpacing: 1 },
  bottom: { backgroundColor: '#05071A', paddingHorizontal: 14, paddingTop: 10, paddingBottom: 14 },
  racks: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  rackBox: { flexDirection: 'row', gap: 3, padding: 5, borderRadius: 8, borderWidth: 1, borderColor: colors.border },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#F07A1A' },
  dotMoney: { backgroundColor: '#1E4FD8', borderWidth: 1, borderColor: '#E53935' },
  shoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 60, borderRadius: 30, backgroundColor: colors.primary },
  shootT: { color: '#fff', fontWeight: '900', fontSize: 17, letterSpacing: 1 },
  result: { borderRadius: 24, padding: 22, alignItems: 'center' },
  rName: { color: '#fff', fontWeight: '800', fontSize: 18, marginTop: 6 },
  rScore: { color: '#fff', fontWeight: '900', fontSize: 56, marginTop: 4 },
  rStats: { flexDirection: 'row', alignSelf: 'stretch', marginTop: 10, backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 14, paddingVertical: 10 },
  rStat: { flex: 1, alignItems: 'center' },
  rStatV: { color: '#fff', fontWeight: '900', fontSize: 18 },
  rStatL: { color: '#D7DAFF', fontSize: 11, marginTop: 2 },
  earn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 8, marginTop: 14 },
  earnT: { color: '#fff', fontWeight: '800', fontSize: 15 },
  btn: { backgroundColor: colors.primary, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginTop: 14 },
  btn2: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  btnT: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
