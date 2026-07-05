import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
// Configured to support server-side process.env, client-side import.meta.env, and fallback to project config values
const firebaseConfig = {
  apiKey: (typeof process !== 'undefined' && process.env?.VITE_FIREBASE_API_KEY) || (import.meta.env && import.meta.env.VITE_FIREBASE_API_KEY) || "AIzaSyBPnaxYNyeuAcFeKFOYd2L5CDa6M1ZAycc",
  authDomain: (typeof process !== 'undefined' && process.env?.VITE_FIREBASE_AUTH_DOMAIN) || (import.meta.env && import.meta.env.VITE_FIREBASE_AUTH_DOMAIN) || "gen-lang-client-0206811831.firebaseapp.com",
  projectId: (typeof process !== 'undefined' && process.env?.VITE_FIREBASE_PROJECT_ID) || (import.meta.env && import.meta.env.VITE_FIREBASE_PROJECT_ID) || "gen-lang-client-0206811831",
  storageBucket: (typeof process !== 'undefined' && process.env?.VITE_FIREBASE_STORAGE_BUCKET) || (import.meta.env && import.meta.env.VITE_FIREBASE_STORAGE_BUCKET) || "gen-lang-client-0206811831.firebasestorage.app",
  messagingSenderId: (typeof process !== 'undefined' && process.env?.VITE_FIREBASE_MESSAGING_SENDER_ID) || (import.meta.env && import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID) || "535410222968",
  appId: (typeof process !== 'undefined' && process.env?.VITE_FIREBASE_APP_ID) || (import.meta.env && import.meta.env.VITE_FIREBASE_APP_ID) || "1:535410222968:web:7b88e6d70119bb55c94a8d",
  firestoreDatabaseId: (typeof process !== 'undefined' && process.env?.VITE_FIREBASE_DATABASE_ID) || (import.meta.env && import.meta.env.VITE_FIREBASE_DATABASE_ID) || "default",
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

// Mandatory Error Handling
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
