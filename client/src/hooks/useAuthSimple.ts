import { useState } from "react";

interface User {
  id: number;
  username: string;
  email: string;
  firstName?: string;
  lastName?: string;
}

// Simplified auth hook without any automatic API calls
export function useAuth() {
  const [user, setUser] = useState<User | null>(null);

  const login = async (credentials: { username: string; password: string }) => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
      });
      
      if (response.ok) {
        const userData = await response.json();
        setUser(userData.user);
        return userData;
      } else {
        throw new Error('Login failed');
      }
    } catch (error) {
      throw error;
    }
  };

  const register = async (userData: { 
    username: string; 
    email: string; 
    password: string; 
    firstName?: string; 
    lastName?: string; 
  }) => {
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData),
      });
      
      if (response.ok) {
        const result = await response.json();
        setUser(result.user);
        return result;
      } else {
        const error = await response.json();
        throw new Error(error.message || 'Registration failed');
      }
    } catch (error) {
      throw error;
    }
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setUser(null);
    } catch (error) {
      console.error('Logout error:', error);
      setUser(null); // Clear user anyway
    }
  };

  return {
    user,
    isLoading: false,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    loginLoading: false,
    registerLoading: false,
    logoutLoading: false,
    loginError: null,
    registerError: null,
    error: null
  };
}