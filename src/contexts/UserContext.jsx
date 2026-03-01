import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';

const UserContext = createContext();

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser must be used within UserProvider');
  }
  return context;
};

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState('passenger');
  
  // New state for Auth Modal
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const toggleRole = () => {
    setUserRole(prev => prev === 'passenger' ? 'driver' : 'passenger');
  };

  const logout = async () => {
    await supabase.auth.signOut();
  };

  const openLoginModal = () => setIsLoginModalOpen(true);
  const closeLoginModal = () => setIsLoginModalOpen(false);

  // Helper wrapper for protected actions
  const requireAuth = (action) => {
    if (user) {
      action();
    } else {
      openLoginModal();
    }
  };

  const value = {
    session,
    user,
    userRole,
    setUserRole,
    toggleRole,
    logout,
    loading,
    isPassenger: userRole === 'passenger',
    isDriver: userRole === 'driver',
    // Auth Modal Exports
    isLoginModalOpen,
    openLoginModal,
    closeLoginModal,
    requireAuth
  };

  return (
    <UserContext.Provider value={value}>
      {!loading && children}
    </UserContext.Provider>
  );
};