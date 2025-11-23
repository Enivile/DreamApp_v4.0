// Direct S3 upload for recorded sleep audio
// Uses AWS SDK v3 with credentials loaded from @env via react-native-dotenv
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import * as FileSystem from 'expo-file-system';
import { Buffer } from 'buffer';
import { lookup as mimeLookup } from 'react-native-mime-types';
import { AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION, AWS_BUCKET_NAME } from '@env';
import { doc, setDoc } from 'firebase/firestore';
import { firestore } from '../../../firebaseConfig';

const region = AWS_REGION || 'eu-north-1';

// Configure the S3 client (upload-only IAM user)
const s3 = new S3Client({
  region,
  credentials: {
    accessKeyId: AWS_ACCESS_KEY_ID,
    secretAccessKey: AWS_SECRET_ACCESS_KEY,
  },
});

/**
 * Upload a local audio file directly to S3 in the raw/<uid>/<timestamp>.wav path, with retry, and track in Firestore.
 * @param {string} localUri - Expo FileSystem URI to the saved audio file
 * @param {string} filename - Local filename (for logging/debug only)
 * @param {string} uid - Firebase Auth UID of the current user
 * @param {string} timestamp - ISO-like timestamp string used for session ID and S3 key (e.g. 2025-11-06T22-31-00)
 * @param {number} retries - number of retry attempts (default 3)
 * @returns {Promise<boolean>} true on success, false on failure after retries
 */
export const uploadAudioDirect = async (localUri, filename, uid, timestamp, retries = 3) => {
  try {
    if (!uid) throw new Error('Missing Firebase UID for upload');
    if (!timestamp) throw new Error('Missing session timestamp for upload');
    // Read file as base64, then convert to binary buffer
    const base64 = await FileSystem.readAsStringAsync(localUri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    const buffer = Buffer.from(base64, 'base64');

    // Derive extension from filename or URI, set proper mime type
    const ext = (filename?.split('.')?.pop() || localUri?.split('.')?.pop() || 'wav').toLowerCase();
    const mimeType = mimeLookup(`.${ext}`) || 'application/octet-stream';
    const key = `raw/${uid}/${timestamp}.${ext}`;
    const command = new PutObjectCommand({
      Bucket: AWS_BUCKET_NAME,
      Key: key,
      Body: buffer,
      ContentType: mimeType,
      Metadata: {
        uid: String(uid),
        session: String(timestamp),
      },
    });

    const res = await s3.send(command);
    console.log('✅ Uploaded:', key, res?.$metadata);

    // Track session in Firestore: users/<uid>/sessions/<timestamp>
    try {
      const ref = doc(firestore, 'users', String(uid), 'sessions', String(timestamp));
      await setDoc(ref, {
        sessionId: String(timestamp),
        status: 'uploaded',
        s3Path: key,
        createdAt: new Date().toISOString(),
      }, { merge: true });
      console.log('📝 Firestore session created:', `users/${uid}/sessions/${timestamp}`);
    } catch (fsErr) {
      console.warn('⚠️ Firestore session write failed:', fsErr);
    }
    return true;
  } catch (err) {
    console.warn(`⚠️ Upload failed for ${filename}:`, err);
    if (retries > 0) {
      console.log(`🔁 Retrying upload (${3 - retries + 1}/3)...`);
      await new Promise((res) => setTimeout(res, 3000));
      return uploadAudioDirect(localUri, filename, uid, timestamp, retries - 1);
    }
    return false;
  }
};

export default uploadAudioDirect;