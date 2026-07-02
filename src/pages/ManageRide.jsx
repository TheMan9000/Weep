import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { motion, AnimatePresence } from 'framer-motion';
import MainLayout from '@/components/MainLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/use-toast';
import { useTrips } from '@/contexts/TripsContext';
import { useUser } from '@/contexts/UserContext'; 
import { useRideRequests } from '@/contexts/RideRequestsContext'; 
import { useChat } from '@/contexts/ChatContext'; 
import { supabase } from '@/lib/supabase';
import ChatInterface from '@/components/ChatInterface';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { 
  ArrowLeft, Calendar, Users, Euro, 
  MessageSquare, Trash2, UserCheck, AlertCircle, Loader2, X,
  Plus, ArrowRight, Sparkles
} from 'lucide-react';
import { CityAutocomplete } from '@/components/ui/city-autocomplete';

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
  return { notes: descriptionField, preferences: {} };
};

const findMatchingRequests = (newTrip, allRequests) => {
  if (!newTrip || !allRequests) return [];
  
  const tripRoute = [newTrip.from, ...(newTrip.stops || []), newTrip.to].map(c => c.toLowerCase());
  const tripDate = new Date(newTrip.date);
  tripDate.setHours(0,0,0,0);

  return allRequests.filter(req => {
    if (req.status && req.status !== 'active') return false;

    const fromIdx = tripRoute.findIndex(c => c.includes(req.from.toLowerCase()));
    const toIdx = tripRoute.findIndex(c => c.includes(req.to.toLowerCase()));
    if (fromIdx === -1 || toIdx === -1 || fromIdx >= toIdx) return false;

    if (req.dateRange?.from) {
        const reqFromDate = new Date(req.dateRange.from);
        reqFromDate.setHours(0,0,0,0);
        if (tripDate < reqFromDate) return false;
    }
    if (req.dateRange?.to) {
        const reqToDate = new Date(req.dateRange.to);
        reqToDate.setHours(0,0,0,0);
        if (tripDate > reqToDate) return false;
    } else if (req.dateRange?.from) {
        const reqFromDate = new Date(req.dateRange.from);
        reqFromDate.setHours(0,0,0,0);
        if (tripDate.getTime() !== reqFromDate.getTime()) return false;
    }

    if (parseInt(req.seatsNeeded, 10) > trip.seats) return false;

    return true;
  });
};

const ManageRide = () => {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { deleteTrip } = useTrips();
  const { user } = useUser(); 
  const { requests } = useRideRequests(); 
  const { sendMessage } = useChat(); 

  const [trip, setTrip] = useState(null);
  const [passengers, setPassengers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [chatOpen, setChatOpen] = useState(false);
  const [chatUser, setChatUser] = useState(null);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [removePassengerDialog, setRemovePassengerDialog] = useState({ open: false, name: '', id: null });
  
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  const [matchedRequests, setMatchedRequests] = useState([]);
  const [tripPreferences, setTripPreferences] = useState({});
  const [declinedMatchIds, setDeclinedMatchIds] = useState([]);
  
  const [editData, setEditData] = useState({
    origin: '',
    destination: '',
    date: '',
    time: '',
    price: '',
    description: '',
    stops: []
  });

  useEffect(() => {
    fetchRideDetails();
  }, [tripId]);

  useEffect(() => {
    const savedDeclined = localStorage.getItem(`weep_declined_matches_${tripId}`);
    if (savedDeclined) {
      setDeclinedMatchIds(JSON.parse(savedDeclined));
    }
  }, [tripId]);

  useEffect(() => {
    if (trip && requests.length > 0 && trip.seats > 0) {
       const matches = findMatchingRequests(trip, requests).filter(req => !declinedMatchIds.includes(req.id));
       setMatchedRequests(matches);
    } else {
       setMatchedRequests([]);
    }
  }, [trip, requests, declinedMatchIds]);

  const fetchRideDetails = async () => {
    try {
      setLoading(true);
      
      const { data: tripData, error: tripError } = await supabase
        .from('trips')
        .select('*')
        .eq('id', tripId)
        .single();

      if (tripError) throw tripError;

      const parsedDesc = getTripDescriptionDetails(tripData.description);
      setTripPreferences(parsedDesc.preferences || {});

      setTrip({
        id: tripData.id,
        driver_id: tripData.driver_id,
        from: tripData.origin,
        to: tripData.destination,
        date: tripData.date,
        time: tripData.time,
        seats: tripData.seats_available,
        totalSeats: tripData.seats_total,
        price: tripData.price,
        status: tripData.status,
        description: parsedDesc.notes,
        stops: tripData.stops || []
      });

      setEditData({
        origin: tripData.origin,
        destination: tripData.destination,
        date: tripData.date,
        time: tripData.time,
        price: tripData.price,
        description: parsedDesc.notes,
        stops: tripData.stops || []
      });

      const { data: bookingData, error: bookingError } = await supabase
        .from('bookings')
        .select(`
          id,
          seats_booked,
          passenger_id,
          pickup_location, 
          dropoff_location,
          profiles:passenger_id (full_name, avatar_url)
        `)
        .eq('trip_id', tripId);

      if (bookingError) console.error("Error fetching bookings:", bookingError);
      
      if (bookingData) {
        setPassengers(bookingData.map(b => ({
          id: b.id,
          passengerId: b.passenger_id,
          passengerName: b.profiles?.full_name || 'Unknown User',
          seats: b.seats_booked,
          pickup_location: b.pickup_location,
          dropoff_location: b.dropoff_location
        })));
      }

    } catch (error) {
      console.error("Error loading ride:", error);
    } finally {
      setLoading(false);
    }
  };

  const addStop = () => {
    setEditData(prev => ({ ...prev, stops: [...prev.stops, ''] }));
  };

  const removeStop = (index) => {
    setEditData(prev => ({ ...prev, stops: prev.stops.filter((_, i) => i !== index) }));
  };

  const updateStop = (index, value) => {
    const newStops = [...editData.stops];
    newStops[index] = value;
    setEditData(prev => ({ ...prev, stops: newStops }));
  };

  const handleAcceptPassenger = async (req) => {
    setIsSaving(true);
    try {
      const { error: bookingError } = await supabase.from('bookings').insert([{
        trip_id: trip.id,
        passenger_id: req.user,
        seats_booked: parseInt(req.seatsNeeded, 10),
        total_price: parseFloat((trip.price * req.seatsNeeded).toFixed(2)),
        pickup_location: req.from,
        dropoff_location: req.to
      }]);

      if (bookingError) throw bookingError;

      updateRideRequest(req.id, { status: 'fulfilled' });

      toast({
        title: "Keleivis priimtas! 🎉",
        description: `Vietos kelionėje sėkmingai rezervuotos (${req.from} → ${req.to}, ${req.seatsNeeded} vt.).`
      });

      await fetchRideDetails();
    } catch (err) {
      console.error("Nepavyko rankiniu būdu priimti keleivio:", err);
      toast({ variant: "destructive", title: "Klaida", description: "Nepavyko pridėti keleivio." });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeclinePassenger = (reqId) => {
    const updated = [...declinedMatchIds, reqId];
    setDeclinedMatchIds(updated);
    localStorage.setItem(`weep_declined_matches_${tripId}`, JSON.stringify(updated));
    toast({
      description: "Pasiūlymas atmestas."
    });
  };

  const handleInvitePassengerFromManage = async (req) => {
    try {
      const inviteMsg = `Sveiki! Turiu laisvų vietų kelionėje jūsų ieškomu maršrutu (${trip.from} → ${trip.to}, ${trip.date} ${trip.time}). Ar norėtumėte vykti kartu? Prisijungti galite čia: ${window.location.origin}/trip/${trip.id}`;
      await sendMessage(tripId, inviteMsg, req.user, user.user_metadata?.full_name || 'Driver');

      toast({
        title: "Pasiūlymas išsiųstas! ✉️",
        description: "Keleiviui sėkmingai išsiųsta asmeninė žinutė."
      });

      openChat({
        name: "Keleivis",
        id: req.user
      });
    } catch (err) {
      console.error(err);
      toast({ variant: 'destructive', title: "Klaida", description: "Nepavyko išsiųsti pasiūlymo." });
    }
  };

  const handleSaveChanges = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    
    const now = new Date();
    const selectedDate = new Date(`${editData.date}T${editData.time}`);
    
    if (selectedDate < now) {
        toast({ 
            variant: "destructive", 
            title: "Invalid Time", 
            description: "You cannot schedule a ride in the past." 
        });
        setIsSaving(false);
        return;
    }

    if (editData.stops.some(s => !s.trim())) {
        toast({ variant: "destructive", title: "Invalid Stops", description: "Please fill or remove empty stops." });
        setIsSaving(false);
        return;
    }

    try {
      const serializedDescription = JSON.stringify({
        notes: editData.description,
        preferences: tripPreferences
      });

      const { error } = await supabase
        .from('trips')
        .update({
          origin: editData.origin,
          destination: editData.destination,
          date: editData.date,
          time: editData.time,
          price: editData.price,
          description: serializedDescription,
          stops: editData.stops
        })
        .eq('id', tripId);

      if (error) throw error;

      toast({ title: "Success", description: "Ride details updated." });
      
      setTrip(prev => ({
        ...prev,
        from: editData.origin,
        to: editData.destination,
        date: editData.date,
        time: editData.time,
        price: editData.price,
        description: editData.description,
        stops: editData.stops
      }));
      
      setIsEditModalOpen(false);
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: error.message });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelRide = async () => {
    try {
      await deleteTrip(tripId);
      toast({ title: "Ride Cancelled", description: "The ride has been removed." });
      navigate('/rides');
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "Could not cancel ride: " + error.message });
    }
  };

  const handleRemovePassenger = async () => {
    toast({ title: "Passenger Removed", description: `${removePassengerDialog.name} has been removed.` });
    setRemovePassengerDialog({ open: false, name: '', id: null });
  };

  const openChat = (targetUser) => {
    setChatUser(targetUser);
    setChatOpen(true);
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#1C1C1C]" />
        </div>
      </MainLayout>
    );
  }

  if (!trip) {
    return (
      <MainLayout>
        <div className="p-8 text-center pt-20">
          <h2 className="text-xl font-bold mb-4">Trip not found</h2>
          <Button onClick={() => navigate('/rides')} className="rounded-full">Back to Rides</Button>
        </div>
      </MainLayout>
    );
  }

  const fullRoute = [trip.from, ...(trip.stops || []), trip.to];

  const totalCapacity = trip.totalSeats || 4;
  const segmentOccupancy = new Array(Math.max(0, fullRoute.length - 1)).fill(0);

  passengers.forEach(p => {
    const startIndex = fullRoute.indexOf(p.pickup_location || trip.from);
    const endIndex = fullRoute.indexOf(p.dropoff_location || trip.to);
    
    if (startIndex !== -1 && endIndex !== -1) {
      for (let i = startIndex; i < endIndex; i++) {
        if (i < segmentOccupancy.length) {
          segmentOccupancy[i] += p.seats;
        }
      }
    }
  });

  return (
    <>
      <Helmet>
        <title>Manage Ride - Weep</title>
      </Helmet>
      <MainLayout>
        <div className="max-w-3xl mx-auto px-4 md:px-6 py-6 pb-24">
          <div className="flex items-center gap-3 mb-6">
            <Button variant="ghost" size="icon" onClick={() => navigate('/rides')} className="rounded-full">
              <ArrowLeft className="w-6 h-6" />
            </Button>
            <h1 className="text-2xl font-bold text-[#1C1C1C]">Manage Ride</h1>
          </div>

          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 mb-6"
          >
            <div className="flex justify-between items-start mb-4">
              <div className="flex items-center gap-2 text-[#1C1C1C]/60 text-sm font-semibold uppercase tracking-wider">
                <Calendar className="w-4 h-4" />
                {trip.date} • {trip.time?.slice(0, 5)}
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                trip.status === 'completed' ? 'bg-gray-100 text-gray-600' : 'bg-green-100 text-green-700'
              }`}>
                {trip.status === 'completed' ? 'Completed' : 'Upcoming'}
              </span>
            </div>

            <div className="mb-6 relative pl-1 py-2">
                <div className="absolute top-2 bottom-2 left-[5px] w-0.5 bg-gradient-to-b from-green-500 via-yellow-400 to-red-500" />
                <div className="flex flex-col gap-3">
                    {fullRoute.map((stop, index) => {
                        const isStart = index === 0;
                        const isEnd = index === fullRoute.length - 1;
                        
                        let dotColor = "bg-yellow-400 border-yellow-400"; 
                        if (isStart) dotColor = "bg-green-500 border-green-500";
                        if (isEnd) dotColor = "bg-red-500 border-red-500";

                        let availabilityText = null;
                        if (!isEnd) {
                            const used = segmentOccupancy[index] || 0;
                            const free = Math.max(0, totalCapacity - used);
                            availabilityText = <div className="ml-5 text-xs text-gray-500 font-medium">↓ {free} seats free to next stop</div>;
                        }

                        return (
                            <div key={index} className="relative z-0">
                                <div className="flex items-center gap-2">
                                    <div className={`w-3 h-3 rounded-full border ${dotColor} bg-white flex-shrink-0 z-10`} 
                                         style={{ backgroundColor: isStart || isEnd ? '' : '#FACC15' }} /> 
                                    <span className={`text-sm ${isStart || isEnd ? 'font-bold text-[#1C1C1C]' : 'text-gray-600'}`}>
                                        {stop}
                                    </span>
                                </div>
                                {availabilityText}
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-100">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-[#FFD43B]" />
                <div>
                  <p className="font-bold text-[#1C1C1C]">{trip.seats} seats left</p>
                  <p className="text-xs text-gray-500">Capacity: {trip.totalSeats}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Euro className="w-5 h-5 text-[#FFD43B]" />
                <div>
                  <p className="font-bold text-[#1C1C1C]">€{trip.price}</p>
                  <p className="text-xs text-gray-500">total route</p>
                </div>
              </div>
            </div>
            
            {trip.description && (
                <div className="mt-4 pt-4 border-t border-gray-100">
                    <p className="text-xs text-gray-500 font-bold mb-1">Notes</p>
                    <p className="text-sm text-gray-600">{trip.description}</p>
                </div>
            )}
          </motion.div>

          {trip.seats > 0 && matchedRequests.length > 0 && (
            <div className="mb-8">
              <h2 className="text-lg font-bold text-[#1C1C1C] mb-3 px-2 flex items-center gap-2">
                 <Sparkles className="w-5 h-5 text-[#FFD43B]" /> Atsirado naujas matchinantis keleivis!
              </h2>
              <p className="text-xs text-gray-500 mb-4 px-2">Šie keleiviai ieško kelionės jūsų maršrutu. Galite juos priimti arba atmesti pasiūlymą.</p>
              
              <div className="space-y-3">
                 {matchedRequests.map(req => (
                    <div key={req.id} className="bg-white p-5 rounded-2xl shadow-md border border-gray-100 flex flex-col justify-between gap-4">
                       <div>
                          <div className="flex justify-between items-start mb-2">
                             <div className="flex items-center gap-2">
                                <div className="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center text-xs font-bold text-yellow-700">
                                   K
                                </div>
                                <div>
                                   <span className="font-bold text-sm text-gray-800">Keleivis</span>
                                   <p className="text-[10px] text-gray-400">Pateikta užklausa</p>
                                </div>
                             </div>
                             <span className="bg-yellow-100 text-yellow-800 text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                                {req.seatsNeeded} vt.
                             </span>
                          </div>
                          <p className="text-base font-bold text-gray-800 mt-2">{req.from} → {req.to}</p>
                          {req.note && (
                             <p className="text-xs text-gray-500 italic bg-gray-50 p-2.5 rounded-xl mt-2 border border-dashed">
                                "{req.note}"
                             </p>
                          )}
                       </div>
                       
                       <div className="flex gap-2 w-full">
                          <Button 
                            onClick={() => handleAcceptPassenger(req)}
                            disabled={isSaving}
                            className="flex-1 bg-[#22c55e] text-white hover:bg-green-600 rounded-full text-xs h-10 font-bold"
                          >
                             Priimti keleivį
                          </Button>
                          <Button 
                            onClick={() => handleDeclinePassenger(req.id)}
                            variant="ghost"
                            className="flex-1 text-red-500 hover:text-red-600 hover:bg-red-50 rounded-full text-xs h-10 font-bold"
                          >
                             Atmesti
                          </Button>
                       </div>
                    </div>
                 ))}
              </div>
            </div>
          )}

          <h2 className="text-lg font-bold text-[#1C1C1C] mb-4 px-2">Passengers</h2>
          <div className="space-y-4 mb-8">
            {passengers.length === 0 ? (
              <div className="bg-gray-50 rounded-2xl p-8 text-center border border-dashed border-gray-200">
                <Users className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                <p className="text-gray-500">No passengers yet.</p>
              </div>
            ) : (
                passengers.map((p) => (
                  <motion.div 
                    key={p.id}
                    className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col sm:flex-row justify-between gap-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-700 font-bold">
                        {p.passengerName ? p.passengerName[0] : 'P'}
                      </div>
                      <div>
                        <h4 className="font-bold text-[#1C1C1C]">{p.passengerName}</h4>
                        <div className="flex flex-col gap-1 text-xs mt-1">
                          <div className="flex gap-2">
                              <span className="inline-flex items-center gap-1 font-medium text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                                <UserCheck className="w-3 h-3" /> Confirmed
                              </span>
                              <span className="text-gray-500 px-1 py-0.5">{p.seats} seat(s)</span>
                          </div>
                          
                          <div className="text-gray-600 font-medium bg-gray-50 inline-block px-2 py-1 rounded-md mt-1">
                              {p.pickup_location || trip.from} <ArrowRight className="w-3 h-3 inline mx-1" /> {p.dropoff_location || trip.to}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="flex-1 rounded-full text-xs"
                        onClick={() => openChat({ 
                          name: p.passengerName || 'Passenger', 
                          id: p.passengerId 
                        })}
                      >
                        <MessageCircle className="w-3 h-3 mr-1" /> Message
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="text-red-500 hover:text-red-600 hover:bg-red-50 rounded-full px-3"
                        onClick={() => setRemovePassengerDialog({ open: true, name: p.passengerName, id: p.id })}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </motion.div>
                ))
            )}
          </div>

          <h2 className="text-lg font-bold text-[#1C1C1C] mb-4 px-2">Actions</h2>
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 space-y-3">
            <Button 
              variant="outline" 
              className="w-full justify-start h-12 rounded-xl text-[#1C1C1C] border-gray-200"
              onClick={() => setIsEditModalOpen(true)}
            >
              Edit ride details
            </Button>
            <Button 
              variant="outline" 
              className="w-full justify-start h-12 rounded-xl text-[#1C1C1C] border-gray-200"
              onClick={() => openChat({ name: 'Group', id: null })}
            >
              <MessageSquare className="w-4 h-4 mr-2" />
              Message all passengers (Group)
            </Button>
            <Button 
              variant="ghost" 
              className="w-full justify-start h-12 rounded-xl text-red-600 hover:text-red-700 hover:bg-red-50"
              onClick={() => setCancelDialogOpen(true)}
            >
              <AlertCircle className="w-4 h-4 mr-2" />
              Cancel entire ride
            </Button>
          </div>
        </div>

        <AnimatePresence>
          {isEditModalOpen && (
            <>
              <motion.div
                className="fixed inset-0 bg-black/50 z-50"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsEditModalOpen(false)}
              />
              <motion.div
                className="fixed inset-x-0 bottom-0 md:inset-0 md:flex md:items-center md:justify-center z-50 pointer-events-auto"
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              >
                <div className="bg-white rounded-t-3xl md:rounded-3xl p-6 max-w-md w-full mx-auto md:max-h-[90vh] overflow-y-auto shadow-2xl">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold text-[#1C1C1C]">Edit Ride Details</h2>
                    <button onClick={() => setIsEditModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                      <X className="w-6 h-6 text-[#1C1C1C]" />
                    </button>
                  </div>

                  <form onSubmit={handleSaveChanges} className="space-y-6">
                    
                    <div className="space-y-4">
                        <Label className="font-bold">Route & Stops</Label>
                        <div className="relative pl-6 border-l-2 border-dashed border-gray-200 ml-2 space-y-3">
                            <div className="relative">
                                <div className="absolute -left-[31px] top-3 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />
                                <Label className="text-xs text-gray-500">Origin</Label>
                                <CityAutocomplete value={editData.origin} onChange={(val) => setEditData({...editData, origin: val})} className="h-10" />
                            </div>

                            {editData.stops.map((stop, index) => (
                                <div key={index} className="relative">
                                    <div className="absolute -left-[31px] top-3 w-3 h-3 bg-yellow-400 rounded-full border-2 border-white" />
                                    <Label className="text-xs text-gray-500">Stop {index + 1}</Label>
                                    <div className="flex gap-2">
                                        <CityAutocomplete value={stop} onChange={(val) => updateStop(index, val)} className="h-10" />
                                        <Button type="button" variant="ghost" size="icon" className="h-10 w-10 text-red-500" onClick={() => removeStop(index)}>
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </div>
                                </div>
                            ))}

                            <Button type="button" variant="outline" size="sm" onClick={addStop} className="w-full text-xs h-8">
                                <Plus className="w-3 h-3 mr-1" /> Add Stop
                            </Button>

                            <div className="relative">
                                <div className="absolute -left-[31px] top-3 w-3 h-3 bg-red-500 rounded-full border-2 border-white" />
                                <Label className="text-xs text-gray-500">Destination</Label>
                                <CityAutocomplete value={editData.destination} onChange={(val) => setEditData({...editData, destination: val})} className="h-10" />
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Date</Label>
                        <Input 
                            type="date" 
                            min={new Date().toISOString().split('T')[0]} 
                            value={editData.date} 
                            onChange={(e) => setEditData({...editData, date: e.target.value})} 
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Time</Label>
                        <Input type="time" value={editData.time} onChange={(e) => setEditData({...editData, time: e.target.value})} />
                      </div>
                    </div>
                    <div className="space-y-2">
                        <Label>Price (€)</Label>
                        <Input type="number" value={editData.price} onChange={(e) => setEditData({...editData, price: e.target.value})} />
                    </div>
                    <div className="space-y-2">
                        <Label>Description / Notes</Label>
                        <Textarea value={editData.description} onChange={(e) => setEditData({...editData, description: e.target.value})} />
                    </div>

                    <div className="pt-4 flex gap-3">
                      <Button
                        type="button"
                        variant="outline"
                        className="flex-1 rounded-full h-12"
                        onClick={() => setIsEditModalOpen(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={isSaving}
                        className="flex-1 bg-[#1C1C1C] text-white hover:bg-[#1C1C1C]/90 rounded-full h-12 font-semibold"
                      >
                         {isSaving ? 'Saving...' : 'Save Changes'}
                      </Button>
                    </div>
                  </form>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {chatOpen && (
          <ChatInterface 
            isOpen={chatOpen}
            onClose={() => setChatOpen(false)}
            tripId={tripId}
            driverId={user?.id}
            otherPartyName={chatUser?.name}
            otherPartyId={chatUser?.id}
          />
        )}

        <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
          <AlertDialogContent>
            <AlertDialogTitle>Cancel entire ride?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. All passengers will be notified and refunded.
            </AlertDialogDescription>
            <div className="flex gap-3 justify-end">
              <AlertDialogCancel>Keep ride</AlertDialogCancel>
              <AlertDialogAction 
                onClick={handleCancelRide}
                className="bg-red-600 hover:bg-red-700"
              >
                Cancel ride
              </AlertDialogAction>
            </div>
          </AlertDialogContent>
        </AlertDialog>

        <AlertDialog open={removePassengerDialog.open} onOpenChange={(open) => setRemovePassengerDialog({ ...removePassengerDialog, open })}>
          <AlertDialogContent>
            <AlertDialogTitle>Remove passenger?</AlertDialogTitle>
            <AlertDialogDescription>
              {removePassengerDialog.name} will be removed from the passenger list.
            </AlertDialogDescription>
            <div className="flex gap-3 justify-end">
              <AlertDialogCancel>Keep passenger</AlertDialogCancel>
              <AlertDialogAction 
                onClick={handleRemovePassenger}
                className="bg-red-600 hover:bg-red-700"
              >
                Remove
              </AlertDialogAction>
            </div>
          </AlertDialogContent>
        </AlertDialog>
      </MainLayout>
    </>
  );
};

export default ManageRide;