// Hereglegch burd durtai sport, bag (utsan dotor hadgalna)
import AsyncStorage from '@react-native-async-storage/async-storage';

const key = (uid) => 'playnex_prefs_' + (uid || 'guest');

export async function loadPrefs(uid) {
  try {
    const s = await AsyncStorage.getItem(key(uid));
    return s ? JSON.parse(s) : null;
  } catch (e) {
    return null;
  }
}

export async function savePrefs(uid, p) {
  try {
    await AsyncStorage.setItem(key(uid), JSON.stringify(p));
  } catch (e) {}
}
