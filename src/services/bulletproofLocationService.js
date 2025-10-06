import { PermissionsAndroid, Platform } from 'react-native';
import Geolocation from 'react-native-geolocation-service';

class BulletproofLocationService {
  static async requestLocationPermission() {
    try {
      console.log('🔑 Requesting location permission...');
      
      if (Platform.OS !== 'android') {
        console.log('📱 iOS platform detected, requesting authorization...');
        const auth = await Geolocation.requestAuthorization('whenInUse');
        const granted = auth === 'granted' || auth === 'authorized';
        console.log('📱 iOS permission result:', auth, 'granted:', granted);
        return granted;
      }

      console.log('🤖 Android platform detected');
      
      // Check if permission is already granted
      const hasPermission = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
      );

      console.log('🔍 Current permission status:', hasPermission);
      if (hasPermission) {
        console.log('✅ Permission already granted');
        return true;
      }

      console.log('📝 Requesting permission from user...');
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        {
          title: 'Location Permission',
          message: 'This app needs access to location to add location information to your journal entries.',
          buttonPositive: 'Allow',
          buttonNegative: 'Deny',
          buttonNeutral: 'Ask Me Later',
        }
      );

      console.log('📝 Permission request result:', granted);
      const isGranted = granted === PermissionsAndroid.RESULTS.GRANTED;
      console.log('✅ Final permission status:', isGranted);
      
      return isGranted;
    } catch (error) {
      console.error('❌ Permission request failed:', error);
      return false;
    }
  }

  static async getCurrentPosition() {
    try {
      console.log('📍 Starting location request...');
      
      // Check permission first
      const hasPermission = await this.requestLocationPermission();
      console.log('🔐 Permission check result:', hasPermission);
      
      if (!hasPermission) {
        throw new Error('Location permission denied by user');
      }

      console.log('🛰️ Getting current position with react-native-geolocation-service...');
      
      return new Promise((resolve, reject) => {
        console.log('⏰ Setting up timeout and position request...');
        
        // Set up timeout
        const timeoutId = setTimeout(() => {
          console.log('⏰ Location request timed out after 15 seconds');
          reject(new Error('Location request timeout - please try again'));
        }, 15000);

        // Very conservative options to maximize success rate
        const options = {
          enableHighAccuracy: false,  // Use network location (faster, more reliable)
          timeout: 12000,            // 12 second timeout
          maximumAge: 300000,        // Accept 5-minute old location
          distanceFilter: 0,         // Accept any distance
          useSignificantChanges: false,
          showLocationDialog: true,   // Show location dialog if needed
          forceRequestLocation: true, // Force location request
        };

        console.log('⚙️ Using location options:', options);

        Geolocation.getCurrentPosition(
          (position) => {
            console.log('✅ Successfully got position!');
            console.log('📊 Position data:', {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracy: position.coords.accuracy,
              timestamp: position.timestamp
            });
            
            clearTimeout(timeoutId);
            resolve({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracy: position.coords.accuracy,
              timestamp: new Date(position.timestamp),
            });
          },
          (error) => {
            console.error('❌ Geolocation error occurred:');
            console.error('📋 Error code:', error.code);
            console.error('📋 Error message:', error.message);
            console.error('📋 Full error:', error);
            
            clearTimeout(timeoutId);
            
            let message = 'Unable to get your location';
            
            switch (error.code) {
              case 1:
                message = 'Location access denied. Please enable location permissions in Settings.';
                console.log('🚫 Permission denied error');
                break;
              case 2:
                message = 'Location not available. Please check that location services are enabled.';
                console.log('📍 Position unavailable error');
                break;
              case 3:
                message = 'Location request timed out. Please try again.';
                console.log('⏰ Timeout error');
                break;
              default:
                message = `Location error: ${error.message || 'Unknown error'}`;
                console.log('❓ Unknown error:', error.message);
                break;
            }
            
            reject(new Error(message));
          },
          options
        );
      });
    } catch (error) {
      console.error('❌ getCurrentPosition wrapper error:', error);
      throw error;
    }
  }

  static async testLocationServices() {
    try {
      console.log('🧪 Testing location services...');
      
      // Test if Geolocation module is available
      if (!Geolocation) {
        console.error('❌ react-native-geolocation-service not available');
        return false;
      }
      
      console.log('✅ react-native-geolocation-service module available');
      
      // Test permission
      const hasPermission = await this.requestLocationPermission();
      console.log('🔐 Permission test result:', hasPermission);
      
      return hasPermission;
    } catch (error) {
      console.error('❌ Location services test failed:', error);
      return false;
    }
  }
}

export default BulletproofLocationService;