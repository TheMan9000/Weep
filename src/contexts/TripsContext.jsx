import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/contexts/UserContext';
// Import the coordinate helper
import { getCityCoords } from '@/lib/city-coords';
// Import cities list for filtering
import { CITIES } from '@/lib/cities';

const TripsContext = createContext();

export const useTrips = () => {
  const context = useContext(TripsContext);
  if (!context) throw new Error('useTrips must be used within TripsProvider');
  return context;
};

export const TripsProvider = ({ children }) => {
  const { user } = useUser();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchTrips = async () => {
    try {
      setLoading(true);
      const now = new Date();
      
      const offset = now.getTimezoneOffset();
      const localToday = new Date(now.getTime() - (offset*60*1000)).toISOString().split('T')[0];

      const { data, error } = await supabase
        .from('trips')
        .select(`
          *,
          profiles:driver_id (full_name, avatar_url, rating, role)
        `)
        .eq('status', 'upcoming')
        .gte('date', localToday) 
        .order('date', { ascending: true });

      if (error) throw error;

      // Filter 1: Valid Dates/Times
      const validDateData = data.filter(t => {
        const timeStr = t.time ? t.time.slice(0, 5) : '23:59';
        const tripDateTime = new Date(`${t.date}T${timeStr}:00`);
        return tripDateTime > now;
      });

      // Filter 2: Valid Locations (Must exist in cities.js)
      // Create a set of normalized valid city names for O(1) lookup
      const validCitiesSet = new Set(CITIES.map(c => c.name.toLowerCase()));

      const fullyValidTrips = validDateData.filter(t => {
        const originValid = validCitiesSet.has(t.origin.toLowerCase());
        const destValid = validCitiesSet.has(t.destination.toLowerCase());
        
        // If start or end is invalid, skip
        if (!originValid || !destValid) return false;

        // Check stops if they exist
        if (t.stops && Array.isArray(t.stops) && t.stops.length > 0) {
            const stopsValid = t.stops.every(stop => validCitiesSet.has(stop.toLowerCase()));
            if (!stopsValid) return false;
        }

        return true;
      });

      const formattedTrips = fullyValidTrips.map(t => ({
        id: t.id,
        driverId: t.driver_id,
        driver: t.profiles?.full_name || 'Unknown',
        photo: t.profiles?.avatar_url,
        rating: t.profiles?.rating || 5.0,
        from: t.origin,
        to: t.destination,
        stops: t.stops || [], 
        date: t.date,
        time: t.time?.slice(0, 5),
        seats: t.seats_available,
        totalSeats: t.seats_total,
        price: t.price,
        status: t.status,
        description: t.description,
        // DYNAMIC COORDINATES: Now uses the helper instead of hardcoded numbers
        coords: { 
            from: getCityCoords(t.origin), 
            to: getCityCoords(t.destination) 
        }
      }));

      setTrips(formattedTrips);
    } catch (error) {
      console.error('Error fetching trips:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrips();
  }, []);

  const addTrip = async (tripData) => {
    if (!user) throw new Error("Login required");

    const seatsTotal = parseInt(tripData.seats, 10) || 1;

    const { data, error } = await supabase.from('trips').insert([{
      driver_id: user.id,
      origin: tripData.from,
      destination: tripData.to,
      stops: tripData.stops || [],
      date: tripData.date,
      time: tripData.time,
      seats_total: seatsTotal,
      seats_available: seatsTotal, 
      price: parseFloat(tripData.price),
      description: tripData.notes,
      status: 'upcoming'
    }]).select().single();
    
    if (error) throw error;
    await fetchTrips();
    return data;
  };

  const deleteTrip = async (tripId) => {
    const { error } = await supabase
      .from('trips')
      .delete()
      .eq('id', tripId)
      .eq('driver_id', user.id);

    if (error) throw error;
    await fetchTrips(); 
  };

  const getDriverTrips = () => trips.filter(t => user && t.driverId === user.id);
  
  const getTrip = (id) => trips.find(t => t.id == id);

  return (
    <TripsContext.Provider value={{ trips, loading, addTrip, deleteTrip, getDriverTrips, getTrip, fetchTrips }}>
      {children}
    </TripsContext.Provider>
  );
};