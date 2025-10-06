import { PermissionsAndroid, Platform, Alert } from 'react-native';
import Geolocation from 'react-native-geolocation-service';

class LocationService {
  static async requestLocationPermission() {
    try {
      if (Platform.OS !== 'android') {
        const auth = await Geolocation.requestAuthorization('whenInUse');
        return auth === 'granted' || auth === 'authorized';
      }
      
      // Check if permission is already granted
      const hasPermission = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
      );
      
      if (hasPermission) {
        console.log('Location permission already granted');
        return true;
      }
      
      console.log('Requesting location permission...');
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        {
          title: 'Location Permission',
          message: 'Travel Journal needs location access to automatically capture your location for journal entries.',
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'OK',
        }
      );
      
      console.log('Permission result:', granted);
      
      const isGranted = granted === PermissionsAndroid.RESULTS.GRANTED;
      if (isGranted) {
        console.log('Location permission granted');
      } else {
        console.log('Location permission denied');
      }
      
      return isGranted;
    } catch (error) {
      console.error('Error requesting location permission:', error);
      return false;
    }
  }

  static async getCurrentPosition(options = {}) {
    try {
      const hasPerm = await this.requestLocationPermission();
      if (!hasPerm) {
        throw new Error('Location permission denied');
      }
      
      return new Promise((resolve, reject) => {
        const timeoutId = setTimeout(() => {
          reject(new Error('Location request timed out'));
        }, 20000); // 20 second timeout
        
        Geolocation.getCurrentPosition(
          (position) => {
            clearTimeout(timeoutId);
            resolve({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracy: position.coords.accuracy,
              timestamp: new Date(position.timestamp),
            });
          },
          (error) => {
            clearTimeout(timeoutId);
            console.error('Geolocation error:', error);
            let errorMessage = 'Location error: Unknown error';
            
            switch (error.code) {
              case 1:
                errorMessage = 'Location permission denied';
                break;
              case 2:
                errorMessage = 'Location position unavailable';
                break;
              case 3:
                errorMessage = 'Location request timed out';
                break;
              default:
                errorMessage = `Location error: ${error.message || 'Unknown error'}`;
                break;
            }
            
            reject(new Error(errorMessage));
          },
          { 
            enableHighAccuracy: true, 
            timeout: 15000, 
            maximumAge: 10000, 
            forceRequestLocation: true,
            showLocationDialog: true,
            ...options 
          }
        );
      });
    } catch (error) {
      console.error('Error in getCurrentPosition:', error);
      throw error;
    }
  }

  // Reverse geocoding - convert coordinates to address
  static async reverseGeocode(latitude, longitude) {
    try {
      console.log(`Reverse geocoding for coordinates: ${latitude}, ${longitude}`);
      
      // Using a free reverse geocoding service
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
      
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`,
        {
          headers: {
            'User-Agent': 'TravelJournalApp/1.0'
          },
          signal: controller.signal
        }
      );
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        throw new Error(`Reverse geocoding failed with status: ${response.status}`);
      }
      
      const data = await response.json();
      console.log('Geocoding response:', data);
      
      if (data && data.display_name) {
        const address = data.address || {};
        const result = {
          address: data.display_name,
          city: address.city || address.town || address.village || address.suburb || '',
          country: address.country || '',
          state: address.state || address.province || '',
          postcode: address.postcode || '',
        };
        console.log('Parsed address result:', result);
        return result;
      }
      
      console.log('No valid address found in response');
      return null;
    } catch (error) {
      if (error.name === 'AbortError') {
        console.warn('Reverse geocoding timed out');
      } else {
        console.warn('Reverse geocoding failed:', error);
      }
      return null;
    }
  }

  // Get location with address
  static async getCurrentLocationWithAddress() {
    try {
      console.log('Getting current location with address...');
      const position = await this.getCurrentPosition();
      console.log('Got position:', position);
      
      let addressInfo = null;
      try {
        console.log('Getting address for coordinates...');
        addressInfo = await this.reverseGeocode(position.latitude, position.longitude);
        console.log('Got address info:', addressInfo);
      } catch (geocodeError) {
        console.warn('Reverse geocoding failed, continuing with coordinates only:', geocodeError);
      }
      
      const result = {
        latitude: position.latitude,
        longitude: position.longitude,
        accuracy: position.accuracy,
        timestamp: position.timestamp,
        address: addressInfo?.address || '',
        city: addressInfo?.city || '',
        country: addressInfo?.country || '',
        state: addressInfo?.state || '',
        postcode: addressInfo?.postcode || '',
      };
      
      console.log('Final location result:', result);
      return result;
    } catch (error) {
      console.error('Failed to get location with address:', error);
      throw error;
    }
  }

  // Calculate distance between two points (Haversine formula)
  static calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }
}

export default LocationService;

// Legacy exports for backward compatibility
export const requestLocationPermission = LocationService.requestLocationPermission;
export const getCurrentPosition = LocationService.getCurrentPosition;
