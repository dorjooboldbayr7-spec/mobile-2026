import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from './config';
import { handle } from './localServer';

// Serveriin hayag: config.js-iin API_URL esvel app deer undsen screen-ees shinechilsen hayag.
let base = API_URL;
const BASE_KEY = 'playnex_api_url';
export const getBase = () => base;
export const loadBase = async () => {
  try {
    const v = await AsyncStorage.getItem(BASE_KEY);
    if (v) base = v;
  } catch (e) {}
  return base;
};
export const setBase = async (u) => {
  let v = (u || '').trim().replace(/\/+$/, '');
  if (!v) v = API_URL;
  if (!/^https?:\/\//i.test(v)) v = 'http://' + v;
  if (!/:\d+$/.test(v) && !/^https:/i.test(v)) v += ':3001';
  base = v;
  try {
    await AsyncStorage.setItem(BASE_KEY, v);
  } catch (e) {}
  return v;
};

// ---- 5 request ----
// PUBLIC  (token heregguy): getLive(), getHighlights()
// PRIVATE (Bearer token) : getMe(), getFavorites(), toggleFavorite(id)
// AUTH    (token avah)   : register / sendCode / verifyCode / resetPassword / login

let token = null;
export const setToken = (t) => {
  token = t;
};
export const getToken = () => token;

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// ---- request log (Home deer "API" tovchoor harna) ----
let logs = [];
const subs = new Set();
let seq = 0;
const pushLog = (e) => {
  logs = [{ id: ++seq, ...e }, ...logs].slice(0, 12);
  subs.forEach((f) => f(logs));
};
export const getLogs = () => logs;
export const subscribe = (f) => {
  subs.add(f);
  return () => subs.delete(f);
};

// Server heregguy: request-uud utas dotor (localServer.js) bodogdono. Log, ApiError ijil.
async function call(method, path, { body, auth } = {}) {
  const kind = auth ? 'private' : path.startsWith('/api/auth') ? 'auth' : 'public';
  const t0 = Date.now();
  let status = 200;
  let data;
  let err = null;
  try {
    data = await handle(method, path, body, auth ? token : null);
  } catch (e) {
    err = e;
    status = e.status || 500;
  }
  pushLog({ method, path, kind, status, ms: Date.now() - t0 });
  if (err) throw new ApiError(status, err.message || 'Aldaa garlaa');
  return data;
}

// PUBLIC
export const getLive = () => call('GET', '/api/live');
export const getHighlights = () => call('GET', '/api/highlights');

// PRIVATE
export const getMe = () => call('GET', '/api/me', { auth: true });
export const getFavorites = () => call('GET', '/api/favorites', { auth: true });
export const toggleFavorite = (id) => call('POST', '/api/favorites/' + encodeURIComponent(id), { auth: true });

// AUTH
export const apiRegister = (b) => call('POST', '/api/auth/register', { body: b });
export const apiSendCode = (id) => call('POST', '/api/auth/send-code', { body: { id } });
export const apiVerify = (b) => call('POST', '/api/auth/verify', { body: b });
export const apiReset = (b) => call('POST', '/api/auth/reset', { body: b });
export const apiLogin = (b) => call('POST', '/api/auth/login', { body: b });
