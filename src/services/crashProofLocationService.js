import { PermissionsAndroid, Platform, Alert } from 'react-native';

class CrashProofLocationService {
  static async requestLocationPermission() {
    try {
      console.log('Requesting location permission...');
      
      if (Platform.OS !== 'android') {
        console.log('iOS platform detected');
        return true; // For now, assume iOS permissions are handled
      }

      // Check if permission is already granted
      console.log('Checking if permission is already granted...');
      const hasPermission = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
      );

      console.log('Has permission:', hasPermission);
      if (hasPermission) {
        return true;
      }

      console.log('Requesting permission...');
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        {
          title: 'Location Permission',
          message: 'Travel Journal needs location access to capture your location for journal entries.',
          buttonPositive: 'OK',
          buttonNegative: 'Cancel',
        }
      );

      console.log('Permission result:', granted);
      const isGranted = granted === PermissionsAndroid.RESULTS.GRANTED;
      console.log('Is granted:', isGranted);
      
      return isGranted;
    } catch (error) {
      console.error('Permission request error:', error);
      return false;
    }
  }

  static async getCurrentPosition() {
    try {
      console.log('Starting getCurrentPosition...');
      
      const hasPermission = await this.requestLocationPermission();
      console.log('Permission check result:', hasPermission);
      
      if (!hasPermission) {
        throw new Error('Location permission denied');
      }

      console.log('Getting current position with navigator.geolocation...');
      
      return new Promise((resolve, reject) => {
        // Set up timeout
        const timeoutId = setTimeout(() => {
          console.log('Location request timed out');
          reject(new Error('Location request timeout'));
        }, 15000);

        // Check if geolocation is available
        if (!navigator.geolocation) {
          clearTimeout(timeoutId);
          console.error('Geolocation not supported');
          reject(new Error('Geolocation not supported'));
          return;
        }

        console.log('Calling navigator.geolocation.getCurrentPosition...');
        
        navigator.geolocation.getCurrentPosition(
          (position) => {
            console.log('Successfully got position:', position);
            clearTimeout(timeoutId);
            resolve({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracy: position.coords.accuracy,
              timestamp: new Date(),
            });
          },
          (error) => {
            console.error('Geolocation error:', error);
            clearTimeout(timeoutId);
            
            let message = 'Location unavailable';
            if (error.code === 1) {
              message = 'Location permission denied';
            } else if (error.code === 2) {
              message = 'Location position unavailable';
            } else if (error.code === 3) {
              message = 'Location timeout';
            }
            
            console.log('Rejecting with message:', message);
            reject(new Error(message));
          },
          {
            enableHighAccuracy: false,
            timeout: 10000,
            maximumAge: 60000, // Accept 1-minute old position
          }
        );
      });
    } catch (error) {
      console.error('getCurrentPosition error:', error);
      throw error;
    }
  }
}

export default CrashProofLocationService;