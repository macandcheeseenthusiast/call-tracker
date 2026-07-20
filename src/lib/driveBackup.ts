import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  signOut
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { ActivityHistory } from '../types';

export interface User {
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
provider.addScope('https://www.googleapis.com/auth/drive.file');

let isSigningIn = false;
let cachedAccessToken: string | null = null;

// Initialize Auth listener
export const initAuth = (
  onAuthSuccess: (user: User, token: string) => void,
  onAuthFailure: () => void
) => {
  return onAuthStateChanged(auth, async (user) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess({
          displayName: user.displayName,
          email: user.email,
          photoURL: user.photoURL,
        }, cachedAccessToken);
      } else if (!isSigningIn) {
        // If the user is signed in but we don't have the cached token,
        // we'll need to re-authenticate or ask the user to trigger login
        // to retrieve the fresh token (since Firebase doesn't persist the OAuth token client-side)
        cachedAccessToken = null;
        onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure();
    }
  });
};

// Start Google sign-in flow via Firebase Auth
export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to retrieve access token from Google Sign-In.');
    }
    cachedAccessToken = credential.accessToken;
    const user: User = {
      displayName: result.user.displayName,
      email: result.user.email,
      photoURL: result.user.photoURL,
    };
    return { user, accessToken: cachedAccessToken };
  } catch (error) {
    console.error('Google Sign-In Error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const getCachedToken = (): string | null => {
  return cachedAccessToken;
};

export const logoutUser = async (): Promise<void> => {
  await signOut(auth);
  cachedAccessToken = null;
};

const BACKUP_FILE_NAME = 'insurance_call_tracker_backup.json';

// Find backup file on Google Drive
export const findBackupFile = async (token: string): Promise<string | null> => {
  try {
    const q = encodeURIComponent(`name='${BACKUP_FILE_NAME}' and trashed=false`);
    const response = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${q}&spaces=drive&fields=files(id,name)`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Failed to query Google Drive: ${errText}`);
    }

    const data = await response.json();
    if (data.files && data.files.length > 0) {
      return data.files[0].id;
    }
    return null;
  } catch (error) {
    console.error('Error finding backup file:', error);
    throw error;
  }
};

// Create a new file on Google Drive (returns the file ID)
export const createBackupFile = async (token: string, content: ActivityHistory): Promise<string> => {
  try {
    // Step 1: Create file metadata
    const metadataResponse = await fetch('https://www.googleapis.com/drive/v3/files', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: BACKUP_FILE_NAME,
        mimeType: 'application/json',
      }),
    });

    if (!metadataResponse.ok) {
      const errText = await metadataResponse.text();
      throw new Error(`Failed to create file metadata: ${errText}`);
    }

    const metadata = await metadataResponse.json();
    const fileId = metadata.id;

    // Step 2: Upload file content
    await updateBackupFileContent(token, fileId, content);

    return fileId;
  } catch (error) {
    console.error('Error creating backup file:', error);
    throw error;
  }
};

// Update file content on Google Drive
export const updateBackupFileContent = async (
  token: string,
  fileId: string,
  content: ActivityHistory
): Promise<void> => {
  try {
    const response = await fetch(
      `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(content),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Failed to upload file content: ${errText}`);
    }
  } catch (error) {
    console.error('Error updating backup file content:', error);
    throw error;
  }
};

// Load backup file content from Google Drive
export const loadBackupFileContent = async (token: string, fileId: string): Promise<ActivityHistory> => {
  try {
    const response = await fetch(
      `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Failed to load backup from Google Drive: ${errText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error loading backup file content:', error);
    throw error;
  }
};
