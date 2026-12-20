import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { ADMIN_EMAIL, auth, googleProvider } from '../db/firebase';

interface AuthContextValue {
  user: User | null;
  isAuthorized: boolean;
  loading: boolean;
  error: string | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function isAdminUser(user: User | null): boolean {
  if (!user || !user.email) return false;
  return user.emailVerified && user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      if (nextUser && !isAdminUser(nextUser)) {
        const attemptedEmail = nextUser.email || 'Unknown account';
        await firebaseSignOut(auth);
        setUser(null);
        setError(
          `Access denied for ${attemptedEmail}. Only the verified admin account (${ADMIN_EMAIL}) can access AitherJam Film Studio.`
        );
        setLoading(false);
        return;
      }
      setUser(nextUser);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (!isAdminUser(cred.user)) {
        const attemptedEmail = cred.user.email || 'Unknown account';
        await firebaseSignOut(auth);
        setUser(null);
        setError(
          `Access denied for ${attemptedEmail}. Only the verified admin account (${ADMIN_EMAIL}) can access AitherJam Film Studio.`
        );
      }
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        setError('Sign-in was cancelled.');
      } else if (code === 'auth/popup-blocked') {
        setError('Popup was blocked by your browser. Please allow popups and try again.');
      } else if (code === 'auth/unauthorized-domain') {
        setError(
          'This domain is not authorized in Firebase Auth yet. Add it under Authentication → Settings → Authorized domains.'
        );
      } else {
        setError('Google sign-in failed. Please try again.');
      }
    }
  }, []);

  const signOut = useCallback(async () => {
    setError(null);
    await firebaseSignOut(auth);
    setUser(null);
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const value: AuthContextValue = {
    user,
    isAuthorized: isAdminUser(user),
    loading,
    error,
    signInWithGoogle,
    signOut,
    clearError,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
