export const DEFAULT_PRIMARY = '#5B5BF0';
export const colors = {
  bg: '#070A24',
  card: '#10153A',
  border: '#232A5C',
  primary: DEFAULT_PRIMARY,
  text: '#FFFFFF',
  muted: '#8A90B8',
  danger: '#FF4D6A',
};

// Durtai bagiin ongo: hed dendu haranhui/tsaivar bol unshigdahuitsaar zasna
const lum = (h) => {
  const n = parseInt(h.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};
const mix = (h, t, k) => {
  const a = parseInt(h.slice(1), 16);
  const b = parseInt(t.slice(1), 16);
  const c = (s) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k);
  return '#' + ((c(16) << 16) | (c(8) << 8) | c(0)).toString(16).padStart(6, '0');
};
export function fixAccent(hex) {
  if (!hex || !/^#[0-9a-fA-F]{6}$/.test(hex)) return DEFAULT_PRIMARY;
  const L = lum(hex);
  if (L < 0.18) return mix(hex, '#FFFFFF', 0.35);
  if (L > 0.8) return mix(hex, '#000000', 0.3);
  return hex;
}
// Apps-iin undsen ongiig solino (render deer unshdag gazruud shuud solignono)
export function applyAccent(hex) {
  colors.primary = fixAccent(hex);
  return colors.primary;
}
