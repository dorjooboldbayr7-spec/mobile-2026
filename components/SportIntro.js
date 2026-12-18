// Togloom ehlehed garah intro (Reanimated). Tsever, minimal:
// jinhene bumbugiin zurag deereesee unaj neg usreed, aajmaar ergene; doroo
// nergee, nimgen progress zuraas duurne -> ~1.3 sec-d shuud togloom ruu.
// Darval algasna. Reduce Motion bol hudulguungui, zovhon fade.
import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  FadeInDown,
  Easing,
  useReducedMotion,
  useSharedValue,
  useAnimatedStyle,
  withDelay,
  withTiming,
  withSequence,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const EASE_IN = Easing.bezier(0.55, 0, 1, 0.45); // zovhon unah (tatah huch) hudulguund
const DIM_IN = FadeIn.duration(180).easing(EASE_OUT);
const DIM_OUT = FadeOut.duration(200).easing(EASE_OUT);

export const GEAR = {
  soccer: require('../assets/gear/soccer.png'),
  basket: require('../assets/gear/basket.png'),
  amfb: require('../assets/gear/amfb.png'),
};
const HERO = { football: ['soccer'], '3pt': ['basket'], quiz: ['soccer', 'basket', 'amfb'] };
const TOTAL = 1300;

function Ball({ src, size, delay, reduced, spin, accent }) {
  const y = useSharedValue(reduced ? 0 : -320);
  const r = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    y.set(
      withDelay(
        delay,
        withSequence(
          withTiming(0, { duration: 420, easing: EASE_IN }),
          withTiming(-38, { duration: 170, easing: EASE_OUT }),
          withTiming(0, { duration: 150, easing: EASE_IN })
        )
      )
    );
    r.set(withDelay(delay, withTiming(spin, { duration: 1100, easing: EASE_OUT })));
  }, []);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }, { rotate: r.get() + 'deg' }] }), []);
  // Suuder: bumbug gazar oirtoh tusam tod
  const sh = useAnimatedStyle(() => {
    const h = Math.min(1, -y.get() / 320);
    return { opacity: 0.35 * (1 - h), transform: [{ scaleX: 1 - h * 0.6 }] };
  }, []);
  return (
    <View style={{ alignItems: 'center', marginHorizontal: 6 }}>
      <Animated.Image source={src} style={[{ width: size, height: size }, st]} resizeMode="contain" />
      <Animated.View style={[st2.shadow, { width: size * 0.6, backgroundColor: accent }, sh]} />
    </View>
  );
}

export default function SportIntro({ game, onDone }) {
  const reduced = useReducedMotion();
  const done = useRef(false);
  const bar = useSharedValue(0);

  const finish = () => {
    if (done.current) return;
    done.current = true;
    onDone && onDone();
  };

  useEffect(() => {
    bar.set(withTiming(1, { duration: TOTAL - 150, easing: Easing.bezier(0.4, 0, 0.2, 1) }));
    const t1 = setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}), reduced ? 0 : 420);
    const t2 = setTimeout(finish, reduced ? 800 : TOTAL);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  const barSt = useAnimatedStyle(() => ({ transform: [{ scaleX: bar.get() }] }), []);

  const g = game || {};
  const accent = (g.colors && g.colors[0]) || '#2BD47D';
  const balls = HERO[g.key] || ['soccer'];
  const size = balls.length > 1 ? 92 : 168;
  const textIn = (d) => (reduced ? FadeIn.duration(200) : FadeInDown.duration(320).delay(d).easing(EASE_OUT));

  return (
    <Animated.View entering={DIM_IN} exiting={DIM_OUT} style={StyleSheet.absoluteFill}>
      <Pressable style={{ flex: 1 }} onPress={finish} accessibilityLabel="Skip intro">
        <View style={st2.fill}>
          <LinearGradient colors={[accent + '40', accent + '10', 'transparent']} style={st2.glow} pointerEvents="none" />
          <View style={st2.row}>
            {balls.map((b, i) => (
              <Ball key={b} src={GEAR[b]} size={size} delay={i * 90} reduced={reduced} spin={b === 'amfb' ? 25 : 200} accent={accent} />
            ))}
          </View>
          <Animated.Text entering={textIn(360)} style={[st2.tag, { color: accent }]}>
            {g.tag || ''}
          </Animated.Text>
          <Animated.Text entering={textIn(420)} style={st2.title}>
            {g.title || ''}
          </Animated.Text>
          <View style={st2.track}>
            <Animated.View style={[st2.barFill, { backgroundColor: accent }, barSt]} />
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const st2 = StyleSheet.create({
  fill: { flex: 1, backgroundColor: '#05071A', alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: '60%' },
  row: { flexDirection: 'row', alignItems: 'flex-end', height: 210 },
  shadow: { height: 10, borderRadius: 10, marginTop: 8 },
  tag: { marginTop: 34, fontSize: 12, fontWeight: '800', letterSpacing: 3 },
  title: { color: '#fff', fontSize: 30, fontWeight: '800', marginTop: 6, letterSpacing: 0.2 },
  track: { width: 140, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.12)', marginTop: 26, overflow: 'hidden' },
  barFill: { width: '100%', height: '100%', borderRadius: 2, transformOrigin: 'left' },
});
