import React, { createContext, useContext, useState, useEffect } from 'react';
import { getCityCoords } from '@/lib/city-coords';
import { useUser } from '@/contexts/UserContext'; // Import user context

const RideRequestsContext = createContext();

export const useRideRequests = () => {
  const context = useContext(RideRequestsContext);
  if (!context) {
    throw new Error('useRideRequests must be used within RideRequestsProvider');
  }
  return context;
};

export const RideRequestsProvider = ({ children }) => {
  const { user } = useUser(); 
  const [requests, setRequests] = useState([]);

  useEffect(() => {
    if (!user) {
        setRequests(prev => prev.filter(r => r.user !== 'Me')); 
    }
  }, [user]);

  const addRideRequest = (request) => {
    const newRequest = {
      ...request,
      id: Date.now().toString(),
      user: 'Me', 
      status: 'active',
      coords: { 
          from: getCityCoords(request.from), 
          to: getCityCoords(request.to) 
      },
      createdAt: new Date().toISOString()
    };
    setRequests(prev => [...prev, newRequest]);
    return newRequest;
  };

  const getUserRideRequests = () => {
    if (!user) return [];
    return requests.filter(r => r.user === 'Me');
  };
  
  const getAllRequests = () => requests;

  return (
    <RideRequestsContext.Provider value={{ requests, addRideRequest, getUserRideRequests, getAllRequests }}>
      {children}
    </RideRequestsContext.Provider>
  );
};