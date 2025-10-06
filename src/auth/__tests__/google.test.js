import { signInWithGoogle, signOutGoogle, configureGoogle } from '../google';

// Mock the Google Sign-In library
jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: jest.fn(),
    signIn: jest.fn(),
    signOut: jest.fn(),
    getTokens: jest.fn(),
    hasPlayServices: jest.fn(),
    isSignedIn: jest.fn(),
    revokeAccess: jest.fn(),
  },
  statusCodes: {
    SIGN_IN_CANCELLED: 'SIGN_IN_CANCELLED',
    PLAY_SERVICES_NOT_AVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE',
  },
}));

// Mock the credentials
jest.mock('../../config/credentials', () => ({
  GOOGLE_WEB_CLIENT_ID: 'mock-web-client-id',
  GOOGLE_IOS_CLIENT_ID: 'mock-ios-client-id',
}));

describe('Google Authentication', () => {
  const mockUserInfo = {
    data: {
      user: {
        id: '110289834366708345726',
        email: 'jeevaje636@gmail.com',
        name: 'JEEVA',
        givenName: 'JEEVA',
        familyName: null,
        photo: 'https://lh3.googleusercontent.com/a/ACg8ocJ2PgIO3q2G0gOYC0cZOgP7KqeZOtWSQwExY_lKyk57K0Rwmo4=s96-c',
      },
      idToken: 'mock-id-token',
      serverAuthCode: null,
      scopes: ['email', 'profile'],
    },
    type: 'success',
  };

  const mockTokens = {
    idToken: 'mock-id-token',
    accessToken: 'mock-access-token',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('signInWithGoogle', () => {
    it('should successfully sign in with Google', async () => {
      const { GoogleSignin } = require('@react-native-google-signin/google-signin');
      
      GoogleSignin.hasPlayServices.mockResolvedValue(true);
      GoogleSignin.isSignedIn.mockResolvedValue(false);
      GoogleSignin.signIn.mockResolvedValue(mockUserInfo);
      GoogleSignin.getTokens.mockResolvedValue(mockTokens);

      const result = await signInWithGoogle();

      expect(result).toEqual({
        provider: 'google',
        user: {
          id: '110289834366708345726',
          email: 'jeevaje636@gmail.com',
          name: 'JEEVA',
          givenName: 'JEEVA',
          familyName: null,
          photo: 'https://lh3.googleusercontent.com/a/ACg8ocJ2PgIO3q2G0gOYC0cZOgP7KqeZOtWSQwExY_lKyk57K0Rwmo4=s96-c',
        },
        idToken: 'mock-id-token',
        accessToken: 'mock-access-token',
        serverAuthCode: null,
        scopes: ['email', 'profile'],
      });
    });

    it('should throw error when user data is missing', async () => {
      const { GoogleSignin } = require('@react-native-google-signin/google-signin');
      
      GoogleSignin.hasPlayServices.mockResolvedValue(true);
      GoogleSignin.isSignedIn.mockResolvedValue(false);
      GoogleSignin.signIn.mockResolvedValue({ data: { user: {} } });
      GoogleSignin.getTokens.mockResolvedValue(mockTokens);

      await expect(signInWithGoogle()).rejects.toThrow('Failed to retrieve user information from Google');
    });

    it('should throw error when idToken is missing', async () => {
      const { GoogleSignin } = require('@react-native-google-signin/google-signin');
      
      GoogleSignin.hasPlayServices.mockResolvedValue(true);
      GoogleSignin.isSignedIn.mockResolvedValue(false);
      GoogleSignin.signIn.mockResolvedValue(mockUserInfo);
      GoogleSignin.getTokens.mockResolvedValue({ accessToken: 'mock-access-token' });

      await expect(signInWithGoogle()).rejects.toThrow('Failed to retrieve ID token from Google');
    });
  });

  describe('signOutGoogle', () => {
    it('should successfully sign out when user is signed in', async () => {
      const { GoogleSignin } = require('@react-native-google-signin/google-signin');
      
      GoogleSignin.isSignedIn.mockResolvedValue(true);
      GoogleSignin.revokeAccess.mockResolvedValue(true);
      GoogleSignin.signOut.mockResolvedValue(true);

      await expect(signOutGoogle()).resolves.not.toThrow();
      
      expect(GoogleSignin.revokeAccess).toHaveBeenCalled();
      expect(GoogleSignin.signOut).toHaveBeenCalled();
    });

    it('should handle case when user is not signed in', async () => {
      const { GoogleSignin } = require('@react-native-google-signin/google-signin');
      
      GoogleSignin.isSignedIn.mockResolvedValue(false);

      await expect(signOutGoogle()).resolves.not.toThrow();
      
      expect(GoogleSignin.revokeAccess).not.toHaveBeenCalled();
      expect(GoogleSignin.signOut).not.toHaveBeenCalled();
    });
  });
});