const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16; // 128 bits
const AUTH_TAG_LENGTH = 16; // 128 bits
const KEY_LENGTH = 32; // 256 bits

/**
 * Validates that the encryption key is exactly 32 bytes (256 bits)
 * @param {string} key - The encryption key from environment variable
 * @returns {Buffer} - The key as a Buffer
 */
const getEncryptionKey = () => {
  const key = process.env.ENCRYPTION_KEY;
  
  if (!key || key === 'YOUR_32_BYTE_KEY') {
    throw new Error('ENCRYPTION_KEY is not configured in .env file');
  }

  const keyBuffer = Buffer.from(key, 'utf8');
  
  if (keyBuffer.length !== KEY_LENGTH) {
    throw new Error(`ENCRYPTION_KEY must be exactly ${KEY_LENGTH} bytes (${KEY_LENGTH * 8} bits). Current length: ${keyBuffer.length} bytes`);
  }

  return keyBuffer;
};

/**
 * Encrypts data using AES-256-GCM
 * @param {Buffer|string} data - Data to encrypt
 * @returns {Object} - Encrypted data with IV and auth tag
 */
const encrypt = (data) => {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  
  const dataBuffer = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8');
  
  const encrypted = Buffer.concat([
    cipher.update(dataBuffer),
    cipher.final(),
  ]);
  
  const authTag = cipher.getAuthTag();
  
  return {
    encryptedData: encrypted.toString('base64'),
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64'),
  };
};

/**
 * Decrypts data using AES-256-GCM
 * @param {string} encryptedData - Base64 encoded encrypted data
 * @param {string} iv - Base64 encoded initialization vector
 * @param {string} authTag - Base64 encoded authentication tag
 * @returns {Buffer} - Decrypted data
 */
const decrypt = (encryptedData, iv, authTag) => {
  const key = getEncryptionKey();
  
  const encryptedBuffer = Buffer.from(encryptedData, 'base64');
  const ivBuffer = Buffer.from(iv, 'base64');
  const authTagBuffer = Buffer.from(authTag, 'base64');
  
  const decipher = crypto.createDecipheriv(ALGORITHM, key, ivBuffer);
  decipher.setAuthTag(authTagBuffer);
  
  const decrypted = Buffer.concat([
    decipher.update(encryptedBuffer),
    decipher.final(),
  ]);
  
  return decrypted;
};

/**
 * Encrypts a file stream (for large files)
 * @param {ReadableStream} inputStream - Input stream to encrypt
 * @returns {Promise<Object>} - Encrypted stream with IV and auth tag
 */
const encryptStream = (inputStream) => {
  return new Promise((resolve, reject) => {
    const key = getEncryptionKey();
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
    
    const chunks = [];
    let authTag = null;
    
    cipher.on('data', (chunk) => {
      chunks.push(chunk);
    });
    
    cipher.on('end', () => {
      authTag = cipher.getAuthTag();
      resolve({
        encryptedData: Buffer.concat(chunks),
        iv,
        authTag,
      });
    });
    
    cipher.on('error', reject);
    
    inputStream.pipe(cipher);
  });
};

/**
 * Decrypts a file stream (for large files)
 * @param {ReadableStream} inputStream - Input stream to decrypt
 * @param {Buffer} iv - Initialization vector
 * @param {Buffer} authTag - Authentication tag
 * @returns {TransformStream} - Decryption transform stream
 */
const createDecryptStream = (iv, authTag) => {
  const key = getEncryptionKey();
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  return decipher;
};

module.exports = {
  encrypt,
  decrypt,
  encryptStream,
  createDecryptStream,
  ALGORITHM,
  IV_LENGTH,
  AUTH_TAG_LENGTH,
  KEY_LENGTH,
};