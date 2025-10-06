import axios from 'axios';

const reverseGeoCodeService = {
  async fetchLocations(latitude, longitude) {
    try {
      console.log(`Fetching location for coordinates: ${latitude}, ${longitude}`);
      
      const apiUrl = `https://maps.googleapis.com/maps/api/geocode/json`;
      const { data } = await axios.get(apiUrl, {
        params: {
          latlng: `${latitude},${longitude}`,
          key: 'AIzaSyBucHHSLvAcbRq3CWGkRzzdYo7Da8hIzCQ',
        },
        timeout: 10000,
      });
      
      console.log('Google Maps geocoding response:', data);
      return data;
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      return null;
    }
  },
};

export default reverseGeoCodeService;