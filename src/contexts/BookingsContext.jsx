import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/contexts/UserContext';
import { useTrips } from '@/contexts/TripsContext';

const BookingsContext = createContext();

export const useBookings = () => {
  const context = useContext(BookingsContext);
  if (!context) throw new Error('useBookings must be used within BookingsProvider');
  return context;
};

export const BookingsProvider = ({ children }) => {
  const { user } = useUser();
  const { fetchTrips } = useTrips();
  
  const [bookings, setBookings] = useState([]);

  const fetchBookings = async () => {
    if (!user) return;
    
    const { data, error } = await supabase
      .from('bookings')
      .select(`
        *, 
        trips:trip_id (id, origin, destination, stops, date, time, driver_id, seats_available, seats_total, price, description, profiles:driver_id(full_name, avatar_url, rating))
      `)
      .eq('passenger_id', user.id);

    if (error) console.error(error);
    
    if (data) {
      const now = new Date();

      setBookings(data.map(b => {
        let isPast = false;
        if (b.trips?.date) {
            const dateTimeString = `${b.trips.date}T${b.trips.time || '00:00:00'}`;
            const tripDate = new Date(dateTimeString);
            if (!isNaN(tripDate.getTime()) && tripDate < now) {
                isPast = true;
            }
        }

        const parsedPickup = (() => {
          if (!b.pickup_location) return b.trips?.origin;
          try {
            const parsed = JSON.parse(b.pickup_location);
            if (parsed && typeof parsed === 'object' && parsed.address) {
              return parsed.address;
            }
          } catch(e) {}
          return b.pickup_location;
        })();

        return {
          id: b.id,
          trip_id: b.trip_id,
          trip: b.trips,
          from: b.trips?.origin,
          to: b.trips?.destination,
          pickup: parsedPickup,
          raw_pickup: b.pickup_location, // Išsaugomas originalus JSON deryboms atvaizduoti
          dropoff: b.dropoff_location || b.trips?.destination,
          date: b.trips?.date,
          time: b.trips?.time,
          driverId: b.trips?.driver_id,
          driverName: b.trips?.profiles?.full_name,
          driverAvatar: b.trips?.profiles?.avatar_url,
          driverRating: b.trips?.profiles?.rating,
          seats: b.seats_booked,
          totalPrice: b.total_price || 0,
          status: isPast ? 'completed' : 'upcoming' 
        };
      }));
    }
  };

  useEffect(() => {
    if (user) {
      fetchBookings();
    } else {
      setBookings([]);
    }
  }, [user]);

  const proposePickup = async (bookingId, address, lat, lng, proposedBy) => {
    const proposal = JSON.stringify({
      address,
      lat,
      lng,
      proposedBy,
      status: 'proposed'
    });
    const { error } = await supabase
      .from('bookings')
      .update({ pickup_location: proposal })
      .eq('id', bookingId);

    if (error) throw error;
    await fetchBookings();
  };

  const confirmPickup = async (bookingId, currentProposal) => {
    const confirmed = JSON.stringify({
      ...currentProposal,
      status: 'confirmed'
    });
    const { error } = await supabase
      .from('bookings')
      .update({ pickup_location: confirmed })
      .eq('id', bookingId);

    if (error) throw error;
    await fetchBookings();
  };

  const addBooking = async (bookingData) => {
    if (!user) throw new Error("Must be logged in");

    const { error } = await supabase.from('bookings').insert([{
      trip_id: bookingData.id,
      passenger_id: user.id,
      seats_booked: bookingData.seats,
      total_price: bookingData.totalPrice,
      pickup_location: bookingData.pickup,
      dropoff_location: bookingData.dropoff
    }]);

    if (error) throw error;

    await fetchTrips();
    await fetchBookings();
  };

  const updateBooking = async (bookingId, newSeats, newTotalPrice, pickup, dropoff) => {
    const { error } = await supabase
      .from('bookings')
      .update({ 
        seats_booked: newSeats, 
        total_price: newTotalPrice,
        pickup_location: pickup,
        dropoff_location: dropoff
      })
      .eq('id', bookingId);

    if (error) throw error;
    await fetchTrips();
    await fetchBookings();
  };

  const cancelBooking = async (bookingId) => {
    const { error } = await supabase.from('bookings').delete().eq('id', bookingId);
    if (error) throw error;
    await fetchTrips();
    await fetchBookings();
  };
  
  const deleteBooking = async (bookingId) => {
      await cancelBooking(bookingId);
  };

  const getBookingsForTrip = async (tripId) => {
      const { data, error } = await supabase
        .from('bookings')
        .select('id, seats_booked, pickup_location, dropoff_location')
        .eq('trip_id', tripId);
      
      if(error) {
          console.error(error);
          return [];
      }
      return data;
  };

  const getUpcomingBookings = () => bookings.filter(b => b.status === 'upcoming');
  const getPastBookings = () => bookings.filter(b => b.status === 'completed');

  return (
    <BookingsContext.Provider value={{ 
      bookings,
      addBooking, 
      updateBooking,
      cancelBooking,
      deleteBooking,
      getUpcomingBookings, 
      getPastBookings, 
      fetchBookings,
      getBookingsForTrip,
      proposePickup,
      confirmPickup
    }}>
      {children}
    </BookingsContext.Provider>
  );
};