import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { useTrips } from '@/contexts/TripsContext';
import { useUser } from '@/contexts/UserContext';
import ChatInterface from '@/components/ChatInterface';
import BookingModal from '@/components/BookingModal';
import { calculateRouteTimes } from '@/lib/utils';
import { 
  ArrowLeft, MapPin, Clock, Users, Euro, Car, 
  MessageCircle, CheckCircle, Briefcase, Star, Loader2, Calendar, Sparkles
} from 'lucide-react';

// Preferencų atvaizdavimo nustatymai (simbolis / piktograma kiekvienam elementui)
const PREFERENCE_MAP = {
  women_only: { label: 'Tik moterys', desc: 'Kelionė skirta tik moterims', icon: '👩‍🦰' },
  quiet_trip: { label: 'Tyli kelionė', desc: 'Be pokalbių / ramus važiavimas', icon: '🤫' },
  no_smoking: { label: 'Nerūkoma', desc: 'Rūkyti draudžiama (smoke-free)', icon: '🚭' },
  iqos_friendly: { label: 'IQOS draugiška', desc: 'Leidžiama naudoti IQOS', icon: '⚡' },
  kids_friendly: { label: 'Tinka su vaikais', desc: 'Galima keliauti su nepilnamečiais', icon: '👶' },
  disabled_friendly: { label: 'Pritaikyta neįgaliesiems', desc: 'Patogu neįgaliesiems', icon: '♿' },
  pet_friendly: { label: 'Galima su augintiniais', desc: 'Leidžiami gyvūnai', icon: '🐾' },
  food_allowed: { label: 'Galima valgyti / gerti', desc: 'Leidžiama užkąsti kelionės metu', icon: '🍕' },
  luggage_space: { label: 'Vieta bagažui', desc: 'Yra vietos didesniam bagažui', icon: '🧳' },
  bank_transfer: { label: 'Apmokėjimas pavedimu', desc: 'Apmokėjimo tipas', icon: '💳' }
};

const TripDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getTrip } = useTrips();
  const { user, requireAuth } = useUser(); 
  const { toast } = useToast();

  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);

  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isBookingModalOpen, setBookingModalOpen] = useState(false);

  const defaultCarPhoto = "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&q=80&w=400";

  useEffect(() => {
    const foundTrip = getTrip(id);
    if (foundTrip) {
      setTrip(foundTrip);
      setLoading(false);
    } else {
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

  const fullRoute = [trip.from, ...(trip.stops || []), trip.to];
  const routeTimes = calculateRouteTimes(trip.from, trip.stops, trip.to, trip.time);

  // Iššifruojame automobilį
  const getCarDetails = (carField) => {
    if (!carField) return null;
    try {
      const parsed = JSON.parse(carField);
      if (parsed && typeof parsed === 'object' && parsed.brand) {
        return parsed;
      }
    } catch (e) {}
    return null;
  };

  // Iššifruojame pastabas bei konkrečius kelionės preferencus
  const getTripDescriptionDetails = (descriptionField) => {
    if (!descriptionField) return { notes: '', preferences: {} };
    try {
      const parsed = JSON.parse(descriptionField);
      if (parsed && typeof parsed === 'object' && (parsed.notes !== undefined || parsed.preferences)) {
        return {
          notes: parsed.notes || '',
          preferences: parsed.preferences || {}
        };
      }
    } catch (e) {}
    // Atgalinis suderinamumas (jei pastabose paprastas tekstas)
    return { notes: descriptionField, preferences: {} };
  };

  const carDetails = getCarDetails(trip.car);
  const parsedDesc = getTripDescriptionDetails(trip.description);

  // Filtruojame tik tuos preferencus, kurie yra pažymėti „true“ (aktyvūs šiai kelionei)
  const activePrefs = Object.entries(parsedDesc.preferences)
    .filter(([_, val]) => val)
    .map(([key, _]) => ({ id: key, ...PREFERENCE_MAP[key] }))
    .filter(p => p.label !== undefined); // užtikriname korektišką atpažinimą

  return (
    <>
      <Helmet>
        <title>Trip Details - Weep</title>
        <meta name="description" content={`${trip.from} to ${trip.to}`} />
      </Helmet>
      <div className="min-h-screen bg-[#F2F2F2] pb-32">
        <div className="bg-[#FFD43B] px-6 py-6 flex items-center gap-4 shadow-md sticky top-0 z-10">
          <button onClick={() => navigate(-1)} className="p-1 hover:bg-black/5 rounded-full">
            <ArrowLeft className="w-6 h-6 text-[#1C1C1C]" />
          </button>
          <h1 className="text-xl font-bold text-[#1C1C1C]">Trip Details</h1>
        </div>

        <div className="bg-white h-48 flex items-center justify-center text-[#1C1C1C]/10 border-b border-[#1C1C1C]/5">
          <MapPin className="w-20 h-20" />
        </div>

        <div className="px-4 md:px-6 py-6 space-y-6 max-w-2xl mx-auto -mt-6 relative z-0">
          <div className="bg-white rounded-3xl p-6 shadow-md">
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
                {trip.occupation && (
                   <div className="flex items-center gap-2 text-gray-400 text-xs">
                       <Briefcase className="w-3 h-3" />
                       <p>{trip.occupation}</p>
                   </div>
                )}
              </div>
            </div>

            <div className="space-y-5">
              {/* Maršruto laiko juosta */}
              <div className="relative pl-6 my-4">
                <div className="absolute top-4 bottom-4 left-[7px] w-1 bg-gradient-to-b from-green-500 via-yellow-400 to-red-500 rounded-full" />
                
                <div className="space-y-0">
                    {fullRoute.map((stop, index) => {
                        const isStart = index === 0;
                        const isEnd = index === fullRoute.length - 1;
                        const stopTime = routeTimes[index] || trip.time;

                        return (
                            <div key={index} className="relative">
                                {index > 0 && (
                                    <div className="border-t border-dashed border-gray-100 my-2 ml-4" />
                                )}
                                <div className="flex items-center justify-between py-1 ml-4">
                                    <div className="flex items-center gap-3">
                                        <div className="absolute left-[-19px] top-1/2 -translate-y-1/2 z-10 flex items-center justify-center">
                                            {isStart ? (
                                                <div className="w-4 h-4 rounded-full border-4 border-white bg-green-500 shadow-sm ring-1 ring-green-500/20" />
                                            ) : isEnd ? (
                                                <div className="w-4 h-4 rounded-full border-4 border-white bg-red-500 shadow-sm ring-1 ring-red-500/20" />
                                            ) : (
                                                <div className="w-4 h-4 rounded-full border-4 border-white bg-yellow-400 shadow-sm ring-1 ring-yellow-400/20" />
                                            )}
                                        </div>
                                        <span className={`text-base ${isStart || isEnd ? 'font-bold text-[#1C1C1C]' : 'font-semibold text-gray-700'}`}>
                                            {stop}
                                        </span>
                                        {isStart && (
                                            <span className="bg-green-50 text-green-700 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">Start</span>
                                        )}
                                        {isEnd && (
                                            <span className="bg-red-50 text-red-700 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">Destination</span>
                                        )}
                                        {!isStart && !isEnd && (
                                            <span className="bg-amber-50 text-amber-700 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">Stop</span>
                                        )}
                                    </div>
                                    <span className="text-sm font-bold text-gray-500">
                                        {stopTime}
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
              </div>

              {/* Kelionės užimtumas, kaina */}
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

              {/* ŠIAI KELIONEI PRISKIRTI PREFERENCAI (SĄRAŠAS KELEIVIUI) */}
              {activePrefs.length > 0 && (
                <div className="mt-6 pt-6 border-t border-gray-100 text-left">
                   <h3 className="font-bold text-gray-500 text-xs uppercase tracking-wider mb-3 flex items-center gap-1">
                      <Sparkles className="w-4 h-4 text-[#FFD43B]" /> Šios kelionės taisyklės
                   </h3>
                   <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {activePrefs.map(pref => (
                         <div key={pref.id} className="bg-gray-50/50 p-3 rounded-2xl border border-gray-100 flex items-center gap-3">
                            <span className="text-2xl select-none">{pref.icon}</span>
                            <div>
                               <p className="font-bold text-sm text-[#1C1C1C]">{pref.label}</p>
                               <p className="text-[10px] text-gray-500">{pref.desc}</p>
                            </div>
                         </div>
                      ))}
                   </div>
                </div>
              )}

              {/* Automobilio kortelė */}
              <div className="mt-6 pt-6 border-t border-gray-100 text-left">
                 <h3 className="font-bold text-gray-500 text-xs uppercase tracking-wider mb-3">Kelionės automobilis</h3>
                 <div className="bg-gray-50/50 p-4 rounded-3xl flex items-center gap-4 border border-gray-100">
                    <img 
                      src={carDetails?.photo || defaultCarPhoto} 
                      alt={carDetails ? `${carDetails.brand} ${carDetails.model}` : "Automobilis"} 
                      className="w-24 h-16 rounded-2xl object-cover border border-gray-200/50 shadow-sm"
                    />
                    <div>
                       <p className="font-bold text-gray-800 text-lg">
                          {carDetails ? `${carDetails.brand} ${carDetails.model}` : (trip.car || "Standartinis automobilis")}
                       </p>
                       {carDetails?.year && (
                          <p className="text-xs text-gray-500 mt-1">Gamybos metai: <strong>{carDetails.year} m.</strong></p>
                       )}
                    </div>
                 </div>
              </div>

              {parsedDesc.notes && (
                <div className="mt-4 pt-4 border-t border-gray-100 text-left">
                  <h3 className="font-semibold text-[#1C1C1C] mb-2 text-sm uppercase tracking-wide opacity-60">Vairuotojo pastabos</h3>
                  <p className="text-gray-700 bg-yellow-50/50 p-4 rounded-xl text-sm italic">"{parsedDesc.notes}"</p>
                </div>
              )}
            </div>
          </div>
        </div>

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