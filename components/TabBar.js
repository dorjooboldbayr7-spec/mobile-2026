// Dood tab bar: darahad icon jaahan jijigrene (press feedback, 120ms),
// songogdson tab-iin deer pill gulsuj shiljine. Tab-iin aguulga oorooo animation-gui (shuud).
import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Animated, { Easing, useSharedValue, useAnimatedStyle, withTiming, withSpring, useReducedMotion } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors } from '../theme';

const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);

function TabItem({ k, label, icon, on, onPress }) {
  const sc = useSharedValue(1);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: sc.get() }] }), []);
  return (
    <Pressable
      style={s.tab}
      hitSlop={6}
      onPressIn={() => sc.set(withTiming(0.86, { duration: 100 }))}
      onPressOut={() => sc.set(withSpring(1, { duration: 300, dampingRatio: 0.55 }))}
      onPress={() => {
        if (!on) Haptics.selectionAsync().catch(() => {});
        onPress(k);
      }}
      accessibilityRole="tab"
      accessibilityState={{ selected: on }}
    >
      <Animated.View style={[{ alignItems: 'center' }, st]}>
        <Ionicons name={on ? icon : icon + '-outline'} size={22} color={on ? colors.primary : colors.muted} />
        <Text style={{ color: on ? colors.primary : colors.muted, fontSize: 10, marginTop: 2, fontWeight: on ? '800' : '500' }}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

export default function TabBar({ tabs, active, onPress }) {
  const reduced = useReducedMotion();
  const [w, setW] = useState(0);
  const idx = Math.max(0, tabs.findIndex((t) => t.k === active));
  const shown = tabs.some((t) => t.k === active);
  const x = useSharedValue(0);
  const cell = w / tabs.length;
  React.useEffect(() => {
    if (!w) return;
    const to = idx * cell + cell / 2 - 18;
    x.set(reduced ? to : withTiming(to, { duration: 260, easing: EASE_IN_OUT }));
  }, [idx, w]);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }), []);
  return (
    <View style={s.row} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {!!w && shown && <Animated.View pointerEvents="none" style={[s.pill, { backgroundColor: colors.primary }, pill]} />}
      {tabs.map((t) => (
        <TabItem key={t.k} k={t.k} label={t.label} icon={t.icon} on={t.k === active} onPress={onPress} />
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row' },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 4, minHeight: 44, justifyContent: 'center' },
  pill: { position: 'absolute', top: -6, left: 0, width: 36, height: 3, borderRadius: 2 },
});
