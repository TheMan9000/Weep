import React, { createContext, useContext, useState, useEffect } from 'react';
import { getCityCoords } from '@/lib/city-coords';
import { useUser } from '@/contexts/UserContext'; 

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
  const[requests, setRequests] = useState([]);

  // Load from local storage on mount
  useEffect(() => {
    const saved = localStorage.getItem('weep_ride_requests');
    if (saved) setRequests(JSON.parse(saved));
  },[]);

  // Save to local storage whenever requests change
  useEffect(() => {
    localStorage.setItem('weep_ride_requests', JSON.stringify(requests));
  }, [requests]);

  useEffect(() => {
    if (!user) {
        setRequests(prev => prev.filter(r => r.user !== 'Me' && r.user !== undefined)); 
    }
  },[user]);

  const addRideRequest = (request) => {
    const newRequest = {
      ...request,
      id: Date.now().toString(),
      user: user?.id || 'Me', 
      status: 'active',
      coords: { 
          from: getCityCoords(request.from), 
          to: getCityCoords(request.to) 
      },
      createdAt: new Date().toISOString()
    };
    setRequests(prev =>[...prev, newRequest]);
    return newRequest;
  };

  const updateRideRequest = (id, updatedData) => {
    setRequests(prev => prev.map(r => r.id === id ? { 
      ...r, 
      ...updatedData, 
      coords: { 
        from: getCityCoords(updatedData.from || r.from), 
        to: getCityCoords(updatedData.to || r.to) 
      } 
    } : r));
  };

  const deleteRideRequest = (id) => {
    setRequests(prev => prev.filter(r => r.id !== id));
  };

  const getUserRideRequests = () => {
    if (!user) return[];
    return requests.filter(r => r.user === user.id || r.user === 'Me');
  };
  
  const getAllRequests = () => requests;

  return (
    <RideRequestsContext.Provider value={{ requests, addRideRequest, updateRideRequest, deleteRideRequest, getUserRideRequests, getAllRequests }}>
      {children}
    </RideRequestsContext.Provider>
  );
};