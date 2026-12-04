// Reels-iin video: udirdlagagui, davtan toglono, zogsooh/duu, yavtsiin zuraas
import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { useEvent } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';

const FILL = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 };

export default function ReelPlayer({ uri, paused, muted, style }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = !!muted;
    p.volume = 1;
    p.timeUpdateEventInterval = 0.25;
    p.play();
  });
  const { currentTime } = useEvent(player, 'timeUpdate', { currentTime: 0 });

  useEffect(() => {
    player.muted = !!muted;
  }, [muted, player]);
  useEffect(() => {
    if (paused) player.pause();
    else player.play();
  }, [paused, player]);

  const dur = player.duration || 0;
  const pct = dur > 0 ? Math.min(100, (currentTime / dur) * 100) : 0;

  return (
    <View style={style}>
      <VideoView player={player} style={FILL} nativeControls={false} contentFit="contain" />
      <View style={s.track}>
        <View style={[s.bar, { width: pct + '%' }]} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  track: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, backgroundColor: 'rgba(255,255,255,0.2)' },
  bar: { height: 3, backgroundColor: '#fff' },
});
