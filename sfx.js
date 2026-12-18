// Togloomiin duu (expo-audio). Aldaa garval chimeegui ajillana.
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';

const SRC = {
  // ElevenLabs sound effects (el_*), urt shuugaantai ni hevleer
  whistle: require('./assets/sfx/el_whistle.mp3'),
  whistleEnd: require('./assets/sfx/whistle_end.wav'),
  kick: require('./assets/sfx/el_kick.mp3'),
  kickHard: require('./assets/sfx/el_kick.mp3'),
  crowd: require('./assets/sfx/el_crowd.mp3'),
  cheer: require('./assets/sfx/el_cheer.mp3'),
  ooh: require('./assets/sfx/el_ooh.mp3'),
};

// Tailbarlagchiin duu (ElevenLabs, "Nathaniel - Live Football Commentator")
const VO = {
  goal: require('./assets/sfx/vo_goal.mp3'),
  save: require('./assets/sfx/vo_save.mp3'),
  kickoff: require('./assets/sfx/vo_kickoff.mp3'),
  post: require('./assets/sfx/vo_post.mp3'),
  penalty: require('./assets/sfx/vo_penalty.mp3'),
  yellow: require('./assets/sfx/vo_yellow.mp3'),
  halftime: require('./assets/sfx/vo_halftime.mp3'),
  fulltime: require('./assets/sfx/vo_fulltime.mp3'),
};

let players = {};
let voices = {};
let current = null; // odoo yarij baigaa tailbar
let busyUntil = 0;
let ready = false;

export function sfxInit() {
  if (ready) return;
  try {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
    Object.keys(SRC).forEach((k) => {
      players[k] = createAudioPlayer(SRC[k]);
    });
    players.crowd.loop = true;
    Object.keys(VO).forEach((k) => {
      voices[k] = createAudioPlayer(VO[k]);
    });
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

// Tailbarlagch: neg zereg neg l mor yarina. Chuhal (force) bol omnohiig taslana
export function voice(name, { force = false, volume = 1 } = {}) {
  const p = voices[name];
  if (!p) return;
  const now = Date.now();
  if (!force && now < busyUntil) return;
  try {
    if (current && current !== p) current.pause();
    p.volume = volume;
    p.seekTo(0);
    p.play();
    current = p;
    busyUntil = now + 2600;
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
  Object.values(voices).forEach((p) => {
    try {
      p.pause();
      p.remove();
    } catch (e) {}
  });
  players = {};
  voices = {};
  current = null;
  busyUntil = 0;
  ready = false;
}
