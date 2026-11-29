import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import {
  Auth,
  createUserWithEmailAndPassword,
  getAuth,
  signOut,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const BOOTSTRAPPED_ADMIN_EMAIL = 'renioktarinaa11@gmail.com';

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
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Koneksi Firebase terputus atau konfigurasi Firebase belum tepat.');
    }
  }
}

testConnection();

/**
 * Membuat akun Email/Password baru menggunakan instance Firebase sekunder
 * agar sesi Admin yang sedang aktif tidak ter-logout.
 */
export async function createAuthAccountAsAdmin(
  email: string,
  password: string
): Promise<string> {
  const secondaryAppName = 'admin-user-creator';
  const existingApp = getApps().find((a) => a.name === secondaryAppName);
  const secondaryApp: FirebaseApp = existingApp
    ? existingApp
    : initializeApp(firebaseConfig, secondaryAppName);
  const secondaryAuth: Auth = getAuth(secondaryApp);

  try {
    const credential = await createUserWithEmailAndPassword(
      secondaryAuth,
      email.trim(),
      password
    );
    const createdUid = credential.user.uid;
    await signOut(secondaryAuth);
    return createdUid;
  } catch (err) {
    try {
      await signOut(secondaryAuth);
    } catch {
      // Abaikan error signOut sekunder
    }
    throw err;
  }
}

export function translateAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: string }).code)
      : '';
  const msg = error instanceof Error ? error.message : String(error);

  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return 'Email atau kata sandi belum tepat. Silakan periksa kembali ya!';
  }
  if (code === 'auth/invalid-email') {
    return 'Format alamat email tidak valid. Contoh: nama@sekolah.sch.id';
  }
  if (code === 'auth/email-already-in-use') {
    return 'Alamat email ini sudah terdaftar pada akun lain.';
  }
  if (code === 'auth/weak-password') {
    return 'Kata sandi terlalu singkat. Gunakan minimal 6 karakter.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Terlalu banyak percobaan masuk. Tunggu beberapa saat sebelum mencoba lagi.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Metode login Email & Kata Sandi belum diaktifkan di Firebase Console. Aktifkan di Authentication > Sign-in method > Email/Password.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Jendela masuk Google ditutup sebelum selesai.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Koneksi internet bermasalah. Pastikan jaringan aktif dan coba lagi.';
  }
  if (msg.includes('Missing or insufficient permissions')) {
    return 'Akses ditolak oleh aturan keamanan database.';
  }
  return 'Terjadi kendala saat memproses permintaan. Silakan coba lagi.';
}
