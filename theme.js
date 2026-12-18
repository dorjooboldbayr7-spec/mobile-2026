// Apps-iin ongo. Durtai bagiin ongo songohod zovhon tovch bish, dewsger, kart,
// hureee zereg UNDSEN ongo buhelde ni tuunii ongoor budagdana.
import { StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const DEFAULT_PRIMARY = '#5B5BF0';
const BASE = {
  bg: '#070A24',
  card: '#10153A',
  border: '#232A5C',
  primary: DEFAULT_PRIMARY,
};
export const colors = {
  ...BASE,
  text: '#FFFFFF',
  muted: '#8A90B8',
  danger: '#FF4D6A',
};

// Undsen haranhui ongonuud -> bagiin ongotoi hed haltai holih ve (0..1)
const TINT = {
  '#05071A': 0.16,
  '#070A24': 0.2,
  '#0B0F2E': 0.22,
  '#0B1030': 0.22,
  '#10153A': 0.28,
  '#1A2050': 0.34,
  '#232A5C': 0.42,
  '#2A2F55': 0.42,
  '#2E3670': 0.45,
};

const hexNum = (h) => parseInt(h.slice(1), 16);
const lum = (h) => {
  const n = hexNum(h);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
};
export const mix = (h, to, k) => {
  const a = hexNum(h);
  const b = hexNum(to);
  const c = (s) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k);
  return '#' + ((c(16) << 16) | (c(8) << 8) | c(0)).toString(16).padStart(6, '0').toUpperCase();
};

// Hed haranhui/tsaivar bagiin ongiig unshigdahuitsaar zasna
export function fixAccent(hex) {
  if (!hex || !/^#[0-9a-fA-F]{6}$/.test(hex)) return DEFAULT_PRIMARY;
  const L = lum(hex);
  if (L < 0.18) return mix(hex, '#FFFFFF', 0.35);
  if (L > 0.8) return mix(hex, '#000000', 0.3);
  return hex.toUpperCase();
}

// ---- StyleSheet-iig burtgene: ongo solihod utgiig ni shuud solino ----
const entries = []; // { obj, key, orig }
const ROLES = new Set([...Object.keys(TINT), DEFAULT_PRIMARY]);
// RN dev mode-d StyleSheet.create style-iig Object.freeze hiideg tul ongo solij bolohgui.
// Tiimees huuchin create-iig duudahgui, engiin object-oor ni butsaana (RN ene-g zovshoordog).
StyleSheet.create = (sheet) => {
  const out = sheet;
  try {
    Object.values(out).forEach((style) => {
      if (!style || typeof style !== 'object') return;
      Object.keys(style).forEach((key) => {
        const v = style[key];
        if (typeof v === 'string' && ROLES.has(v.toUpperCase())) entries.push({ obj: style, key, orig: v.toUpperCase() });
      });
    });
  } catch (e) {}
  return out;
};

let current = null; // odoogiin bagiin ongo (null = Playnex undsen)
const listeners = new Set();

// hex = bagiin ongo, null = undsen ongo
export function applyTheme(hex) {
  const team = hex ? fixAccent(hex) : null;
  if (team === current) return colors.primary;
  current = team;
  const map = (orig) => {
    if (!team) return orig;
    if (orig === DEFAULT_PRIMARY) return team;
    return mix(orig, team, TINT[orig] || 0);
  };
  colors.bg = map(BASE.bg);
  colors.card = map(BASE.card);
  colors.border = map(BASE.border);
  colors.primary = team || DEFAULT_PRIMARY;
  entries.forEach((e) => {
    try {
      e.obj[e.key] = map(e.orig);
    } catch (err) {}
  });
  listeners.forEach((fn) => fn(current));
  return colors.primary;
}

// Huuchin kod (HomeScreen) ashigladag
export const applyAccent = applyTheme;

export function onThemeChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// Hadgalsan songolt: 'default' | 'auto' | team.key
const KEY = 'playnex_theme';
export async function loadThemeKey() {
  try {
    return (await AsyncStorage.getItem(KEY)) || 'auto';
  } catch (e) {
    return 'auto';
  }
}
export function saveThemeKey(k) {
  AsyncStorage.setItem(KEY, k).catch(() => {});
}
// Songolt + durtai baguud -> ongo (null = undsen)
export function themeColorFor(key, favTeams) {
  const teams = (favTeams || []).filter((t) => t.color);
  if (key === 'default') return null;
  const t = teams.find((x) => x.key === key) || (key === 'auto' || !key ? teams[0] : null);
  return t ? t.color : null;
}
