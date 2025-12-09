import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { auth, logout as firebaseLogout } from '@/lib/firebase';
import type { User } from '../../../shared/schema';

interface AuthContextType {
  user: User | null;
  firebaseUser: FirebaseUser | null;
  token: string | null;
  login: (token: string, user: User) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [token, setToken] = useState<string | null>(null);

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

  const login = (token: string, user: User) => {
    setToken(token);
    localStorage.setItem('token', token);
    setUser(user);
  };

  const logout = async () => {
    try {
      await firebaseLogout();
      setUser(null);
      setFirebaseUser(null);
      setToken(null);
      localStorage.removeItem('token');
      localStorage.removeItem('firebaseToken');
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
