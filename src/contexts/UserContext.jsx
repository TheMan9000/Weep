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
  const [profile, setProfile] = useState(null);
  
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

  // Įkraunamas profilis ir prenumeruojami jo atnaujinimai realiuoju laiku
  useEffect(() => {
    if (user) {
      const getProfile = async () => {
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle();
        setProfile(data);
      };
      getProfile();

      const channel = supabase
        .channel(`profiles-realtime-${user.id}`)
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'profiles',
          filter: `id=eq.${user.id}`
        }, (payload) => {
          setProfile(payload.new);
        })
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    } else {
      setProfile(null);
    }
  }, [user]);

  const toggleRole = () => {
    setUserRole(prev => prev === 'passenger' ? 'driver' : 'passenger');
  };

  const logout = async () => {
    await supabase.auth.signOut();
  };

  const openLoginModal = () => setIsLoginModalOpen(true);
  const closeLoginModal = () => setIsLoginModalOpen(false);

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
    profile,
    userRole,
    setUserRole,
    toggleRole,
    logout,
    loading,
    isPassenger: userRole === 'passenger',
    isDriver: userRole === 'driver',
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