import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate } from 'react-router-dom';
import { Toaster } from '@/components/ui/toaster';
import { UserProvider, useUser } from '@/contexts/UserContext';
import { BookingsProvider } from '@/contexts/BookingsContext';
import { RideRequestsProvider } from '@/contexts/RideRequestsContext';
import { TripsProvider } from '@/contexts/TripsContext';
import { InvitationsProvider } from '@/contexts/InvitationsContext';
import { ChatProvider } from '@/contexts/ChatContext';
import { Loader2 } from 'lucide-react';

import Landing from '@/pages/Landing';
import FindRide from '@/pages/FindRide';
import OfferRide from '@/pages/OfferRide';
import MyRides from '@/pages/MyRides';
import Profile from '@/pages/Profile';
import ManageRide from '@/pages/ManageRide';
import Login from '@/pages/Login';
import TripDetails from '@/pages/TripDetails'; // Added import
import AuthModal from '@/components/AuthModal'; // Import the new modal

const RootRedirector = () => {
  const { user, loading } = useUser();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    // Don't force redirect if user wants to go to Landing
    if (!user) {
        navigate('/landing');
    } else {
        navigate('/find-ride');
    }
  }, [user, loading, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F2F2F2]">
      <Loader2 className="w-8 h-8 animate-spin text-[#1C1C1C]" />
    </div>
  );
};

function App() {
  return (
    <UserProvider>
      <TripsProvider>
        <BookingsProvider>
          <RideRequestsProvider>
            <InvitationsProvider>
              <ChatProvider>
                <Router>
                  <div className="min-h-screen bg-[#F2F2F2]">
                    <AuthModal /> {/* Global Auth Modal */}
                    <Routes>
                      <Route path="/" element={<RootRedirector />} />
                      <Route path="/landing" element={<Landing />} />
                      <Route path="/login" element={<Login />} />
                      <Route path="/find-ride" element={<FindRide />} />
                      <Route path="/offer-ride" element={<OfferRide />} />
                      <Route path="/rides" element={<MyRides />} />
                      <Route path="/trip/:id" element={<TripDetails />} />
                      <Route path="/rides/:tripId/manage" element={<ManageRide />} />
                      <Route path="/profile" element={<Profile />} />
                      <Route path="*" element={<RootRedirector />} />
                    </Routes>
                    <Toaster />
                  </div>
                </Router>
              </ChatProvider>
            </InvitationsProvider>
          </RideRequestsProvider>
        </BookingsProvider>
      </TripsProvider>
    </UserProvider>
  );
}

export default App;