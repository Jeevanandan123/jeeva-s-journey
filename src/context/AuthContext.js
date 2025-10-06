import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useCallback,
} from 'react';

import {
  configureGoogle,
  signInWithGoogle,
  signOutGoogle,
} from '../auth/google';
import { signInWithApple, isAppleAuthAvailable } from '../auth/apple';
import { clearSession, getSession, saveSession } from '../auth/SessionService';
import { UserDataManager } from '../utils/userDataManager';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [initializing, setInitializing] = useState(true);
  const [user, setUser] = useState(null);
  const [provider, setProvider] = useState(null);
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    configureGoogle();
    (async () => {
      const s = await getSession();
      if (s) {
        setUser(s.user ?? null);
        setProvider(s.provider ?? null);
      }
      setInitializing(false);
    })();
  }, []);

  const signInGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const s = await signInWithGoogle();
      if (!s) return; // cancelled
      // Set state first so UI navigates immediately
      setUser(s.user ?? null);
      setProvider('google');
      // Persist session in the background; do not block navigation if it fails
      try {
        await saveSession(s);
      } catch (persistErr) {
        console.warn('Failed to persist session securely:', persistErr);
      }
    } catch (e) {
      const msg = e?.message ?? String(e);
      console.warn('Google Sign-In failed:', msg);
      setAuthError(msg);
    }
  }, []);

  const signInApple = useCallback(async () => {
    setAuthError(null);
    try {
      const s = await signInWithApple();
      if (!s) return; // cancelled or unavailable
      await saveSession(s);
      setUser(s.user ?? null);
      setProvider('apple');
    } catch (e) {
      const msg = e?.message ?? String(e);
      console.warn('Apple Sign-In failed:', msg);
      setAuthError(msg);
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      // Prepare for account switch - preserve user data
      if (user?.id) {
        await UserDataManager.prepareAccountSwitch(user.id);
      }

      // Sign out from Google if needed
      if (provider === 'google') {
        await signOutGoogle();
      }

      // Clear session and update state
      setUser(null);
      setProvider(null);

      console.log('Sign out completed successfully - user data preserved');
    } catch (error) {
      console.error('Sign out error:', error);
      // Even if there's an error, we should still clear the UI state
      setUser(null);
      setProvider(null);
    }
  }, [provider, user?.id]);

  const value = useMemo(
    () => ({
      initializing,
      user,
      provider,
      authError,
      signInGoogle,
      signInApple,
      signOut,
      isAppleAuthAvailable,
      // Add user data utilities
      getUserDataSummary: userId =>
        UserDataManager.getUserDataSummary(userId || user?.id),
      userHasData: userId => UserDataManager.userHasData(userId || user?.id),
    }),
    [
      initializing,
      user,
      provider,
      authError,
      signInGoogle,
      signInApple,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}

// Utility function to safely get current user ID
export function useCurrentUserId() {
  const { user } = useAuth();
  return user?.id || null;
}
