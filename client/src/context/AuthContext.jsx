import { createContext, useContext, useState, useEffect } from 'react';
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
} from 'firebase/auth';
import { auth } from '../firebase';
import { usersAPI } from '../services/api';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

function mapFirebaseError(err) {
  const code = err?.code || '';
  if (code === 'auth/email-already-in-use') return 'An account with this email already exists.';
  if (code === 'auth/invalid-email') return 'Please enter a valid email address.';
  if (code === 'auth/weak-password') return 'Password should be at least 6 characters.';
  if (code === 'auth/user-not-found' || code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
    return 'Invalid email or password.';
  }
  if (code === 'auth/too-many-requests') return 'Too many attempts. Please try again later.';
  return err?.message || 'Authentication failed. Please try again.';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const syncProfile = async (fbUser) => {
    if (!fbUser) {
      setUser(null);
      return null;
    }

    const baseUser = {
      uid: fbUser.uid,
      name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Student',
      email: fbUser.email || '',
      emailVerified: fbUser.emailVerified,
      photoURL: fbUser.photoURL || '',
      role: 'student',
      status: 'active',
    };

    try {
      const res = await usersAPI.getMe();
      const dbUser = res.data?.data;
      if (dbUser) {
        const merged = {
          ...baseUser,
          name: dbUser.name || baseUser.name,
          firstName: dbUser.firstName || '',
          lastName: dbUser.lastName || '',
          phone: dbUser.phone || '',
          role: dbUser.role || 'student',
          status: dbUser.status || 'active',
          usn: dbUser.usn || '',
          department: dbUser.department || '',
          semester: dbUser.semester || '',
          photoURL: dbUser.photoURL || baseUser.photoURL,
        };
        setUser(merged);
        return merged;
      }
    } catch (err) {
      console.warn('MongoDB profile sync warning:', err.message);
    }

    setUser(baseUser);
    return baseUser;
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      try {
        await syncProfile(fbUser);
      } finally {
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  const register = async ({
    name,
    firstName = '',
    lastName = '',
    phone = '',
    email,
    password,
    usn = '',
    department = '',
    semester = '',
  }) => {
    try {
      const displayName = (name || `${firstName} ${lastName}`).trim();
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (displayName) {
        await updateProfile(cred.user, { displayName });
      }
      try {
        await sendEmailVerification(cred.user);
      } catch (verErr) {
        console.warn('Verification email note:', verErr.message);
      }

      try {
        await usersAPI.register({
          name: displayName,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          usn: usn.trim().toUpperCase(),
          department: department.trim(),
          semester: semester.trim(),
        });
      } catch (syncErr) {
        console.warn('User MongoDB registration note:', syncErr.message);
      }

      const synced = await syncProfile(cred.user);
      return { success: true, user: synced };
    } catch (err) {
      throw new Error(mapFirebaseError(err));
    }
  };

  const claimAdmin = async ({ email, password }) => {
    try {
      let cred;
      try {
        cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      } catch (createErr) {
        if (createErr?.code === 'auth/email-already-in-use') {
          cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        } else {
          throw createErr;
        }
      }
      await usersAPI.claimAdmin({ name: 'Campus Administrator' });
      const synced = await syncProfile(cred.user);
      return { success: true, user: synced };
    } catch (err) {
      throw new Error(mapFirebaseError(err));
    }
  };

  const login = async (email, password) => {
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const synced = await syncProfile(cred.user);
      return { success: true, user: synced };
    } catch (err) {
      throw new Error(mapFirebaseError(err));
    }
  };

  const resetPassword = async (email) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return { success: true };
    } catch (err) {
      throw new Error(mapFirebaseError(err));
    }
  };

  const resendVerification = async () => {
    if (!auth.currentUser) throw new Error('Please sign in first.');
    try {
      await sendEmailVerification(auth.currentUser);
      return { success: true };
    } catch (err) {
      throw new Error(mapFirebaseError(err));
    }
  };

  const refreshUser = async () => {
    if (!auth.currentUser) return null;
    await auth.currentUser.reload();
    return syncProfile(auth.currentUser);
  };

  const logout = async () => {
    await signOut(auth);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        register,
        claimAdmin,
        login,
        logout,
        resetPassword,
        resendVerification,
        refreshUser,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'admin',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export default AuthContext;
