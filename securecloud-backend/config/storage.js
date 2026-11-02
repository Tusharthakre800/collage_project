const { Storage } = require('@google-cloud/storage');

let storage = null;
let bucket = null;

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
    // Initialize storage client with Application Default Credentials
    // For local development: run `gcloud auth application-default login`
    // For production (Cloud Run): attach service account with Storage Object Admin role
    storage = new Storage({
      projectId,
    });

    bucket = storage.bucket(bucketName);

    console.log(`Google Cloud Storage initialized: ${bucketName}`);
    
    return { storage, bucket };
  } catch (error) {
    console.error('Google Cloud Storage initialization failed:', error.message);
    throw error;
  }
};

const getStorage = () => {
  if (!storage) {
    return initializeStorage();
  }
  return { storage, bucket };
};

const getBucket = () => {
  if (!bucket) {
    return initializeStorage();
  }
  return bucket;
};

module.exports = {
  initializeStorage,
  getStorage,
  getBucket,
};