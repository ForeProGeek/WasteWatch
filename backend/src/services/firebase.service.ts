// ============================================
// WasteWatch - Firebase Storage Upload Service
// Handles uploading files (images) to Firebase
// Cloud Storage with local disk fallback.
// ============================================

import { getStorageBucket, isFirebaseConfigured } from '../config/firebase';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs';
import { UploadResult } from '../types';

const SAFE_FOLDERS = new Set(['reports', 'proofs', 'avatars']);

export async function uploadToFirebase(
  fileBuffer: Buffer,
  originalName: string,
  contentType: string,
  folder: string = 'reports',
  publicBaseUrl?: string
): Promise<UploadResult> {
  const safeFolder = SAFE_FOLDERS.has(folder) ? folder : 'reports';
  const extension = path.extname(originalName).toLowerCase().replace(/[^a-z0-9.]/g, '') || '.jpg';
  const uniqueFilename = `${uuidv4()}${extension}`;

  if (!isFirebaseConfigured()) {
    const uploadDir = path.join(process.cwd(), 'uploads', safeFolder);
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    const localFilePath = path.join(uploadDir, uniqueFilename);
    fs.writeFileSync(localFilePath, fileBuffer);

    const port = process.env.PORT || '5000';
    const base = (process.env.PUBLIC_API_URL || publicBaseUrl || `http://localhost:${port}`).replace(/\/$/, '');
    const publicUrl = `${base}/uploads/${safeFolder}/${uniqueFilename}`;

    return {
      url: publicUrl,
      path: `uploads/${safeFolder}/${uniqueFilename}`,
      filename: uniqueFilename,
      contentType,
      size: fileBuffer.length,
    };
  }

  const bucket = getStorageBucket();
  const storagePath = `wastewatch/${safeFolder}/${uniqueFilename}`;
  const file = bucket.file(storagePath);

  await file.save(fileBuffer, {
    metadata: {
      contentType,
      metadata: {
        firebaseStorageDownloadTokens: uuidv4(),
      },
    },
    resumable: false,
  });

  await file.makePublic();

  const publicUrl = `https://storage.googleapis.com/${bucket.name}/${storagePath}`;

  return {
    url: publicUrl,
    path: storagePath,
    filename: uniqueFilename,
    contentType,
    size: fileBuffer.length,
  };
}

export async function uploadMultipleToFirebase(
  files: Express.Multer.File[],
  folder: string = 'reports',
  publicBaseUrl?: string
): Promise<UploadResult[]> {
  const uploadPromises = files.map((file) =>
    uploadToFirebase(file.buffer, file.originalname, file.mimetype, folder, publicBaseUrl)
  );

  return Promise.all(uploadPromises);
}

export async function deleteFromFirebase(storagePath: string): Promise<void> {
  if (!isFirebaseConfigured()) {
    return;
  }

  const bucket = getStorageBucket();
  const file = bucket.file(storagePath);

  try {
    await file.delete();
  } catch (error) {
    console.warn(`Failed to delete file from Firebase: ${storagePath}`, error);
  }
}
