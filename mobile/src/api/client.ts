import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform, NativeModules } from 'react-native';

// Dynamically resolve backend URL:
// 1. In development, Metro bundler URL (NativeModules.SourceCode.scriptURL) contains the exact host IP (Wi-Fi or emulator).
// 2. In standalone APK build, default to the host machine's Wi-Fi LAN IP or fallback.
const FALLBACK_LAN_IP = '10.160.228.230';

const getBaseUrl = (): string => {
  try {
    const scriptURL = NativeModules.SourceCode?.scriptURL;
    if (scriptURL && typeof scriptURL === 'string' && scriptURL.startsWith('http')) {
      const host = scriptURL.split('://')[1]?.split(':')[0];
      if (host && host !== 'localhost' && host !== '127.0.0.1') {
        return `http://${host}:5000/api`;
      }
    }
  } catch {
    // ignore and use fallback
  }

  // Standalone APK or fallback
  return Platform.OS === 'android' ? `http://${FALLBACK_LAN_IP}:5000/api` : 'http://localhost:5000/api';
};

const DEFAULT_URL = getBaseUrl();

export const apiClient = axios.create({
  baseURL: DEFAULT_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

apiClient.interceptors.request.use(async (config) => {
  const customUrl = await AsyncStorage.getItem('custom_backend_url');
  if (customUrl) {
    config.baseURL = customUrl;
  }
  const token = await AsyncStorage.getItem('user_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default apiClient;
