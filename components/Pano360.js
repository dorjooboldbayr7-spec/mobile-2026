// 360 harah: urgun panorama zurgiig hurugaar chirj ergen toiroo harna (zahaas zah ruu tasraltgui urgeljilne)
import React, { useRef, useState, useEffect } from 'react';
import { View, Image, PanResponder, Animated } from 'react-native';

// Suudal bureesee hun baihgui 3D arena-gaas gargasan 360 zurag
export const PANOS = {
  court: require('../assets/arena/pano_court.jpg'),
  lower: require('../assets/arena/pano_lower.jpg'),
  upper: require('../assets/arena/pano_upper.jpg'),
};
const arOf = (src) => {
  const r = Image.resolveAssetSource(src);
  return r && r.width && r.height ? r.width / r.height : 4096 / 885;
};

export default function Pano360({ source = PANOS.lower, style, zoom = 1, auto = true, children }) {
  const [h, setH] = useState(0);
  const [vw, setVw] = useState(0);
  const W = h * zoom * arOf(source); // neg huvi zurgiin urgun
  const x = useRef(new Animated.Value(0)).current;
  const st = useRef({ off: 0, start: 0, touching: false, W: 0 }).current;
  st.W = W;

  const wrap = (v) => (st.W ? ((v % st.W) + st.W) % st.W : 0);
  const apply = () => x.setValue(-wrap(st.off));

  // ehlehed talbai (zurgiin dund) ruu harsan baina
  useEffect(() => {
    if (!W) return;
    st.off = W / 2 - vw / 2; // zurgiin dund = talbai
    apply();
  }, [W]);

  // huruu hurehgui uyd aajuuhan ergene
  useEffect(() => {
    if (!auto) return;
    let raf;
    let last = Date.now();
    const tick = () => {
      const now = Date.now();
      if (!st.touching && st.W) {
        st.off += (now - last) * 0.012;
        apply();
      }
      last = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [auto]);

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 3,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        st.touching = true;
        st.start = st.off;
      },
      onPanResponderMove: (_, g) => {
        st.off = st.start - g.dx * 1.4;
        apply();
      },
      onPanResponderRelease: (_, g) => {
        // inertsi: hurdan chirvel jaahan urgeljilne
        const v = -g.vx * 220;
        let n = 0;
        const step = () => {
          if (st.touching === false || n > 30) return;
          st.off += v * Math.pow(0.88, n++) * 0.12;
          apply();
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
        setTimeout(() => (st.touching = false), 600);
      },
      onPanResponderTerminate: () => (st.touching = false),
    })
  ).current;

  return (
    <View style={[{ overflow: 'hidden', backgroundColor: '#05071A' }, style]} onLayout={(e) => { setH(e.nativeEvent.layout.height); setVw(e.nativeEvent.layout.width); }} {...pan.panHandlers}>
      {W > 0 && (
        <Animated.View style={{ flexDirection: 'row', width: W * 3, height: h, transform: [{ translateX: x }], marginTop: (h - h * zoom) / 2 }}>
          {[0, 1, 2].map((i) => (
            <Image key={i} source={source} style={{ width: W, height: h * zoom }} resizeMode="stretch" fadeDuration={0} />
          ))}
        </Animated.View>
      )}
      {children}
    </View>
  );
}
