// Goliin bayar (Reanimated). Goal tsoon tohioldog tul "delight" angilal: zovhon end l
// tom animation hiine. Busad heseg (tab, tovch) animation-gui.
import React, { useEffect, useMemo } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  FadeInDown,
  Keyframe,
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
const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);

// Module scope: layout-animation builders component-ees gadna
const DIM_IN = FadeIn.duration(200).easing(EASE_OUT);
const DIM_OUT = FadeOut.duration(160).easing(EASE_OUT);
const PHOTO_IN = new Keyframe({
  0: { opacity: 0, transform: [{ translateX: -48 }, { scale: 0.92 }] },
  100: { opacity: 1, transform: [{ translateX: 0 }, { scale: 1 }], easing: EASE_OUT },
}).duration(320);
const LETTERS = 'GOAL!'.split('');

export default function GoalCelebration({ team, teams, scorer, own, score, mine }) {
  const reduced = useReducedMotion();
  const color = teams[team].color;

  // Haptic: overlay garch irsen yag tuhain frame-d, zovhon manai bag goldvol
  useEffect(() => {
    if (mine) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }, []);

  // Goldson bagiin onoo "tsohilno": 1 → 1.25 → 1 (state indication)
  const bump = useSharedValue(1);
  useEffect(() => {
    if (reduced) return;
    bump.set(
      withDelay(
        480,
        withSequence(
          withTiming(1.25, { duration: 140, easing: EASE_OUT }),
          withTiming(1, { duration: 220, easing: EASE_IN_OUT }),
        ),
      ),
    );
  }, []);
  const bumpStyle = useAnimatedStyle(() => ({ transform: [{ scale: bump.get() }] }), []);

  // GOAL! deegur neg udaa gyalbaa guine
  const shine = useSharedValue(-1);
  useEffect(() => {
    if (reduced) return;
    shine.set(withDelay(420, withTiming(1, { duration: 700, easing: EASE_IN_OUT })));
  }, []);
  const shineStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shine.get() * 170 }, { rotate: '18deg' }],
    opacity: shine.get() > -1 && shine.get() < 1 ? 0.55 : 0,
  }), []);

  // Useg bur dooroos ni daraalan garna (reduced motion bol zugeer fade)
  const letterIn = useMemo(
    () => LETTERS.map((_, i) => (reduced ? FadeIn.duration(200) : FadeInDown.duration(280).delay(80 + i * 55).easing(EASE_OUT))),
    [reduced],
  );

  return (
    <Animated.View entering={DIM_IN} exiting={DIM_OUT} style={st.dim} pointerEvents="none">
      <LinearGradient colors={['transparent', color + '55', 'transparent']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={st.band} />
      <View style={st.row}>
        {scorer && (
          <Animated.View entering={reduced ? FadeIn.duration(200) : PHOTO_IN} style={{ alignItems: 'center', marginRight: 20 }}>
            <View style={[st.photo, { borderColor: color }]}>
              {scorer.photo ? (
                <Image source={scorer.photo} style={{ width: '100%', height: '100%' }} />
              ) : (
                <Text style={st.initials}>{scorer.name.slice(0, 2).toUpperCase()}</Text>
              )}
            </View>
            {!!scorer.celeb && (
              <View style={[st.celeb, { backgroundColor: color }]}>
                <Text style={st.celebT}>{scorer.celeb}</Text>
              </View>
            )}
          </Animated.View>
        )}
        <View>
          <View style={st.goalWrap}>
            {LETTERS.map((ch, i) => (
              <Animated.Text key={i} entering={letterIn[i]} style={[st.goalT, { color: mine ? '#fff' : '#FFB3BF' }]}>
                {ch}
              </Animated.Text>
            ))}
            <Animated.View pointerEvents="none" style={[st.shine, shineStyle]} />
          </View>
          <Animated.Text entering={FadeIn.duration(220).delay(300)} style={st.sub}>
            {own ? 'Own goal' : scorer ? scorer.full : teams[team].name}
          </Animated.Text>
          <Animated.View entering={FadeIn.duration(220).delay(380)} style={st.scoreRow}>
            <Animated.Text style={[st.score, team === 0 && bumpStyle]}>{score[0]}</Animated.Text>
            <Text style={st.score}> - </Text>
            <Animated.Text style={[st.score, team === 1 && bumpStyle]}>{score[1]}</Animated.Text>
          </Animated.View>
        </View>
      </View>
    </Animated.View>
  );
}

const st = StyleSheet.create({
  dim: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(5,7,26,0.55)', alignItems: 'center', justifyContent: 'center' },
  band: { position: 'absolute', left: 0, right: 0, height: 150 },
  row: { flexDirection: 'row', alignItems: 'center' },
  photo: { width: 96, height: 96, borderRadius: 48, borderWidth: 4, overflow: 'hidden', backgroundColor: '#10153A', alignItems: 'center', justifyContent: 'center' },
  initials: { color: '#fff', fontSize: 30, fontWeight: '900' },
  celeb: { marginTop: -12, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10 },
  celebT: { color: '#fff', fontSize: 11, fontWeight: '900' },
  goalWrap: { flexDirection: 'row', overflow: 'hidden' },
  goalT: { fontSize: 64, fontWeight: '900', fontStyle: 'italic', letterSpacing: 2, textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 10 },
  shine: { position: 'absolute', top: -20, bottom: -20, left: 70, width: 26, backgroundColor: '#fff' },
  sub: { color: '#E6E8FF', fontSize: 15, fontWeight: '800', marginTop: 2 },
  scoreRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  score: { color: '#fff', fontSize: 26, fontWeight: '900' },
});
