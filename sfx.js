// Togloomiin duu (expo-audio). Aldaa garval chimeegui ajillana.
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';

const SRC = {
  whistle: require('./assets/sfx/whistle.wav'),
  whistleEnd: require('./assets/sfx/whistle_end.wav'),
  kick: require('./assets/sfx/kick.wav'),
  kickHard: require('./assets/sfx/kick_hard.wav'),
  crowd: require('./assets/sfx/crowd.wav'),
  cheer: require('./assets/sfx/cheer.wav'),
  ooh: require('./assets/sfx/ooh.wav'),
};

let players = {};
let ready = false;

export function sfxInit() {
  if (ready) return;
  try {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
    Object.keys(SRC).forEach((k) => {
      players[k] = createAudioPlayer(SRC[k]);
    });
    players.crowd.loop = true;
    ready = true;
  } catch (e) {
    ready = false;
  }
}

export function play(name, volume = 1) {
  const p = players[name];
  if (!p) return;
  try {
    p.volume = volume;
    p.seekTo(0);
    p.play();
  } catch (e) {}
}

export function crowd(on, volume = 0.35) {
  const p = players.crowd;
  if (!p) return;
  try {
    p.volume = volume;
    if (on) p.play();
    else p.pause();
  } catch (e) {}
}

export function sfxStop() {
  Object.values(players).forEach((p) => {
    try {
      p.pause();
      p.remove();
    } catch (e) {}
  });
  players = {};
  ready = false;
}
