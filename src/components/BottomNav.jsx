import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Search, PlusCircle, Car, UserCircle as CircleUserRound, LogIn } from 'lucide-react';
import { useUser } from '@/contexts/UserContext';

const BottomNav = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, openLoginModal } = useUser();
  
  // Pranešimų būsena mobiliam meniu
  const [hasUnread, setHasUnread] = useState(false);

  useEffect(() => {
    const checkUnread = () => {
      setHasUnread(localStorage.getItem('weep_unread_rides') === 'true');
    };
    checkUnread();

    window.addEventListener('unread-rides-changed', checkUnread);
    return () => window.removeEventListener('unread-rides-changed', checkUnread);
  }, []);

  const navItems = [
    { id: 'search', icon: Search, label: 'Find', path: '/find-ride' },
    { id: 'offer', icon: PlusCircle, label: 'Offer', path: '/offer-ride' },
    { id: 'rides', icon: Car, label: 'My Rides', path: '/rides' },
    { 
      id: 'profile', 
      icon: user ? CircleUserRound : LogIn, 
      label: user ? 'Profile' : 'Log in', 
      path: '/profile',
      action: user ? null : openLoginModal 
    }
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white shadow-[0_-1px_10px_rgba(0,0,0,0.05)] border-t border-gray-100 z-50 pb-safe md:hidden">
      <div className="flex items-center justify-around h-16 px-2">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <button
              key={item.id}
              onClick={() => item.action ? item.action() : navigate(item.path)}
              className="flex flex-col items-center justify-center gap-1 flex-1 min-w-[64px] py-1 rounded-xl transition-all relative"
            >
              <div className={`p-1.5 rounded-full transition-colors relative ${isActive && user ? 'bg-[#FFD43B]' : 'bg-transparent'}`}>
                {React.createElement(item.icon, {
                  className: `w-5 h-5 transition-colors ${
                    isActive ? 'text-[#1C1C1C]' : 'text-gray-400'
                  }`,
                  strokeWidth: 2.5
                })}
                
                {/* Raudonas pranešimo taškas ant „My Rides“ piktogramos */}
                {item.id === 'rides' && hasUnread && (
                  <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-red-500 rounded-full border border-white animate-pulse" />
                )}
              </div>
              <span
                className={`text-[10px] font-bold transition-colors ${
                  isActive ? 'text-[#1C1C1C]' : 'text-gray-400'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default BottomNav;