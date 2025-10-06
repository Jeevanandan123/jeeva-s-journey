import React from 'react';
import {
  ActivityIndicator,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { isAppleAuthAvailable } from '../auth/apple';

export default function LoginScreen() {
  const { initializing, signInGoogle, signInApple, authError } = useAuth();
  const { colors } = useTheme();
  const appleAvailable = isAppleAuthAvailable();
  const styles = createThemedStyles(colors);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.center}>
        <Text style={styles.title}>Welcome</Text>
        {authError ? <Text style={styles.error}>{authError}</Text> : null}
        {initializing ? (
          <ActivityIndicator size="large" color={colors.primary} />
        ) : (
          <>
            <TouchableOpacity
              style={[styles.button, styles.google]}
              onPress={signInGoogle}
            >
              <Text style={styles.buttonText}>Continue with Google</Text>
            </TouchableOpacity>
            {appleAvailable && Platform.OS === 'ios' ? (
              <TouchableOpacity
                style={[styles.button, styles.apple]}
                onPress={signInApple}
              >
                <Text style={styles.buttonText}>Continue with Apple</Text>
              </TouchableOpacity>
            ) : null}
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const createThemedStyles = colors =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    center: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
    },
    title: {
      fontSize: 28,
      fontWeight: '700',
      marginBottom: 32,
      color: colors.text,
      textAlign: 'center',
    },
    button: {
      paddingVertical: 16,
      paddingHorizontal: 24,
      borderRadius: 12,
      marginVertical: 8,
      width: 280,
      alignItems: 'center',
      elevation: 3,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.15,
      shadowRadius: 6,
    },
    google: {
      backgroundColor: '#4285F4',
    },
    apple: {
      backgroundColor: '#000000',
    },
    buttonText: {
      color: '#ffffff',
      fontWeight: '600',
      fontSize: 16,
    },
    error: {
      color: colors.error,
      marginBottom: 16,
      textAlign: 'center',
      fontSize: 14,
      paddingHorizontal: 20,
      lineHeight: 20,
    },
  });
