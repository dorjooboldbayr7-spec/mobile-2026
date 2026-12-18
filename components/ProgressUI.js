// Daily Missions, Level + Badges, Match Predictor UI
import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { addPoints, spendPoints, getWallet, addHouse, getHouse } from '../points';
import { fetchSummary } from '../liveSports';
import { t as tx, getLang } from '../i18n';
import { getProgress, todaysMissions, missionValue, markClaimed, levelOf, xpFor, BADGES, getPredictions, predict, resolvePrediction, BET_STAKE, BET_WIN, isRealGame, cancelPrediction } from '../progress';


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
        <Text style={s.title}>{tx('prog.missions')}</Text>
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
              <Text style={s.mText} numberOfLines={1}>{getLang() === 'mn' && m.mn ? m.mn : m.text}</Text>
              <View style={s.bar}><View style={[s.barFill, { width: (v / m.goal) * 100 + '%', backgroundColor: done ? GREEN : GOLD }]} /></View>
              <Text style={s.mSub}>{v}/{m.goal} · +{m.reward} pts</Text>
            </View>
            {claimed ? (
              <Ionicons name="checkmark-circle" size={26} color={GREEN} />
            ) : (
              <TouchableOpacity disabled={!done} onPress={() => claim(m)} style={[s.claim, !done && { backgroundColor: colors.border }]}>
                <Text style={[s.claimT, !done && { color: colors.muted }]}>{tx('prog.claim')}</Text>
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
          <Text style={s.title}>{tx('prog.level', { n: lvl })}</Text>
          <View style={[s.bar, { height: 8 }]}><View style={[s.barFill, { width: ((p.xp - a) / (b - a)) * 100 + '%', backgroundColor: GOLD }]} /></View>
          <Text style={s.mSub}>{p.xp - a}/{b - a} XP · {p.c.games} games · {p.c.live} live</Text>
        </View>
      </View>
      <Text style={[s.mText, { marginTop: 12, marginBottom: 8 }]}>{tx('prog.badges')} {n}/{BADGES.length}</Text>
      <View style={s.badges}>
        {BADGES.map((bd) => {
          const on = !!p.badges[bd.id];
          return (
            <View key={bd.id} style={[s.badge, on && { borderColor: GOLD, backgroundColor: 'rgba(242,176,30,0.1)' }]}>
              <Ionicons name={on ? bd.icon : 'lock-closed'} size={22} color={on ? GOLD : colors.muted} />
              <Text style={[s.bName, !on && { color: colors.muted }]} numberOfLines={1}>{bd.name}</Text>
              <Text style={s.bDesc} numberOfLines={2}>{getLang() === 'mn' && bd.mn ? bd.mn : bd.desc}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

// ---------- Minii taamaglal (Profile) ----------
const pickName = (pr) => {
  const t = pr.pick === 'home' ? pr.game.home : pr.game.away;
  return (t && t.abbr) || pr.pick;
};
const statusText = (pr) =>
  pr.status === 'won' ? tx('pred.won', { n: pr.pts }) : pr.status === 'lost' ? tx('pred.lost', { n: pr.stake || BET_STAKE }) : pr.status === 'push' ? tx('pred.push', { n: pr.pts }) : tx('pred.pending');

export function PredictionsList({ uid, onPoints }) {
  const [list, setList] = useState([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const load = async () => setList(Object.values(await getPredictions(uid)).sort((a, b) => b.at - a.at).slice(0, 10));
  useEffect(() => {
    load();
  }, [uid]);
  const check = async () => {
    setBusy(true);
    setNote('');
    let waiting = 0;
    for (const pr of list.filter((x) => x.status === 'pending')) {
      try {
        if (!isRealGame(pr)) {
          const back = await cancelPrediction(uid, pr.id);
          if (back) {
            const w = await addPoints(uid, back);
            onPoints && onPoints(w.points);
          }
          continue;
        }
        const fin = (await fetchSummary(pr.game)).game;
        if (fin.state !== 'post') waiting++;
        const res = await resolvePrediction(uid, { ...fin, id: pr.id });
        if (res && res.pts) {
          const w = await addPoints(uid, res.pts);
          onPoints && onPoints(w.points);
        }
        if (res && res.status === 'lost') await addHouse(res.stake);
      } catch (e) {}
    }
    await load();
    setBusy(false);
    if (waiting) setNote(tx('pred.notFinished', { n: waiting }));
  };
  if (!list.length) return <Text style={s.empty}>{tx('prog.noPredictions')}</Text>;
  return (
    <View style={s.card}>
      {list.map((pr) => (
        <View key={pr.id} style={s.pRow}>
          <View style={{ flex: 1 }}>
            <Text style={s.mText}>{pr.title}</Text>
            <Text style={s.mSub}>{pr.league} · {tx('pred.myPick')}: {pickName(pr)} · {pr.stake || BET_STAKE} pts{pr.final ? ' · ' + tx('pred.final', { s: pr.final }) : ''}</Text>
          </View>
          <Text style={[s.pStat, { color: pr.status === 'won' ? GREEN : pr.status === 'lost' ? '#FF8A8A' : pr.status === 'push' ? '#C9CDEE' : GOLD }]}>{statusText(pr)}</Text>
        </View>
      ))}
      {list.some((x) => x.status === 'pending') && (
        <TouchableOpacity style={s.checkBtn} disabled={busy} onPress={check}>
          {busy ? <ActivityIndicator color="#05071A" /> : <Text style={s.claimT}>{tx('prog.checkResults')}</Text>}
        </TouchableOpacity>
      )}
      {!!note && <Text style={[s.empty, { marginTop: 8 }]}>{note}</Text>}
    </View>
  );
}

// ---------- Togloltyn huudas: bootsoo ----------
// Ali bag hojihiig songoj 50 onoo tavina. Hojvol 200, hojigdvol 50 ni apps-iin huraamj.
export function PredictCard({ uid, game, onPoints }) {
  const [pr, setPr] = useState(null);
  const [pick, setPick] = useState(null);
  const [msg, setMsg] = useState(null);
  const [bal, setBal] = useState(0);
  const [house, setHouse] = useState(0);
  useEffect(() => {
    (async () => {
      setBal((await getWallet(uid)).points);
      setHouse(await getHouse());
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
          if (r.status === 'lost') setHouse(await addHouse(r.stake));
        }
      }
      setPr(x);
      if (x) setPick(x.pick);
    })();
  }, [uid, game.id, game.state]);
  if (game.state !== 'pre' && !pr) return null;

  const locked = !!pr; // neg l udaa tavina
  const save = async () => {
    if (!pick) return setMsg({ t: tx('pred.pickWinner'), ok: false });
    const r = await spendPoints(uid, BET_STAKE);
    setBal(r.wallet.points);
    if (!r.ok) return setMsg({ t: tx('pred.notEnough', { n: r.wallet.points }), ok: false });
    onPoints && onPoints(r.wallet.points);
    const x = await predict(uid, game, pick, BET_STAKE);
    setPr(x);
    setMsg({ t: tx('pred.betSaved', { s: BET_STAKE, w: BET_WIN }), ok: true });
  };
  const opts = [
    ['away', game.away.abbr || 'Away', game.away.logo],
    ['home', game.home.abbr || 'Home', game.home.logo],
  ];
  return (
    <View style={[s.card, { marginHorizontal: 16, marginBottom: 12 }]}>
      <View style={s.head}>
        <Ionicons name="analytics" size={18} color={GOLD} />
        <Text style={s.title}>{tx('pred.title')}</Text>
        {pr && <Text style={[s.pStat, { marginLeft: 'auto', color: pr.status === 'won' ? GREEN : pr.status === 'lost' ? '#FF8A8A' : pr.status === 'push' ? '#C9CDEE' : GOLD }]}>{statusText(pr)}</Text>}
      </View>
      <Text style={[s.mSub, { marginTop: 6 }]}>{tx('pred.rule', { s: BET_STAKE, w: BET_WIN })}</Text>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
        {opts.map(([k, l]) => (
          <TouchableOpacity key={k} disabled={locked || game.state !== 'pre'} onPress={() => setPick(k)} style={[s.opt, { height: 48 }, pick === k && { borderColor: GOLD, backgroundColor: 'rgba(242,176,30,0.15)' }]}>
            <Text style={[s.optT, { fontSize: 16 }, pick === k && { color: GOLD }]}>{l}</Text>
            {pick === k && <Text style={[s.mSub, { color: GOLD, marginTop: 0 }]}>{tx('pred.wins')}</Text>}
          </TouchableOpacity>
        ))}
      </View>
      {game.state === 'pre' && !locked && (
        <>
          <Text style={[s.mSub, { marginTop: 10 }]}>{tx('pred.balance', { n: bal })}</Text>
          <TouchableOpacity style={s.checkBtn} onPress={save}>
            <Text style={s.claimT}>{tx('pred.place', { n: BET_STAKE })}</Text>
          </TouchableOpacity>
        </>
      )}
      {game.state === 'pre' && locked && pr.status === 'pending' && (
        <Text style={[s.mSub, { textAlign: 'center', marginTop: 10, color: GOLD }]}>{tx('pred.placed', { t: pickName(pr), w: BET_WIN })}</Text>
      )}
      {game.state !== 'pre' && (
        <Text style={[s.mSub, { textAlign: 'center', marginTop: 10 }]}>{pr && pr.final ? tx('pred.final', { s: pr.final }) : tx('pred.inProgress')}</Text>
      )}
      {!!msg && <Text style={[s.mSub, { textAlign: 'center', marginTop: 8, color: msg.ok ? GREEN : '#FF8A8A' }]}>{msg.t}</Text>}
      <Text style={[s.mSub, { textAlign: 'center', marginTop: 8 }]}>{tx('pred.house', { n: house.toLocaleString() })}</Text>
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
