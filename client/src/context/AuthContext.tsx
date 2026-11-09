import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserDto } from '@shopsphere/shared';
import { api } from '../services/api';

interface AuthContextType {
  user: UserDto | null;
  token: string | null;
  loading: boolean;
  isAuthenticated: boolean;
  isOwner: boolean;
  isSalesman: boolean;
  login: (email: string, password: string) => Promise<UserDto>;
  logout: () => void;
  updateUser: (updatedUser: UserDto) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserDto | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('shopsphere_token'));
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchCurrentUser = async () => {
      const storedToken = localStorage.getItem('shopsphere_token');
      if (!storedToken) {
        setLoading(false);
        return;
      }

      try {
        const res = await api.get<{ success: boolean; data: UserDto }>('/auth/me');
        setUser(res.data.data);
      } catch (error) {
        console.error('Session expired or invalid token:', error);
        localStorage.removeItem('shopsphere_token');
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    fetchCurrentUser();
  }, []);

  const login = async (email: string, password: string): Promise<UserDto> => {
    const res = await api.post<{
      success: boolean;
      data: { user: UserDto; token: string };
    }>('/auth/login', { email, password });

    const { user: loggedInUser, token: authToken } = res.data.data;
    localStorage.setItem('shopsphere_token', authToken);
    setToken(authToken);
    setUser(loggedInUser);
    return loggedInUser;
  };

  const logout = () => {
    localStorage.removeItem('shopsphere_token');
    setToken(null);
    setUser(null);
  };

  const updateUser = (updatedUser: UserDto) => {
    setUser(updatedUser);
  };

  const isOwner = user?.role === 'owner';
  const isSalesman = user?.role === 'salesman';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: !!user,
        isOwner,
        isSalesman,
        login,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

