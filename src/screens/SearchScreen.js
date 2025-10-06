import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { JournalService } from '../services/journalService';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

export default function SearchScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const { user } = useAuth();
  const styles = createThemedStyles(colors);

  const [query, setQuery] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [availableTags, setAvailableTags] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    loadAvailableTags();
  }, []);

  const loadAvailableTags = async () => {
    try {
      if (!user?.id) {
        setAvailableTags([]);
        return;
      }
      const tags = await JournalService.getAllTags(user.id);
      setAvailableTags(tags);
    } catch (error) {
      console.error('Failed to load tags:', error);
    }
  };

  const performSearch = async () => {
    if (!query.trim() && selectedTags.length === 0) {
      setResults([]);
      return;
    }

    setLoading(true);
    try {
      if (!user?.id) {
        console.warn('No user ID available for search');
        setResults([]);
        return;
      }
      const searchResults = await JournalService.searchEntries(
        {
          query: query.trim(),
          tags: selectedTags,
          dateFrom: dateFrom || null,
          dateTo: dateTo || null,
        },
        user.id,
      );
      setResults(searchResults);
    } catch (error) {
      console.error('Search failed:', error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const toggleTag = tag => {
    setSelectedTags(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag],
    );
  };

  const clearFilters = () => {
    setQuery('');
    setSelectedTags([]);
    setDateFrom('');
    setDateTo('');
    setResults([]);
  };

  const formatDate = date => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const renderSearchResult = ({ item }) => (
    <TouchableOpacity
      style={styles.resultCard}
      onPress={() =>
        navigation.navigate('Journal', {
          screen: 'JournalEditor',
          params: { entry: item },
        })
      }
    >
      <Text style={styles.resultTitle}>{item.title || 'Untitled Entry'}</Text>
      <Text style={styles.resultDescription} numberOfLines={2}>
        {item.description || 'No description'}
      </Text>
      <Text style={styles.resultDate}>{formatDate(item.createdAt)}</Text>
      {item.tags.length > 0 && (
        <View style={styles.resultTags}>
          {item.tags.slice(0, 3).map((tag, index) => (
            <View key={index} style={styles.resultTag}>
              <Text style={styles.resultTagText}>{tag}</Text>
            </View>
          ))}
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Search</Text>
      </View>

      <ScrollView style={styles.content}>
        {/* Search Input */}
        <View style={styles.searchContainer}>
          <Icon
            name="search-outline"
            size={20}
            color={colors.textSecondary}
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search entries..."
            placeholderTextColor={colors.textSecondary}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={performSearch}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <TouchableOpacity
              onPress={() => setQuery('')}
              style={styles.clearButton}
            >
              <Icon name="close" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Advanced Filters Toggle */}
        <TouchableOpacity
          style={styles.filterToggle}
          onPress={() => setShowFilters(!showFilters)}
        >
          <Icon name="filter-outline" size={20} color={colors.primary} />
          <Text style={styles.filterToggleText}>Advanced Filters</Text>
          <Icon
            name={showFilters ? 'chevron-up' : 'chevron-down'}
            size={20}
            color={colors.primary}
          />
        </TouchableOpacity>

        {/* Advanced Filters */}
        {showFilters && (
          <View style={styles.filtersContainer}>
            {/* Tags Filter */}
            <View style={styles.filterSection}>
              <Text style={styles.filterLabel}>Filter by Tags:</Text>
              <View style={styles.tagsContainer}>
                {availableTags.map(tag => (
                  <TouchableOpacity
                    key={tag}
                    style={[
                      styles.tagChip,
                      selectedTags.includes(tag) && styles.tagChipSelected,
                    ]}
                    onPress={() => toggleTag(tag)}
                  >
                    <Text
                      style={[
                        styles.tagChipText,
                        selectedTags.includes(tag) &&
                          styles.tagChipTextSelected,
                      ]}
                    >
                      {tag}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Date Range Filter */}
            <View style={styles.filterSection}>
              <Text style={styles.filterLabel}>Date Range:</Text>
              <View style={styles.dateInputsContainer}>
                <TextInput
                  style={styles.dateInput}
                  placeholder="From (YYYY-MM-DD)"
                  placeholderTextColor={colors.textSecondary}
                  value={dateFrom}
                  onChangeText={setDateFrom}
                />
                <TextInput
                  style={styles.dateInput}
                  placeholder="To (YYYY-MM-DD)"
                  placeholderTextColor={colors.textSecondary}
                  value={dateTo}
                  onChangeText={setDateTo}
                />
              </View>
            </View>
          </View>
        )}

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity style={styles.searchButton} onPress={performSearch}>
            <Icon name="search" size={20} color="#fff" />
            <Text style={styles.searchButtonText}>Search</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.clearFiltersButton}
            onPress={clearFilters}
          >
            <Text style={styles.clearFiltersButtonText}>Clear All</Text>
          </TouchableOpacity>
        </View>

        {/* Loading */}
        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Searching...</Text>
          </View>
        )}

        {/* Results */}
        {!loading && results.length > 0 && (
          <View style={styles.resultsContainer}>
            <Text style={styles.resultsHeader}>
              Found {results.length}{' '}
              {results.length === 1 ? 'entry' : 'entries'}
            </Text>
            <FlatList
              data={results}
              keyExtractor={item => item._id}
              renderItem={renderSearchResult}
              scrollEnabled={false}
            />
          </View>
        )}

        {/* No Results */}
        {!loading &&
          results.length === 0 &&
          (query || selectedTags.length > 0) && (
            <View style={styles.noResultsContainer}>
              <Icon
                name="search-outline"
                size={64}
                color={colors.textSecondary}
              />
              <Text style={styles.noResultsText}>No entries found</Text>
              <Text style={styles.noResultsSubtext}>
                Try adjusting your search criteria
              </Text>
            </View>
          )}
      </ScrollView>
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
    content: {
      flex: 1,
      padding: 20,
    },
    searchContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.card,
      borderRadius: 12,
      paddingHorizontal: 16,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 20,
    },
    searchIcon: {
      marginRight: 12,
    },
    searchInput: {
      flex: 1,
      paddingVertical: 14,
      fontSize: 16,
      color: colors.text,
    },
    clearButton: {
      padding: 4,
    },
    filterToggle: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.primary + '20',
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderRadius: 12,
      marginBottom: 20,
    },
    filterToggleText: {
      flex: 1,
      fontSize: 16,
      fontWeight: '600',
      color: colors.primary,
      marginLeft: 8,
    },
    filtersContainer: {
      backgroundColor: colors.card,
      borderRadius: 12,
      padding: 16,
      marginBottom: 20,
      borderWidth: 1,
      borderColor: colors.border,
    },
    filterSection: {
      marginBottom: 16,
    },
    filterLabel: {
      fontSize: 16,
      fontWeight: '600',
      color: colors.text,
      marginBottom: 12,
    },
    tagsContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    tagChip: {
      backgroundColor: colors.background,
      borderRadius: 20,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderWidth: 1,
      borderColor: colors.border,
    },
    tagChipSelected: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    tagChipText: {
      fontSize: 14,
      color: colors.textSecondary,
      fontWeight: '500',
    },
    tagChipTextSelected: {
      color: '#fff',
    },
    dateInputsContainer: {
      flexDirection: 'row',
      gap: 12,
    },
    dateInput: {
      flex: 1,
      backgroundColor: colors.background,
      borderRadius: 8,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 14,
      color: colors.text,
      borderWidth: 1,
      borderColor: colors.border,
    },
    actionButtons: {
      flexDirection: 'row',
      gap: 12,
      marginBottom: 20,
    },
    searchButton: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primary,
      paddingVertical: 14,
      borderRadius: 12,
      gap: 8,
    },
    searchButtonText: {
      color: '#fff',
      fontSize: 16,
      fontWeight: '600',
    },
    clearFiltersButton: {
      paddingHorizontal: 20,
      paddingVertical: 14,
      borderRadius: 12,
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    clearFiltersButtonText: {
      color: colors.textSecondary,
      fontSize: 16,
      fontWeight: '600',
    },
    loadingContainer: {
      alignItems: 'center',
      paddingVertical: 40,
    },
    loadingText: {
      fontSize: 16,
      color: colors.textSecondary,
      marginTop: 12,
    },
    resultsContainer: {
      marginBottom: 20,
    },
    resultsHeader: {
      fontSize: 18,
      fontWeight: '600',
      color: colors.text,
      marginBottom: 16,
    },
    resultCard: {
      backgroundColor: colors.card,
      borderRadius: 12,
      padding: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: '#000',
      shadowOffset: {
        width: 0,
        height: 1,
      },
      shadowOpacity: 0.1,
      shadowRadius: 2,
      elevation: 2,
    },
    resultTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: colors.text,
      marginBottom: 4,
    },
    resultDescription: {
      fontSize: 14,
      color: colors.textSecondary,
      lineHeight: 20,
      marginBottom: 8,
    },
    resultDate: {
      fontSize: 12,
      color: colors.textSecondary,
      marginBottom: 8,
    },
    resultTags: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
    },
    resultTag: {
      backgroundColor: colors.primary + '20',
      borderRadius: 12,
      paddingHorizontal: 8,
      paddingVertical: 2,
    },
    resultTagText: {
      fontSize: 11,
      color: colors.primary,
      fontWeight: '500',
    },
    noResultsContainer: {
      alignItems: 'center',
      paddingVertical: 60,
    },
    noResultsText: {
      fontSize: 18,
      fontWeight: '600',
      color: colors.textSecondary,
      marginTop: 16,
      marginBottom: 8,
    },
    noResultsSubtext: {
      fontSize: 14,
      color: colors.textSecondary,
      textAlign: 'center',
    },
  });
