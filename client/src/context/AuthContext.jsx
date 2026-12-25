import React, { useState } from 'react';
import { AuthContext } from './contexts';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const storedUser = localStorage.getItem('user');
      return storedUser ? JSON.parse(storedUser) : null;
    } catch {
      localStorage.removeItem('user');
      return null;
    }
  });

  const login = (userData) => {
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  };

  const updateUser = (partialUser) => {
    setUser((prev) => {
      if (!prev) return prev;
      const merged = { ...prev, ...partialUser, token: partialUser.token || prev.token };
      localStorage.setItem('user', JSON.stringify(merged));
      return merged;
    });
  };

  const logout = () => {
    if (user?._id) {
      localStorage.removeItem(`cartItems_${user._id}`);
    }
    localStorage.removeItem('cartItems');
    sessionStorage.removeItem('checkoutFormData');
    localStorage.removeItem('user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, updateUser, logout, loading: false }}>
      {children}
    </AuthContext.Provider>
  );
};
