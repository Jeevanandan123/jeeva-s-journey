import React, { useCallback, useEffect, useState, useMemo } from 'react';
import {
  FlatList,
  RefreshControl,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Image,
  Alert,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { JournalService } from '../services/journalService';
import { useNavigation } from '@react-navigation/native';
import Feather from 'react-native-vector-icons/Feather';
import { useTheme } from '../context/ThemeContext';

export default function JournalListScreen() {
  const { signOut, user } = useAuth();
  const navigation = useNavigation();
  const { colors, isDarkMode } = useTheme();
  const styles = createThemedStyles(colors);

  const [entries, setEntries] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadEntries = useCallback(async () => {
    try {
      if (!user?.id) {
        console.warn('No user ID available for loading entries');
        setEntries([]);
        return;
      }
      const allEntries = await JournalService.getAllEntries(user.id);
      setEntries(allEntries);
    } catch (error) {
      console.error('Failed to load entries:', error);
      Alert.alert('Error', 'Failed to load journal entries');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadEntries();
    setRefreshing(false);
  }, [loadEntries]);

  useEffect(() => {
    loadEntries();

    // Set up navigation listener to refresh when returning from editor
    const unsubscribe = navigation.addListener('focus', () => {
      loadEntries();
    });

    return unsubscribe;
  }, [loadEntries, navigation]);

  const filteredEntries = useMemo(() => {
    if (!search.trim()) return entries;

    const query = search.toLowerCase();
    return entries.filter(
      entry =>
        entry.title.toLowerCase().includes(query) ||
        entry.description.toLowerCase().includes(query) ||
        entry.tags.some(tag => tag.toLowerCase().includes(query)),
    );
  }, [entries, search]);

  const handleDeleteEntry = useCallback(
    async entryId => {
      Alert.alert(
        'Delete Entry',
        'Are you sure you want to delete this journal entry? This action cannot be undone.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: async () => {
              try {
                await JournalService.deleteEntry(entryId);
                await loadEntries();
              } catch (error) {
                console.error('Failed to delete entry:', error);
                Alert.alert('Error', 'Failed to delete entry');
              }
            },
          },
        ],
      );
    },
    [loadEntries],
  );

  const formatDate = date => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const renderEntry = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      // onPress={() => navigation.navigate('JournalEditor', { entry: item })}
      onLongPress={() => handleDeleteEntry(item._id)}
    >
      <View style={styles.cardContent}>
        {item.photos && item.photos.length > 0 && (
          <View style={styles.photoContainer}>
            <Image
              source={{ uri: item.photos[0].uri }}
              style={styles.cardImage}
            />
            {item.photos.length > 1 && (
              <View style={styles.photoCount}>
                <Text style={styles.photoCountText}>
                  +{item.photos.length - 1}
                </Text>
              </View>
            )}
          </View>
        )}
        <View style={styles.cardDetails}>
          <Text style={styles.cardTitle} numberOfLines={1}>
            {item.title || 'Untitled Entry'}
          </Text>
          <Text style={styles.cardDescription} numberOfLines={2}>
            {item.description || 'No description'}
          </Text>
          {item.location?.address && (
            <View style={styles.locationContainer}>
              <Feather name="map-pin" size={14} color={colors.textSecondary} />
              <Text style={styles.locationText} numberOfLines={1}>
                {item.location.address}
              </Text>
            </View>
          )}
          <Text style={styles.dateText}>{formatDate(item.createdAt)}</Text>
          {item.tags.length > 0 && (
            <View style={styles.tagsContainer}>
              {item.tags.slice(0, 3).map((tag, index) => (
                <View key={index} style={styles.tag}>
                  <Text style={styles.tagText}>{tag}</Text>
                </View>
              ))}
              {item.tags.length > 3 && (
                <Text style={styles.moreTagsText}>
                  +{item.tags.length - 3} more
                </Text>
              )}
            </View>
          )}
        </View>
      </View>
      {/* {!item.synced && (
        <View style={styles.syncIndicator}>
          <Feather name="upload-cloud" size={16} color={colors.warning}
           />
        </View>
      )} */}
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading your journey...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Travel Journal</Text>
        
      </View>

      <View style={styles.searchContainer}>
        <Feather
          name="search"
          size={20}
          color={colors.textSecondary}
          style={styles.searchIcon}
        />
        <TextInput
          placeholder="Search entries, tags, locations..."
          placeholderTextColor={colors.textSecondary}
          value={search}
          onChangeText={setSearch}
          style={styles.searchInput}
        />
        {search.length > 0 && (
          <TouchableOpacity
            onPress={() => setSearch('')}
            style={styles.clearButton}
          >
            <Feather name="x" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={filteredEntries}
        keyExtractor={item => item._id}
        renderItem={renderEntry}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Feather name="book-open" size={64} color={colors.textSecondary} />
            <Text style={styles.emptyTitle}>
              {search.trim()
                ? 'No entries match your search'
                : 'No entries yet'}
            </Text>
            <Text style={styles.emptySubtitle}>
              {search.trim()
                ? 'Try different keywords'
                : 'Start documenting your adventures!'}
            </Text>
          </View>
        }
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('JournalEditor')}
      >
        <Feather name="plus" size={28} color="#fff" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const createThemedStyles = colors =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      marginTop:20
    },
    loadingContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    loadingText: {
      color: colors.text,
      fontSize: 16,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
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
    logoutButton: {
      padding: 8,
    },
    searchContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      marginHorizontal: 20,
      marginVertical: 16,
      backgroundColor: colors.card,
      borderRadius: 12,
      paddingHorizontal: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    searchIcon: {
      marginRight: 12,
    },
    searchInput: {
      flex: 1,
      paddingVertical: 12,
      fontSize: 16,
      color: colors.text,
    },
    clearButton: {
      padding: 4,
    },
    listContent: {
      paddingHorizontal: 20,
      paddingBottom: 100,
    },
    card: {
      backgroundColor: colors.card,
      borderRadius: 16,
      marginBottom: 16,
      shadowColor: '#000',
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.1,
      shadowRadius: 3.84,
      elevation: 5,
    },
    cardContent: {
      flexDirection: 'row',
    },
    photoContainer: {
      position: 'relative',
    },
    cardImage: {
      width: 80,
      height: 80,
      borderTopLeftRadius: 16,
      borderBottomLeftRadius: 16,
    },
    photoCount: {
      position: 'absolute',
      top: 4,
      right: 4,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      borderRadius: 10,
      paddingHorizontal: 6,
      paddingVertical: 2,
    },
    photoCountText: {
      color: '#fff',
      fontSize: 10,
      fontWeight: '600',
    },
    cardDetails: {
      flex: 1,
      padding: 16,
    },
    cardTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: colors.text,
      marginBottom: 4,
    },
    cardDescription: {
      fontSize: 14,
      color: colors.textSecondary,
      lineHeight: 20,
      marginBottom: 8,
    },
    locationContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 8,
    },
    locationText: {
      fontSize: 12,
      color: colors.textSecondary,
      marginLeft: 4,
      flex: 1,
    },
    dateText: {
      fontSize: 12,
      color: colors.textSecondary,
      marginBottom: 8,
    },
    tagsContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
    },
    tag: {
      backgroundColor: colors.primary + '20', // 20% opacity
      borderRadius: 12,
      paddingHorizontal: 8,
      paddingVertical: 2,
      marginRight: 6,
      marginBottom: 4,
    },
    tagText: {
      fontSize: 12,
      color: colors.primary,
      fontWeight: '500',
    },
    moreTagsText: {
      fontSize: 11,
      color: colors.textSecondary,
      fontStyle: 'italic',
    },
    syncIndicator: {
      position: 'absolute',
      top: 12,
      right: 12,
      backgroundColor: colors.warning + '20',
      borderRadius: 12,
      padding: 4,
    },
    emptyContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingTop: 100,
    },
    emptyTitle: {
      fontSize: 20,
      fontWeight: '600',
      color: colors.text,
      marginTop: 16,
      marginBottom: 8,
    },
    emptySubtitle: {
      fontSize: 14,
      color: colors.textSecondary,
      textAlign: 'center',
      lineHeight: 20,
    },
    fab: {
      position: 'absolute',
      right: 20,
      bottom: 30,
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: '#000',
      shadowOffset: {
        width: 0,
        height: 4,
      },
      shadowOpacity: 0.3,
      shadowRadius: 4.65,
      elevation: 8,
    },
  });
