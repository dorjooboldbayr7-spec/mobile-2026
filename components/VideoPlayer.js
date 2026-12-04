// Video togluulagch (expo-video): duutai, shuud togloh
import React from 'react';
import { useVideoPlayer, VideoView } from 'expo-video';

export default function VideoPlayer({ uri, style }) {
  const player = useVideoPlayer(uri, (p) => {
    p.muted = false;
    p.volume = 1;
    p.play();
  });
  return <VideoView player={player} style={style} nativeControls contentFit="contain" fullscreenOptions={{ enable: true }} allowsPictureInPicture />;
}
