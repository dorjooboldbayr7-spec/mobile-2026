// Highlights: Reels maygiin buten delgetsiin video. Deesh guilgehed daraagiin video duutai toglono.
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator, FlatList, Image, Pressable, Share, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { SPORTS, fetchHighlights, fetchClip, ago, sportIcon } from '../liveSports';
import ReelPlayer from '../components/ReelPlayer';
import CommentsSheet from '../components/CommentsSheet';
import { getLikes, toggleLike, baseLikes, fmtCount, botComments, getComments } from '../social';

const FILL = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 };

export default function HighlightsScreen({ favSports, userName }) {
  // Durtai sport ehend ("For You")
  const fav = favSports && favSports.length ? favSports : null;
  const favKey = fav ? fav.join(',') : '';
  const chipList = fav
    ? [{ key: 'foryou', label: 'For You', icon: 'star' }, ...SPORTS.filter((x) => fav.includes(x.key)), ...SPORTS.filter((x) => !fav.includes(x.key))]
    : SPORTS;
  const keyOf = (k) => (k === 'foryou' ? fav : k);
  const [sport, setSport] = useState(favSports && favSports.length ? 'foryou' : 'all');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [h, setH] = useState(0); // neg video-nii undur = delgetsiin undur
  const [index, setIndex] = useState(0);
  const [clips, setClips] = useState({}); // id -> { mp4 } | 'loading' | 'error'
  const [muted, setMuted] = useState(false);
  const [paused, setPaused] = useState(false);
  const list = useRef(null);
  const seq = useRef(0);
  const asked = useRef(new Set());
  // like / comment / share
  const [likes, setLikes] = useState({});
  const [cCount, setCCount] = useState({});
  const [comItem, setComItem] = useState(null);
  const heart = useRef(new Animated.Value(0)).current;
  const lastTap = useRef(0);
  const tapTimer = useRef(null);
  useEffect(() => {
    getLikes().then(setLikes);
  }, []);
  useEffect(() => {
    const it = items[index];
    if (it && cCount[it.id] === undefined) getComments(it.id).then((m) => setCCount((c) => ({ ...c, [it.id]: m.length + botComments(it).length })));
  }, [items, index]);
  const like = async (it, force) => {
    const on = await toggleLike(it.id, force);
    setLikes((l) => {
      const n = { ...l };
      if (on) n[it.id] = 1;
      else delete n[it.id];
      return n;
    });
  };
  // 1 darah = zogsooh, 2 darah = like + zuruh
  const onTap = (it) => {
    const now = Date.now();
    if (now - lastTap.current < 280) {
      clearTimeout(tapTimer.current);
      lastTap.current = 0;
      like(it, true);
      heart.setValue(0);
      Animated.sequence([Animated.spring(heart, { toValue: 1, friction: 4, useNativeDriver: true }), Animated.timing(heart, { toValue: 0, duration: 350, delay: 250, useNativeDriver: true })]).start();
      return;
    }
    lastTap.current = now;
    tapTimer.current = setTimeout(() => setPaused((p) => !p), 280);
  };
  const share = (it) => Share.share({ message: '🔥 ' + it.title + ' · ' + it.league + ' highlight on Playnex' }).catch(() => {});

  const load = useCallback(async (key) => {
    const my = ++seq.current;
    setLoading(true);
    try {
      const r = await fetchHighlights(keyOf(key));
      if (my !== seq.current) return;
      setItems(r);
      setErr('');
    } catch (e) {
      if (my === seq.current) setErr(e.message || 'Aldaa garlaa');
    }
    if (my === seq.current) setLoading(false);
    // eslint-disable-next-line
  }, [favKey]);

  useEffect(() => {
    setIndex(0);
    setPaused(false);
    if (list.current) list.current.scrollToOffset({ offset: 0, animated: false });
    load(sport);
  }, [sport, load]);

  // Idevhtei video ba daraagiinh-iin mp4-iig avna (urdchilan)
  const want = useCallback((it) => {
    if (!it || asked.current.has(it.id)) return;
    asked.current.add(it.id);
    setClips((c) => ({ ...c, [it.id]: 'loading' }));
    fetchClip(it.id)
      .then((c) => setClips((m) => ({ ...m, [it.id]: c.mp4 ? { mp4: c.mp4 } : 'error' })))
      .catch(() => setClips((m) => ({ ...m, [it.id]: 'error' })));
  }, []);

  useEffect(() => {
    want(items[index]);
    want(items[index + 1]);
  }, [items, index, want]);

  const onViewable = useRef(({ viewableItems }) => {
    if (viewableItems.length && viewableItems[0].index != null) {
      setIndex(viewableItems[0].index);
      setPaused(false);
    }
  }).current;

  const renderItem = ({ item, index: i }) => {
    const active = i === index;
    const c = clips[item.id];
    return (
      <View style={{ height: h, backgroundColor: '#000' }}>
        {/* fon: buudgarsan zurag */}
        <Image source={{ uri: item.thumb }} style={FILL} blurRadius={25} />
        <View style={[FILL, { backgroundColor: 'rgba(4,6,26,0.55)' }]} />

        <Pressable style={FILL} onPress={() => onTap(item)}>
          <View style={s.stage}>
            {active && c && c.mp4 ? (
              <ReelPlayer key={c.mp4} uri={c.mp4} paused={paused} muted={muted} style={s.video} />
            ) : (
              <Image source={{ uri: item.thumb }} style={s.video} resizeMode="contain" />
            )}
            {active && c === 'loading' && <ActivityIndicator color="#fff" size="large" style={s.mid} />}
            {active && (
              <Animated.View pointerEvents="none" style={[s.mid, { opacity: heart, transform: [{ scale: heart.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.2] }) }] }]}>
                <Ionicons name="heart" size={110} color="#FF4D6A" />
              </Animated.View>
            )}
            {active && paused && (
              <View style={s.mid}><View style={s.bigPlay}><Ionicons name="play" size={34} color="#fff" style={{ marginLeft: 4 }} /></View></View>
            )}
          </View>
        </Pressable>

        {active && c === 'error' && <Text style={s.errT}>Ene videog togluulj chadsangui. Deesh guilgene uu.</Text>}

        {/* dood medeelel */}
        <LinearGradient colors={['transparent', 'rgba(4,6,26,0.95)']} style={s.bottom} pointerEvents="box-none">
          <View style={s.tag}>
            <Ionicons name={sportIcon(item.sport)} size={12} color="#fff" />
            <Text style={s.tagT}>{item.league}</Text>
          </View>
          <Text style={s.title} numberOfLines={3}>{item.title}</Text>
          <Text style={s.meta}>{ago(item.published)}  ·  {i + 1}/{items.length}</Text>
        </LinearGradient>

        {/* baruun talin tovch */}
        <View style={s.side}>
          <TouchableOpacity style={s.act} onPress={() => like(item)}>
            <Ionicons name={likes[item.id] ? 'heart' : 'heart-outline'} size={30} color={likes[item.id] ? '#FF4D6A' : '#fff'} />
            <Text style={s.actT}>{fmtCount(baseLikes(item.id) + (likes[item.id] ? 1 : 0))}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.act} onPress={() => setComItem(item)}>
            <Ionicons name="chatbubble-ellipses" size={28} color="#fff" />
            <Text style={s.actT}>{fmtCount(cCount[item.id] !== undefined ? cCount[item.id] : botComments(item).length)}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.act} onPress={() => share(item)}>
            <Ionicons name="paper-plane" size={27} color="#fff" />
            <Text style={s.actT}>Share</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.sideBtn} onPress={() => setMuted((m) => !m)}>
            <Ionicons name={muted ? 'volume-mute' : 'volume-high'} size={22} color="#fff" />
          </TouchableOpacity>
          {i < items.length - 1 && (
            <TouchableOpacity style={s.sideBtn} onPress={() => list.current && list.current.scrollToIndex({ index: i + 1 })}>
              <Ionicons name="chevron-down" size={24} color="#fff" />
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }} onLayout={(e) => setH(Math.round(e.nativeEvent.layout.height))}>
      {h > 0 && items.length > 0 && (
        <FlatList
          ref={list}
          data={items}
          keyExtractor={(it) => it.id}
          renderItem={renderItem}
          extraData={{ index, clips, muted, paused, likes, cCount }}
          pagingEnabled
          snapToInterval={h}
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          getItemLayout={(_, i) => ({ length: h, offset: h * i, index: i })}
          onViewableItemsChanged={onViewable}
          viewabilityConfig={{ itemVisiblePercentThreshold: 70 }}
          windowSize={3}
          initialNumToRender={2}
          maxToRenderPerBatch={2}
        />
      )}

      {(loading || (!loading && items.length === 0)) && (
        <View style={s.center}>
          {loading ? <ActivityIndicator color="#fff" size="large" /> : <Text style={{ color: colors.muted }}>{err || 'Ene sportoor video odoogoor alga.'}</Text>}
        </View>
      )}

      <CommentsSheet item={comItem} visible={!!comItem} userName={userName} onClose={() => setComItem(null)} onCount={(n) => comItem && setCCount((c) => ({ ...c, [comItem.id]: n }))} />

      {/* deed tal: garchig + sport songolt */}
      <LinearGradient colors={['rgba(4,6,26,0.9)', 'transparent']} style={s.top} pointerEvents="box-none">
        <Text style={s.head}>Highlights</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
          {chipList.map((x) => {
            const on = sport === x.key;
            return (
              <TouchableOpacity key={x.key} onPress={() => setSport(x.key)} style={[s.chip, on && s.chipOn]}>
                <Ionicons name={x.icon} size={13} color="#fff" />
                <Text style={[s.chipT, on && { fontWeight: '800' }]}>{x.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </LinearGradient>
    </View>
  );
}

const s = StyleSheet.create({
  stage: { flex: 1, justifyContent: 'center' },
  video: { width: '100%', aspectRatio: 16 / 9 },
  mid: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  bigPlay: { width: 72, height: 72, borderRadius: 36, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  errT: { position: 'absolute', top: '62%', left: 20, right: 20, color: '#FFB3C0', textAlign: 'center', fontWeight: '600' },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingRight: 80, paddingTop: 50, paddingBottom: 20 },
  tag: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 5, backgroundColor: colors.primary, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 4 },
  tagT: { color: '#fff', fontSize: 12, fontWeight: '800' },
  title: { color: '#fff', fontSize: 18, fontWeight: '800', marginTop: 10, lineHeight: 24 },
  meta: { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 6 },
  side: { position: 'absolute', right: 12, bottom: 30, gap: 14, alignItems: 'center' },
  act: { alignItems: 'center' },
  actT: { color: '#fff', fontSize: 12, fontWeight: '800', marginTop: 2, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 3 },
  sideBtn: { width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  top: { position: 'absolute', left: 0, right: 0, top: 0, paddingTop: 8, paddingBottom: 26 },
  head: { color: '#fff', fontSize: 22, fontWeight: '800', paddingHorizontal: 16, marginBottom: 10 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 18, paddingHorizontal: 13, height: 34 },
  chipOn: { backgroundColor: colors.primary },
  chipT: { color: '#fff', fontSize: 13 },
});
