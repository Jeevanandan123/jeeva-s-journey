import React from 'react';
import { Image, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../context/AuthContext';

export default function HomeScreen() {
  const { user, provider, signOut } = useAuth();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>Dashboard</Text>
          <Text style={styles.provider}>Signed in with {provider}</Text>
        </View>

        <View style={styles.card}>
          {user?.photo ? (
            <Image source={{ uri: user.photo }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarFallback]} />
          )}
          <View style={{ alignItems: 'center' }}>
            <Text style={styles.name}>{user?.name || 'Unknown User'}</Text>
            {user?.email ? <Text style={styles.email}>{user.email}</Text> : null}
            {user?.id ? <Text style={styles.meta}>ID: {user.id}</Text> : null}
            {user?.givenName || user?.familyName ? (
              <Text style={styles.meta}>
                {user?.givenName ? `Given: ${user.givenName}` : ''}
                {user?.givenName && user?.familyName ? ' | ' : ''}
                {user?.familyName ? `Family: ${user.familyName}` : ''}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.footer}>
          <TouchableOpacity style={styles.logoutButton} onPress={signOut}>
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  content: { flex: 1, padding: 24, justifyContent: 'space-between' },
  header: { alignItems: 'center', marginTop: 12 },
  title: { fontSize: 24, fontWeight: '700', marginBottom: 4 },
  provider: { fontSize: 14, color: '#6b7280' },
  card: { alignItems: 'center', marginTop: 24 },
  avatar: { width: 96, height: 96, borderRadius: 48, marginBottom: 16, backgroundColor: '#e5e7eb' },
  avatarFallback: { backgroundColor: '#e5e7eb' },
  name: { fontSize: 20, fontWeight: '600' },
  email: { fontSize: 16, color: '#374151', marginTop: 4 },
  meta: { fontSize: 12, color: '#6b7280', marginTop: 6 },
  footer: { paddingBottom: 12 },
  logoutButton: { backgroundColor: '#ef4444', paddingVertical: 14, borderRadius: 8, alignItems: 'center' },
  logoutText: { color: '#ffffff', fontWeight: '700' },
});
