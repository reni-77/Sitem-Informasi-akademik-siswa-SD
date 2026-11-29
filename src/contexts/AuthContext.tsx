import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  handleFirestoreError,
  translateAuthError,
} from '../firebase';
import { UserProfile } from '../types';

interface AuthContextValue {
  firebaseUser: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  authError: string | null;
  clearAuthError: () => void;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadUserProfile = async (user: User): Promise<UserProfile | null> => {
    const userDocRef = doc(db, 'users', user.uid);
    try {
      const snap = await getDoc(userDocRef);
      if (snap.exists()) {
        const data = snap.data();
        return {
          uid: user.uid,
          nama: String(data.nama || user.displayName || 'Pengguna'),
          email: String(data.email || user.email || ''),
          peran: (data.peran as UserProfile['peran']) || 'siswa',
          kelasId: String(data.kelasId || ''),
        };
      }

      // Bootstrap otomatis jika email Admin terverifikasi
      if (
        user.email === BOOTSTRAPPED_ADMIN_EMAIL &&
        user.emailVerified
      ) {
        const adminProfile: Omit<UserProfile, 'uid'> = {
          nama: user.displayName || 'Admin Sekolah',
          email: user.email,
          peran: 'admin',
          kelasId: '',
        };
        await setDoc(userDocRef, adminProfile);
        return { uid: user.uid, ...adminProfile };
      }

      return null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
    }
  };

  const refreshProfile = async () => {
    if (!auth.currentUser) return;
    const profile = await loadUserProfile(auth.currentUser);
    setUserProfile(profile);
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setLoading(true);
      setFirebaseUser(user);
      if (!user) {
        setUserProfile(null);
        setLoading(false);
        return;
      }

      try {
        const profile = await loadUserProfile(user);
        if (!profile) {
          setAuthError(
            'Akun ini belum memiliki data peran di koleksi users Firestore. Pastikan Admin sudah menambahkan dokumen peran Anda.'
          );
          setUserProfile(null);
          await signOut(auth);
        } else {
          setUserProfile(profile);
          setAuthError(null);
        }
      } catch (err) {
        setAuthError(translateAuthError(err));
        setUserProfile(null);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const loginWithEmail = async (email: string, password: string) => {
    setAuthError(null);
    if (!email.trim() || !password) {
      setAuthError('Email dan kata sandi wajib diisi.');
      return;
    }
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (error) {
      const friendly = translateAuthError(error);
      setAuthError(friendly);
      throw new Error(friendly);
    }
  };

  const logout = async () => {
    setAuthError(null);
    await signOut(auth);
    setUserProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        userProfile,
        loading,
        authError,
        clearAuthError: () => setAuthError(null),
        loginWithEmail,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider');
  }
  return ctx;
}
