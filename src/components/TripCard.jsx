import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { Clock, Users, Euro, MessageCircle, CheckCircle, Calendar } from 'lucide-react';
import { calculateRouteTimes } from '@/lib/utils';

const TripCard = ({ trip, showStatus = false, onBook, onChat, isOwner, isBooked }) => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleMessage = (e) => {
    e.stopPropagation();
    if (onChat) {
      onChat(trip);
    } else {
      toast({ description: "Chat not available for this view", duration: 2000 });
    }
  };

  const handleCardClick = () => {
    navigate(`/trip/${trip.id}`);
  };

  const handleBookClick = (e) => {
    e.stopPropagation();
    if (onBook) onBook(trip);
  };

  const getStatusBadge = () => {
    if (!showStatus || !trip.status) return null;
    const statusConfig = {
      confirmed: { bg: 'bg-green-100', text: 'text-green-700', label: 'Confirmed' },
      completed: { bg: 'bg-blue-100', text: 'text-blue-700', label: 'Completed' },
      cancelled: { bg: 'bg-red-100', text: 'text-red-700', label: 'Cancelled' }
    };
    const config = statusConfig[trip.status] || { bg: 'bg-gray-100', text: 'text-gray-700', label: trip.status };
    return <span className={`px-3 py-1 rounded-full text-xs font-semibold ${config.bg} ${config.text}`}>{config.label}</span>;
  };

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

  const carDetails = getCarDetails(trip.car);
  const carText = carDetails ? `${carDetails.brand} ${carDetails.model}` : (trip.car || 'Standartinis automobilis');

  const fullRoute = [trip.from, ...(trip.stops || []), trip.to];
  const routeTimes = calculateRouteTimes(trip.from, trip.stops, trip.to, trip.time);

  return (
    <motion.div 
      whileHover={{ scale: 1.005 }} 
      onClick={handleCardClick} 
      className="bg-white rounded-3xl p-6 shadow-md cursor-pointer hover:shadow-lg transition-all border border-transparent hover:border-[#FFD43B]"
    >
      {/* Vairuotojo informacija */}
      <div className="flex items-start gap-4 mb-4">
        <img src={trip.photo || "https://github.com/shadcn.png"} alt={trip.driver} className="w-14 h-14 rounded-full object-cover" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-bold text-[#1C1C1C] truncate text-lg">{trip.driver}</h3>
            {trip.verified && <CheckCircle className="w-4 h-4 text-green-600 fill-green-600 flex-shrink-0" />}
            
            {/* Sumanus atstumo iki vartotojo indikatorius */}
            {trip.distanceToUser !== undefined && trip.distanceToUser !== Infinity && (
               <span className="bg-blue-50 text-blue-700 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ml-auto shrink-0 flex items-center gap-1 shadow-sm border border-blue-100">
                 📍 {trip.distanceToUser.toFixed(0)} km
               </span>
            )}
          </div>
          <p className="text-sm text-[#1C1C1C]/60">{carText}</p>
        </div>
        {getStatusBadge()}
      </div>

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

      {/* Papildoma informacija */}
      <div className="flex items-center gap-6 text-sm text-gray-500 mb-5 pl-1 bg-gray-50/50 p-3 rounded-2xl border border-gray-100">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-gray-400" />
          <span className="font-semibold text-gray-700">{trip.date}</span>
        </div>
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-gray-400" />
          <span className="font-semibold text-gray-700">{trip.time}</span>
        </div>
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-gray-400" />
          <span className="font-semibold text-gray-700">{trip.seats} seat{trip.seats !== 1 ? 's' : ''} left</span>
        </div>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-[#1C1C1C]/10">
        <div className="flex items-center gap-2">
          <Euro className="w-5 h-5 text-[#1C1C1C]/60" />
          <span className="text-2xl font-bold text-[#1C1C1C]">{trip.price}</span>
          <span className="text-sm text-[#1C1C1C]/60">per seat</span>
        </div>
        <div className="flex gap-2">
           <Button onClick={handleMessage} variant="outline" size="sm" className="rounded-full border-2 border-[#1C1C1C] text-[#1C1C1C] hover:bg-[#1C1C1C]/5 h-10 w-10 p-0"><MessageCircle className="w-5 h-5" /></Button>
           
           {!showStatus && (
             isOwner ? (
                <Button disabled className="rounded-full bg-gray-100 text-gray-400 h-10 px-6 font-semibold">Your Ride</Button>
             ) : isBooked ? (
                <Button onClick={handleBookClick} className="rounded-full bg-green-600 text-white hover:bg-green-700 h-10 px-6 font-semibold">Edit Booking</Button>
             ) : (
                <Button onClick={handleBookClick} className="rounded-full bg-[#FFD43B] text-[#1C1C1C] hover:bg-[#FFD43B]/90 h-10 px-6 font-semibold">Book</Button>
             )
           )}
        </div>
      </div>
    </motion.div>
  );
};

export default TripCard;