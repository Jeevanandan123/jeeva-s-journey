import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  Alert,
  Image,
  ActivityIndicator,
  Dimensions,
  Platform,
  PermissionsAndroid,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import Feather from 'react-native-vector-icons/Feather';
import DateTimePicker from '@react-native-community/datetimepicker';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import { JournalService } from '../services/journalService';
import Geolocation from 'react-native-geolocation-service';
import reverseGeoCodeService from '../services/reverseGeoCodeService';
import { getImageTags } from '../services/tagging';
import { nanoid } from 'nanoid/non-secure';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

const { width } = Dimensions.get('window');
const PHOTO_SIZE = (width - 60) / 3;
const MAX_PHOTOS = 5;

export default function JournalEditorScreenNew() {
  const navigation = useNavigation();
  const route = useRoute();
  const existingEntry = route.params?.entry;
  const { colors } = useTheme();
  const { user } = useAuth();
  const styles = createThemedStyles(colors);
  const scrollRef = useRef(null);

  // Form state
  const [title, setTitle] = useState(existingEntry?.title || '');
  const [description, setDescription] = useState(
    existingEntry?.description || '',
  );
  const [photos, setPhotos] = useState(
    existingEntry?.photos ? [...existingEntry.photos] : [],
  );
  const [location, setLocation] = useState(existingEntry?.location || null);
  const [tags, setTags] = useState(
    existingEntry?.tags ? [...existingEntry.tags] : [],
  );
  const [dateTime, setDateTime] = useState(
    existingEntry?.dateTime ? new Date(existingEntry.dateTime) : new Date(),
  );

  // Loading states
  const [saving, setSaving] = useState(false);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [taggingPhotos, setTaggingPhotos] = useState(false);
  const [newTagInput, setNewTagInput] = useState('');

  // Date picker states
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  // Manual location input states
  const [showManualLocation, setShowManualLocation] = useState(false);
  const [manualLocationInput, setManualLocationInput] = useState('');

  const requestLocationPermission = async () => {
    console.log('🔑 Requesting location permission...');

    try {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Location Permission',
            message:
              'Travel Journal needs access to your location to automatically add location to your journal entries.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          },
        );

        console.log('🔑 Full permission result object:', granted);

        const permissionGranted =
          granted === PermissionsAndroid.RESULTS.GRANTED;
        const denied = granted === PermissionsAndroid.RESULTS.DENIED;
        const neverAskAgain =
          granted === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN;

        console.log(`✅ Granted: ${permissionGranted}`);
        console.log(`❌ Denied: ${denied}`);
        console.log(`🚫 Never Ask Again: ${neverAskAgain}`);

        return permissionGranted;
      }
    } catch (err) {
      console.error('❌ Location permission error:', err);
      return false;
    }
  };

  const getCurrentLocation = async () => {
    console.log('📍 Getting current location...');

    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        console.log('⏰ Location request timed out');
        reject(new Error('Location timeout'));
      }, 15000);

      Geolocation.getCurrentPosition(
        position => {
          console.log('✅ Location success:', position);
          clearTimeout(timeoutId);
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            timestamp: new Date(position.timestamp),
          });
        },
        error => {
          console.error('❌ Location error:', error);
          clearTimeout(timeoutId);

          let message = 'Unable to get location';
          if (error.code === 1) message = 'Location permission denied';
          else if (error.code === 2) message = 'Location not available';
          else if (error.code === 3) message = 'Location timeout';

          reject(new Error(message));
        },
        {
          enableHighAccuracy: true,
          timeout: 12000,
          maximumAge: 300000,
          distanceFilter: 10,
        },
      );
    });
  };

  const fetchCurrentLocation = async () => {
    console.log('🗺=== FETCH CURRENT LOCATION STARTED ===');
    setLoadingLocation(true);

    try {
      const hasPermission = await requestLocationPermission();

      if (!hasPermission) {
        throw new Error('Location permission denied');
      }

      const position = await getCurrentLocation();
      console.log('✅ Got coordinates:', position);

      let address = `${position.latitude.toFixed(
        4,
      )}, ${position.longitude.toFixed(4)}`;
      let city = '';
      let country = '';

      try {
        const geocodeData = await reverseGeoCodeService.fetchLocations(
          position.latitude,
          position.longitude,
        );

        if (geocodeData?.results?.[0]) {
          const result = geocodeData.results[0];
          address = result.formatted_address || address;

          const components = result.address_components || [];
          const cityComp = components.find(
            c =>
              c.types.includes('locality') ||
              c.types.includes('administrative_area_level_2'),
          );
          const countryComp = components.find(c => c.types.includes('country'));

          city = cityComp?.long_name || '';
          country = countryComp?.long_name || '';

          console.log('✅ Address found:', address);
        }
      } catch (geocodeError) {
        console.warn(
          '⚠️ Geocoding failed, using coordinates only:',
          geocodeError,
        );
      }

      const locationData = {
        latitude: position.latitude,
        longitude: position.longitude,
        address,
        city,
        country,
        timestamp: position.timestamp,
      };

      console.log('✅ Setting location:', locationData);
      setLocation(locationData);
    } catch (error) {
      console.error('❌ Location fetch failed:', error);

      let alertTitle = 'Location Error';
      let message =
        'Unable to get your location. You can continue without location or enter it manually.';

      const errorMsg = error?.message?.toLowerCase() || '';

      if (errorMsg.includes('denied')) {
        alertTitle = 'Permission Required';
        message =
          'Location permission is needed to automatically add location. You can use the Manual button instead.';
      } else if (errorMsg.includes('timeout')) {
        alertTitle = 'Location Timeout';
        message =
          'Location request took too long. Please try again or use Manual entry.';
      } else if (errorMsg.includes('not available')) {
        alertTitle = 'Location Not Available';
        message =
          'Location services are not available. You can enter location manually.';
      }

      Alert.alert(alertTitle, message, [{ text: 'OK' }]);
    } finally {
      console.log('🗺=== FETCH CURRENT LOCATION FINISHED ===');
      setLoadingLocation(false);
    }
  };

  const showImagePicker = () => {
    if (photos.length >= MAX_PHOTOS) {
      Alert.alert(
        'Limit Reached',
        `You can only add up to ${MAX_PHOTOS} photos per entry.`,
      );
      return;
    }

    Alert.alert('Add Photo', "Choose how you'd like to add a photo", [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Photo Library', onPress: () => openImageLibrary() },
    ]);
  };

  const openImageLibrary = () => {
    const options = {
      mediaType: 'photo',
      quality: 0.8,
      includeBase64: false,
      selectionLimit: MAX_PHOTOS - photos.length,
    };

    launchImageLibrary(options, handleImageResponse);
  };

  const handleImageResponse = async response => {
    if (response.didCancel || response.error) {
      return;
    }

    if (response.assets && response.assets.length > 0) {
      const newPhotos = response.assets.map((asset, index) => ({
        id: nanoid(),
        uri: asset.uri,
        fileName: asset.fileName || `photo_${Date.now()}_${index}.jpg`,
        fileSize: asset.fileSize,
        width: asset.width,
        height: asset.height,
        order: photos.length + index,
        tags: [],
        createdAt: new Date(),
      }));

      setPhotos(prev => [...prev, ...newPhotos]);
      generateTagsForPhotos(newPhotos);
    }
  };

  const generateTagsForPhotos = async newPhotos => {
    setTaggingPhotos(true);
    try {
      for (const photo of newPhotos) {
        const photoTags = await getImageTags(photo.uri);
        if (photoTags.length > 0) {
          setPhotos(prev =>
            prev.map(p => (p.id === photo.id ? { ...p, tags: photoTags } : p)),
          );

          setTags(prev => {
            const newTags = photoTags.filter(tag => !prev.includes(tag));
            return [...prev, ...newTags];
          });
        }
      }
    } catch (error) {
      console.error('Failed to generate tags:', error);
    } finally {
      setTaggingPhotos(false);
    }
  };

  const removePhoto = photoId => {
    Alert.alert('Remove Photo', 'Are you sure you want to remove this photo?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          setPhotos(prev =>
            prev.filter((photo, index) => {
              if (typeof photoId === 'string' && photo.id) {
                return photo.id !== photoId;
              } else {
                return index !== photoId;
              }
            }),
          );
        },
      },
    ]);
  };

  const addTag = () => {
    const tag = newTagInput.trim();
    if (tag && !tags.includes(tag)) {
      setTags([...tags, tag]);
      setNewTagInput('');
    }
  };

  const removeTag = tagToRemove => {
    setTags(prev => prev.filter(tag => tag !== tagToRemove));
  };

  const saveManualLocation = () => {
    const locationText = manualLocationInput.trim();
    if (locationText) {
      setLocation({
        latitude: 0,
        longitude: 0,
        address: locationText,
        city: '',
        country: '',
        isManual: true,
        timestamp: new Date(),
      });
      setManualLocationInput('');
      setShowManualLocation(false);
    }
  };

  const showManualLocationInput = () => {
    setShowManualLocation(true);
  };

  const showDatePickerModal = () => {
    setShowDatePicker(true);
  };

  const showTimePickerModal = () => {
    setShowTimePicker(true);
  };

  const onDateChange = (event, selectedDate) => {
    const currentDate = selectedDate || dateTime;
    setShowDatePicker(false);
    setDateTime(currentDate);
  };

  const onTimeChange = (event, selectedTime) => {
    const currentTime = selectedTime || dateTime;
    setShowTimePicker(false);
    setDateTime(currentTime);
  };

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert(
        'Missing Title',
        'Please enter a title for your journal entry.',
      );
      return;
    }

    if (!user?.id) {
      Alert.alert('Error', 'User not authenticated. Please sign in again.');
      return;
    }

    setSaving(true);
    try {
      console.log(
        'Saving journal entry...',
        existingEntry ? 'UPDATE' : 'CREATE',
        'for user:',
        user.id,
      );

      const entryData = {
        title: title.trim(),
        description: description.trim(),
        photos,
        location,
        tags,
        dateTime: dateTime, // Keep as Date object for Realm
      };

      console.log('Entry data:', {
        title: entryData.title,
        description: entryData.description,
        photosCount: entryData.photos.length,
        location: entryData.location ? 'Present' : 'None',
        tagsCount: entryData.tags.length,
        dateTime: entryData.dateTime.toString(),
      });

      if (existingEntry) {
        console.log('Updating existing entry:', existingEntry._id);
        await JournalService.updateEntry(existingEntry._id, entryData);
        console.log('Entry updated successfully');
      } else {
        console.log('Creating new entry...');
        const result = await JournalService.createEntry(entryData, user.id);
        console.log('Entry created successfully:', result);
      }

      navigation.goBack();
    } catch (error) {
      console.error('Failed to save entry:', error);
      console.error('Error details:', {
        name: error.name,
        message: error.message,
        stack: error.stack,
      });

      let errorMessage = 'Failed to save your journal entry. Please try again.';
      if (error.message.includes('network')) {
        errorMessage =
          'Network error. Please check your connection and try again.';
      } else if (error.message.includes('permission')) {
        errorMessage = 'Permission denied. Please try again.';
      } else if (error.message.includes('storage')) {
        errorMessage =
          'Storage error. Please check available space and try again.';
      }

      Alert.alert('Error', errorMessage);
    } finally {
      setSaving(false);
    }
  };

  const renderPhoto = (photo, index) => (
    <View key={photo.id || photo.uri || index} style={styles.photoContainer}>
      <Image
        source={{ uri: photo.uri }}
        style={styles.photo}
        resizeMode="cover"
      />
      <TouchableOpacity
        style={styles.removePhotoButton}
        onPress={() => removePhoto(photo.id || index)}
      >
        <Feather name="x" size={16} color="#fff" />
      </TouchableOpacity>
      {photo.tags && photo.tags.length > 0 && (
        <View style={styles.photoTagsIndicator}>
          <Feather name="tag" size={12} color="#fff" />
          <Text style={styles.photoTagsCount}>{photo.tags.length}</Text>
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerButton}
          onPress={() => navigation.goBack()}
        >
          <Feather name="x" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {existingEntry ? 'Edit Entry' : 'New Entry'}
        </Text>
        <TouchableOpacity
          style={[styles.headerButton, styles.saveButton]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.saveButtonText}>Save</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView ref={scrollRef} style={styles.scrollView}>
        {/* Title Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Title</Text>
          <TextInput
            style={styles.titleInput}
            placeholder="What's your adventure about?"
            placeholderTextColor={colors.textSecondary}
            value={title}
            onChangeText={setTitle}
            maxLength={100}
          />
        </View>

        {/* Description Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Description</Text>
          <TextInput
            style={styles.descriptionInput}
            placeholder="Tell your story..."
            placeholderTextColor={colors.textSecondary}
            value={description}
            onChangeText={setDescription}
            multiline
            textAlignVertical="top"
          />
        </View>

        {/* Photos Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Photos</Text>
            {taggingPhotos && (
              <View style={styles.taggingIndicator}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={styles.taggingText}>Generating tags...</Text>
              </View>
            )}
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.photosContainer}>
              {photos.map(renderPhoto)}

              {photos.length < MAX_PHOTOS && (
                <TouchableOpacity
                  style={styles.addPhotoButton}
                  onPress={showImagePicker}
                >
                  <Feather
                    name="camera"
                    size={32}
                    color={colors.textSecondary}
                  />
                  <Text style={styles.addPhotoText}>Add Photo</Text>
                </TouchableOpacity>
              )}
            </View>
          </ScrollView>
        </View>

        {/* Location Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Location</Text>
          <View style={styles.locationButtonsContainer}>
            <TouchableOpacity
              style={[styles.locationButton, styles.autoLocationButton]}
              onPress={() => {
                try {
                  fetchCurrentLocation();
                } catch (buttonError) {
                  console.error('Button press error:', buttonError);
                  Alert.alert(
                    'Error',
                    'Unable to start location request. Please try again.',
                  );
                }
              }}
              disabled={loadingLocation}
            >
              {loadingLocation ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Feather name="map-pin" size={16} color="#fff" />
              )}
              <Text style={styles.locationButtonText}>
                {loadingLocation ? 'Getting...' : 'Auto'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.locationButton, styles.manualLocationButton]}
              onPress={showManualLocationInput}
            >
              <Feather name="edit-3" size={16} color={colors.primary} />
              <Text style={styles.manualLocationButtonText}>Manual</Text>
            </TouchableOpacity>
          </View>

          {location && (
            <View style={styles.locationCard}>
              <Feather
                name={location.isManual ? 'edit-3' : 'map-pin'}
                size={16}
                color={colors.textSecondary}
              />
              <View style={styles.locationDetails}>
                <Text style={styles.locationAddress} numberOfLines={2}>
                  {location.address ||
                    `${location.latitude.toFixed(
                      4,
                    )}, ${location.longitude.toFixed(4)}`}
                </Text>
                {location.city && (
                  <Text style={styles.locationCity}>{location.city}</Text>
                )}
                {location.isManual && (
                  <Text style={styles.manualLocationIndicator}>
                    Manually entered
                  </Text>
                )}
              </View>
              <TouchableOpacity
                onPress={() => setLocation(null)}
                style={styles.removeLocationButton}
              >
                <Feather name="x" size={16} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
          )}

          {/* Manual Location Input Modal */}
          {showManualLocation && (
            <View style={styles.manualLocationModal}>
              <Text style={styles.manualLocationTitle}>
                Enter Location Manually
              </Text>
              <TextInput
                style={styles.manualLocationInput}
                placeholder="e.g., Paris, France or 123 Main St, City"
                placeholderTextColor={colors.textSecondary}
                value={manualLocationInput}
                onChangeText={setManualLocationInput}
              />
              <View style={styles.manualLocationButtons}>
                <TouchableOpacity
                  style={[styles.button, styles.cancelButton]}
                  onPress={() => {
                    setShowManualLocation(false);
                    setManualLocationInput('');
                  }}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.button, styles.saveButton]}
                  onPress={saveManualLocation}
                  disabled={!manualLocationInput.trim()}
                >
                  <Text style={styles.saveButtonText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        {/* Tags Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tags</Text>

          <View style={styles.addTagContainer}>
            <TextInput
              style={styles.tagInput}
              placeholder="Add a tag..."
              placeholderTextColor={colors.textSecondary}
              value={newTagInput}
              onChangeText={setNewTagInput}
              onSubmitEditing={addTag}
            />
            <TouchableOpacity style={styles.addTagButton} onPress={addTag}>
              <Feather name="plus" size={20} color={colors.primary} />
            </TouchableOpacity>
          </View>

          <View style={styles.tagsContainer}>
            {tags.map((tag, index) => (
              <TouchableOpacity
                key={index}
                style={styles.tag}
                onPress={() => removeTag(tag)}
              >
                <Text style={styles.tagText}>{tag}</Text>
                <Feather name="x" size={14} color={colors.primary} />
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Date & Time Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Date & Time</Text>

          <View style={styles.dateTimeContainer}>
            <TouchableOpacity
              style={styles.dateTimeButton}
              onPress={showDatePickerModal}
            >
              <Feather name="calendar" size={16} color={colors.primary} />
              <Text style={styles.dateTimeButtonText}>
                {dateTime.toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.dateTimeButton}
              onPress={showTimePickerModal}
            >
              <Feather name="clock" size={16} color={colors.primary} />
              <Text style={styles.dateTimeButtonText}>
                {dateTime.toLocaleTimeString('en-US', {
                  hour: 'numeric',
                  minute: '2-digit',
                })}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Date Picker Modals */}
        {showDatePicker && (
          <DateTimePicker
            value={dateTime}
            mode="date"
            display="default"
            onChange={onDateChange}
          />
        )}

        {showTimePicker && (
          <DateTimePicker
            value={dateTime}
            mode="time"
            display="default"
            onChange={onTimeChange}
          />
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
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 12,
      backgroundColor: colors.card,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    headerButton: {
      padding: 8,
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: colors.text,
    },
    saveButton: {
      backgroundColor: colors.primary,
      borderRadius: 8,
      paddingHorizontal: 16,
      paddingVertical: 8,
    },
    saveButtonText: {
      color: '#fff',
      fontSize: 16,
      fontWeight: '600',
    },
    scrollView: {
      flex: 1,
    },
    section: {
      backgroundColor: colors.card,
      marginBottom: 8,
      paddingHorizontal: 16,
      paddingVertical: 16,
    },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 16,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: colors.text,
      marginBottom: 16,
    },
    titleInput: {
      fontSize: 20,
      fontWeight: '600',
      color: colors.text,
      backgroundColor: colors.background,
      borderRadius: 8,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    descriptionInput: {
      fontSize: 16,
      color: colors.text,
      backgroundColor: colors.background,
      borderRadius: 8,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
      minHeight: 120,
    },
    taggingIndicator: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    taggingText: {
      fontSize: 12,
      color: colors.primary,
      marginLeft: 8,
    },
    photosContainer: {
      flexDirection: 'row',
      paddingHorizontal: 16,
    },
    photoContainer: {
      position: 'relative',
      marginRight: 12,
    },
    photo: {
      width: PHOTO_SIZE,
      height: PHOTO_SIZE,
      borderRadius: 8,
    },
    removePhotoButton: {
      position: 'absolute',
      top: 4,
      right: 4,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      borderRadius: 12,
      width: 24,
      height: 24,
      alignItems: 'center',
      justifyContent: 'center',
    },
    photoTagsIndicator: {
      position: 'absolute',
      bottom: 4,
      left: 4,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      borderRadius: 10,
      paddingHorizontal: 6,
      paddingVertical: 2,
      flexDirection: 'row',
      alignItems: 'center',
    },
    photoTagsCount: {
      color: '#fff',
      fontSize: 10,
      marginLeft: 2,
    },
    addPhotoButton: {
      width: PHOTO_SIZE,
      height: PHOTO_SIZE,
      borderRadius: 8,
      backgroundColor: colors.background,
      borderWidth: 2,
      borderColor: colors.border,
      borderStyle: 'dashed',
      alignItems: 'center',
      justifyContent: 'center',
    },
    addPhotoText: {
      fontSize: 12,
      color: colors.textSecondary,
      marginTop: 4,
    },
    locationButtonsContainer: {
      flexDirection: 'row',
      gap: 12,
    },
    locationButton: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: 8,
      gap: 8,
    },
    autoLocationButton: {
      backgroundColor: colors.primary,
    },
    locationButtonText: {
      color: '#fff',
      fontWeight: '600',
    },
    manualLocationButton: {
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.primary,
    },
    manualLocationButtonText: {
      color: colors.primary,
      fontWeight: '600',
    },
    locationCard: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      backgroundColor: colors.background,
      borderRadius: 8,
      padding: 12,
      marginTop: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    locationDetails: {
      flex: 1,
      marginLeft: 12,
    },
    locationAddress: {
      fontSize: 14,
      fontWeight: '500',
      color: colors.text,
      marginBottom: 2,
    },
    locationCity: {
      fontSize: 12,
      color: colors.textSecondary,
    },
    manualLocationIndicator: {
      fontSize: 11,
      color: colors.primary,
      fontStyle: 'italic',
      marginTop: 2,
    },
    removeLocationButton: {
      padding: 4,
    },
    manualLocationModal: {
      backgroundColor: colors.background,
      borderRadius: 12,
      padding: 20,
      marginTop: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    manualLocationTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: colors.text,
      marginBottom: 12,
    },
    manualLocationInput: {
      backgroundColor: colors.card,
      borderRadius: 8,
      padding: 12,
      fontSize: 16,
      color: colors.text,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 16,
    },
    manualLocationButtons: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: 12,
    },
    button: {
      paddingVertical: 8,
      paddingHorizontal: 16,
      borderRadius: 8,
      alignItems: 'center',
    },
    cancelButton: {
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
    },
    cancelButtonText: {
      color: colors.text,
      fontWeight: '600',
    },
    addTagContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.background,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 16,
    },
    tagInput: {
      flex: 1,
      padding: 12,
      fontSize: 16,
      color: colors.text,
    },
    addTagButton: {
      padding: 12,
    },
    tagsContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    tag: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.primary + '20',
      borderRadius: 16,
      paddingHorizontal: 12,
      paddingVertical: 6,
    },
    tagText: {
      fontSize: 14,
      color: colors.primary,
      fontWeight: '500',
      marginRight: 4,
    },
    dateTimeContainer: {
      flexDirection: 'row',
      gap: 12,
    },
    dateTimeButton: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      padding: 12,
      backgroundColor: colors.background,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.border,
    },
    dateTimeButtonText: {
      fontSize: 16,
      color: colors.text,
      marginLeft: 8,
      fontWeight: '500',
    },
    taggingText: {
      fontSize: 12,
      color: colors.primary,
      marginLeft: 8,
    },
    photosContainer: {
      flexDirection: 'row',
      paddingHorizontal: 16,
    },
    photoContainer: {
      position: 'relative',
      marginRight: 12,
    },
    photo: {
      width: PHOTO_SIZE,
      height: PHOTO_SIZE,
      borderRadius: 8,
    },
    removePhotoButton: {
      position: 'absolute',
      top: 4,
      right: 4,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      borderRadius: 12,
      width: 24,
      height: 24,
      alignItems: 'center',
      justifyContent: 'center',
    },
    photoTagsIndicator: {
      position: 'absolute',
      bottom: 4,
      left: 4,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      borderRadius: 10,
      paddingHorizontal: 6,
      paddingVertical: 2,
      flexDirection: 'row',
      alignItems: 'center',
    },
    photoTagsCount: {
      color: '#fff',
      fontSize: 10,
      marginLeft: 2,
    },
    addPhotoButton: {
      width: PHOTO_SIZE,
      height: PHOTO_SIZE,
      borderRadius: 8,
      backgroundColor: colors.background,
      borderWidth: 2,
      borderColor: colors.border,
      borderStyle: 'dashed',
      alignItems: 'center',
      justifyContent: 'center',
    },
    addPhotoText: {
      fontSize: 12,
      color: colors.textSecondary,
      marginTop: 4,
    },
    locationButtonsContainer: {
      flexDirection: 'row',
      gap: 12,
    },
    locationButton: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: 8,
      gap: 8,
    },
    autoLocationButton: {
      backgroundColor: colors.primary,
    },
    locationButtonText: {
      color: '#fff',
      fontWeight: '600',
    },
    manualLocationButton: {
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.primary,
    },
    manualLocationButtonText: {
      color: colors.primary,
      fontWeight: '600',
    },
    locationCard: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      backgroundColor: colors.background,
      borderRadius: 8,
      padding: 12,
      marginTop: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    locationDetails: {
      flex: 1,
      marginLeft: 12,
    },
    locationAddress: {
      fontSize: 14,
      fontWeight: '500',
      color: colors.text,
      marginBottom: 2,
    },
    locationCity: {
      fontSize: 12,
      color: colors.textSecondary,
    },
    manualLocationIndicator: {
      fontSize: 11,
      color: colors.primary,
      fontStyle: 'italic',
      marginTop: 2,
    },
    removeLocationButton: {
      padding: 4,
    },
    manualLocationModal: {
      backgroundColor: colors.background,
      borderRadius: 12,
      padding: 20,
      marginTop: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    manualLocationTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: colors.text,
      marginBottom: 12,
    },
    manualLocationInput: {
      backgroundColor: colors.card,
      borderRadius: 8,
      padding: 12,
      fontSize: 16,
      color: colors.text,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 16,
    },
    manualLocationButtons: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: 12,
    },
    button: {
      paddingVertical: 8,
      paddingHorizontal: 16,
      borderRadius: 8,
      alignItems: 'center',
    },
    cancelButton: {
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
    },
    cancelButtonText: {
      color: colors.text,
      fontWeight: '600',
    },
    addTagContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.background,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 16,
    },
    tagInput: {
      flex: 1,
      padding: 12,
      fontSize: 16,
      color: colors.text,
    },
    addTagButton: {
      padding: 12,
    },
    tagsContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
  });
