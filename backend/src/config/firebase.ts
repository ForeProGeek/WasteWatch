// ============================================
// WasteWatch - Firebase Admin SDK Initialization
// Configures Firebase Admin for Cloud Storage
// image uploads (report photos, proof images).
// ============================================

import * as admin from 'firebase-admin';
import path from 'path';
import fs from 'fs';

let firebaseConfigured = false;

/**
 * Initialize Firebase Admin SDK.
 * Reads the service account key from the path specified
 * in FIREBASE_SERVICE_ACCOUNT_PATH env variable.
 */
function initializeFirebase(): admin.app.App {
  // Prevent re-initialization if already initialized
  if (admin.apps.length > 0) {
    return admin.app();
  }

  const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  const storageBucket = process.env.FIREBASE_STORAGE_BUCKET;

  if (!serviceAccountPath) {
    console.log(
      '[INFO] FIREBASE_SERVICE_ACCOUNT_PATH not set. Local file storage will be used for uploads.'
    );
    return admin.initializeApp({
      storageBucket: storageBucket || undefined,
    });
  }

  // Resolve the service account path relative to project root
  const resolvedPath = path.resolve(serviceAccountPath);

  if (!fs.existsSync(resolvedPath)) {
    console.log(
      `[INFO] Firebase service account not found (${path.basename(resolvedPath)}). Local file storage will be used for uploads.`
    );
    return admin.initializeApp({
      storageBucket: storageBucket || undefined,
    });
  }

  // Load and parse the service account key
  try {
    const serviceAccount = JSON.parse(
      fs.readFileSync(resolvedPath, 'utf-8')
    );

    firebaseConfigured = true;
    return admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      storageBucket: storageBucket || undefined,
    });
  } catch (err: any) {
    console.warn(`[WARN] Failed to parse Firebase service account: ${err.message}. Using local storage fallback.`);
    return admin.initializeApp({
      storageBucket: storageBucket || undefined,
    });
  }
}

// Initialize on import
const firebaseApp = initializeFirebase();

/**
 * Check if Firebase credentials are fully configured.
 */
export const isFirebaseConfigured = (): boolean => firebaseConfigured;

/**
 * Get the Firebase Storage bucket instance.
 * Used by the firebase.service.ts upload helper.
 */
export const getStorageBucket = () => {
  return admin.storage().bucket();
};

export default firebaseApp;
