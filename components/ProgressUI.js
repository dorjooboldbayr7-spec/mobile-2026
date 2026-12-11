// Daily Missions, Level + Badges, Match Predictor UI
import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { addPoints, spendPoints, getWallet } from '../points';
import { fetchSummary } from '../liveSports';
import { getProgress, todaysMissions, missionValue, markClaimed, levelOf, xpFor, BADGES, getPredictions, predict, resolvePrediction, PRED_WIN, PRED_EXACT, demoFinal, payoutOf } from '../progress';

const STAKES = [0, 25, 50, 100, 200];

const GOLD = '#F2B01E';
const GREEN = '#2BD47D';

// ---------- Odor buriin daalgavar ----------
export function MissionsCard({ uid, onPoints, refresh }) {
  const [p, setP] = useState(null);
  useEffect(() => {
    getProgress(uid).then(setP);
  }, [uid, refresh]);
  if (!p) return null;
  const list = todaysMissions();
  const claim = async (m) => {
    if (!(await markClaimed(uid, m.id))) return;
    const w = await addPoints(uid, m.reward);
    onPoints && onPoints(w.points);
    setP(await getProgress(uid));
  };
  const lvl = levelOf(p.xp);
  return (
    <View style={s.card}>
      <View style={s.head}>
        <Ionicons name="flag" size={18} color={GOLD} />
        <Text style={s.title}>Daily missions</Text>
        <View style={s.lvlChip}><Text style={s.lvlChipT}>LV {lvl}</Text></View>
      </View>
      {list.map((m) => {
        const v = missionValue(p, m);
        const done = v >= m.goal;
        const claimed = p.claimed[m.id];
        return (
          <View key={m.id} style={s.mRow}>
            <View style={[s.mIcon, done && { backgroundColor: 'rgba(43,212,125,0.18)' }]}><Ionicons name={m.icon} size={18} color={done ? GREEN : '#C9CDEE'} /></View>
            <View style={{ flex: 1, marginHorizontal: 10 }}>
              <Text style={s.mText} numberOfLines={1}>{m.text}</Text>
              <View style={s.bar}><View style={[s.barFill, { width: (v / m.goal) * 100 + '%', backgroundColor: done ? GREEN : GOLD }]} /></View>
              <Text style={s.mSub}>{v}/{m.goal} · +{m.reward} pts</Text>
            </View>
            {claimed ? (
              <Ionicons name="checkmark-circle" size={26} color={GREEN} />
            ) : (
              <TouchableOpacity disabled={!done} onPress={() => claim(m)} style={[s.claim, !done && { backgroundColor: colors.border }]}>
                <Text style={[s.claimT, !done && { color: colors.muted }]}>Claim</Text>
              </TouchableOpacity>
            )}
          </View>
        );
      })}
    </View>
  );
}

// ---------- Level + medal ----------
export function LevelBadges({ uid, refresh }) {
  const [p, setP] = useState(null);
  useEffect(() => {
    getProgress(uid).then(setP);
  }, [uid, refresh]);
  if (!p) return null;
  const lvl = levelOf(p.xp);
  const a = xpFor(lvl);
  const b = xpFor(lvl + 1);
  const n = Object.keys(p.badges).length;
  return (
    <View style={s.card}>
      <View style={s.head}>
        <View style={s.lvlBig}><Text style={s.lvlBigT}>{lvl}</Text></View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={s.title}>Level {lvl}</Text>
          <View style={[s.bar, { height: 8 }]}><View style={[s.barFill, { width: ((p.xp - a) / (b - a)) * 100 + '%', backgroundColor: GOLD }]} /></View>
          <Text style={s.mSub}>{p.xp - a}/{b - a} XP · {p.c.games} games · {p.c.live} live</Text>
        </View>
      </View>
      <Text style={[s.mText, { marginTop: 12, marginBottom: 8 }]}>Badges {n}/{BADGES.length}</Text>
      <View style={s.badges}>
        {BADGES.map((bd) => {
          const on = !!p.badges[bd.id];
          return (
            <View key={bd.id} style={[s.badge, on && { borderColor: GOLD, backgroundColor: 'rgba(242,176,30,0.1)' }]}>
              <Ionicons name={on ? bd.icon : 'lock-closed'} size={22} color={on ? GOLD : colors.muted} />
              <Text style={[s.bName, !on && { color: colors.muted }]} numberOfLines={1}>{bd.name}</Text>
              <Text style={s.bDesc} numberOfLines={2}>{bd.desc}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

// ---------- Minii taamaglal (Profile) ----------
export function PredictionsList({ uid, onPoints }) {
  const [list, setList] = useState([]);
  const [busy, setBusy] = useState(false);
  const load = async () => setList(Object.values(await getPredictions(uid)).sort((a, b) => b.at - a.at).slice(0, 10));
  useEffect(() => {
    load();
  }, [uid]);
  const check = async () => {
    setBusy(true);
    for (const pr of list.filter((x) => x.status === 'pending')) {
      try {
        const fin = pr.game.demo ? demoFinal(pr) : (await fetchSummary(pr.game)).game;
        const res = await resolvePrediction(uid, { ...fin, id: pr.id });
        if (res && res.pts) {
          const w = await addPoints(uid, res.pts);
          onPoints && onPoints(w.points);
        }
      } catch (e) {}
    }
    await load();
    setBusy(false);
  };
  if (!list.length) return <Text style={s.empty}>Taamaglal alga. Udahgui boloh togloltyn huudas deer "Predict" hiine.</Text>;
  return (
    <View style={s.card}>
      {list.map((pr) => (
        <View key={pr.id} style={s.pRow}>
          <View style={{ flex: 1 }}>
            <Text style={s.mText}>{pr.title}</Text>
            <Text style={s.mSub}>{pr.league} · {pr.a}-{pr.h} ({pr.pick.toUpperCase()}){pr.stake ? ' · bet ' + pr.stake : ''}{pr.final ? ' · Final ' + pr.final : ''}</Text>
          </View>
          <Text style={[s.pStat, { color: pr.status === 'won' ? GREEN : pr.status === 'lost' ? '#C9CDEE' : GOLD }]}>{pr.status === 'won' ? 'WON +' + pr.pts : pr.status === 'lost' ? (pr.refund ? 'REFUND +' + pr.refund : 'LOST') : 'PENDING'}</Text>
        </View>
      ))}
      {list.some((x) => x.status === 'pending') && (
        <TouchableOpacity style={s.checkBtn} disabled={busy} onPress={check}>
          {busy ? <ActivityIndicator color="#05071A" /> : <Text style={s.claimT}>Check results{list.some((x) => x.status === 'pending' && x.game.demo) ? ' (demo: simulate)' : ''}</Text>}
        </TouchableOpacity>
      )}
    </View>
  );
}

// ---------- Togloltyn huudas: taamaglal ----------
export function PredictCard({ uid, game, onPoints }) {
  const [pr, setPr] = useState(null);
  const [pick, setPick] = useState(null);
  const [h, setH] = useState(0);
  const [a, setA] = useState(0);
  const [msg, setMsg] = useState('');
  const [stake, setStake] = useState(0);
  const [bal, setBal] = useState(0);
  useEffect(() => {
    (async () => {
      setBal((await getWallet(uid)).points);
      let x = (await getPredictions(uid))[game.id] || null;
      // duussan bol shalgana
      if (x && x.status === 'pending' && game.state === 'post') {
        const r = await resolvePrediction(uid, game);
        if (r) {
          x = r;
          if (r.pts) {
            const w = await addPoints(uid, r.pts);
            onPoints && onPoints(w.points);
          }
        }
      }
      setPr(x);
      if (x) {
        setPick(x.pick);
        setH(x.h);
        setA(x.a);
        setStake(x.stake || 0);
      }
    })();
  }, [uid, game.id, game.state]);
  if (game.state !== 'pre' && !pr) return null;
  const big = game.sport === 'basketball' ? 10 : 1; // sagsand 10-aar nemne
  const Step = ({ v, set, t }) => (
    <View style={{ alignItems: 'center' }}>
      <Text style={s.mSub}>{t}</Text>
      <View style={s.step}>
        <TouchableOpacity disabled={game.state !== 'pre'} onPress={() => set(Math.max(0, v - big))} style={s.stepB}><Ionicons name="remove" size={16} color="#fff" /></TouchableOpacity>
        <Text style={s.stepT}>{v}</Text>
        <TouchableOpacity disabled={game.state !== 'pre'} onPress={() => set(v + big)} style={s.stepB}><Ionicons name="add" size={16} color="#fff" /></TouchableOpacity>
      </View>
    </View>
  );
  const save = async () => {
    if (!pick) return setMsg('Hen hojihoo songo');
    // umnuh stake-iig butsaaj, shineg tavina
    const old = pr && pr.status === 'pending' ? pr.stake || 0 : 0;
    if (old) await addPoints(uid, old);
    if (stake) {
      const r = await spendPoints(uid, stake);
      if (!r.ok) {
        if (old) await spendPoints(uid, old);
        setBal(r.wallet.points);
        return setMsg('Point hurehgui: ' + r.wallet.points + ' pts bii');
      }
      setBal(r.wallet.points);
      onPoints && onPoints(r.wallet.points);
    } else {
      const w = await getWallet(uid);
      setBal(w.points);
      onPoints && onPoints(w.points);
    }
    const x = await predict(uid, game, pick, h, a, stake);
    setPr(x);
    setMsg(stake ? 'Bet ' + stake + ' pts! Hojvol +' + payoutOf(pick, stake) + ', hojigdvol ' + stake + ' butsaana' : 'Saved! Zuv bol +' + PRED_WIN + ', yag onoo bol +' + PRED_EXACT);
  };
  const opts = [
    ['away', game.away.abbr || 'Away'],
    ['draw', 'Draw'],
    ['home', game.home.abbr || 'Home'],
  ];
  return (
    <View style={[s.card, { marginHorizontal: 16, marginBottom: 12 }]}>
      <View style={s.head}>
        <Ionicons name="analytics" size={18} color={GOLD} />
        <Text style={s.title}>Predict & Bet</Text>
        {pr && pr.status !== 'pending' && <Text style={[s.pStat, { marginLeft: 'auto', color: pr.status === 'won' ? GREEN : '#FF8A8A' }]}>{pr.status === 'won' ? (pr.exact ? 'EXACT! ' : 'WIN ') + '+' + pr.pts : pr.refund ? 'REFUND +' + pr.refund : 'LOST'}</Text>}
      </View>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
        {opts.map(([k, l]) => (
          <TouchableOpacity key={k} disabled={game.state !== 'pre'} onPress={() => setPick(k)} style={[s.opt, pick === k && { borderColor: GOLD, backgroundColor: 'rgba(242,176,30,0.15)' }]}>
            <Text style={[s.optT, pick === k && { color: GOLD }]}>{l}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginTop: 12 }}>
        <Step v={a} set={setA} t={game.away.abbr} />
        <Step v={h} set={setH} t={game.home.abbr} />
      </View>
      {game.state === 'pre' && (
        <>
          <Text style={[s.mSub, { marginTop: 12 }]}>Bet points (aldahgui! hojigdvol butsaana) · Tanid {bal} pts</Text>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
            {STAKES.map((v) => (
              <TouchableOpacity key={v} onPress={() => setStake(v)} style={[s.stake, stake === v && { borderColor: GOLD, backgroundColor: 'rgba(242,176,30,0.15)' }]}>
                <Text style={[s.stakeT, stake === v && { color: GOLD }]}>{v ? v : 'Free'}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {!!pick && <Text style={[s.mSub, { color: GREEN, marginTop: 6 }]}>Hojvol +{stake ? payoutOf(pick, stake) : PRED_WIN} pts{pick === 'draw' && stake ? ' (draw x3)' : stake ? ' (x2)' : ''} · Yag onoo +{PRED_EXACT} bonus · Hojigdvol {stake ? stake + ' butsaana' : '0'}</Text>}
        </>
      )}
      {game.state === 'pre' ? (
        <TouchableOpacity style={s.checkBtn} onPress={save}><Text style={s.claimT}>{pr ? 'Update bet' : stake ? 'Place bet · ' + stake + ' pts' : 'Predict · free'}</Text></TouchableOpacity>
      ) : (
        <Text style={[s.mSub, { textAlign: 'center', marginTop: 10 }]}>{pr && pr.final ? 'Final: ' + pr.final : 'Togloom yavagdaj baina'}</Text>
      )}
      {!!msg && <Text style={[s.mSub, { textAlign: 'center', marginTop: 8, color: GREEN }]}>{msg}</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 14, marginTop: 14 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { color: '#fff', fontWeight: '900', fontSize: 16 },
  lvlChip: { marginLeft: 'auto', backgroundColor: 'rgba(242,176,30,0.15)', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, borderWidth: 1, borderColor: GOLD },
  lvlChipT: { color: GOLD, fontWeight: '900', fontSize: 11 },
  mRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  mIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.06)', alignItems: 'center', justifyContent: 'center' },
  mText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  mSub: { color: colors.muted, fontSize: 11, marginTop: 3 },
  bar: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden', marginTop: 5 },
  barFill: { height: '100%', borderRadius: 3 },
  claim: { backgroundColor: GREEN, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 7 },
  claimT: { color: '#05071A', fontWeight: '900', fontSize: 13 },
  lvlBig: { width: 52, height: 52, borderRadius: 26, borderWidth: 3, borderColor: GOLD, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(242,176,30,0.1)' },
  lvlBigT: { color: GOLD, fontWeight: '900', fontSize: 22 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8 },
  badge: { width: '23.5%', alignItems: 'center', borderRadius: 12, borderWidth: 1, borderColor: colors.border, paddingVertical: 8, paddingHorizontal: 4 },
  bName: { color: '#fff', fontWeight: '800', fontSize: 10, marginTop: 4 },
  bDesc: { color: colors.muted, fontSize: 8, textAlign: 'center', marginTop: 2 },
  pRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderColor: colors.border },
  pStat: { fontWeight: '900', fontSize: 12 },
  checkBtn: { backgroundColor: GOLD, borderRadius: 14, height: 42, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  empty: { color: colors.muted, marginBottom: 12 },
  stake: { flex: 1, height: 34, borderRadius: 10, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  stakeT: { color: '#fff', fontWeight: '800', fontSize: 12 },
  opt: { flex: 1, height: 40, borderRadius: 12, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  optT: { color: '#fff', fontWeight: '900' },
  step: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 18, padding: 3, marginTop: 4 },
  stepB: { width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  stepT: { color: '#fff', fontWeight: '900', fontSize: 18, width: 44, textAlign: 'center' },
});
