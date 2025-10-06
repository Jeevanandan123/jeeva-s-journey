import EncryptedStorage from 'react-native-encrypted-storage';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SECURE_KEY = 'secure_session';
const SESSION_META_KEY = 'session_meta';

export async function saveSession(session) {
  // session: { provider, accessToken?, idToken?, user? }
  await EncryptedStorage.setItem(SECURE_KEY, JSON.stringify(session));
  // Non-sensitive metadata in AsyncStorage (e.g., provider, timestamp)
  const meta = {
    provider: session.provider,
    savedAt: Date.now(),
  };
  await AsyncStorage.setItem(SESSION_META_KEY, JSON.stringify(meta));
}

export async function getSession() {
  const raw = await EncryptedStorage.getItem(SECURE_KEY);
  return raw ? JSON.parse(raw) : null;
}

export async function clearSession() {
  try {
    await EncryptedStorage.removeItem(SECURE_KEY);
  } catch (error) {
    console.log('Failed to clear secure session:', error?.message);
    // Continue clearing other storage even if this fails
  }

  try {
    await AsyncStorage.removeItem(SESSION_META_KEY);
  } catch (error) {
    console.log('Failed to clear session metadata:', error?.message);
  }

  console.log('Session cleared successfully');
}

export async function isLoggedIn() {
  const s = await getSession();
  return !!s;
}
