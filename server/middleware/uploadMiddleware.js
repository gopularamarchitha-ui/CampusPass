/**
 * Module Owner: Jayavarapu Navya Sree (Routes, Frontend & Integration — Poster Upload)
 * Multer memory upload + fs/promises disk storage with MIME, magic-byte, size & path-traversal protection.
 */
const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const env = require('../config/env');
const AppError = require('../utils/AppError');

const ALLOWED_MIME_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const maxBytes = env.maxPosterSizeMb * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: maxBytes,
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const expectedExt = ALLOWED_MIME_TYPES[file.mimetype];
    if (!expectedExt) {
      return cb(new AppError('Unsupported poster format. Allowed types: JPEG, PNG, WEBP.', 400));
    }
    const validExts = file.mimetype === 'image/jpeg' ? ['.jpg', '.jpeg'] : [expectedExt];
    if (!validExts.includes(ext)) {
      return cb(new AppError('Poster file extension does not match its MIME type.', 400));
    }
    return cb(null, true);
  },
});

function hasValidImageMagicBytes(buffer, mimetype) {
  if (!buffer || buffer.length < 12) return false;
  if (mimetype === 'image/png') {
    return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  }
  if (mimetype === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimetype === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

/**
 * Persist validated poster buffer to disk using fs/promises and return relative public path.
 */
async function savePosterToDisk(file, eventId) {
  if (!file || !file.buffer) {
    throw new AppError('Poster image file is required.', 400);
  }
  if (!hasValidImageMagicBytes(file.buffer, file.mimetype)) {
    throw new AppError('Invalid or corrupted image file content.', 400);
  }

  const safeEventId = String(eventId).replace(/[^a-zA-Z0-9_-]/g, '');
  const ext = ALLOWED_MIME_TYPES[file.mimetype];
  const filename = `poster-${safeEventId}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;

  await fs.mkdir(env.uploadDir, { recursive: true });

  const resolvedUploadRoot = path.resolve(env.uploadDir);
  const targetPath = path.resolve(resolvedUploadRoot, path.basename(filename));
  if (!targetPath.startsWith(resolvedUploadRoot + path.sep)) {
    throw new AppError('Invalid poster destination path.', 400);
  }

  await fs.writeFile(targetPath, file.buffer);
  return `/uploads/posters/${filename}`;
}

/**
 * Delete an old poster from disk safely using fs/promises without failing if missing.
 */
async function deletePosterFromDisk(posterPublicPath) {
  if (!posterPublicPath) return;
  try {
    const filename = path.basename(posterPublicPath);
    const resolvedUploadRoot = path.resolve(env.uploadDir);
    const targetPath = path.resolve(resolvedUploadRoot, filename);
    if (!targetPath.startsWith(resolvedUploadRoot + path.sep)) {
      return;
    }
    await fs.access(targetPath);
    await fs.unlink(targetPath);
  } catch (err) {
    if (err.code !== 'ENOENT') {
      throw err;
    }
  }
}

module.exports = {
  uploadPosterSingle: upload.single('poster'),
  savePosterToDisk,
  deletePosterFromDisk,
  ALLOWED_MIME_TYPES,
};
