import { createContext, useContext, useState, useEffect } from 'react';
import { usersAPI } from '../services/api';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('campus_reuse_user');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  const [loading, setLoading] = useState(false);

  // Sync token to localStorage and update api headers
  useEffect(() => {
    if (user) {
      localStorage.setItem('campus_reuse_user', JSON.stringify(user));
      localStorage.setItem('campus_reuse_token', user.token || 'demo-student');
    } else {
      localStorage.removeItem('campus_reuse_user');
      localStorage.removeItem('campus_reuse_token');
    }
  }, [user]);

  /**
   * Register a new student account
   */
  const register = async ({ name, email, password }) => {
    setLoading(true);
    try {
      const uid = 'stu_' + Date.now().toString(36);
      const role = email.toLowerCase().includes('admin') ? 'admin' : 'student';
      const sessionPayload = { uid, name, email, role };
      const token = 'session_' + btoa(JSON.stringify(sessionPayload));

      const newUser = {
        uid,
        name,
        email,
        role,
        token,
      };

      // Sync with backend API
      try {
        localStorage.setItem('campus_reuse_token', token);
        await usersAPI.register({ name, email });
      } catch (err) {
        console.warn('Backend user sync note:', err.message);
      }

      setUser(newUser);
      return { success: true, user: newUser };
    } finally {
      setLoading(false);
    }
  };

  /**
   * Log in with college email & password
   */
  const login = async (email, password) => {
    setLoading(true);
    try {
      const role = email.toLowerCase().includes('admin') ? 'admin' : 'student';
      const uid = 'stu_' + email.split('@')[0];
      const name = email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
      const sessionPayload = { uid, name, email, role };
      const token = 'session_' + btoa(JSON.stringify(sessionPayload));

      const loggedInUser = {
        uid,
        name,
        email,
        role,
        token,
      };

      localStorage.setItem('campus_reuse_token', token);
      setUser(loggedInUser);
      return { success: true, user: loggedInUser };
    } finally {
      setLoading(false);
    }
  };

  /**
   * Instant 1-Click Demo Login (Perfect for college project presentations)
   */
  const loginAsDemo = (role = 'student') => {
    if (role === 'admin') {
      const adminUser = {
        uid: 'dev-admin-001',
        name: 'Campus Admin',
        email: 'admin@college.edu',
        role: 'admin',
        token: 'demo-admin',
      };
      setUser(adminUser);
      return adminUser;
    }

    const studentUser = {
      uid: 'dev-user-001',
      name: 'Rohan Mehta',
      email: 'rohan@college.edu',
      role: 'student',
      token: 'demo-student',
    };
    setUser(studentUser);
    return studentUser;
  };

  /**
   * Log out
   */
  const logout = () => {
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        register,
        login,
        loginAsDemo,
        logout,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'admin',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export default AuthContext;
