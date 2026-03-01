import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { useTrips } from '@/contexts/TripsContext';
import { useUser } from '@/contexts/UserContext'; // Import useUser
import ChatInterface from '@/components/ChatInterface';
import BookingModal from '@/components/BookingModal';
import { 
  ArrowLeft, MapPin, Clock, Users, Euro, Car, 
  MessageCircle, CheckCircle, Briefcase, Star, Loader2 
} from 'lucide-react';

const TripDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getTrip } = useTrips();
  const { user, requireAuth } = useUser(); // Get requireAuth
  const { toast } = useToast();

  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);

  // Modal States
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isBookingModalOpen, setBookingModalOpen] = useState(false);

  useEffect(() => {
    // Simulate fetching or finding the trip from context
    const foundTrip = getTrip(id);
    if (foundTrip) {
      setTrip(foundTrip);
      setLoading(false);
    } else {
      // If context hasn't loaded yet, it might be waiting for fetchTrips
      setLoading(false); 
    }
  }, [id, getTrip]);

  const handleMessageClick = () => {
    requireAuth(() => {
        setIsChatOpen(true);
    });
  };

  const handleRequestClick = () => {
    requireAuth(() => {
        setBookingModalOpen(true);
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F2F2F2]">
        <Loader2 className="w-8 h-8 animate-spin text-[#1C1C1C]" />
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="min-h-screen bg-[#F2F2F2] flex flex-col items-center justify-center p-4">
        <h2 className="text-xl font-bold mb-4">Trip not found</h2>
        <Button onClick={() => navigate('/find-ride')}>Back to Search</Button>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>Trip Details - Weep</title>
        <meta name="description" content={`${trip.from} to ${trip.to}`} />
      </Helmet>
      <div className="min-h-screen bg-[#F2F2F2] pb-32">
        {/* Header */}
        <div className="bg-[#FFD43B] px-6 py-6 flex items-center gap-4 shadow-md sticky top-0 z-10">
          <button onClick={() => navigate(-1)} className="p-1 hover:bg-black/5 rounded-full">
            <ArrowLeft className="w-6 h-6 text-[#1C1C1C]" />
          </button>
          <h1 className="text-xl font-bold text-[#1C1C1C]">Trip Details</h1>
        </div>

        {/* Decorative Map Placeholder */}
        <div className="bg-white h-48 flex items-center justify-center text-[#1C1C1C]/10 border-b border-[#1C1C1C]/5">
          <MapPin className="w-20 h-20" />
        </div>

        <div className="px-4 md:px-6 py-6 space-y-6 max-w-2xl mx-auto -mt-6 relative z-0">
          {/* Main Trip Card */}
          <div className="bg-white rounded-3xl p-6 shadow-md">
            {/* Driver Header */}
            <div className="flex items-start gap-4 mb-6 border-b border-gray-100 pb-6">
              <div className="relative">
                <img
                  src={trip.photo || "https://github.com/shadcn.png"}
                  alt={trip.driver}
                  className="w-16 h-16 rounded-full object-cover border-2 border-white shadow-sm"
                />
                {trip.verified && (
                  <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5">
                    <CheckCircle className="w-5 h-5 text-green-600 fill-green-100" />
                  </div>
                )}
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-[#1C1C1C]">{trip.driver}</h2>
                <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
                  <span className="flex items-center gap-1 bg-yellow-50 text-yellow-700 px-2 py-0.5 rounded-full font-bold text-xs">
                    <Star className="w-3 h-3 fill-yellow-500 text-yellow-500" /> {trip.rating || '5.0'}
                  </span>
                  <span>• Member since 2023</span>
                </div>
                {trip.occupation && (
                   <div className="flex items-center gap-2 text-gray-400 text-xs">
                       <Briefcase className="w-3 h-3" />
                       <p>{trip.occupation}</p>
                   </div>
                )}
              </div>
            </div>

            {/* Trip Specs */}
            <div className="space-y-5">
              <div className="flex items-start gap-4">
                <div className="flex flex-col items-center gap-1 pt-1">
                  <div className="w-3 h-3 rounded-full bg-[#1C1C1C]" />
                  <div className="w-0.5 h-10 bg-gray-200" />
                  <div className="w-3 h-3 rounded-full border-2 border-[#1C1C1C] bg-white" />
                </div>
                <div className="flex-1 space-y-6">
                  <div>
                    <h3 className="font-bold text-lg text-[#1C1C1C]">{trip.from}</h3>
                    <p className="text-sm text-gray-500">{trip.date} at {trip.time}</p>
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-[#1C1C1C]">{trip.to}</h3>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4">
                 <div className="bg-gray-50 p-3 rounded-xl flex items-center gap-3">
                    <Users className="w-5 h-5 text-[#1C1C1C]/60" />
                    <div>
                        <p className="font-bold">{trip.seats} left</p>
                        <p className="text-xs text-gray-500">{trip.totalSeats} total</p>
                    </div>
                 </div>
                 <div className="bg-gray-50 p-3 rounded-xl flex items-center gap-3">
                    <Euro className="w-5 h-5 text-[#1C1C1C]/60" />
                    <div>
                        <p className="font-bold text-lg">€{trip.price}</p>
                        <p className="text-xs text-gray-500">per seat</p>
                    </div>
                 </div>
              </div>

              {trip.description && (
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <h3 className="font-semibold text-[#1C1C1C] mb-2 text-sm uppercase tracking-wide opacity-60">Notes</h3>
                  <p className="text-gray-700 bg-yellow-50/50 p-4 rounded-xl text-sm italic">"{trip.description}"</p>
                </div>
              )}
              
              <div className="flex items-center gap-3 text-sm text-gray-500 pt-2">
                <Car className="w-4 h-4" />
                <span>Toyota Prius • Silver • ABC 123</span>
              </div>
            </div>
          </div>
        </div>

        {/* Fixed Footer */}
        <div className="fixed bottom-0 left-0 right-0 bg-white p-4 md:p-6 shadow-[0_-5px_20px_rgba(0,0,0,0.05)] z-20">
          <div className="max-w-2xl mx-auto flex flex-col gap-3">
            <Button
              onClick={handleRequestClick}
              className="w-full bg-[#FFD43B] text-[#1C1C1C] hover:bg-[#FFD43B]/90 rounded-full h-14 text-lg font-bold shadow-md"
            >
              Request Seat
            </Button>
            <Button
              onClick={handleMessageClick}
              variant="outline"
              className="w-full border-2 border-[#1C1C1C] text-[#1C1C1C] hover:bg-[#1C1C1C]/5 rounded-full h-14 text-lg font-semibold flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-5 h-5" />
              Message Driver
            </Button>
          </div>
        </div>
      </div>

      {/* Modals */}
      <ChatInterface 
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        tripId={trip.id}
        driverId={trip.driver_id}
        otherPartyName={trip.driver}
      />

      <BookingModal 
        isOpen={isBookingModalOpen} 
        onClose={() => setBookingModalOpen(false)} 
        ride={trip} 
      />
    </>
  );
};

export default TripDetails;