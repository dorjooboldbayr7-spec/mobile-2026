// 3D arena (expo-gl + three.js): hurugaar ergeene (360), sektor deer darna, suudlaas 360 harah
import React, { useRef, useEffect, useMemo } from 'react';
import { View, PanResponder } from 'react-native';
import { GLView } from 'expo-gl';
import * as THREE from 'three';
import { buildArena } from '../arenaScene';

const tierOf = (id) => (id[0] === 'F' ? 'court' : id[0] === '1' ? 'lower' : 'upper');

export default function Arena3D({ selected, soldOut, mode = 'orbit', onSelect, onError, style }) {
  const st = useRef({
    az: 0.6, // orbit: ergelt
    el: 0.78, // orbit: deed talaas harah untsug
    R: 72,
    yaw: 0, // suudal: 360 harah
    pitch: -0.18,
    size: { w: 1, h: 1 },
    touching: false,
    arena: null,
    camera: null,
    pos: new THREE.Vector3(40, 40, 40),
    look: new THREE.Vector3(0, 2, 0),
  }).current;
  const props = useRef({ selected, soldOut, mode, onSelect });
  props.current = { selected, soldOut, mode, onSelect };

  // ongo shinechlene
  useEffect(() => {
    if (st.arena) st.arena.paint(selected, soldOut);
  }, [selected, soldOut, st]);

  // suudal ruu orohod: talbai ruu harsan chiglelees ehelne
  useEffect(() => {
    if (mode === 'seat') {
      st.yaw = 0;
      st.pitch = -0.18;
    }
  }, [mode, selected, st]);

  const pick = (x, y) => {
    if (!st.arena || !st.camera) return;
    const ndc = new THREE.Vector2((x / st.size.w) * 2 - 1, -(y / st.size.h) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, st.camera);
    const hit = ray.intersectObjects([st.arena.seatMesh, st.arena.backMesh, st.arena.stepMesh], false)[0];
    if (hit && hit.instanceId != null) {
      const seat = st.arena.seats[hit.instanceId];
      const p = props.current;
      if (p.soldOut && p.soldOut.has(seat.section)) return;
      p.onSelect && p.onSelect({ id: seat.section, tier: tierOf(seat.section), side: seat.x < -6 ? -1 : seat.x > 6 ? 1 : 0 });
    }
  };

  const pan = useMemo(() => {
    let last = null;
    let pinch = null;
    let moved = 0;
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        st.touching = true;
        moved = 0;
        last = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
        pinch = null;
      },
      onPanResponderMove: (e) => {
        const t = e.nativeEvent.touches;
        if (t && t.length === 2) {
          // 2 huruu: oirtuulah / holduulah
          const d = Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY);
          if (pinch) st.R = Math.max(44, Math.min(100, st.R * (pinch / d)));
          pinch = d;
          moved += 10;
          return;
        }
        const x = e.nativeEvent.pageX;
        const y = e.nativeEvent.pageY;
        const dx = x - last.x;
        const dy = y - last.y;
        last = { x, y };
        moved += Math.abs(dx) + Math.abs(dy);
        if (props.current.mode === 'seat') {
          st.yaw -= dx * 0.006; // 360 ergelt
          st.pitch = Math.max(-0.9, Math.min(0.6, st.pitch + dy * 0.004));
        } else {
          st.az -= dx * 0.008;
          st.el = Math.max(0.35, Math.min(1.12, st.el - dy * 0.005));
        }
      },
      onPanResponderRelease: (e) => {
        st.touching = false;
        if (moved < 8) pick(e.nativeEvent.locationX, e.nativeEvent.locationY); // darah = sektor songoh
      },
      onPanResponderTerminate: () => {
        st.touching = false;
      },
    });
    // eslint-disable-next-line
  }, []);

  const onContextCreate = (gl) => {
    try {
      if (!gl.getContextAttributes) gl.getContextAttributes = () => ({ alpha: true, antialias: false, depth: true, stencil: true, premultipliedAlpha: true, preserveDrawingBuffer: false });
      const w = gl.drawingBufferWidth;
      const h = gl.drawingBufferHeight;
      const canvas = { width: w, height: h, style: {}, clientWidth: w, clientHeight: h, addEventListener: () => {}, removeEventListener: () => {}, getContext: () => gl };
      const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: false });
      renderer.setPixelRatio(1);
      renderer.setSize(w, h, false);
      const arena = buildArena(THREE);
      arena.paint(props.current.selected, props.current.soldOut);
      const camera = new THREE.PerspectiveCamera(55, w / h, 0.1, 400);
      st.arena = arena;
      st.camera = camera;
      const target = new THREE.Vector3();
      const look = new THREE.Vector3();
      let raf;
      const loop = () => {
        raf = requestAnimationFrame(loop);
        const p = props.current;
        const eye = p.mode === 'seat' && p.selected ? arena.eyeOf(p.selected) : null;
        if (eye) {
          // suudal deer: talbai ruu harsan chiglel + yaw/pitch
          const base = Math.atan2(-eye.x, -eye.z) + st.yaw;
          target.set(eye.x, eye.y, eye.z);
          look.set(eye.x + Math.sin(base) * 10, eye.y + Math.tan(st.pitch) * 10, eye.z + Math.cos(base) * 10);
        } else {
          if (!st.touching) st.az += 0.0012; // udaan ergeh
          target.set(st.R * Math.sin(st.el) * Math.sin(st.az), st.R * Math.cos(st.el), st.R * Math.sin(st.el) * Math.cos(st.az));
          look.set(0, 2, 0);
        }
        // zuulun shiljilt (kamer nisne)
        const k = eye && st.pos.distanceTo(target) > 1 ? 0.07 : 0.2;
        st.pos.lerp(target, k);
        st.look.lerp(look, k);
        camera.position.copy(st.pos);
        camera.lookAt(st.look);
        renderer.render(arena.scene, camera);
        gl.endFrameEXP();
      };
      loop();
      st.stop = () => cancelAnimationFrame(raf);
    } catch (e) {
      if (onError) onError(e);
    }
  };

  useEffect(() => () => st.stop && st.stop(), [st]);

  return (
    <View style={style} onLayout={(e) => (st.size = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })} {...pan.panHandlers}>
      <GLView style={{ flex: 1 }} onContextCreate={onContextCreate} />
    </View>
  );
}
