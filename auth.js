import AsyncStorage from '@react-native-async-storage/async-storage';
import * as api from './api';
import { fbRegister, fbLogin, fbLogout } from './fb';

const TOKEN = 'playnex_token';

export const isEmail = (v) => /^\S+@\S+\.\S+$/.test((v || '').trim());
export const isPhone = (v) => /^\+?\d{8,15}$/.test((v || '').trim().replace(/[\s-]/g, ''));
export const kind = (v) => (isEmail(v) ? 'email' : isPhone(v) ? 'phone' : null);

// Buh function aldaa bol { error: '...' } butsaana, amjilttai bol aldaagui.
export async function register({ name, id, password }) {
  try {
    await api.apiRegister({ name, id, password });
    fbRegister({ name, id, password }); // Firebase Auth + Firestore (fon deer, huleehgui)
    return {};
  } catch (e) {
    return { error: e.message };
  }
}

export async function sendCode(id) {
  try {
    const r = await api.apiSendCode(id);
    return { shownCode: r.shownCode };
  } catch (e) {
    return { error: e.message };
  }
}

export async function verifyCode(id, code, purpose) {
  try {
    const r = await api.apiVerify({ id, code, purpose });
    return { resetToken: r.resetToken };
  } catch (e) {
    return { error: e.message };
  }
}

export async function resetPassword(resetToken, password) {
  try {
    await api.apiReset({ resetToken, password });
    return {};
  } catch (e) {
    return { error: e.message };
  }
}

export async function login(id, password) {
  try {
    const r = await api.apiLogin({ id, password });
    api.setToken(r.token);
    await AsyncStorage.setItem(TOKEN, r.token);
    fbLogin(id, password, r.user && r.user.name); // fon deer, login-g sulrahgui
    return { user: r.user };
  } catch (e) {
    if (e.status === 403) return { error: 'unverified' };
    return { error: e.message };
  }
}

// App neegdehed: hadgalsan token-oor PRIVATE GET /api/me-g duudaj, nevtersen esehiig shalgana.
export async function currentUser() {
  try {
    const t = await AsyncStorage.getItem(TOKEN);
    if (!t) return null;
    api.setToken(t);
    return await api.getMe();
  } catch (e) {
    if (e.status === 401) await logout();
    return null;
  }
}

export async function logout() {
  fbLogout();
  api.setToken(null);
  try {
    await AsyncStorage.removeItem(TOKEN);
  } catch (e) {}
}