// ProfileScreen.js
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Alert,
  Switch,
  Image,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { useAuth } from '../context/AuthContext';
import { JournalService } from '../services/journalService';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';

export default function ProfileScreen() {
  const { user, signOut, provider } = useAuth();
  const navigation = useNavigation();
  const { isDarkMode, toggleDarkMode, setAutoThemeMode, colors } = useTheme();
  const styles = themedStyles(colors);

  const [stats, setStats] = useState({
    totalEntries: 0,
    totalPhotos: 0,
    totalTags: 0,
    countriesVisited: 0,
  });

  const [settings, setSettings] = useState({
    autoLocation: true,
    notifications: true,
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      if (!user?.id) {
        console.warn('No user ID available for loading stats');
        setStats({
          totalEntries: 0,
          totalPhotos: 0,
          totalTags: 0,
          countriesVisited: 0,
        });
        setLoading(false);
        return;
      }
      const entries = await JournalService.getAllEntries(user.id);
      const tags = await JournalService.getAllTags(user.id);

      const totalPhotos = entries.reduce(
        (total, entry) => total + entry.photos.length,
        0,
      );
      const countries = new Set(
        entries
          .filter(entry => entry.location?.country)
          .map(entry => entry.location.country),
      );

      setStats({
        totalEntries: entries.length,
        totalPhotos,
        totalTags: tags.length,
        countriesVisited: countries.size,
      });
    } catch (error) {
      console.error('Failed to load stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          // Navigation will be handled automatically by Router component
          // When user becomes null, it will show LoginScreen
        },
      },
    ]);
  };

  const handleSetting = (key, value) => {
    const newSettings = {
      ...settings,
      [key]: value,
    };
    setSettings(newSettings);

    // Handle specific settings
    if (key === 'darkMode') {
      toggleDarkMode(value);
    } else if (key === 'autoTheme') {
      setAutoThemeMode(value);
    }
  };

  const getUserImage = () => {
    if (user?.photo) {
      return user.photo;
    }

    if (provider === 'google' && user?.email) {
      return `https://ui-avatars.com/api/?name=${encodeURIComponent(
        user.name || user.email,
      )}&background=0ea5e9&color=fff`;
    }

    return `https://ui-avatars.com/api/?name=${encodeURIComponent(
      user?.name?.charAt(0) || user?.email?.charAt(0) || 'U',
    )}&background=0ea5e9&color=fff`;
  };

  const StatCard = ({ icon, label, value, color = colors.primary }) => (
    <View style={styles.statCard}>
      <View style={[styles.statIcon, { backgroundColor: color }]}>
        <Icon name={icon} size={24} color="#fff" />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );

  const SettingRow = ({ icon, label, value, onToggle, type = 'switch' }) => (
    <View style={styles.settingRow}>
      <View style={styles.settingLeft}>
        <View style={styles.settingIconContainer}>
          <Icon name={icon} size={20} color={colors.textSecondary} />
        </View>
        <Text style={styles.settingLabel}>{label}</Text>
      </View>
      {type === 'switch' ? (
        <Switch
          value={value}
          onValueChange={onToggle}
          trackColor={{ false: '#e2e8f0', true: colors.primary }}
          thumbColor={value ? '#fff' : '#f4f3f4'}
        />
      ) : (
        <TouchableOpacity onPress={onToggle}>
          <Icon name="chevron-forward" size={20} color={colors.textSecondary} />
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Profile</Text>
        </View>

        {/* User Info */}
        <View style={styles.userSection}>
          <View style={styles.avatar}>
            {user?.photo ? (
              <Image
                source={{ uri: getUserImage() }}
                style={styles.avatarImage}
              />
            ) : (
              <Text style={styles.avatarText}>
                {user?.name?.charAt(0) || user?.email?.charAt(0) || 'U'}
              </Text>
            )}
          </View>
          <Text style={styles.userName}>{user?.name || 'User'}</Text>
          <Text style={styles.userEmail}>{user?.email}</Text>
          <View style={styles.providerBadge}>
            <Icon
              name={provider === 'google' ? 'logo-google' : 'logo-apple'}
              size={16}
              color="#fff"
            />
            <Text style={styles.providerText}>
              Signed in with {provider === 'google' ? 'Google' : 'Apple'}
            </Text>
          </View>
        </View>

        {/* Statistics */}
        <View>
          <Text style={styles.sectionTitle}>Your Journey Statistics</Text>
          {loading ? (
            <View style={styles.loadingContainer}>
              <Text style={styles.loadingText}>Loading stats...</Text>
            </View>
          ) : (
            <View style={styles.statsGrid}>
              <StatCard
                icon="book-outline"
                label="Total Entries"
                value={stats.totalEntries}
                color={colors.primary}
              />
              <StatCard
                icon="camera-outline"
                label="Photos"
                value={stats.totalPhotos}
                color={colors.success}
              />
              <StatCard
                icon="pricetag-outline"
                label="Unique Tags"
                value={stats.totalTags}
                color={colors.warning}
              />
              <StatCard
                icon="globe-outline"
                label="Countries"
                value={stats.countriesVisited}
                color={colors.error}
              />
            </View>
          )}
        </View>

        {/* Settings */}
        <View>
          <Text style={styles.sectionTitle}>Settings</Text>
          <View style={styles.settingsContainer}>
            <SettingRow
              icon="location-outline"
              label="Auto-detect location"
              value={settings.autoLocation}
              onToggle={value => handleSetting('autoLocation', value)}
            />
            <SettingRow
              icon="moon-outline"
              label="Dark mode"
              value={isDarkMode}
              onToggle={value => handleSetting('darkMode', value)}
            />
          </View>
        </View>

        {/* Sign Out */}
        <View>
          <TouchableOpacity
            style={styles.signOutButton}
            onPress={handleSignOut}
          >
            <Icon name="log-out-outline" size={20} color={colors.error} />
            <Text style={styles.signOutButtonText}>Sign Out</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Travel Journal v1.0.0</Text>
          <Text style={styles.footerText}>Made with ❤️ for travelers</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const themedStyles = colors =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
        marginTop:20
    },
    header: {
      paddingHorizontal: 20,
      paddingVertical: 16,
      backgroundColor: colors.card,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    title: {
      fontSize: 24,
      fontWeight: '700',
      color: colors.text,
    },
    userSection: {
      backgroundColor: colors.card,
      alignItems: 'center',
      paddingVertical: 32,
      marginBottom: 20,
    },
    avatar: {
      width: 80,
      height: 80,
      borderRadius: 40,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 16,
      overflow: 'hidden',
    },
    avatarImage: {
      width: '100%',
      height: '100%',
      borderRadius: 40,
    },
    avatarText: {
      fontSize: 32,
      fontWeight: '600',
      color: '#fff',
    },
    userName: {
      fontSize: 24,
      fontWeight: '600',
      color: colors.text,
      marginBottom: 4,
    },
    userEmail: {
      fontSize: 16,
      color: colors.textSecondary,
      marginBottom: 12,
    },
    providerBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#374151',
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 20,
    },
    providerText: {
      color: '#fff',
      fontSize: 12,
      fontWeight: '500',
      marginLeft: 6,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: colors.text,
      marginHorizontal: 20,
      marginBottom: 12,
    },
    loadingContainer: {
      backgroundColor: colors.card,
      padding: 20,
      alignItems: 'center',
      marginHorizontal: 20,
      borderRadius: 12,
    },
    loadingText: {
      color: colors.textSecondary,
    },
    statsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      paddingHorizontal: 20,
      gap: 12,
    },
    statCard: {
      flex: 1,
      minWidth: '45%',
      backgroundColor: colors.card,
      padding: 20,
      borderRadius: 12,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
    },
    statIcon: {
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 12,
    },
    statValue: {
      fontSize: 24,
      fontWeight: '700',
      color: colors.text,
      marginBottom: 4,
    },
    statLabel: {
      fontSize: 14,
      color: colors.textSecondary,
      textAlign: 'center',
    },
    settingsContainer: {
      backgroundColor: colors.card,
      marginHorizontal: 20,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    settingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 16,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    settingLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    settingIconContainer: {
      width: 32,
      height: 32,
      borderRadius: 8,
      backgroundColor: colors.background,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    settingLabel: {
      fontSize: 16,
      color: colors.text,
      flex: 1,
    },
    signOutButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.card,
      marginHorizontal: 20,
      paddingVertical: 16,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.error + '20',
    },
    signOutButtonText: {
      fontSize: 16,
      fontWeight: '600',
      color: colors.error,
      marginLeft: 8,
    },
    footer: {
      alignItems: 'center',
      paddingVertical: 20,
    },
    footerText: {
      fontSize: 12,
      color: colors.textSecondary,
      marginBottom: 4,
    },
  });
