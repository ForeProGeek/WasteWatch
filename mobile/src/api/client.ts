import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform, NativeModules } from 'react-native';

const FALLBACK_LAN_IP = '10.160.228.230';

const getBaseUrl = (): string => {
  // 1. Public/production API URL injected at build time via EXPO_PUBLIC_API_URL
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (envUrl && /^https?:\/\/.+/.test(envUrl)) {
    return envUrl.replace(/\/$/, '');
  }

  // 2. Local development: derive host IP from Metro bundler URL
  if (__DEV__) {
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
  }

  // 3. Fallback for local preview builds without a deployed backend
  return Platform.OS === 'android'
    ? `http://${FALLBACK_LAN_IP}:5000/api`
    : 'http://localhost:5000/api';
};

const DEFAULT_URL = getBaseUrl();

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export const apiClient = axios.create({
  baseURL: DEFAULT_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

apiClient.interceptors.request.use(async (config) => {
  // Only allow local override during development so production builds stay pinned to HTTPS
  if (__DEV__) {
    const customUrl = await AsyncStorage.getItem('custom_backend_url');
    if (customUrl && /^https?:\/\/.+/.test(customUrl)) {
      config.baseURL = customUrl;
    }
  }
  const token = await AsyncStorage.getItem('user_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const reqUrl: string = error?.config?.url || '';
    const isAuthEndpoint = reqUrl.includes('/auth/login') || reqUrl.includes('/auth/register');

    if ((status === 401 || status === 403) && !isAuthEndpoint && unauthorizedHandler) {
      unauthorizedHandler();
    }
    return Promise.reject(error);
  }
);

export default apiClient;
