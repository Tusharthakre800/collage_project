
const { getBucket } = require('../config/storage');
const { randomUUID } = require('crypto');
const { AppError } = require('../middleware/errorHandler');
const path = require('path');

/**
 * Generate a unique object name for GCS.
 * @param {string} originalFilename - Original filename
 * @returns {string} - Unique object name
 */
const generateObjectName = (originalFilename) => {
  const extension = path.extname(originalFilename || '').toLowerCase();
  const uniqueId = randomUUID();
  const timestamp = Date.now();

  return `${timestamp}-${uniqueId}${extension}`;
};

/**
 * Upload encrypted file to Google Cloud Storage.
 * @param {Buffer} encryptedBuffer - Encrypted file buffer
 * @param {string} objectName - Unique object name
 * @param {string} mimeType - Original file MIME type
 * @returns {Promise<void>}
 */
const uploadFile = async (encryptedBuffer, objectName, mimeType) => {
  if (!Buffer.isBuffer(encryptedBuffer)) {
    throw new AppError('Invalid encrypted file data', 400);
  }

  const bucket = getBucket();
  const file = bucket.file(objectName);

  try {
    await file.save(encryptedBuffer, {
      metadata: {
        contentType: 'application/octet-stream',
        cacheControl: 'private, no-store',
        metadata: {
          originalContentType: mimeType || 'application/octet-stream',
          encrypted: 'true',
        },
      },
      resumable: false,
      validation: 'crc32c',
    });
  } catch (error) {
    console.error('GCS upload error:', error);
    if (error.code === 401 || error.code === 403) {
      throw new AppError('GCS authentication failed. Run `gcloud auth application-default login` for local development.', 500);
    }
    throw new AppError(`Failed to upload file to storage: ${error.message}`, 500);
  }

  // Do not call file.makePrivate() or modify object ACLs.
  // Uniform bucket-level access manages permissions at bucket level.
};

/**
 * Download encrypted file from Google Cloud Storage.
 * @param {string} objectName - Object name in GCS
 * @returns {Promise<Buffer>} - Encrypted file buffer
 */
const downloadFile = async (objectName) => {
  const bucket = getBucket();
  const file = bucket.file(objectName);

  const [exists] = await file.exists();

  if (!exists) {
    throw new AppError('File not found in storage', 404);
  }

  const [contents] = await file.download();

  return contents;
};

/**
 * Delete file from Google Cloud Storage.
 * @param {string} objectName - Object name in GCS
 * @returns {Promise<void>}
 */
const deleteFile = async (objectName) => {
  const bucket = getBucket();
  const file = bucket.file(objectName);

  const [exists] = await file.exists();

  if (!exists) {
    throw new AppError('File not found in storage', 404);
  }

  await file.delete();
};

/**
 * Check if file exists in Google Cloud Storage.
 * @param {string} objectName - Object name in GCS
 * @returns {Promise<boolean>}
 */
const fileExists = async (objectName) => {
  const bucket = getBucket();
  const file = bucket.file(objectName);

  const [exists] = await file.exists();

  return exists;
};

/**
 * Get file metadata from Google Cloud Storage.
 * @param {string} objectName - Object name in GCS
 * @returns {Promise<Object>} - File metadata
 */
const getFileMetadata = async (objectName) => {
  const bucket = getBucket();
  const file = bucket.file(objectName);

  const [exists] = await file.exists();

  if (!exists) {
    throw new AppError('File not found in storage', 404);
  }

  const [metadata] = await file.getMetadata();

  return metadata;
};

/**
 * Generate a unique object name for profile pictures.
 * @param {string} originalFilename - Original filename
 * @param {string} userId - User ID for organizing profile pictures
 * @returns {string} - Unique object name
 */
const generateProfilePictureObjectName = (originalFilename, userId) => {
  const extension = path.extname(originalFilename || '').toLowerCase();
  const uniqueId = randomUUID();
  const timestamp = Date.now();

  return `profile-pictures/${userId}/${timestamp}-${uniqueId}${extension}`;
};

/**
 * Upload profile picture to Google Cloud Storage (unencrypted).
 * @param {Buffer} imageBuffer - Image buffer
 * @param {string} objectName - Unique object name
 * @param {string} mimeType - Original image MIME type
 * @returns {Promise<string>} - Public URL of the uploaded image
 */
const uploadProfilePicture = async (imageBuffer, objectName, mimeType) => {
  if (!Buffer.isBuffer(imageBuffer)) {
    throw new AppError('Invalid image data', 400);
  }

  const bucket = getBucket();
  const file = bucket.file(objectName);

  try {
    await file.save(imageBuffer, {
      metadata: {
        contentType: mimeType,
        cacheControl: 'private, no-store',
        metadata: {
          originalContentType: mimeType,
          isProfilePicture: 'true',
        },
      },
      resumable: false,
      validation: 'crc32c',
    });
  } catch (error) {
    console.error('GCS profile picture upload error:', error);
    if (error.code === 401 || error.code === 403) {
      throw new AppError('GCS authentication failed. Run `gcloud auth application-default login` for local development.', 500);
    }
    throw new AppError(`Failed to upload profile picture: ${error.message}`, 500);
  }

  // Return the object name (not a public URL since bucket is private)
  return objectName;
};

/**
 * Delete profile picture from Google Cloud Storage.
 * @param {string} objectName - Object name in GCS
 * @returns {Promise<void>}
 */
const deleteProfilePicture = async (objectName) => {
  if (!objectName) return;

  const bucket = getBucket();
  const file = bucket.file(objectName);

  const [exists] = await file.exists();

  if (!exists) {
    return; // Silently return if file doesn't exist
  }

  await file.delete();
};

module.exports = {
  generateObjectName,
  uploadFile,
  downloadFile,
  deleteFile,
  fileExists,
  getFileMetadata,
  uploadProfilePicture,
  deleteProfilePicture,
  generateProfilePictureObjectName,
};
