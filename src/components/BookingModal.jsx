import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { useBookings } from '@/contexts/BookingsContext';
import { useToast } from '@/components/ui/use-toast';
import { X, Euro, Minus, Plus, MapPin } from 'lucide-react';
import { cn } from '@/lib/utils';

const BookingModal = ({ isOpen, onClose, ride }) => {
  const [seats, setSeats] = useState(1);
  const [pickupCity, setPickupCity] = useState('');
  const [dropoffCity, setDropoffCity] = useState('');
  const [availableForSegment, setAvailableForSegment] = useState(0);
  
  const { addBooking, updateBooking, bookings, getBookingsForTrip } = useBookings();
  const { toast } = useToast();

  const existingBooking = ride ? (
    ride.bookingId 
      ? { ...ride, id: ride.bookingId }
      : bookings.find(b => b.trip_id === ride.id || b.id === ride.id)
  ) : null;

  const fullRoute = ride ? [ride.from, ...(ride.stops || []), ride.to] : [];

  useEffect(() => {
    if (isOpen && ride) {
      if (existingBooking) {
        setSeats(existingBooking.seats);
        setPickupCity(existingBooking.pickup || ride.from);
        setDropoffCity(existingBooking.dropoff || ride.to);
      } else {
        setSeats(1);
        
        // CHECK: If the 'ride' object passed a specific pickup (e.g., from Map popup)
        // prioritize that.
        if (ride.pickup) {
            setPickupCity(ride.pickup);
            // Auto-select dropoff as final destination if not set, 
            // or if pickup is the last stop (which shouldn't happen via booking logic but safety first)
            setDropoffCity(ride.to); 
        } else if ((ride.stops || []).length === 0) {
            // Direct trip
            setPickupCity(ride.from);
            setDropoffCity(ride.to);
        } else {
            // Multi-stop trip, interactive selection
            setPickupCity('');
            setDropoffCity('');
        }
      }
    }
  }, [isOpen, ride, existingBooking]);

  
  const startIndex = fullRoute.indexOf(pickupCity);
  const endIndex = fullRoute.indexOf(dropoffCity);
  const isValidSegment = startIndex !== -1 && endIndex !== -1 && startIndex < endIndex;

  const totalSegments = fullRoute.length - 1;
  const segmentsTravelled = isValidSegment ? (endIndex - startIndex) : totalSegments;
  const pricePerSegment = ride ? ride.price / totalSegments : 0;
  
  // If user hasn't selected yet, show base price range or 0
  const unitPrice = isValidSegment ? (pricePerSegment * segmentsTravelled).toFixed(2) : "0.00";
  const totalPrice = isValidSegment ? (unitPrice * seats).toFixed(2) : "0.00";

  // Seat Calculation Logic
  useEffect(() => {
    if (!ride) return;
    
    // If we haven't selected a valid route yet, use max capacity just for display
    if (!isValidSegment) {
        setAvailableForSegment(ride.seats || 0);
        return;
    }

    const checkAvailability = async () => {
      const allBookings = await getBookingsForTrip(ride.id);
      const segmentUsage = new Array(totalSegments).fill(0);

      allBookings.forEach(b => {
        if (existingBooking && b.id === existingBooking.id) return; // Don't count self if editing

        const bStart = fullRoute.indexOf(b.pickup_location || ride.from);
        const bEnd = fullRoute.indexOf(b.dropoff_location || ride.to);
        
        if (bStart === -1 || bEnd === -1) return; 

        for (let i = bStart; i < bEnd; i++) {
            if (i < segmentUsage.length) segmentUsage[i] += b.seats_booked;
        }
      });

      let maxUsedInMyPath = 0;
      for (let i = startIndex; i < endIndex; i++) {
          if (segmentUsage[i] > maxUsedInMyPath) maxUsedInMyPath = segmentUsage[i];
      }

      const capacity = ride.totalSeats || 4;
      const remaining = capacity - maxUsedInMyPath;
      
      setAvailableForSegment(Math.max(0, remaining));
    };

    checkAvailability();
  }, [ride, pickupCity, dropoffCity, isOpen]);

  const finalLimit = Math.max(1, availableForSegment);

  const handleStopClick = (city) => {
      // If we already have a full valid segment, reset and start over with the clicked city as pickup
      if (pickupCity && dropoffCity) {
          setPickupCity(city);
          setDropoffCity('');
          return;
      }

      // If no pickup yet, set pickup
      if (!pickupCity) {
          setPickupCity(city);
          return;
      }

      // If pickup is set, check if clicked city is AFTER pickup
      const pIndex = fullRoute.indexOf(pickupCity);
      const cIndex = fullRoute.indexOf(city);

      if (cIndex > pIndex) {
          setDropoffCity(city);
      } else if (cIndex < pIndex) {
          // If clicked before pickup, assume they want to change pickup
          setPickupCity(city);
          setDropoffCity('');
      } else {
          // Clicked same city, deselect
          setPickupCity('');
          setDropoffCity('');
      }
  };

  const handleConfirm = async () => {
    if (!isValidSegment) {
        toast({ variant: "destructive", title: "Select Route", description: "Please select a pickup and drop-off point." });
        return;
    }

    try {
      const bookingData = {
        id: ride.id, 
        seats: seats,
        totalPrice: parseFloat(totalPrice),
        pickup: pickupCity,
        dropoff: dropoffCity
      };

      if (existingBooking) {
        await updateBooking(existingBooking.id, seats, parseFloat(totalPrice), pickupCity, dropoffCity);
        toast({ title: 'Booking Updated', description: `Seats updated to ${seats}` });
      } else {
        await addBooking(bookingData);
        toast({ title: '🎉 Booking confirmed!', description: `From ${pickupCity} to ${dropoffCity}` });
      }
      onClose();
    } catch (error) {
      toast({ variant: "destructive", title: "Action failed", description: error.message });
    }
  };

  if (!ride) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div className="fixed inset-0 bg-black/50 z-40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div className="fixed inset-x-0 bottom-0 md:inset-0 md:flex md:items-center md:justify-center z-50" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: 'spring', damping: 30, stiffness: 300 }}>
            <div className="bg-white rounded-t-3xl md:rounded-3xl p-6 max-w-md w-full mx-auto md:max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold text-[#1C1C1C]">{existingBooking ? 'Update Booking' : 'Confirm Booking'}</h2>
                <button onClick={onClose} className="p-1 rounded-full hover:bg-black/10"><X className="w-6 h-6" /></button>
              </div>

              <div className="space-y-6 mb-6">
                
                {/* Route Visualizer / Selector */}
                <div className="bg-gray-50 p-6 rounded-2xl">
                    <div className="flex items-center gap-2 mb-4 font-semibold text-[#1C1C1C]">
                        <MapPin className="w-5 h-5 text-[#FFD43B]" /> 
                        {ride.stops && ride.stops.length > 0 ? "Select Route" : "Route"}
                    </div>
                    
                    <div className="relative pl-2">
                        {/* Connecting Line - Gradient Added Here too for consistency */}
                        <div className="absolute top-2 bottom-4 left-[11px] w-0.5 bg-gradient-to-b from-green-500 via-yellow-400 to-red-500" />
                        
                        <div className="space-y-4">
                            {fullRoute.map((city, index) => {
                                const isStart = index === 0;
                                const isEnd = index === fullRoute.length - 1;
                                const isSelectedPickup = city === pickupCity;
                                const isSelectedDropoff = city === dropoffCity;
                                
                                // Logic for "active" segment (between pickup and dropoff)
                                const cIndex = index;
                                const pIndex = fullRoute.indexOf(pickupCity);
                                const dIndex = fullRoute.indexOf(dropoffCity);
                                const isInRange = pIndex !== -1 && dIndex !== -1 && cIndex > pIndex && cIndex < dIndex;

                                // Dot Color Logic
                                let dotColor = "bg-white border-yellow-400"; // Middle Default
                                if (isStart) dotColor = "bg-white border-green-500";
                                if (isEnd) dotColor = "bg-white border-red-500";

                                if (isSelectedPickup) dotColor = "bg-green-500 border-green-500 scale-125 ring-4 ring-green-100";
                                if (isSelectedDropoff) dotColor = "bg-red-500 border-red-500 scale-125 ring-4 ring-red-100";
                                if (isInRange) dotColor = "bg-yellow-400 border-yellow-400";

                                const isSelectable = ride.stops && ride.stops.length > 0;

                                return (
                                    <div 
                                        key={index} 
                                        className={cn(
                                            "relative flex items-center gap-3 z-10 transition-all",
                                            isSelectable ? "cursor-pointer group" : ""
                                        )}
                                        onClick={() => isSelectable && handleStopClick(city)}
                                    >
                                        <div className={cn("w-4 h-4 rounded-full border-4 transition-all", dotColor)} />
                                        
                                        <div className="flex-1">
                                            <span className={cn(
                                                "text-sm transition-colors",
                                                isSelectedPickup || isSelectedDropoff || isStart || isEnd ? "font-bold text-[#1C1C1C]" : "text-gray-500",
                                                isSelectable && "group-hover:text-[#1C1C1C]"
                                            )}>
                                                {city}
                                            </span>
                                            {(isSelectedPickup) && <span className="ml-2 text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-bold">PICKUP</span>}
                                            {(isSelectedDropoff) && <span className="ml-2 text-[10px] bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-bold">DROP</span>}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                    {(!ride.stops || ride.stops.length === 0) && (
                        <p className="text-xs text-gray-400 mt-4 text-center">Direct trip. No intermediate stops.</p>
                    )}
                    {(ride.stops && ride.stops.length > 0 && (!pickupCity || !dropoffCity)) && (
                        <p className="text-xs text-blue-500 mt-4 text-center font-medium animate-pulse">Tap the circles to select Pickup and Drop-off</p>
                    )}
                </div>

                {/* Seat & Price Section - Only active if valid segment */}
                <div className={cn("pt-4 border-t border-[#1C1C1C]/10 transition-opacity", !isValidSegment && "opacity-50 pointer-events-none")}>
                  <div className="flex items-center justify-between mb-4">
                    <span className="font-semibold text-[#1C1C1C]">Seats</span>
                    <div className="flex items-center gap-3">
                      <button onClick={() => setSeats(Math.max(1, seats - 1))} className="w-8 h-8 rounded-full bg-[#F2F2F2] flex items-center justify-center" disabled={seats <= 1}><Minus className="w-4 h-4" /></button>
                      <span className="text-xl font-bold w-8 text-center">{seats}</span>
                      <button onClick={() => setSeats(seats + 1)} className="w-8 h-8 rounded-full bg-[#F2F2F2] flex items-center justify-center" disabled={seats >= finalLimit}><Plus className="w-4 h-4" /></button>
                    </div>
                  </div>
                  
                  <div className="text-center text-xs text-gray-500 mb-2">
                    {availableForSegment} seat{availableForSegment !== 1 ? 's' : ''} available on this segment
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-[#1C1C1C]/10">
                    <div className="flex flex-col">
                        <span className="text-xl font-bold text-[#1C1C1C] flex items-center gap-2"><Euro className="w-6 h-6" /> Total</span>
                    </div>
                    <span className="text-2xl font-bold text-[#1C1C1C]">€{totalPrice}</span>
                  </div>
                </div>
              </div>

              <Button onClick={handleConfirm} disabled={!isValidSegment || seats > finalLimit} className="w-full bg-[#FFD43B] text-[#1C1C1C] hover:bg-[#FFD43B]/90 rounded-full h-14 text-lg font-bold">
                {existingBooking ? 'Update Booking' : 'Confirm Booking'}
              </Button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default BookingModal;