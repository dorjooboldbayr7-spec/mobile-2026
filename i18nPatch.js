// Buh delgetsiin bichveriig hel solihod orchuulna: React-iin jsx() duudalt burig
// barij, string children ba zarim prop-iig (placeholder, title...) translate() hiine.
// Ingesneer delgets bur deer t() bichih shaardlagagui.
import { translate } from './i18n';

const PROPS = ['placeholder', 'title', 'sub', 'label', 'text', 'desc', 'subtitle', 'badge', 'hint', 'message', 'accessibilityLabel'];

function fix(props) {
  if (!props) return props;
  let np = null;
  const ch = props.children;
  if (typeof ch === 'string') {
    const t = translate(ch);
    if (t !== ch) np = { ...props, children: t };
  } else if (Array.isArray(ch)) {
    let changed = false;
    const arr = ch.map((x) => {
      if (typeof x !== 'string') return x;
      const t = translate(x);
      if (t !== x) changed = true;
      return t;
    });
    if (changed) np = { ...props, children: arr };
  }
  for (const k of PROPS) {
    const v = props[k];
    if (typeof v === 'string') {
      const t = translate(v);
      if (t !== v) {
        np = np || { ...props };
        np[k] = t;
      }
    }
  }
  return np || props;
}

function patch(mod, names) {
  if (!mod) return;
  names.forEach((n) => {
    const orig = mod[n];
    if (typeof orig !== 'function' || orig.__i18n) return;
    const w = function (type, props, ...rest) {
      return orig.call(this, type, fix(props), ...rest);
    };
    w.__i18n = true;
    try {
      mod[n] = w;
    } catch (e) {}
  });
}

try {
  patch(require('react/jsx-runtime'), ['jsx', 'jsxs']);
} catch (e) {}
try {
  patch(require('react/jsx-dev-runtime'), ['jsxDEV']);
} catch (e) {}

// React.createElement(type, props, ...children)
try {
  const React = require('react');
  const ce = React.createElement;
  if (!ce.__i18n) {
    const w = function (type, props, ...children) {
      return ce.call(this, type, fix(props), ...children.map((c) => (typeof c === 'string' ? translate(c) : c)));
    };
    w.__i18n = true;
    React.createElement = w;
  }
} catch (e) {}

// Alert.alert(title, message)
try {
  const { Alert } = require('react-native');
  const a = Alert.alert;
  Alert.alert = (title, msg, ...rest) => a(translate(title), translate(msg), ...rest);
} catch (e) {}
