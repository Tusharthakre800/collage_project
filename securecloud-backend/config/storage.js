const { Storage } = require('@google-cloud/storage');

let storage = null;
let bucket = null;

const loadCredentials = () => {
  const b64 = process.env.GCP_SERVICE_ACCOUNT_KEY_B64;

  if (!b64) {
    console.warn('GCP_SERVICE_ACCOUNT_KEY_B64 set nahi hai. Application Default Credentials use honge.');
    return undefined;
  }

  try {
    const json = Buffer.from(b64.trim(), 'base64').toString('utf8');
    return JSON.parse(json);
  } catch (error) {
    throw new Error('GCP_SERVICE_ACCOUNT_KEY_B64 decode nahi ho paya. Base64 value dobara copy karo.');
  }
};

const initializeStorage = () => {
  const projectId = process.env.GCP_PROJECT_ID;
  const bucketName = process.env.GCS_BUCKET_NAME;

  if (!projectId || projectId === 'YOUR_PROJECT_ID') {
    throw new Error('GCP_PROJECT_ID is not configured in .env file');
  }

  if (!bucketName || bucketName === 'YOUR_BUCKET_NAME') {
    throw new Error('GCS_BUCKET_NAME is not configured in .env file');
  }

  try {
    const credentials = loadCredentials();

    storage = new Storage({
      projectId,
      ...(credentials && { credentials }),
    });

    bucket = storage.bucket(bucketName);

    console.log(
      `Google Cloud Storage initialized: ${bucketName} (${credentials ? 'service account key' : 'ADC'})`
    );

    return { storage, bucket };
  } catch (error) {
    console.error('Google Cloud Storage initialization failed:', error.message);
    throw error;
  }
};

const getStorage = () => {
  if (!storage) initializeStorage();
  return { storage, bucket };
};

const getBucket = () => {
  if (!bucket) initializeStorage();
  return bucket;
};

module.exports = {
  initializeStorage,
  getStorage,
  getBucket,
};