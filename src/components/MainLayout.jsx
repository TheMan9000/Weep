import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import BottomNav from '@/components/BottomNav';
import { UserCircle2 } from 'lucide-react';
import { useUser } from '@/contexts/UserContext'; 

const MainLayout = ({ children }) => {
  const location = useLocation();
  const { user, openLoginModal } = useUser(); 

  const navLinks = [
    { to: '/find-ride', label: 'Find a ride' },
    { to: '/offer-ride', label: 'Offer a ride' },
    { to: '/rides', label: 'My rides' },
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <div className="min-h-screen bg-[#F2F2F2] flex flex-col">
      <nav className="bg-white shadow-sm border-b border-[#1C1C1C]/10 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-4">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2">
              <img 
                src="https://horizons-cdn.hostinger.com/359b33d4-7682-4e69-a4e4-a94cdb64d8d7/ebd66fe9f7ab64d1009eeb356adf78e6.png" 
                alt="Weep Logo" 
                className="w-8 h-8 md:w-10 md:h-10"
              />
              <span className="text-xl md:text-2xl font-bold text-[#1C1C1C]">Weep</span>
            </Link>

            <div className="hidden md:flex items-center gap-8">
              {navLinks.map(link => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`font-bold text-sm transition-colors ${
                    isActive(link.to) 
                      ? 'text-[#1C1C1C]' 
                      : 'text-[#1C1C1C]/60 hover:text-[#1C1C1C]'
                  }`}
                >
                  {link.label}
                </Link>
              ))}
              
              {user && (
                <Link
                  to="/profile"
                  className={`font-bold text-sm transition-colors ${
                    isActive('/profile') 
                      ? 'text-[#1C1C1C]' 
                      : 'text-[#1C1C1C]/60 hover:text-[#1C1C1C]'
                  }`}
                >
                  Profile
                </Link>
              )}
              
              {user ? (
                <Link to="/profile">
                  <div className="w-10 h-10 rounded-full bg-[#FFD43B] flex items-center justify-center hover:brightness-95 transition-all border border-[#1C1C1C]/10">
                    <span className="text-[#1C1C1C] font-bold text-sm">
                      {user.email ? user.email[0].toUpperCase() : <UserCircle2 className="w-6 h-6" />}
                    </span>
                  </div>
                </Link>
              ) : (
                <Button 
                  onClick={openLoginModal}
                  className="rounded-full bg-[#1C1C1C] text-white hover:bg-[#1C1C1C]/90 font-bold px-6 h-10"
                >
                  Log in
                </Button>
              )}
            </div>
          </div>
        </div>
      </nav>

      <main className="flex-1 pb-20 md:pb-0">
        {children}
      </main>

      <BottomNav />
    </div>
  );
};

export default MainLayout;