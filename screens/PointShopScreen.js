// Point Shop: point 2 argaar - togloom toglozh (Games) esvel tulbur tulj (DEMO) avna.
// Point-oor: LIVE togloltyg uzne.
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Modal, ActivityIndicator, Animated, Easing } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { getWallet, PACKS, buyPack, canClaimDaily, claimDaily, DAILY_BONUS, LIVE_PRICE } from '../points';

export const money = (n) => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '₮';
const METHODS = [
  { key: 'card', label: 'Bank card', icon: 'card' },
  { key: 'qr', label: 'QR payment', icon: 'qr-code' },
  { key: 'bank', label: 'Bank app', icon: 'phone-portrait' },
];

export default function PointShopScreen({ uid, onBack, onChange, onPlayGames }) {
  const [wallet, setWallet] = useState({ points: 0, best: {} });
  const [daily, setDaily] = useState(false);
  const [pack, setPack] = useState(null); // tulbur tuluh tsonh
  const [method, setMethod] = useState('card');
  const [paying, setPaying] = useState(false);
  const [done, setDone] = useState(null); // { pts, total }
  const pop = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    getWallet(uid).then(setWallet);
    canClaimDaily(uid).then(setDaily);
  }, [uid]);

  const celebrate = (pts, total) => {
    setDone({ pts, total });
    pop.setValue(0);
    Animated.timing(pop, { toValue: 1, duration: 650, easing: Easing.out(Easing.back(1.8)), useNativeDriver: true }).start();
  };

  const claim = async () => {
    const w = await claimDaily(uid);
    if (!w) return setDaily(false);
    setWallet(w);
    setDaily(false);
    onChange && onChange(w.points);
    celebrate(DAILY_BONUS, w.points);
  };

  const pay = async () => {
    setPaying(true);
    await new Promise((r) => setTimeout(r, 1500)); // demo: "shalgaj baina"
    const w = await buyPack(uid, pack, method);
    setPaying(false);
    const p = pack;
    setPack(null);
    setWallet(w);
    onChange && onChange(w.points);
    setTimeout(() => celebrate(p.pts + p.bonus, w.points), 350);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <View style={s.headRow}>
          <TouchableOpacity onPress={onBack} style={s.back}><Ionicons name="arrow-back" size={22} color="#fff" /></TouchableOpacity>
          <Text style={s.title}>Point Shop</Text>
        </View>

        <LinearGradient colors={['#4B4BE0', '#2A2A9E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.wallet}>
          <View style={s.coin}><Ionicons name="trophy" size={28} color="#F2B01E" /></View>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text style={s.walletL}>My points</Text>
            <Text style={s.walletV}>{wallet.points.toLocaleString()} pts</Text>
            <Text style={s.walletS}>1 LIVE = {LIVE_PRICE} pts · ≈ {Math.floor(wallet.points / LIVE_PRICE)} live</Text>
          </View>
        </LinearGradient>

        {/* 2 arga */}
        <Text style={s.h2}>Point tsugluulah 2 arga</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <TouchableOpacity activeOpacity={0.85} onPress={onPlayGames} style={[s.way, { borderColor: '#2BD47D' }]}>
            <Ionicons name="game-controller" size={26} color="#2BD47D" />
            <Text style={s.wayT}>Play games</Text>
            <Text style={s.wayS}>Quiz, 3-Point, Football · UNEGUI</Text>
          </TouchableOpacity>
          <View style={[s.way, { borderColor: '#F2B01E' }]}>
            <Ionicons name="card" size={26} color="#F2B01E" />
            <Text style={s.wayT}>Buy points</Text>
            <Text style={s.wayS}>Doorh bagtsaas songo</Text>
          </View>
        </View>

        {/* Odor buriin bonus */}
        <TouchableOpacity activeOpacity={0.85} disabled={!daily} onPress={claim} style={[s.daily, !daily && { opacity: 0.55 }]}>
          <Ionicons name="gift" size={24} color={daily ? '#2BD47D' : colors.muted} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={s.dailyT}>Daily bonus +{DAILY_BONUS} pts</Text>
            <Text style={s.dailyS}>{daily ? 'Unegui! Odor bur neg udaa avna' : 'Unuudriin bonus avsan · Margaash dahin'}</Text>
          </View>
          <View style={[s.claim, !daily && { backgroundColor: colors.border }]}><Text style={s.claimT}>{daily ? 'Claim' : 'Done'}</Text></View>
        </TouchableOpacity>

        {/* Bagts */}
        <Text style={s.h2}>Buy points</Text>
        <View style={s.grid}>
          {PACKS.map((p) => (
            <TouchableOpacity key={p.id} activeOpacity={0.85} onPress={() => setPack(p)} style={[s.pack, p.tag && { borderColor: '#F2B01E' }]}>
              {p.tag && <View style={s.tag}><Text style={s.tagT}>{p.tag}</Text></View>}
              <Ionicons name="trophy" size={30} color="#F2B01E" />
              <Text style={s.packPts}>{p.pts.toLocaleString()}</Text>
              <Text style={s.packL}>points</Text>
              {p.bonus > 0 ? <Text style={s.bonus}>+{p.bonus} bonus</Text> : <Text style={[s.bonus, { color: 'transparent' }]}>-</Text>}
              <View style={s.priceBtn}><Text style={s.priceT}>{money(p.price)}</Text></View>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={s.note}>Demo tulbur · jinhene mungu tatahgui. Point-oor LIVE togloltyg uzne.</Text>
      </ScrollView>

      {/* Tulbur (DEMO) */}
      <Modal visible={!!pack} animationType="slide" transparent onRequestClose={() => !paying && setPack(null)}>
        <View style={s.backdrop}>
          <TouchableOpacity style={{ flex: 1 }} disabled={paying} onPress={() => setPack(null)} />
          {pack && (
            <View style={s.sheet}>
              <View style={s.grab} />
              <Text style={s.sheetT}>Checkout</Text>
              <View style={s.row}>
                <Ionicons name="trophy" size={22} color="#F2B01E" />
                <Text style={[s.rowL, { flex: 1, marginLeft: 10 }]}>{(pack.pts + pack.bonus).toLocaleString()} points{pack.bonus ? ' (incl. +' + pack.bonus + ' bonus)' : ''}</Text>
                <Text style={s.rowL}>{money(pack.price)}</Text>
              </View>
              <View style={s.total}>
                <Text style={s.totalL}>Total</Text>
                <Text style={s.totalV}>{money(pack.price)}</Text>
              </View>
              <Text style={s.mH}>Payment method</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {METHODS.map((m) => (
                  <TouchableOpacity key={m.key} disabled={paying} onPress={() => setMethod(m.key)} style={[s.m, method === m.key && s.mOn]}>
                    <Ionicons name={m.icon} size={20} color={method === m.key ? '#F2B01E' : '#fff'} />
                    <Text style={s.mT}>{m.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TouchableOpacity disabled={paying} onPress={pay} style={[s.payBtn, paying && { opacity: 0.8 }]}>
                {paying ? <ActivityIndicator color="#05071A" /> : <><Ionicons name="lock-closed" size={16} color="#05071A" /><Text style={s.payT}>Pay {money(pack.price)}</Text></>}
              </TouchableOpacity>
              <Text style={s.note}>Demo tulbur · jinhene mungu tatahgui</Text>
            </View>
          )}
        </View>
      </Modal>

      {/* Amjilttai */}
      <Modal visible={!!done} transparent animationType="fade" onRequestClose={() => setDone(null)}>
        <View style={[s.backdrop, { justifyContent: 'center', alignItems: 'center' }]}>
          {done && (
            <Animated.View style={[s.done, { opacity: pop, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }] }]}>
              <Ionicons name="checkmark-circle" size={60} color="#2BD47D" />
              <Text style={s.doneV}>+{done.pts.toLocaleString()} pts</Text>
              <Text style={s.doneS}>Total: {done.total.toLocaleString()} pts</Text>
              <TouchableOpacity onPress={() => setDone(null)} style={[s.payBtn, { alignSelf: 'stretch' }]}><Text style={s.payT}>Great!</Text></TouchableOpacity>
            </Animated.View>
          )}
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  title: { color: '#fff', fontSize: 26, fontWeight: '900' },
  wallet: { flexDirection: 'row', alignItems: 'center', borderRadius: 20, padding: 18 },
  coin: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(0,0,0,0.25)', alignItems: 'center', justifyContent: 'center' },
  walletL: { color: '#D7DAFF', fontSize: 13, fontWeight: '600' },
  walletV: { color: '#fff', fontSize: 30, fontWeight: '900', marginTop: 2 },
  walletS: { color: '#D7DAFF', fontSize: 12, marginTop: 2 },
  h2: { color: '#fff', fontSize: 17, fontWeight: '800', marginTop: 22, marginBottom: 10 },
  way: { flex: 1, backgroundColor: colors.card, borderRadius: 16, borderWidth: 1.5, padding: 14 },
  wayT: { color: '#fff', fontWeight: '900', fontSize: 15, marginTop: 8 },
  wayS: { color: colors.muted, fontSize: 12, marginTop: 3 },
  daily: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 14, marginTop: 12 },
  dailyT: { color: '#fff', fontWeight: '800', fontSize: 15 },
  dailyS: { color: colors.muted, fontSize: 12, marginTop: 2 },
  claim: { backgroundColor: '#2BD47D', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 7 },
  claimT: { color: '#05071A', fontWeight: '900' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  pack: { width: '48.5%', backgroundColor: colors.card, borderRadius: 18, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', paddingTop: 20, paddingBottom: 12, paddingHorizontal: 10 },
  tag: { position: 'absolute', top: -10, backgroundColor: '#F2B01E', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 },
  tagT: { color: '#05071A', fontWeight: '900', fontSize: 10, letterSpacing: 1 },
  packPts: { color: '#fff', fontSize: 28, fontWeight: '900', marginTop: 6 },
  packL: { color: colors.muted, fontWeight: '700', fontSize: 12 },
  bonus: { color: '#2BD47D', fontWeight: '800', fontSize: 12, marginTop: 4 },
  priceBtn: { backgroundColor: '#F2B01E', borderRadius: 12, paddingVertical: 8, alignSelf: 'stretch', alignItems: 'center', marginTop: 10 },
  priceT: { color: '#05071A', fontWeight: '900', fontSize: 15 },
  note: { color: colors.muted, fontSize: 11, textAlign: 'center', marginTop: 14 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: { backgroundColor: '#0E1238', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18, paddingBottom: 34, borderTopWidth: 1, borderColor: '#2E3670' },
  grab: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: '#3A4180', marginBottom: 12 },
  sheetT: { color: '#fff', fontSize: 22, fontWeight: '900', marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderColor: '#232A5E' },
  rowL: { color: '#fff', fontWeight: '700', fontSize: 14 },
  total: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 14, padding: 14, marginTop: 10 },
  totalL: { color: colors.muted, fontWeight: '800' },
  totalV: { color: '#fff', fontSize: 22, fontWeight: '900' },
  mH: { color: '#fff', fontWeight: '800', marginTop: 16, marginBottom: 8 },
  m: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 12, borderRadius: 14, borderWidth: 1, borderColor: '#2E3670', backgroundColor: 'rgba(255,255,255,0.04)' },
  mOn: { borderColor: '#F2B01E', backgroundColor: 'rgba(242,176,30,0.12)' },
  mT: { color: '#fff', fontSize: 12, fontWeight: '700' },
  payBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 54, borderRadius: 27, backgroundColor: '#F2B01E', marginTop: 18 },
  payT: { color: '#05071A', fontWeight: '900', fontSize: 17 },
  done: { width: '82%', backgroundColor: '#0E1238', borderRadius: 24, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: '#2E3670' },
  doneV: { color: '#F2B01E', fontSize: 38, fontWeight: '900', marginTop: 8 },
  doneS: { color: '#D7DAFF', fontWeight: '700', marginTop: 4 },
});
