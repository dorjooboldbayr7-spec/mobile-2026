// Arena tasalbar: sektor -> 360 harah -> suudal -> tulbur (jinhene mungu tatahgui) -> tasalbar
import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Image, Modal, Animated, Easing, useWindowDimensions, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { addTicket } from '../points';

// Mungun dun: 250000 -> 250,000₮
export const money = (n) => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '₮';
const PAY_METHODS = [
  { key: 'card', label: 'Bank card', icon: 'card' },
  { key: 'qr', label: 'QR payment', icon: 'qr-code' },
  { key: 'bank', label: 'Bank app', icon: 'phone-portrait' },
];
import { fetchSummary } from '../liveSports';
import Arena3D from '../components/Arena3D';
import Pano360, { PANOS } from '../components/Pano360';

const VIEW_IMG = {
  court: require('../assets/arena/view_courtside.jpg'),
  lower: require('../assets/arena/view_lower.jpg'),
  upper: require('../assets/arena/view_upper.jpg'),
};
export const TIERS = {
  court: { name: 'Courtside', price: 250000, color: '#F2B01E', rows: 2, seats: 10 },
  lower: { name: 'Lower Bowl', price: 90000, color: '#5B5BF0', rows: 8, seats: 12 },
  upper: { name: 'Upper Bowl', price: 35000, color: '#2BD47D', rows: 10, seats: 14 },
};
const MAX_SEATS = 4;
const ALL_IDS = ['F1', 'F2', 'F3', 'F4', ...Array.from({ length: 14 }, (_, i) => String(101 + i)), ...Array.from({ length: 20 }, (_, i) => String(201 + i))];
const ROWS = 'ABCDEFGHIJKLMN';

// togloom + sektor burt neg yanzaar "zaragdsan" suudal (seed)
const seeded = (str) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
};

// Arena-iin sektoruud: ellips deer bairluulna
function buildSections(W, H) {
  const cx = W / 2;
  const cy = H / 2;
  const out = [];
  // courtside: talbain 4 tal
  const cw = W * 0.4;
  const ch = H * 0.26;
  out.push({ id: 'F1', tier: 'court', x: cx - cw / 2, y: cy - ch / 2 - 22, w: cw, h: 16, rot: 0, side: 0 });
  out.push({ id: 'F2', tier: 'court', x: cx - cw / 2, y: cy + ch / 2 + 6, w: cw, h: 16, rot: 0, side: 0 });
  out.push({ id: 'F3', tier: 'court', x: cx - cw / 2 - 22, y: cy - ch / 2, w: 16, h: ch, rot: 0, side: -1 });
  out.push({ id: 'F4', tier: 'court', x: cx + cw / 2 + 6, y: cy - ch / 2, w: 16, h: ch, rot: 0, side: 1 });
  const ring = (n, rx, ry, w, h, tier, start) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      const x = cx + rx * Math.cos(a);
      const y = cy + ry * Math.sin(a);
      out.push({ id: String(start + i), tier, x: x - w / 2, y: y - h / 2, w, h, rot: (a * 180) / Math.PI + 90, side: Math.cos(a) < -0.2 ? -1 : Math.cos(a) > 0.2 ? 1 : 0 });
    }
  };
  ring(14, W * 0.335, H * 0.335, W * 0.105, 22, 'lower', 101);
  ring(20, W * 0.445, H * 0.445, W * 0.075, 18, 'upper', 201);
  return out;
}

export default function TicketScreen({ game, venue: venue0, uid, onBack, onDone }) {
  const { width: winW } = useWindowDimensions();
  const [venue, setVenue] = useState(venue0 || null);
  const [map, setMap] = useState(null);
  const [sec, setSec] = useState(null);
  const [picked, setPicked] = useState([]);
  const [pay, setPay] = useState(null); // { seats } - tulbur tuluh tsonh
  const [payM, setPayM] = useState('card');
  const [paying, setPaying] = useState(false);
  const [ticket, setTicket] = useState(null);
  const [err, setErr] = useState('');
  const [mode, setMode] = useState('orbit'); // orbit | seat (360)
  const [use2D, setUse2D] = useState(false); // 3D ajillahgui bol 2D
  const [err3d, setErr3d] = useState('');
  const [sheet, setSheet] = useState(false); // suudal songoh
  const [pano, setPano] = useState(false); // 360 harah (buten delgets)
  const [count, setCount] = useState(2); // 360-aas shuud zahialah suudliin too


  // arena-iin ner (ESPN)
  useEffect(() => {
    if (venue0) return;
    fetchSummary(game).then((r) => r.venue && setVenue(r.venue)).catch(() => {});
  }, [game, venue0]);

  const sections = useMemo(() => (map ? buildSections(map.w, map.h) : []), [map]);
  const soldOut = useMemo(() => {
    const r = seeded(game.id + ':sold');
    return new Set(ALL_IDS.filter(() => r() < 0.12));
  }, [game.id]);

  const tier = sec ? TIERS[sec.tier] : null;
  const taken = useMemo(() => {
    if (!sec) return new Set();
    const r = seeded(game.id + ':' + sec.id);
    const t = new Set();
    for (let row = 0; row < tier.rows; row++) for (let s = 1; s <= tier.seats; s++) if (r() < 0.45) t.add(ROWS[row] + s);
    return t;
  }, [sec, game.id, tier]);

  const total = tier ? tier.price * picked.length : 0;
  const toggle = (k) => {
    setErr('');
    setPicked((p) => (p.includes(k) ? p.filter((x) => x !== k) : p.length >= MAX_SEATS ? p : [...p, k]));
  };
  const openSec = (s) => {
    if (soldOut.has(s.id)) return;
    setSec(s);
    setPicked([]);
    setErr('');
    if (use2D) setSheet(true);
  };

  // Hamgiin sain sul suudal: dund egneeees ehleed zergeldee n suudal haina
  const autoPick = (n) => {
    const order = Array.from({ length: tier.rows }, (_, i) => i).sort((a, b) => Math.abs(a - tier.rows / 3) - Math.abs(b - tier.rows / 3));
    for (const r of order) {
      let run = [];
      const mid = Math.ceil(tier.seats / 2);
      const cols = Array.from({ length: tier.seats }, (_, i) => i + 1).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid));
      for (const c0 of cols) {
        run = [];
        for (let c = c0; c < c0 + n && c <= tier.seats; c++) if (!taken.has(ROWS[r] + c)) run.push(ROWS[r] + c); else break;
        if (run.length === n) return run;
      }
    }
    const free = [];
    for (let r = 0; r < tier.rows && free.length < n; r++) for (let c = 1; c <= tier.seats && free.length < n; c++) if (!taken.has(ROWS[r] + c)) free.push(ROWS[r] + c);
    return free;
  };

  // Suudal songoson -> tulbur tuluh tsonh neegdene
  const buy = (seatsArg) => {
    const seats = Array.isArray(seatsArg) ? seatsArg : picked;
    if (!seats.length) return;
    setErr('');
    setPano(false);
    setSheet(false);
    setTimeout(() => setPay({ seats }), 380);
  };

  // Tulbur (jinhene mungu avahgui, 1.5 sec "shalgaad" amjilttai bolno)
  const confirmPay = async () => {
    const seats = pay.seats;
    const total = tier.price * seats.length;
    setPaying(true);
    await new Promise((r) => setTimeout(r, 1500));
    const t = {
      id: 'T' + Date.now(),
      gameId: game.id,
      title: game.away.name + ' @ ' + game.home.name,
      away: { abbr: game.away.abbr, logo: game.away.logo },
      home: { abbr: game.home.abbr, logo: game.home.logo },
      league: game.league,
      date: game.date,
      venue: venue ? venue.name : '',
      city: venue ? venue.city : '',
      section: sec.id,
      tier: sec.tier,
      seats: [...seats].sort(),
      total,
      currency: 'MNT',
      method: payM,
      createdAt: new Date().toISOString(),
    };
    await addTicket(uid, t);
    setPaying(false);
    setPay(null);
    setSec(null);
    setMode('orbit');
    setTimeout(() => setTicket(t), 380);
  };

  const when = new Date(game.date);
  const dateText = isNaN(when) ? '' : when.toDateString() + ' · ' + String(when.getHours()).padStart(2, '0') + ':' + String(when.getMinutes()).padStart(2, '0');

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={s.head}>
        <TouchableOpacity onPress={onBack} style={s.round}><Ionicons name="chevron-back" size={22} color="#fff" /></TouchableOpacity>
        <Text style={s.title}>Tickets</Text>
      </View>

      {/* togloom (jijig) */}
      <View style={[s.match, { marginHorizontal: 16, paddingVertical: 10 }]}>
        <View style={s.team}>{game.away.logo && <Image source={{ uri: game.away.logo }} style={s.logoSm} />}<Text style={s.abbr}>{game.away.abbr}</Text></View>
        <View style={{ alignItems: 'center', flex: 1 }}>
          <Text style={s.date}>{dateText}</Text>
          {venue && <Text style={s.venue} numberOfLines={1}><Ionicons name="location" size={11} color={colors.muted} /> {venue.name}{venue.city ? ', ' + venue.city : ''}</Text>}
        </View>
        <View style={s.team}>{game.home.logo && <Image source={{ uri: game.home.logo }} style={s.logoSm} />}<Text style={s.abbr}>{game.home.abbr}</Text></View>
      </View>

      {!use2D ? (
        <View style={s.stage3d}>
          <Arena3D style={{ flex: 1 }} selected={sec && sec.id} soldOut={soldOut} mode={sec ? mode : 'orbit'} onSelect={openSec} onError={(e) => { setErr3d(String((e && e.message) || e)); setUse2D(true); }} />
          <View style={s.ovTop} pointerEvents="box-none">
            <View style={s.legend3d} pointerEvents="none">
              {Object.entries(TIERS).map(([k, t]) => (
                <View key={k} style={s.lg}><View style={[s.sw, { backgroundColor: t.color }]} /><Text style={s.lgT}>{t.name} {money(t.price)}</Text></View>
              ))}
            </View>
            <TouchableOpacity style={s.chip2d} onPress={() => setUse2D(true)}><Text style={s.chip2dT}>2D</Text></TouchableOpacity>
          </View>
          {!sec && <Text style={s.hint3d} pointerEvents="none">Huruugaar erguulj, sektor deer darna · 2 huruugaar oirtuulna</Text>}
          {sec && mode === 'seat' && <Text style={s.hint3d} pointerEvents="none">Chirj 360° ergen toiroo harna</Text>}
          {sec && (
            <View style={s.secCard}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <View style={[s.tierTag, { backgroundColor: tier.color }]}><Text style={s.tierTagT}>{tier.name.toUpperCase()}</Text></View>
                  <Text style={s.secName}>Section {sec.id}</Text>
                  <Text style={s.secFrom}>FROM {money(tier.price)}</Text>
                </View>
                <TouchableOpacity onPress={() => { setSec(null); setMode('orbit'); }} style={s.x}><Ionicons name="close" size={18} color="#fff" /></TouchableOpacity>
              </View>
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                <TouchableOpacity style={[s.btn2, { flex: 1 }]} onPress={() => { setErr(''); setPano(true); }}>
                  <Ionicons name="eye" size={16} color="#fff" />
                  <Text style={s.btn2T}>360° view</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[s.btn2, { flex: 1, backgroundColor: '#F26B1D', borderColor: '#F26B1D' }]} onPress={() => setSheet(true)}>
                  <Ionicons name="grid" size={16} color="#fff" />
                  <Text style={s.btn2T}>Choose seats</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      ) : (
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <TouchableOpacity style={[s.chip2d, { alignSelf: 'flex-end' }]} onPress={() => { setErr3d(''); setUse2D(false); }}><Text style={s.chip2dT}>3D</Text></TouchableOpacity>
        {!!err3d && <Text style={[s.hint, { color: '#FF8A8A' }]}>3D ajillasangui: {err3d}</Text>}
        <Text style={s.h2}>Choose a section</Text>
        <View style={s.legend}>
          {Object.entries(TIERS).map(([k, t]) => (
            <View key={k} style={s.lg}><View style={[s.sw, { backgroundColor: t.color }]} /><Text style={s.lgT}>{t.name} · {money(t.price)}</Text></View>
          ))}
        </View>

        {/* arena-iin zurag */}
        <View style={s.arena} onLayout={(e) => setMap({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
          {map && (
            <>
              <View style={[s.bowl, { width: map.w * 0.98, height: map.h * 0.98, left: map.w * 0.01, top: map.h * 0.01 }]} />
              {/* talbai */}
              <View style={[s.court, { width: map.w * 0.4, height: map.h * 0.26, left: map.w * 0.3, top: map.h * 0.37 }]}>
                <View style={s.mid} />
                <View style={s.circle} />
                <View style={[s.key, { left: 0 }]} />
                <View style={[s.key, { right: 0 }]} />
              </View>
              {sections.map((x) => {
                const t = TIERS[x.tier];
                const off = soldOut.has(x.id);
                const on = sec && sec.id === x.id;
                return (
                  <TouchableOpacity
                    key={x.id}
                    activeOpacity={0.7}
                    onPress={() => openSec(x)}
                    style={[s.sec, { left: x.x, top: x.y, width: x.w, height: x.h, backgroundColor: off ? '#2A2F55' : t.color, transform: [{ rotate: x.rot + 'deg' }] }, on && s.secOn]}
                  >
                    {x.tier !== 'court' && <Text style={[s.secT, off && { color: '#5A6190' }]}>{x.id}</Text>}
                  </TouchableOpacity>
                );
              })}
            </>
          )}
        </View>
        <Text style={s.hint}>Sektor deer darj haragdah baidal, suudlaa songono · saaral = duussan</Text>
      </ScrollView>
      )}

      {/* sektor: haragdah baidal + suudal */}
      <Modal visible={!!sec && sheet} animationType="slide" transparent onRequestClose={() => setSheet(false)}>
        <View style={s.backdrop}>
          <TouchableOpacity style={{ flex: 1 }} onPress={() => setSheet(false)} />
          {sec && (
            <View style={s.sheet}>
              <View>
                <Pano360 style={{ width: winW, height: Math.round(winW * 0.46) }} source={PANOS[sec.tier]} />
                <TouchableOpacity style={s.pano360} onPress={() => { setErr(''); setSheet(false); setTimeout(() => setPano(true), 380); }}><Ionicons name="sync" size={14} color="#fff" /><Text style={s.panoBadgeT}>360° view</Text></TouchableOpacity>
                <LinearGradient colors={['transparent', 'rgba(7,10,36,0.95)']} style={s.viewShade} pointerEvents="none" />
                <View style={s.viewInfo} pointerEvents="none">
                  <View style={[s.tierTag, { backgroundColor: tier.color }]}><Text style={s.tierTagT}>{tier.name.toUpperCase()}</Text></View>
                  <Text style={s.viewT}>View from Section {sec.id}</Text>
                </View>
                <TouchableOpacity style={s.close} onPress={() => setSheet(false)}><Ionicons name="close" size={20} color="#fff" /></TouchableOpacity>
              </View>

              <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
                <Text style={s.pickT}>Suudlaa songo (max {MAX_SEATS})</Text>
                <View style={s.stage}><Text style={s.stageT}>COURT</Text></View>
                {Array.from({ length: tier.rows }, (_, r) => (
                  <View key={r} style={s.row}>
                    <Text style={s.rowL}>{ROWS[r]}</Text>
                    {Array.from({ length: tier.seats }, (_, i) => {
                      const k = ROWS[r] + (i + 1);
                      const busy = taken.has(k);
                      const on = picked.includes(k);
                      return (
                        <TouchableOpacity key={k} disabled={busy} onPress={() => toggle(k)} style={[s.seat, busy && s.seatBusy, on && { backgroundColor: tier.color, borderColor: '#fff' }]}>
                          {on && <Ionicons name="checkmark" size={10} color="#05071A" />}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ))}
                <View style={s.seatLegend}>
                  <View style={s.lg}><View style={s.seat} /><Text style={s.lgT}>Free</Text></View>
                  <View style={s.lg}><View style={[s.seat, s.seatBusy]} /><Text style={s.lgT}>Taken</Text></View>
                  <View style={s.lg}><View style={[s.seat, { backgroundColor: tier.color }]} /><Text style={s.lgT}>Yours (max {MAX_SEATS})</Text></View>
                </View>
                {!!err && <Text style={s.err}>{err}</Text>}
              </ScrollView>

              <View style={s.buyBar}>
                <View style={{ flex: 1 }}>
                  <Text style={s.buyL}>{picked.length ? [...picked].sort().join(', ') : 'Suudal songono uu'}</Text>
                  <Text style={s.buyV}>{money(total)}</Text>
                </View>
                <TouchableOpacity disabled={!picked.length} onPress={buy} style={[s.buyBtn, !picked.length && { opacity: 0.4 }]}>
                  <Text style={s.buyBtnT}>Buy tickets</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </Modal>

      {/* 360 harah -> shuud zahialah */}
      <Modal visible={!!sec && pano} animationType="fade" onRequestClose={() => setPano(false)}>
        {sec && (
          <View style={{ flex: 1, backgroundColor: '#05071A' }}>
            <Pano360 style={{ flex: 1 }} source={PANOS[sec.tier]}>
              <LinearGradient colors={['rgba(5,7,26,0.85)', 'transparent']} style={s.panoTop} pointerEvents="none" />
              <View style={s.panoHead} pointerEvents="box-none">
                <TouchableOpacity onPress={() => setPano(false)} style={s.round}><Ionicons name="chevron-back" size={22} color="#fff" /></TouchableOpacity>
                <View style={{ flex: 1, marginLeft: 10 }} pointerEvents="none">
                  <Text style={s.panoT}>Section {sec.id} · 360°</Text>
                  <Text style={s.panoS}>Huruugaar chirj ergen toiroo har</Text>
                </View>
              </View>
              <View style={s.panoBadge} pointerEvents="none"><Ionicons name="sync" size={14} color="#fff" /><Text style={s.panoBadgeT}>360°</Text></View>
            </Pano360>
            <View style={s.panoBar}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <View style={[s.tierTag, { backgroundColor: tier.color }]}><Text style={s.tierTagT}>{tier.name.toUpperCase()}</Text></View>
                  <Text style={s.secName}>{picked.length ? 'Seats ' + [...picked].sort().join(', ') : 'Section ' + sec.id}</Text>
                  <Text style={s.secFrom}>{money(tier.price)} / suudal</Text>
                </View>
                {!picked.length && (
                  <View style={s.stepper}>
                    <TouchableOpacity onPress={() => setCount((c) => Math.max(1, c - 1))} style={s.stepB}><Ionicons name="remove" size={18} color="#fff" /></TouchableOpacity>
                    <Text style={s.stepT}>{count}</Text>
                    <TouchableOpacity onPress={() => setCount((c) => Math.min(MAX_SEATS, c + 1))} style={s.stepB}><Ionicons name="add" size={18} color="#fff" /></TouchableOpacity>
                  </View>
                )}
              </View>
              {!!err && <Text style={s.err}>{err}</Text>}
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                <TouchableOpacity style={[s.btn2, { flex: 1 }]} onPress={() => { setPano(false); setTimeout(() => setSheet(true), 380); }}>
                  <Ionicons name="grid" size={16} color="#fff" /><Text style={s.btn2T}>Seat map</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[s.btn2, { flex: 1.4, backgroundColor: '#F26B1D', borderColor: '#F26B1D' }]} onPress={() => buy(picked.length ? picked : autoPick(count))}>
                  <Ionicons name="ticket" size={16} color="#fff" /><Text style={s.btn2T}>Book now · {money(tier.price * (picked.length || count))}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </Modal>

      {/* Tulbur tuluh */}
      <Modal visible={!!pay && !!sec} animationType="slide" transparent onRequestClose={() => !paying && setPay(null)}>
        <View style={s.backdrop}>
          <TouchableOpacity style={{ flex: 1 }} disabled={paying} onPress={() => setPay(null)} />
          {pay && sec && (
            <View style={s.paySheet}>
              <View style={s.grab} />
              <Text style={s.payT}>Checkout</Text>
              <View style={s.payRow}>
                <View style={{ flex: 1 }}>
                  <Text style={s.payL}>{game.away.abbr} @ {game.home.abbr} · {tier.name}</Text>
                  <Text style={s.payS}>Section {sec.id} · Seats {[...pay.seats].sort().join(', ')}</Text>
                </View>
                <Text style={s.payL}>{pay.seats.length} x {money(tier.price)}</Text>
              </View>
              <View style={[s.payRow, { borderBottomWidth: 0 }]}>
                <Text style={[s.payL, { flex: 1 }]}>Service fee</Text>
                <Text style={s.payL}>{money(0)}</Text>
              </View>
              <View style={s.payTotal}>
                <Text style={s.payTotalL}>Total</Text>
                <Text style={s.payTotalV}>{money(tier.price * pay.seats.length)}</Text>
              </View>
              <Text style={s.payH}>Payment method</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {PAY_METHODS.map((m) => (
                  <TouchableOpacity key={m.key} disabled={paying} onPress={() => setPayM(m.key)} style={[s.payM, payM === m.key && s.payMOn]}>
                    <Ionicons name={m.icon} size={20} color={payM === m.key ? '#F26B1D' : '#fff'} />
                    <Text style={s.payMT}>{m.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TouchableOpacity disabled={paying} onPress={confirmPay} style={[s.payBtn, paying && { opacity: 0.8 }]}>
                {paying ? <ActivityIndicator color="#fff" /> : <><Ionicons name="lock-closed" size={16} color="#fff" /><Text style={s.buyBtnT}>Pay {money(tier.price * pay.seats.length)}</Text></>}
              </TouchableOpacity>
              <Text style={s.payNote}>Jinhene mungu tatahgui</Text>
            </View>
          )}
        </View>
      </Modal>

      {ticket && <TicketDone t={ticket} onClose={() => { setTicket(null); (onDone || onBack)(); }} onMore={() => setTicket(null)} />}
    </SafeAreaView>
  );
}

// Tasalbar (QR shig kod)
export function TicketCard({ t, small }) {
  const t2 = TIERS[t.tier] || TIERS.lower;
  const bars = useMemo(() => {
    const r = seeded(t.id);
    return Array.from({ length: 42 }, () => 1 + Math.floor(r() * 4));
  }, [t.id]);
  const d = new Date(t.date);
  return (
    <View style={[s.ticket, small && { marginBottom: 12 }]}>
      <LinearGradient colors={[t2.color, '#2A2A9E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.tTop}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={s.tLeague}>{t.league} · PLAYNEX APP TICKET · NOT VALID FOR ENTRY</Text>
          <Ionicons name="ticket" size={18} color="#fff" />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 10 }}>
          {t.away.logo && <Image source={{ uri: t.away.logo }} style={{ width: 34, height: 34 }} />}
          <Text style={s.tTeams}>{t.away.abbr}  @  {t.home.abbr}</Text>
          {t.home.logo && <Image source={{ uri: t.home.logo }} style={{ width: 34, height: 34 }} />}
        </View>
        <Text style={s.tDate}>{isNaN(d) ? '' : d.toDateString()}{t.venue ? ' · ' + t.venue : ''}</Text>
      </LinearGradient>
      <View style={s.tear}><View style={s.notchL} /><View style={s.dash} /><View style={s.notchR} /></View>
      <View style={s.tBottom}>
        <View style={s.tCol}><Text style={s.tL}>SECTION</Text><Text style={s.tV}>{t.section}</Text></View>
        <View style={s.tCol}><Text style={s.tL}>SEATS</Text><Text style={s.tV}>{t.seats.join(', ')}</Text></View>
        <View style={s.tCol}><Text style={s.tL}>PAID</Text><Text style={s.tV}>{t.currency === 'MNT' ? money(t.total) : t.total + ' pts'}</Text></View>
      </View>
      {!small && (
        <View style={s.bars}>
          {bars.map((w, i) => <View key={i} style={{ width: w, height: 46, backgroundColor: i % 2 ? 'transparent' : '#05071A', marginRight: 1 }} />)}
        </View>
      )}
    </View>
  );
}

function TicketDone({ t, onClose, onMore }) {
  const a = useMemo(() => new Animated.Value(0), []);
  useEffect(() => {
    Animated.spring(a, { toValue: 1, friction: 6, useNativeDriver: true }).start();
  }, [a]);
  return (
    <Modal visible animationType="fade" onRequestClose={onClose}>
      <LinearGradient colors={['#1A1F5E', '#05071A']} style={{ flex: 1, justifyContent: 'center', padding: 20 }}>
        <Ionicons name="checkmark-circle" size={64} color="#2BD47D" style={{ alignSelf: 'center' }} />
        <Text style={s.doneT}>You're going!</Text>
        <Text style={s.doneS}>Tasalbar Profile → My tickets-d hadgalagdlaa</Text>
        <Animated.View style={{ opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }) }, { rotate: a.interpolate({ inputRange: [0, 1], outputRange: ['-4deg', '0deg'] }) }] }}>
          <TicketCard t={t} />
        </Animated.View>
        <TouchableOpacity style={s.doneBtn} onPress={onClose}><Text style={s.buyBtnT}>Done</Text></TouchableOpacity>
        <TouchableOpacity onPress={onMore} style={{ alignSelf: 'center', marginTop: 12 }}><Text style={{ color: colors.muted, fontWeight: '700' }}>Buy more seats</Text></TouchableOpacity>
      </LinearGradient>
    </Modal>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 6, paddingBottom: 10, gap: 10 },
  round: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, color: '#fff', fontSize: 22, fontWeight: '800' },
  pts: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6 },
  ptsT: { color: '#fff', fontWeight: '800', fontSize: 13 },
  match: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 14 },
  team: { alignItems: 'center', width: 64 },
  logo: { width: 40, height: 40 },
  logoSm: { width: 30, height: 30 },
  stage3d: { flex: 1, margin: 12, marginTop: 10, borderRadius: 20, overflow: 'hidden', backgroundColor: '#05071A', borderWidth: 1, borderColor: colors.border },
  ovTop: { position: 'absolute', top: 10, left: 10, right: 10, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  legend3d: { backgroundColor: 'rgba(5,7,26,0.75)', borderRadius: 10, padding: 8, gap: 4 },
  chip2d: { backgroundColor: 'rgba(5,7,26,0.75)', borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 7 },
  chip2dT: { color: '#fff', fontWeight: '900' },
  hint3d: { position: 'absolute', top: 100, alignSelf: 'center', color: 'rgba(255,255,255,0.85)', fontWeight: '700', fontSize: 12, backgroundColor: 'rgba(5,7,26,0.6)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, overflow: 'hidden' },
  secCard: { position: 'absolute', left: 10, right: 10, bottom: 10, backgroundColor: 'rgba(14,18,56,0.95)', borderRadius: 18, borderWidth: 1, borderColor: '#2E3670', padding: 14 },
  secName: { color: '#fff', fontSize: 22, fontWeight: '900', marginTop: 6 },
  secFrom: { color: '#F2B01E', fontWeight: '900', fontSize: 13, letterSpacing: 1, marginTop: 2 },
  x: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  btn2: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 44, borderRadius: 22, borderWidth: 1, borderColor: '#5A6190', backgroundColor: 'rgba(255,255,255,0.06)' },
  btn2T: { color: '#fff', fontWeight: '800' },
  abbr: { color: '#fff', fontWeight: '800', marginTop: 4 },
  vs: { color: '#fff', fontSize: 18, fontWeight: '900' },
  date: { color: colors.muted, fontSize: 12, marginTop: 2 },
  venue: { color: colors.muted, fontSize: 11, marginTop: 4, textAlign: 'center' },
  h2: { color: '#fff', fontSize: 17, fontWeight: '700', marginTop: 20, marginBottom: 8 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 10 },
  lg: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sw: { width: 12, height: 12, borderRadius: 3 },
  lgT: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  arena: { width: '100%', aspectRatio: 1, backgroundColor: '#0B0F2E', borderRadius: 20, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  bowl: { position: 'absolute', borderRadius: 9999, borderWidth: 2, borderColor: '#1C2250', backgroundColor: '#0E1338' },
  court: { position: 'absolute', backgroundColor: '#C98A4B', borderRadius: 4, borderWidth: 2, borderColor: '#fff', overflow: 'hidden' },
  mid: { position: 'absolute', left: '50%', top: 0, bottom: 0, width: 2, backgroundColor: '#fff' },
  circle: { position: 'absolute', left: '50%', top: '50%', width: 26, height: 26, marginLeft: -13, marginTop: -13, borderRadius: 13, borderWidth: 2, borderColor: '#fff' },
  key: { position: 'absolute', top: '30%', width: '18%', height: '40%', borderWidth: 2, borderColor: '#fff', backgroundColor: 'rgba(29,66,138,0.5)' },
  sec: { position: 'absolute', borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  secOn: { borderWidth: 2, borderColor: '#fff', transform: [{ scale: 1.15 }] },
  secT: { color: '#05071A', fontSize: 8, fontWeight: '900' },
  hint: { color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 10 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: { height: '86%', backgroundColor: colors.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' },
  view: { width: '100%', height: 170 },
  paySheet: { backgroundColor: '#0E1238', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18, paddingBottom: 34, borderTopWidth: 1, borderColor: '#2E3670' },
  grab: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: '#3A4180', marginBottom: 12 },
  payT: { color: '#fff', fontSize: 22, fontWeight: '900', marginBottom: 8 },
  payRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderColor: '#232A5E', gap: 10 },
  payL: { color: '#fff', fontWeight: '700', fontSize: 14 },
  payS: { color: colors.muted, fontSize: 12, marginTop: 3 },
  payTotal: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 14, padding: 14, marginTop: 4 },
  payTotalL: { color: colors.muted, fontWeight: '800' },
  payTotalV: { color: '#fff', fontSize: 22, fontWeight: '900' },
  payH: { color: '#fff', fontWeight: '800', marginTop: 16, marginBottom: 8 },
  payM: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 12, borderRadius: 14, borderWidth: 1, borderColor: '#2E3670', backgroundColor: 'rgba(255,255,255,0.04)' },
  payMOn: { borderColor: '#F26B1D', backgroundColor: 'rgba(242,107,29,0.12)' },
  payMT: { color: '#fff', fontSize: 12, fontWeight: '700' },
  payBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 54, borderRadius: 27, backgroundColor: '#F26B1D', marginTop: 18 },
  payNote: { color: colors.muted, fontSize: 11, textAlign: 'center', marginTop: 10 },
  pano360: { position: 'absolute', left: 12, top: 12, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#F26B1D', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6 },
  panoTop: { position: 'absolute', left: 0, right: 0, top: 0, height: 140 },
  panoHead: { position: 'absolute', left: 16, right: 16, top: 50, flexDirection: 'row', alignItems: 'center' },
  panoT: { color: '#fff', fontSize: 18, fontWeight: '900' },
  panoS: { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: 2 },
  panoBadge: { position: 'absolute', alignSelf: 'center', bottom: 14, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(5,7,26,0.7)', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6 },
  panoBadgeT: { color: '#fff', fontWeight: '900', fontSize: 12 },
  panoBar: { backgroundColor: '#0E1238', borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 16, paddingBottom: 34, borderTopWidth: 1, borderColor: '#2E3670' },
  stepper: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 20, padding: 4 },
  stepB: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  stepT: { color: '#fff', fontWeight: '900', fontSize: 18, width: 30, textAlign: 'center' },
  pickT: { color: '#fff', fontWeight: '800', fontSize: 15, textAlign: 'center', marginBottom: 10 },
  viewShade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '55%' },
  viewInfo: { position: 'absolute', left: 16, bottom: 12 },
  tierTag: { alignSelf: 'flex-start', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  tierTagT: { color: '#05071A', fontWeight: '900', fontSize: 11, letterSpacing: 1 },
  viewT: { color: '#fff', fontSize: 20, fontWeight: '800', marginTop: 6 },
  close: { position: 'absolute', right: 12, top: 12, width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  stage: { alignSelf: 'center', backgroundColor: '#C98A4B', borderRadius: 6, paddingHorizontal: 40, paddingVertical: 4, marginBottom: 12 },
  stageT: { color: '#fff', fontWeight: '900', letterSpacing: 3, fontSize: 11 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  rowL: { color: colors.muted, width: 16, fontSize: 11, fontWeight: '800' },
  seat: { width: 22, height: 22, borderRadius: 6, marginHorizontal: 2, borderWidth: 1, borderColor: '#5A6190', backgroundColor: '#1A2050', alignItems: 'center', justifyContent: 'center' },
  seatBusy: { backgroundColor: '#2A2F55', borderColor: '#2A2F55', opacity: 0.6 },
  seatLegend: { flexDirection: 'row', justifyContent: 'center', gap: 14, marginTop: 10 },
  err: { color: '#FFB3C0', textAlign: 'center', marginTop: 12 },
  buyBar: { flexDirection: 'row', alignItems: 'center', padding: 16, paddingBottom: 30, borderTopWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  buyL: { color: colors.muted, fontSize: 12 },
  buyV: { color: '#fff', fontSize: 22, fontWeight: '900' },
  buyBtn: { backgroundColor: colors.primary, borderRadius: 24, paddingHorizontal: 20, height: 48, justifyContent: 'center' },
  buyBtnT: { color: '#fff', fontWeight: '900', fontSize: 15, textAlign: 'center' },
  ticket: { borderRadius: 20, overflow: 'hidden', backgroundColor: '#fff', marginVertical: 16 },
  tTop: { padding: 16 },
  tLeague: { color: 'rgba(255,255,255,0.85)', fontWeight: '800', fontSize: 11, letterSpacing: 1 },
  tTeams: { color: '#fff', fontSize: 22, fontWeight: '900', flex: 1, textAlign: 'center' },
  tDate: { color: 'rgba(255,255,255,0.85)', fontSize: 12, marginTop: 8, textAlign: 'center' },
  tear: { flexDirection: 'row', alignItems: 'center', height: 20, backgroundColor: '#fff' },
  notchL: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#070A24', marginLeft: -10 },
  notchR: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#070A24', marginRight: -10 },
  dash: { flex: 1, borderTopWidth: 2, borderStyle: 'dashed', borderColor: '#C9CDEE', marginHorizontal: 6 },
  tBottom: { flexDirection: 'row', paddingHorizontal: 16, paddingBottom: 12 },
  tCol: { flex: 1 },
  tL: { color: '#8A90B8', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  tV: { color: '#05071A', fontSize: 15, fontWeight: '900', marginTop: 2 },
  bars: { flexDirection: 'row', justifyContent: 'center', paddingBottom: 16 },
  doneT: { color: '#fff', fontSize: 28, fontWeight: '900', textAlign: 'center', marginTop: 8 },
  doneS: { color: colors.muted, textAlign: 'center', marginTop: 4 },
  doneBtn: { backgroundColor: colors.primary, height: 52, borderRadius: 26, justifyContent: 'center' },
});
