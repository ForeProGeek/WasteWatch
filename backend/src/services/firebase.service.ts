// ============================================
// WasteWatch - Firebase Storage Upload Service
// Handles uploading files (images) to Firebase
// Cloud Storage and generating public URLs.
// ============================================

import { getStorageBucket } from '../config/firebase';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import { UploadResult } from '../types';

/**
 * Upload a single file buffer to Firebase Cloud Storage.
 *
 * @param fileBuffer  - The file data as a Buffer
 * @param originalName - Original filename (for extension extraction)
 * @param contentType  - MIME type of the file (e.g., 'image/jpeg')
 * @param folder       - Storage folder path (e.g., 'reports', 'proofs')
 * @returns Upload result with public URL and metadata
 */
export async function uploadToFirebase(
  fileBuffer: Buffer,
  originalName: string,
  contentType: string,
  folder: string = 'reports'
): Promise<UploadResult> {
  const bucket = getStorageBucket();

  // Generate a unique filename to prevent collisions
  const extension = path.extname(originalName);
  const uniqueFilename = `${uuidv4()}${extension}`;
  const storagePath = `wastewatch/${folder}/${uniqueFilename}`;

  // Create a file reference in the bucket
  const file = bucket.file(storagePath);

  // Upload the buffer with metadata
  await file.save(fileBuffer, {
    metadata: {
      contentType,
      metadata: {
        // Custom metadata - Firebase uses this token for public URL generation
        firebaseStorageDownloadTokens: uuidv4(),
      },
    },
    resumable: false, // Faster for small files
  });

  // Make the file publicly accessible
  await file.makePublic();

  // Construct the public URL
  const publicUrl = `https://storage.googleapis.com/${bucket.name}/${storagePath}`;

  return {
    url: publicUrl,
    path: storagePath,
    filename: uniqueFilename,
    contentType,
    size: fileBuffer.length,
  };
}

/**
 * Upload multiple files to Firebase Cloud Storage.
 *
 * @param files  - Array of Multer file objects
 * @param folder - Storage folder path
 * @returns Array of upload results
 */
export async function uploadMultipleToFirebase(
  files: Express.Multer.File[],
  folder: string = 'reports'
): Promise<UploadResult[]> {
  const uploadPromises = files.map((file) =>
    uploadToFirebase(file.buffer, file.originalname, file.mimetype, folder)
  );

  return Promise.all(uploadPromises);
}

/**
 * Delete a file from Firebase Cloud Storage.
 *
 * @param storagePath - The full path of the file in storage
 */
export async function deleteFromFirebase(storagePath: string): Promise<void> {
  const bucket = getStorageBucket();
  const file = bucket.file(storagePath);

  try {
    await file.delete();
  } catch (error) {
    // Log but don't throw - file may already be deleted
    console.warn(`Failed to delete file from Firebase: ${storagePath}`, error);
  }
}
