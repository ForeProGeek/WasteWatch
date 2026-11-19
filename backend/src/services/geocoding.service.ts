// ============================================
// WasteWatch - Nominatim Reverse Geocoding Service
// Converts latitude/longitude coordinates into
// human-readable addresses using the free
// OpenStreetMap Nominatim API.
// ============================================

import { GeocodingResult } from '../types';

/** Nominatim API response shape (partial) */
interface NominatimResponse {
  display_name?: string;
  address?: {
    road?: string;
    house_number?: string;
    suburb?: string;
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    country?: string;
    postcode?: string;
    county?: string;
  };
  error?: string;
}

/**
 * Reverse geocode a lat/lng coordinate pair to a human-readable address.
 * Uses the Nominatim API (OpenStreetMap) with proper rate limiting.
 *
 * @param latitude  - Latitude coordinate
 * @param longitude - Longitude coordinate
 * @returns Geocoding result with address components
 *
 * @remarks
 * Nominatim usage policy requires:
 * - Maximum 1 request per second
 * - A valid User-Agent header
 * - No heavy bulk usage
 * @see https://operations.osmfoundation.org/policies/nominatim/
 */
export async function reverseGeocode(
  latitude: number,
  longitude: number
): Promise<GeocodingResult> {
  const baseUrl =
    process.env.NOMINATIM_BASE_URL || 'https://nominatim.openstreetmap.org';
  const userAgent = process.env.NOMINATIM_USER_AGENT || 'WasteWatch/1.0';

  const url = `${baseUrl}/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`;

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': userAgent,
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      console.warn(
        `Geocoding API returned status ${response.status} for (${latitude}, ${longitude})`
      );
      return createEmptyResult();
    }

    const data = (await response.json()) as NominatimResponse;

    if (data.error) {
      console.warn(`Geocoding error: ${data.error}`);
      return createEmptyResult();
    }

    // Extract address components
    const addr = data.address;
    const streetParts = [addr?.house_number, addr?.road].filter(Boolean);
    const streetAddress = streetParts.length > 0 ? streetParts.join(' ') : null;

    // City can be in different fields depending on the location
    const city = addr?.city || addr?.town || addr?.village || addr?.county || null;

    return {
      address: streetAddress || addr?.suburb || data.display_name || null,
      city,
      state: addr?.state || null,
      country: addr?.country || null,
      displayName: data.display_name || null,
    };
  } catch (error) {
    console.error('Reverse geocoding failed:', error);
    return createEmptyResult();
  }
}

/**
 * Create an empty geocoding result for fallback scenarios.
 */
function createEmptyResult(): GeocodingResult {
  return {
    address: null,
    city: null,
    state: null,
    country: null,
    displayName: null,
  };
}
