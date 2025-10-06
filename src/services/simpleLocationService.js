import { PermissionsAndroid, Platform } from 'react-native';
import Geolocation from 'react-native-geolocation-service';

class SimpleLocationService {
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
        return true;
      }

      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        {
          title: 'Location Permission',
          message: 'Travel Journal needs location access to capture your location for journal entries.',
          buttonPositive: 'OK',
          buttonNegative: 'Cancel',
        }
      );

      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch (error) {
      console.error('Permission error:', error);
      return false;
    }
  }

  static async getCurrentPosition() {
    const hasPermission = await this.requestLocationPermission();
    if (!hasPermission) {
      throw new Error('Location permission denied');
    }

    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        reject(new Error('Location request timeout'));
      }, 15000);

      Geolocation.getCurrentPosition(
        (position) => {
          clearTimeout(timeoutId);
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            timestamp: new Date(),
          });
        },
        (error) => {
          clearTimeout(timeoutId);
          let message = 'Location unavailable';
          if (error.code === 1) message = 'Location permission denied';
          else if (error.code === 2) message = 'Location position unavailable';
          else if (error.code === 3) message = 'Location timeout';
          
          reject(new Error(message));
        },
        {
          enableHighAccuracy: false, // Use less accurate but more reliable positioning
          timeout: 10000,
          maximumAge: 30000, // Accept cached position up to 30 seconds old
        }
      );
    });
  }
}

export default SimpleLocationService;