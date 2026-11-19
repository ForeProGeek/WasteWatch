import * as Location from 'expo-location';

export interface LocationCoordinates {
  latitude: number;
  longitude: number;
  address?: string;
  city?: string;
}

export const locationService = {
  requestPermissions: async (): Promise<boolean> => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    return status === 'granted';
  },

  getCurrentLocation: async (): Promise<LocationCoordinates> => {
    const hasPermission = await locationService.requestPermissions();
    if (!hasPermission) {
      throw new Error('Permission to access location was denied');
    }

    const loc = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });

    const { latitude, longitude } = loc.coords;

    // Reverse geocode to get street address
    let address = 'Lat: ' + latitude.toFixed(4) + ', Lng: ' + longitude.toFixed(4);
    let city = '';

    try {
      const reverse = await Location.reverseGeocodeAsync({ latitude, longitude });
      if (reverse.length > 0) {
        const item = reverse[0];
        const street = [item.name, item.street].filter(Boolean).join(' ');
        city = item.city || item.subregion || '';
        address = [street, city, item.region].filter(Boolean).join(', ') || address;
      }
    } catch (e) {
      console.warn('Reverse geocoding error:', e);
    }

    return {
      latitude,
      longitude,
      address,
      city,
    };
  },
};
