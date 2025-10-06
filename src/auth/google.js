import {
  GoogleSignin,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import { Platform } from 'react-native';
import {
  GOOGLE_WEB_CLIENT_ID,
  GOOGLE_IOS_CLIENT_ID,
} from '../config/credentials';

// Utility function to extract user data from different response structures
function extractUserData(userInfo) {
  // Handle different response structures across platforms
  const userData = userInfo?.data?.user || userInfo?.user || {};
  return {
    id: userData?.id,
    email: userData?.email,
    name: userData?.name,
    givenName: userData?.givenName,
    familyName: userData?.familyName,
    photo: userData?.photo,
  };
}

// Utility function to extract tokens from response
function extractTokens(userInfo, tokens) {
  return {
    idToken: userInfo?.data?.idToken || tokens?.idToken,
    accessToken: tokens?.accessToken,
    serverAuthCode: userInfo?.data?.serverAuthCode,
    scopes: userInfo?.data?.scopes,
  };
}

export function configureGoogle() {
  GoogleSignin.configure({
    webClientId:
      GOOGLE_WEB_CLIENT_ID ||
      '474352486192-jh4hm414bqqougi53o3t8hi0u6eu5tu4.apps.googleusercontent.com',
    iosClientId:
      Platform.OS === 'ios' && GOOGLE_IOS_CLIENT_ID
        ? GOOGLE_IOS_CLIENT_ID
        : undefined,
    offlineAccess: false,
    scopes: ['email', 'profile'],
    forceCodeForRefreshToken: false,
  });
}

export async function signInWithGoogle() {
  try {
    // Ensure Play Services and reset any cached session so the account picker shows reliably
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });

    // Try to sign out any existing session to force account picker
    try {
      if (GoogleSignin.signOut && typeof GoogleSignin.signOut === 'function') {
        await GoogleSignin.signOut();
        console.log('[Google] Cleared existing session');
      } else {
        console.log(
          '[Google] signOut method not available for clearing session',
        );
      }
    } catch (signOutError) {
      console.log(
        '[Google] No existing session to clear:',
        signOutError?.message,
      );
    }

    const userInfo = await GoogleSignin.signIn();
    const tokens = await GoogleSignin.getTokens();

    console.log('Google Sign-In successful');
    console.log('User Info:', userInfo);
    console.log('tokens-->', tokens);

    // Extract user data and tokens using utility functions
    const userData = extractUserData(userInfo);
    const tokenData = extractTokens(userInfo, tokens);

    // Safe debug logs with correct data extraction
    console.log('[Google] user', userData);
    console.log('[Google] token lengths', {
      idToken: tokenData.idToken ? tokenData.idToken.length : 0,
      accessToken: tokenData.accessToken ? tokenData.accessToken.length : 0,
    });

    // Validate required data
    if (!userData?.id || !userData?.email) {
      throw new Error('Failed to retrieve user information from Google');
    }

    if (!tokenData.idToken) {
      throw new Error('Failed to retrieve ID token from Google');
    }

    return {
      provider: 'google',
      user: userData,
      ...tokenData,
    };
  } catch (err) {
    console.log('[Google] signIn error', {
      code: err?.code,
      message: err?.message,
    });
    if (err?.code === statusCodes.SIGN_IN_CANCELLED) return null;
    if (err?.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
      throw new Error(
        'Google Play Services not available or outdated on this device.',
      );
    }
    // Common Android error 10 (DEVELOPER_ERROR) => usually missing SHA-1/SHA-256 in Firebase
    if (
      String(err?.code) === '10' ||
      err?.message?.includes('DEVELOPER_ERROR')
    ) {
      throw new Error(
        'Google Sign-In DEVELOPER_ERROR (code 10). Make sure your Firebase Android app has the correct SHA-1 and SHA-256 fingerprints and re-download google-services.json.',
      );
    }
    throw err;
  }
}

export async function signOutGoogle() {
  console.log('[Google] Starting sign out process...');

  // Simple approach - try each method but never throw errors
  // Priority 1: Clear cached tokens and sessions
  const methods = [
    { name: 'revokeAccess', fn: GoogleSignin.revokeAccess },
    { name: 'signOut', fn: GoogleSignin.signOut },
  ];

  for (const method of methods) {
    try {
      if (method.fn && typeof method.fn === 'function') {
        await method.fn();
        console.log(`[Google] ${method.name} successful`);
      } else {
        console.log(`[Google] ${method.name} method not available`);
      }
    } catch (error) {
      console.log(
        `[Google] ${method.name} failed:`,
        error?.message || 'Unknown error',
      );
      // Continue with next method - don't stop the sign out process
    }
  }

  console.log(
    '[Google] Sign out completed - user will be signed out locally regardless',
  );
}
