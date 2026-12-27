import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import api from './api';

interface User {
  id: string;
  name: string;
  email: string;
  role: 'employee' | 'admin';
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sessionStorage.getItem('token')) {
      setLoading(false);
      return;
    }

    api.get('/auth/me')
      .then(({ data }) => setUser(data.data.user))
      .catch(() => sessionStorage.removeItem('token'))
      .finally(() => setLoading(false));
  }, []);

  async function login(email: string, password: string) {
    const { data } = await api.post('/auth/login', { email, password });
    sessionStorage.setItem('token', data.data.token);
    setUser(data.data.user);
  }

  async function register(name: string, email: string, password: string) {
    const { data } = await api.post('/auth/register', {
      name, email, password
    });

    sessionStorage.setItem('token', data.data.token);
    setUser(data.data.user);
  }

  function logout() {
    sessionStorage.removeItem('token');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('AuthProvider is required');
  }

  return context;
}
