import { useCallback, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile as updateFirebaseProfile,
} from 'firebase/auth';
import {
  getClientAuth,
  isFirebaseClientConfigured,
} from '../config/firebaseClient';
import { fetchMe } from '../services/grievanceApi';
import { AuthContext } from './useAuth';

export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(isFirebaseClientConfigured);
  const [authError, setAuthError] = useState('');
  const [demoMode, setDemoMode] = useState(false);

  const syncUserProfile = useCallback(async (user) => {
    if (!user) {
      setProfile(null);
      return;
    }

    try {
      const token = await user.getIdToken();
      const res = await fetchMe(token);
      setProfile(res.data);
      setAuthError('');
    } catch (err) {
      // If backend Admin SDK isn't configured yet, keep signed-in Firebase identity as citizen fallback
      // while surfacing the backend message honestly.
      setProfile({
        uid: user.uid,
        email: user.email ?? '',
        displayName:
          user.displayName || (user.email ? user.email.split('@')[0] : 'User'),
        role: 'citizen',
        department: null,
        notificationsEnabled: true,
        backendSynced: false,
      });
      setAuthError(
        err?.message || 'Signed in, but backend profile sync is pending.'
      );
    }
  }, []);

  useEffect(() => {
    const auth = getClientAuth();
    if (!auth) {
      return undefined;
    }

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        setDemoMode(false);
        await syncUserProfile(user);
      } else {
        setProfile(null);
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, [syncUserProfile]);

  const getIdToken = useCallback(async () => {
    if (!firebaseUser) return null;
    return firebaseUser.getIdToken();
  }, [firebaseUser]);

  const registerCitizen = async ({ displayName, email, password }) => {
    const auth = getClientAuth();
    if (!auth) {
      throw new Error('Firebase Authentication is not configured.');
    }
    setAuthError('');
    const credential = await createUserWithEmailAndPassword(
      auth,
      email.trim(),
      password
    );
    if (displayName.trim()) {
      await updateFirebaseProfile(credential.user, {
        displayName: displayName.trim(),
      });
    }
    await syncUserProfile(credential.user);
    return credential.user;
  };

  const loginWithEmail = async ({ email, password }) => {
    const auth = getClientAuth();
    if (!auth) {
      throw new Error('Firebase Authentication is not configured.');
    }
    setAuthError('');
    const credential = await signInWithEmailAndPassword(
      auth,
      email.trim(),
      password
    );
    await syncUserProfile(credential.user);
    return credential.user;
  };

  const logout = async () => {
    const auth = getClientAuth();
    setDemoMode(false);
    setProfile(null);
    setAuthError('');
    if (auth) {
      await signOut(auth);
    }
  };

  const enterDemoPreview = (role = 'admin') => {
    setDemoMode(role);
    setAuthError('');
  };

  const exitDemoPreview = () => {
    setDemoMode(false);
  };

  const refreshProfile = async () => {
    if (firebaseUser) {
      await syncUserProfile(firebaseUser);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        authLoading,
        authError,
        demoMode,
        isFirebaseClientConfigured,
        getIdToken,
        registerCitizen,
        loginWithEmail,
        logout,
        enterDemoPreview,
        exitDemoPreview,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
