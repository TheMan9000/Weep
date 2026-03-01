import React, { createContext, useContext, useState } from 'react';

const InvitationsContext = createContext();

export const useInvitations = () => {
  const context = useContext(InvitationsContext);
  if (!context) {
    throw new Error('useInvitations must be used within InvitationsProvider');
  }
  return context;
};

export const InvitationsProvider = ({ children }) => {
  const [invitations, setInvitations] = useState([]);

  const sendInvitation = (tripId, requestId, tripDetails) => {
    const newInvitation = {
      id: Date.now().toString(),
      tripId,
      requestId,
      tripDetails, // Snapshot of trip info for display
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    setInvitations(prev => [...prev, newInvitation]);
    return newInvitation;
  };

  const respondToInvitation = (invitationId, status) => {
    setInvitations(prev => prev.map(inv => 
      inv.id === invitationId ? { ...inv, status } : inv
    ));
  };

  const getInvitationsForTrip = (tripId) => {
    return invitations.filter(inv => inv.tripId === tripId);
  };

  const getInvitationsForRequest = (requestId) => {
    return invitations.filter(inv => inv.requestId === requestId);
  };

  return (
    <InvitationsContext.Provider value={{ 
      invitations, 
      sendInvitation, 
      respondToInvitation, 
      getInvitationsForTrip, 
      getInvitationsForRequest 
    }}>
      {children}
    </InvitationsContext.Provider>
  );
};