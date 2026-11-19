// ============================================
// WasteWatch - Multer Upload Middleware
// Configures Multer for in-memory file uploads
// with file type validation and size limits.
// Files are stored in memory buffers and then
// uploaded to Firebase Cloud Storage.
// ============================================

import multer from 'multer';
import path from 'path';
import { Request } from 'express';

// Maximum file size in bytes (default: 10 MB)
const MAX_FILE_SIZE =
  (parseInt(process.env.MAX_FILE_SIZE_MB || '10', 10)) * 1024 * 1024;

// Allowed image MIME types
const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
];

// Allowed file extensions
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif'];

/**
 * File filter function to validate uploaded files.
 * Rejects files that are not images or have disallowed extensions.
 */
const fileFilter = (
  _req: Request,
  file: Express.Multer.File,
  callback: multer.FileFilterCallback
): void => {
  // Check MIME type
  if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    callback(
      new Error(
        `Invalid file type: ${file.mimetype}. Allowed types: ${ALLOWED_MIME_TYPES.join(', ')}`
      )
    );
    return;
  }

  // Check file extension
  const extension = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(extension)) {
    callback(
      new Error(
        `Invalid file extension: ${extension}. Allowed extensions: ${ALLOWED_EXTENSIONS.join(', ')}`
      )
    );
    return;
  }

  callback(null, true);
};

/**
 * Multer storage configuration using memory storage.
 * Files are kept in memory as Buffers for direct upload to Firebase.
 */
const storage = multer.memoryStorage();

/**
 * Configured Multer instance for image uploads.
 */
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: parseInt(process.env.MAX_FILES_PER_REPORT || '5', 10),
  },
});

/**
 * Middleware for uploading multiple report images.
 * Accepts up to 5 files under the field name 'images'.
 */
export const uploadReportImages = upload.array(
  'images',
  parseInt(process.env.MAX_FILES_PER_REPORT || '5', 10)
);

/**
 * Middleware for uploading proof-of-collection images.
 * Accepts up to 3 files under the field name 'proofImages'.
 */
export const uploadProofImages = upload.array('proofImages', 3);

/**
 * Middleware for uploading a single image (e.g., avatar).
 * Accepts 1 file under the field name 'image'.
 */
export const uploadSingleImage = upload.single('image');

export default upload;
