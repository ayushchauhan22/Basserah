import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { auth, logout as firebaseLogout } from '@/lib/firebase';
import type { User as FullUser } from '../../../shared/schema';

type User = Omit<FullUser, 'password'>;

interface AuthContextType {
  user: User | null;
  firebaseUser: FirebaseUser | null;
  token: string | null;
  login: (token: string, user: User) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// The login is kept in the browser, so a reload does not lose it. The server still checks the token on every request.
function readSavedUser(): User | null {
  try {
    return localStorage.getItem('token') ? JSON.parse(localStorage.getItem('user') || 'null') : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(readSavedUser);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'));

  const login = (token: string, user: User) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    setToken(token);
    setUser(user);
  };

  const clearLogin = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('firebaseToken');
    setToken(null);
    setUser(null);
    setFirebaseUser(null);
  };

  // Check the saved login once: it may have expired, or the account may have changed
  useEffect(() => {
    const saved = localStorage.getItem('token');
    if (!saved) return;

    fetch('/api/auth/me', { headers: { Authorization: `Bearer ${saved}` } })
      .then(async (res) => {
        const current = res.ok ? await res.json() : null;
        if (localStorage.getItem('token') !== saved) return; // logged out or in again meanwhile
        if (current) login(saved, current);
        else if (res.status === 401) clearLogin();
      })
      .catch(() => {}); // offline or the server is still waking up: keep the saved login
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setFirebaseUser(firebaseUser);
      if (firebaseUser) {
        // Get ID token for backend authentication
        const idToken = await firebaseUser.getIdToken();
        localStorage.setItem('firebaseToken', idToken);
      } else {
        localStorage.removeItem('firebaseToken');
      }
    });

    return () => unsubscribe();
  }, []);

  const logout = async () => {
    clearLogin();
    try {
      await firebaseLogout();
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, firebaseUser, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
