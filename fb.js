// Firebase-iin 4 service-iig Playnex-d holboh helper-uud.
// Buh function aldaa garsan ch app-iig unagaahgui (aldaag butsaaj, console-d hevlene).
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile } from 'firebase/auth';
import { doc, setDoc, deleteDoc, getDocs, collection, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { auth, db, storage, track } from './firebase';

const warn = (where, e) => {
  if (__DEV__) console.log('[firebase] ' + where + ':', e && e.code ? e.code : e);
  return { error: (e && e.code) || String(e) };
};

export const fbUid = () => (auth.currentUser ? auth.currentUser.uid : null);

// ---- Authentication + Firestore (users/{uid}) ----
export async function fbRegister({ name, id, password }) {
  try {
    if (!/^\S+@\S+\.\S+$/.test(id)) return { skipped: 'phone' }; // Firebase Email/Password zuvhun email
    const cred = await createUserWithEmailAndPassword(auth, id.trim(), password);
    if (name) await updateProfile(cred.user, { displayName: name });
    await setDoc(doc(db, 'users', cred.user.uid), {
      name: name || '',
      email: id.trim(),
      createdAt: serverTimestamp(),
    });
    track('sign_up', { method: 'email' });
    return { uid: cred.user.uid };
  } catch (e) {
    return warn('register', e);
  }
}

export async function fbLogin(id, password, name) {
  try {
    if (!/^\S+@\S+\.\S+$/.test(id)) return { skipped: 'phone' };
    let cred;
    try {
      cred = await signInWithEmailAndPassword(auth, id.trim(), password);
    } catch (e) {
      // Firebase-ees omno burtguulsen hereglegch: anh udaa nevtrehed Firebase deer shuud uusgene
      if (e.code === 'auth/invalid-credential' || e.code === 'auth/user-not-found') {
        cred = await createUserWithEmailAndPassword(auth, id.trim(), password);
        await setDoc(doc(db, 'users', cred.user.uid), { name: name || '', email: id.trim(), createdAt: serverTimestamp() }, { merge: true });
      } else throw e;
    }
    await setDoc(doc(db, 'users', cred.user.uid), { lastLogin: serverTimestamp() }, { merge: true });
    track('login', { method: 'email' });
    return { uid: cred.user.uid };
  } catch (e) {
    return warn('login', e);
  }
}

export async function fbLogout() {
  try {
    await signOut(auth);
  } catch (e) {}
}

// ---- Firestore: favorite match (users/{uid}/favorites/{matchId}) ----
export async function fbSetFavorite(matchId, on) {
  try {
    const uid = fbUid();
    if (!uid) return { skipped: 'no-firebase-user' };
    const d = doc(db, 'users', uid, 'favorites', String(matchId));
    if (on) await setDoc(d, { matchId: String(matchId), savedAt: serverTimestamp() });
    else await deleteDoc(d);
    track(on ? 'favorite_add' : 'favorite_remove', { match_id: String(matchId) });
    return {};
  } catch (e) {
    return warn('favorite', e);
  }
}

export async function fbGetFavorites() {
  try {
    const uid = fbUid();
    if (!uid) return [];
    const snap = await getDocs(collection(db, 'users', uid, 'favorites'));
    return snap.docs.map((d) => d.id);
  } catch (e) {
    warn('getFavorites', e);
    return [];
  }
}

// ---- Storage: profile zurag (avatars/{uid}.jpg) ----
export async function fbUploadAvatar(uri) {
  try {
    const uid = fbUid();
    if (!uid) return { error: 'Firebase deer nevterch ugui (email-ээр нэвтэрнэ үү)' };
    const blob = await (await fetch(uri)).blob();
    const r = ref(storage, 'avatars/' + uid + '.jpg');
    await uploadBytes(r, blob, { contentType: 'image/jpeg' });
    const url = await getDownloadURL(r);
    await setDoc(doc(db, 'users', uid), { photoURL: url }, { merge: true });
    track('avatar_upload');
    return { url };
  } catch (e) {
    return warn('avatar', e);
  }
}
