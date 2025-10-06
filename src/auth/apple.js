import { Platform } from 'react-native';
import appleAuth, {
  AppleButton,
  AppleAuthRequestOperation,
  AppleAuthRequestScope,
} from '@invertase/react-native-apple-authentication';

export function isAppleAuthAvailable() {
  return Platform.OS === 'ios' && parseInt(Platform.Version, 10) >= 13;
}

export async function signInWithApple() {
  if (!isAppleAuthAvailable()) return null;
  try {
    const response = await appleAuth.performRequest({
      requestedOperation: AppleAuthRequestOperation.LOGIN,
      requestedScopes: [AppleAuthRequestScope.EMAIL, AppleAuthRequestScope.FULL_NAME],
    });

    return {
      provider: 'apple',
      user: {
        email: response.email ?? undefined,
        fullName: response.fullName
          ? `${response.fullName.givenName ?? ''} ${response.fullName.familyName ?? ''}`.trim()
          : undefined,
        user: response.user,
      },
      idToken: response.identityToken ?? undefined,
      accessToken: undefined,
    };
  } catch (e) {
    // User canceled or error
    return null;
  }
}
