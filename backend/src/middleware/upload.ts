// ============================================
// WasteWatch - Multer Upload Middleware
// Configures Multer for in-memory file uploads
// with MIME, extension, and binary magic-byte
// signature verification.
// ============================================

import multer from 'multer';
import path from 'path';
import { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/apiResponse';

const MAX_FILE_SIZE =
  parseInt(process.env.MAX_FILE_SIZE_MB || '5', 10) * 1024 * 1024;

const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
];

const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif'];

/**
 * Verify binary file header magic bytes match a valid image container.
 * Prevents spoofed Content-Type / filename extensions.
 */
function hasValidImageMagicBytes(buffer: Buffer): boolean {
  if (!buffer || buffer.length < 12) return false;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return true;
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return true;
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return true;
  }

  // HEIC / HEIF (ISO BMFF): ....ftyp(heic|heix|hevc|mif1|msf1)
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buffer.subarray(8, 12).toString('ascii');
    if (['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1'].includes(brand)) {
      return true;
    }
  }

  return false;
}

const fileFilter = (
  _req: Request,
  file: Express.Multer.File,
  callback: multer.FileFilterCallback
): void => {
  if (!ALLOWED_MIME_TYPES.includes(file.mimetype.toLowerCase())) {
    callback(
      new Error(
        `Invalid file type: ${file.mimetype}. Allowed types: ${ALLOWED_MIME_TYPES.join(', ')}`
      )
    );
    return;
  }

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

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: parseInt(process.env.MAX_FILES_PER_REPORT || '5', 10),
  },
});

/**
 * Post-upload middleware verifying binary magic bytes of every buffered file.
 */
export function validateUploadedImages(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const files: Express.Multer.File[] = [];

  if (req.file) {
    files.push(req.file);
  } else if (Array.isArray(req.files)) {
    files.push(...req.files);
  } else if (req.files && typeof req.files === 'object') {
    for (const group of Object.values(req.files)) {
      files.push(...group);
    }
  }

  for (const file of files) {
    if (!hasValidImageMagicBytes(file.buffer)) {
      sendError(
        res,
        `Invalid image content in file "${path.basename(file.originalname)}". Only genuine JPEG, PNG, WebP, or HEIC images are accepted.`,
        400
      );
      return;
    }
  }

  next();
}

export const uploadReportImages = upload.array(
  'images',
  parseInt(process.env.MAX_FILES_PER_REPORT || '5', 10)
);

export const uploadProofImages = upload.array('proofImages', 3);

export const uploadSingleImage = upload.single('image');

export default upload;
