// Player Packs: FUT shig walkout - bagts dorgino -> gerel -> undesten -> bairlal -> kart
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Easing, ScrollView, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { getWallet } from '../points';
import { PACK_TYPES, openPack, getOwned, DUP_REFUND } from '../packs';
import { ALL_PLAYERS, RARITY, rarityOf, initials } from '../footballPlayers';
import PointShopScreen from './PointShopScreen';
import { Modal } from 'react-native';

export default function PackScreen({ uid, onBack, onPoints }) {
  const [wallet, setWallet] = useState({ points: 0 });
  const [owned, setOwned] = useState([]);
  const [open, setOpen] = useState(null); // { player, dup, pack }
  const [step, setStep] = useState(0); // 0 dorgih, 1 gerel, 2 undesten, 3 bairlal, 4 kart
  const [err, setErr] = useState('');
  const [shop, setShop] = useState(false);
  const shake = useRef(new Animated.Value(0)).current;
  const flash = useRef(new Animated.Value(0)).current;
  const card = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;

  const refresh = () => {
    getWallet(uid).then(setWallet);
    getOwned(uid).then(setOwned);
  };
  useEffect(refresh, [uid, shop]);

  const go = async (pack) => {
    setErr('');
    const r = await openPack(uid, pack);
    if (!r.ok) {
      setWallet(r.wallet);
      return setErr(pack.name + ' = ' + pack.price + ' pts. Tand ' + r.wallet.points + ' pts bii.');
    }
    setWallet(r.wallet);
    onPoints && onPoints(r.wallet.points);
    setOpen({ ...r, pack });
    setStep(0);
    shake.setValue(0);
    flash.setValue(0);
    card.setValue(0);
    spin.setValue(0);
    Animated.sequence([
      Animated.loop(Animated.sequence([Animated.timing(shake, { toValue: 1, duration: 60, useNativeDriver: true }), Animated.timing(shake, { toValue: -1, duration: 60, useNativeDriver: true })]), { iterations: 7 }),
      Animated.timing(shake, { toValue: 0, duration: 40, useNativeDriver: true }),
    ]).start(() => {
      setStep(1);
      Animated.timing(flash, { toValue: 1, duration: 450, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(() => {
        setStep(2);
        setTimeout(() => setStep(3), 900);
        setTimeout(() => {
          setStep(4);
          Animated.parallel([
            Animated.spring(card, { toValue: 1, friction: 5, tension: 40, useNativeDriver: true }),
            Animated.timing(spin, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
          ]).start();
        }, 1800);
      });
    });
  };

  const close = () => {
    setOpen(null);
    refresh();
  };

  const p = open && open.player;
  const rar = p ? RARITY[rarityOf(p)] : null;
  const ownedList = ALL_PLAYERS.filter((x) => owned.includes(x.id));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
        <View style={s.headRow}>
          <TouchableOpacity onPress={onBack} style={s.back}><Ionicons name="arrow-back" size={22} color="#fff" /></TouchableOpacity>
          <Text style={s.title}>Player Packs</Text>
          <TouchableOpacity onPress={() => setShop(true)} style={s.pts}><Ionicons name="trophy" size={14} color="#F2B01E" /><Text style={s.ptsT}>{wallet.points}</Text><Ionicons name="add-circle" size={16} color="#2BD47D" /></TouchableOpacity>
        </View>
        <Text style={s.sub}>Bagts neej shine od toglogch av · Collection {ownedList.length}/{ALL_PLAYERS.length}</Text>

        {PACK_TYPES.map((pk) => (
          <TouchableOpacity key={pk.id} activeOpacity={0.88} onPress={() => go(pk)} style={{ marginTop: 14 }}>
            <LinearGradient colors={pk.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.pack}>
              <View style={s.packArt}>
                <Ionicons name="football" size={34} color="rgba(0,0,0,0.35)" />
              </View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={s.packN}>{pk.name}</Text>
                <Text style={s.packD}>{pk.desc}</Text>
              </View>
              <View style={s.price}><Ionicons name="trophy" size={13} color="#F2B01E" /><Text style={s.priceT}>{pk.price}</Text></View>
            </LinearGradient>
          </TouchableOpacity>
        ))}
        {!!err && (
          <View style={s.errBox}>
            <Text style={s.errT}>{err}</Text>
            <TouchableOpacity onPress={() => setShop(true)} style={s.getBtn}><Text style={s.getT}>Get points</Text></TouchableOpacity>
          </View>
        )}

        <Text style={s.h2}>My collection</Text>
        <View style={s.grid}>
          {ALL_PLAYERS.map((x) => {
            const has = owned.includes(x.id);
            const r = RARITY[rarityOf(x)];
            return (
              <View key={x.id} style={[s.mini, !has && { opacity: 0.35 }]}>
                <LinearGradient colors={has ? r.grad : ['#2A2F55', '#1A1F44']} style={s.miniIn}>
                  <Text style={[s.miniO, { color: has ? r.text : '#8A90B8' }]}>{has ? x.ovr : '??'}</Text>
                  <View style={s.miniFace}>{has && x.photo ? <Image source={x.photo} style={{ width: '100%', height: '100%' }} /> : <Text style={s.miniI}>{has ? initials(x) : '?'}</Text>}</View>
                  <Text style={[s.miniN, { color: has ? r.text : '#8A90B8' }]} numberOfLines={1}>{has ? x.name : '???'}</Text>
                </LinearGradient>
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* Walkout */}
      <Modal visible={!!open} animationType="fade" onRequestClose={() => step >= 4 && close()}>
        <LinearGradient colors={['#05071A', '#120A2E', '#05071A']} style={s.walk}>
          {step === 0 && open && (
            <Animated.View style={{ transform: [{ translateX: shake.interpolate({ inputRange: [-1, 1], outputRange: [-8, 8] }) }, { rotate: shake.interpolate({ inputRange: [-1, 1], outputRange: ['-3deg', '3deg'] }) }] }}>
              <LinearGradient colors={open.pack.colors} style={s.bigPack}><Ionicons name="football" size={70} color="rgba(0,0,0,0.3)" /><Text style={s.bigPackT}>{open.pack.name}</Text></LinearGradient>
            </Animated.View>
          )}
          {step >= 1 && rar && <Animated.View style={[s.burst, { backgroundColor: rar.grad[1], opacity: flash.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 0.9, 0.25] }), transform: [{ scale: flash.interpolate({ inputRange: [0, 1], outputRange: [0.2, 3] }) }] }]} />}
          {step === 2 && p && <Text style={s.reveal}>{p.nat}</Text>}
          {step === 3 && p && <Text style={s.reveal}>{p.pos}</Text>}
          {step >= 4 && p && (
            <Animated.View style={{ alignItems: 'center', transform: [{ scale: card.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }, { rotateY: spin.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '0deg'] }) }] }}>
              <Text style={[s.rarT, { color: rar.grad[1] }]}>{rar.label}</Text>
              <LinearGradient colors={rar.grad} style={s.bigCard}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <View>
                    <Text style={[s.bOvr, { color: rar.text }]}>{p.ovr}</Text>
                    <Text style={[s.bPos, { color: rar.text }]}>{p.pos}</Text>
                    <Text style={[s.bNat, { color: rar.text }]}>{p.nat}</Text>
                  </View>
                  <View style={s.bFace}>{p.photo ? <Image source={p.photo} style={{ width: '100%', height: '100%' }} /> : <LinearGradient colors={[p.color, '#1B1F2A']} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={s.bInit}>{initials(p)}</Text></LinearGradient>}</View>
                </View>
                <Text style={[s.bName, { color: rar.text }]}>{p.name.toUpperCase()}</Text>
                <View style={s.bStats}>
                  {[['PAC', p.spd], ['SHO', p.sho], ['PAS', p.pas], ['DEF', p.def]].map(([l, v]) => (
                    <View key={l} style={{ alignItems: 'center' }}><Text style={[s.bV, { color: rar.text }]}>{v}</Text><Text style={[s.bL, { color: rar.text }]}>{l}</Text></View>
                  ))}
                </View>
              </LinearGradient>
              <Text style={s.newT}>{open.dup ? 'DUPLICATE · +' + DUP_REFUND + ' pts' : 'NEW PLAYER UNLOCKED!'}</Text>
              <TouchableOpacity onPress={close} style={s.contBtn}><Text style={s.contT}>Continue</Text></TouchableOpacity>
            </Animated.View>
          )}
        </LinearGradient>
      </Modal>
      <Modal visible={shop} animationType="slide" onRequestClose={() => setShop(false)}>
        <PointShopScreen uid={uid} onBack={() => setShop(false)} onChange={(n) => onPoints && onPoints(n)} onPlayGames={() => { setShop(false); onBack(); }} />
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  title: { color: '#fff', fontSize: 24, fontWeight: '900', flex: 1 },
  pts: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.card, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6, borderWidth: 1, borderColor: colors.border },
  ptsT: { color: '#fff', fontWeight: '900' },
  sub: { color: colors.muted, marginTop: 8 },
  pack: { flexDirection: 'row', alignItems: 'center', borderRadius: 18, padding: 16 },
  packArt: { width: 58, height: 76, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.35)', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.6)' },
  packN: { color: '#1B1205', fontWeight: '900', fontSize: 18 },
  packD: { color: 'rgba(27,18,5,0.75)', fontWeight: '700', marginTop: 2 },
  price: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#0B1030', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8 },
  priceT: { color: '#fff', fontWeight: '900' },
  errBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,77,106,0.12)', borderRadius: 12, padding: 10, marginTop: 12, gap: 10 },
  errT: { color: '#FFB3C0', flex: 1, fontWeight: '700' },
  getBtn: { backgroundColor: '#F2B01E', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 7 },
  getT: { color: '#05071A', fontWeight: '900' },
  h2: { color: '#fff', fontSize: 17, fontWeight: '800', marginTop: 24, marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  mini: { width: '23%' },
  miniIn: { borderRadius: 10, padding: 6, alignItems: 'center' },
  miniO: { fontWeight: '900', fontSize: 14, alignSelf: 'flex-start' },
  miniFace: { width: 44, height: 44, borderRadius: 8, overflow: 'hidden', backgroundColor: '#1B1F2A', alignItems: 'center', justifyContent: 'center' },
  miniI: { color: '#fff', fontWeight: '900' },
  miniN: { fontWeight: '900', fontSize: 10, marginTop: 4 },
  walk: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  bigPack: { width: 200, height: 280, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'rgba(255,255,255,0.7)' },
  bigPackT: { color: '#1B1205', fontWeight: '900', fontSize: 20, marginTop: 10 },
  burst: { position: 'absolute', width: 300, height: 300, borderRadius: 150 },
  reveal: { color: '#fff', fontSize: 72, fontWeight: '900', letterSpacing: 4, textShadowColor: 'rgba(255,255,255,0.6)', textShadowRadius: 20 },
  rarT: { fontWeight: '900', letterSpacing: 6, fontSize: 18, marginBottom: 10 },
  bigCard: { width: 240, borderRadius: 22, padding: 16, borderWidth: 2, borderColor: 'rgba(255,255,255,0.7)' },
  bOvr: { fontSize: 46, fontWeight: '900', lineHeight: 48 },
  bPos: { fontSize: 18, fontWeight: '900' },
  bNat: { fontSize: 14, fontWeight: '800', marginTop: 4 },
  bFace: { width: 120, height: 120, borderRadius: 14, overflow: 'hidden', backgroundColor: '#1B1F2A' },
  bInit: { color: '#fff', fontSize: 40, fontWeight: '900' },
  bName: { fontSize: 24, fontWeight: '900', textAlign: 'center', marginTop: 10, letterSpacing: 1 },
  bStats: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, borderTopWidth: 1, borderColor: 'rgba(0,0,0,0.2)', paddingTop: 8 },
  bV: { fontWeight: '900', fontSize: 18 },
  bL: { fontWeight: '800', fontSize: 11 },
  newT: { color: '#2BD47D', fontWeight: '900', fontSize: 18, marginTop: 18, letterSpacing: 1 },
  contBtn: { backgroundColor: '#F2B01E', borderRadius: 24, paddingHorizontal: 40, height: 48, justifyContent: 'center', marginTop: 16 },
  contT: { color: '#05071A', fontWeight: '900', fontSize: 16 },
});
