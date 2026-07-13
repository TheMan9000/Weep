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
import { useBookings } from '@/contexts/BookingsContext';
import { supabase } from '@/lib/supabase';
import ChatInterface from '@/components/ChatInterface';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { getCityCoords } from '@/lib/city-coords';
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
  Plus, ArrowRight, Sparkles, CheckCircle2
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

const parsePickupProposal = (pickupField, defaultCity) => {
  if (!pickupField) return { address: defaultCity || '', status: 'confirmed', proposedBy: 'system' };
  try {
    const parsed = JSON.parse(pickupField);
    if (parsed && typeof parsed === 'object' && parsed.address) {
      return parsed;
    }
  } catch (e) {}
  return { address: pickupField, status: 'confirmed', proposedBy: 'system' };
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
    }
    return true;
  });
};

function MapClickHandler({ onMapClick }) {
  useMapEvents({
    click(e) {
      onMapClick([e.latlng.lat, e.latlng.lng]);
    },
  });
  return null;
}

const ManageRide = () => {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { deleteTrip } = useTrips();
  const { user } = useUser(); 
  const { requests } = useRideRequests(); 
  const { sendMessage } = useChat(); 
  const { proposePickup, confirmPickup } = useBookings();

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

  // Pickup derybų lokalioji būsena
  const [editingPickupBookingId, setEditingPickupBookingId] = useState(null);
  const [proposeAddress, setProposeAddress] = useState('');
  const [proposeCoords, setProposeCoords] = useState(null);
  
  const [editData, setEditData] = useState({
    origin: '', destination: '', date: '', time: '', price: '', description: '', stops: []
  });

  useEffect(() => {
    fetchRideDetails();
  }, [tripId]);

  useEffect(() => {
    const savedDeclined = localStorage.getItem(`weep_declined_matches_${tripId}`);
    if (savedDeclined) setDeclinedMatchIds(JSON.parse(savedDeclined));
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

      if (bookingError) console.error(bookingError);
      
      if (bookingData) {
        setPassengers(bookingData.map(b => ({
          id: b.id,
          passengerId: b.passenger_id,
          passengerName: b.profiles?.full_name || 'Keleivis',
          passengerAvatar: b.profiles?.avatar_url,
          seats: b.seats_booked,
          pickup_location: b.pickup_location,
          dropoff_location: b.dropoff_location
        })));
      }

    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const addStop = () => setEditData(prev => ({ ...prev, stops: [...prev.stops, ''] }));
  const removeStop = (index) => setEditData(prev => ({ ...prev, stops: prev.stops.filter((_, i) => i !== index) }));
  const updateStop = (index, value) => {
    const newStops = [...editData.stops];
    newStops[index] = value;
    setEditData(prev => ({ ...prev, stops: newStops }));
  };

  const handleStartProposal = (pId, pickupData) => {
    setProposeAddress(pickupData.address || '');
    if (pickupData.lat && pickupData.lng) {
      setProposeCoords([pickupData.lat, pickupData.lng]);
    } else {
      setProposeCoords(null);
    }
    setEditingPickupBookingId(pId);
  };

  const handleSaveProposal = async (bookingId) => {
    if (!proposeAddress.trim()) {
      toast({ variant: 'destructive', title: 'Įrašykite susitikimo adreso detales.' });
      return;
    }
    try {
      const lat = proposeCoords ? proposeCoords[0] : null;
      const lng = proposeCoords ? proposeCoords[1] : null;
      await proposePickup(bookingId, proposeAddress, lat, lng, 'driver');
      toast({ title: 'Pickup pasiūlymas išsiųstas!', description: 'Laukiama keleivio patvirtinimo.' });
      setEditingPickupBookingId(null);
      await fetchRideDetails(); 
    } catch (err) {
      toast({ variant: 'destructive', title: 'Klaida', description: err.message });
    }
  };

  const handleConfirmSpot = async (bookingId, currentProposal) => {
    try {
      await confirmPickup(bookingId, currentProposal);
      toast({ title: 'Suderinta!', description: 'Pick-up taškas patvirtintas sėkmingai!' });
      await fetchRideDetails(); 
    } catch (err) {
      toast({ variant: 'destructive', title: 'Klaida', description: err.message });
    }
  };

  const handleAcceptPassenger = async (req) => {
    setIsSaving(true);
    try {
      const { error } = await supabase.from('bookings').insert([{
        trip_id: trip.id,
        passenger_id: req.user,
        seats_booked: parseInt(req.seatsNeeded, 10),
        total_price: parseFloat((trip.price * req.seatsNeeded).toFixed(2)),
        pickup_location: req.from,
        dropoff_location: req.to
      }]);
      if (error) throw error;
      toast({ title: "Keleivis pridėtas sėkmingai! 🎉" });
      await fetchRideDetails();
    } catch (err) {
      toast({ variant: "destructive", title: "Klaida" });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveChanges = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const serializedDescription = JSON.stringify({ notes: editData.description, preferences: tripPreferences });
      const { error } = await supabase
        .from('trips')
        .update({
          origin: editData.origin, destination: editData.destination, date: editData.date, time: editData.time, price: editData.price, description: serializedDescription, stops: editData.stops
        })
        .eq('id', tripId);
      if (error) throw error;
      toast({ title: "Atnaujinta!" });
      setIsEditModalOpen(false);
      await fetchRideDetails();
    } catch (error) {
      toast({ variant: "destructive", title: "Klaida", description: error.message });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelRide = async () => {
    try {
      await deleteTrip(tripId);
      toast({ title: "Ride Cancelled" });
      navigate('/rides');
    } catch (error) {
      toast({ variant: "destructive", title: "Error" });
    }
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

  const fullRoute = [trip.from, ...(trip.stops || []), trip.to];

  return (
    <>
      <Helmet><title>Manage Ride - Weep</title></Helmet>
      <MainLayout>
        <div className="max-w-3xl mx-auto px-4 md:px-6 py-6 pb-24">
          <div className="flex items-center gap-3 mb-6">
            <Button variant="ghost" size="icon" onClick={() => navigate('/rides')} className="rounded-full">
              <ArrowLeft className="w-6 h-6" />
            </Button>
            <h1 className="text-2xl font-bold text-[#1C1C1C]">Manage Ride</h1>
          </div>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-white rounded-3xl p-6 border mb-6">
            <h3 className="font-bold text-lg mb-4">{trip.from} → {trip.to}</h3>
            <p className="text-xs text-gray-500 mb-2">Data: {trip.date} laikas: {trip.time?.slice(0, 5)}</p>
          </motion.div>

          <h2 className="text-lg font-bold text-[#1C1C1C] mb-4 px-2">Passengers</h2>
          <div className="space-y-4 mb-8">
            {passengers.length === 0 ? (
              <div className="bg-gray-50 rounded-2xl p-8 text-center border-2 border-dashed">No passengers yet.</div>
            ) : (
                passengers.map((p) => {
                  const pickupData = parsePickupProposal(p.pickup_location, trip.from);
                  const isEditingThis = editingPickupBookingId === p.id;

                  return (
                    <motion.div 
                      key={p.id}
                      className="bg-white p-5 rounded-3xl shadow-sm border flex flex-col gap-4 text-left"
                    >
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b pb-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-700 font-bold overflow-hidden shrink-0">
                            {p.passengerAvatar ? (
                              <img src={p.passengerAvatar} alt={p.passengerName} className="w-full h-full object-cover" />
                            ) : (
                              p.passengerName ? p.passengerName[0] : 'P'
                            )}
                          </div>
                          <div>
                            <h4 className="font-bold text-[#1C1C1C]">{p.passengerName}</h4>
                            <p className="text-xs text-gray-400">Seats: {p.seats}</p>
                          </div>
                        </div>
                        <div className="flex gap-2 w-full sm:w-auto">
                          <Button variant="outline" size="sm" className="flex-1 sm:flex-none rounded-full text-xs h-9" onClick={() => openChat({ name: p.passengerName, id: p.passengerId })}>
                            <MessageSquare className="w-3.5 h-3.5 mr-1" /> Chat
                          </Button>
                        </div>
                      </div>

                      {/* Pickup Derybų skiltis vairuotojui */}
                      <div className="bg-gray-50 p-4 rounded-2xl border">
                         <h5 className="font-bold text-xs text-gray-500 flex items-center gap-2 mb-3">
                            <MapPin className="w-3.5 h-3.5 text-[#FFD43B]" /> Susitikimo pickup taškas
                         </h5>
                         {isEditingThis ? (
                            <div className="space-y-4">
                               <div>
                                  <Label className="text-xs font-bold text-gray-500">Pickup detalės</Label>
                                  <Input value={proposeAddress} onChange={(e) => setProposeAddress(e.target.value)} placeholder="Pvz: Circle K Savanorių pr. 10, Kaunas" className="mt-1 bg-white" />
                               </div>
                               <div>
                                  <Label className="text-xs font-bold text-gray-500 block mb-1">Pasirinkite tašką žemėlapyje</Label>
                                  <div className="h-[150px] rounded-xl overflow-hidden relative border">
                                     <MapContainer center={proposeCoords || getCityCoords(trip.from)} zoom={12} style={{ height: '100%', width: '100%' }}>
                                        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                                        {proposeCoords && <Marker position={proposeCoords} />}
                                        <MapClickHandler onMapClick={setProposeCoords} />
                                     </MapContainer>
                                  </div>
                                </div>
                                <div className="flex gap-2">
                                  <Button size="sm" variant="outline" className="flex-1 rounded-full text-xs" onClick={() => setEditingPickupBookingId(null)}>Atšaukti</Button>
                                  <Button size="sm" className="flex-1 bg-black text-white hover:bg-black/90 rounded-full font-bold text-xs" onClick={() => handleSaveProposal(p.id)}>Siūlyti tašką</Button>
                                </div>
                            </div>
                         ) : pickupData.status === 'confirmed' ? (
                            <div className="space-y-3">
                               <div className="flex items-center gap-2 bg-green-50 text-green-800 p-3 rounded-xl border border-green-100 text-xs">
                                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                                  <div>
                                     <p className="font-bold">Suderinta vieta keleiviui {p.passengerName}!</p>
                                     <p className="opacity-90">{pickupData.address}</p>
                                  </div>
                               </div>
                               {pickupData.lat && pickupData.lng && (
                                   <div className="h-[100px] rounded-xl overflow-hidden shadow-sm relative border">
                                      <MapContainer center={[pickupData.lat, pickupData.lng]} zoom={14} scrollWheelZoom={false} dragging={false} zoomControl={false} style={{ height: '100%', width: '100%' }}>
                                         <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                                         <Marker position={[pickupData.lat, pickupData.lng]} />
                                      </MapContainer>
                                   </div>
                                )}
                               <Button size="xs" variant="outline" className="w-full rounded-full text-xs h-8" onClick={() => handleStartProposal(p.id, pickupData)}>Keisti vietą</Button>
                            </div>
                         ) : (
                            (() => {
                               const isMeProposer = pickupData.proposedBy === 'driver';
                               return (
                                  <div className="space-y-3">
                                     <div className="flex items-start gap-2 bg-amber-50 text-amber-800 p-3 rounded-xl border border-amber-100 text-xs">
                                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                                        <div>
                                           <p className="font-bold">{isMeProposer ? 'Laukiama keleivio patvirtinimo...' : 'Keleivis siūlo pickup tašką:'}</p>
                                           <p className="opacity-90">{pickupData.address}</p>
                                        </div>
                                     </div>
                                     {pickupData.lat && pickupData.lng && (
                                         <div className="h-[100px] rounded-xl overflow-hidden shadow-sm relative border">
                                            <MapContainer center={[pickupData.lat, pickupData.lng]} zoom={14} scrollWheelZoom={false} dragging={false} zoomControl={false} style={{ height: '100%', width: '100%' }}>
                                               <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                                               <Marker position={[pickupData.lat, pickupData.lng]} />
                                            </MapContainer>
                                         </div>
                                      )}
                                     <div className="flex gap-2">
                                        {!isMeProposer && (
                                           <Button size="sm" className="flex-1 bg-green-600 hover:bg-green-700 text-white rounded-full font-bold text-xs" onClick={() => handleConfirmSpot(p.id, pickupData)}>Patvirtinti</Button>
                                        )}
                                        <Button size="sm" variant="outline" className="flex-1 rounded-full text-xs" onClick={() => handleStartProposal(p.id, pickupData)}>
                                           {isMeProposer ? 'Keisti pasiūlymą' : 'Siūlyti kitą'}
                                        </Button>
                                     </div>
                                  </div>
                               );
                            })()
                         )}
                      </div>
                    </motion.div>
                  )
                })
            )}
          </div>
        </div>

        <AnimatePresence>
          {isEditModalOpen && (
            <>
              <motion.div className="fixed inset-0 bg-black/50 z-50" onClick={() => setIsEditModalOpen(false)} />
              <motion.div className="fixed inset-x-0 bottom-0 md:inset-0 md:flex md:items-center md:justify-center z-50" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}>
                <div className="bg-white rounded-t-3xl md:rounded-3xl p-6 max-w-md w-full mx-auto shadow-2xl">
                  <form onSubmit={handleSaveChanges} className="space-y-6">
                    <Label>Atnaujinti kelionę</Label>
                    <Input value={editData.origin} onChange={e => setEditData({...editData, origin: e.target.value})} />
                    <Button type="submit">Išsaugoti</Button>
                  </form>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {chatOpen && (
          <ChatInterface isOpen={chatOpen} onClose={() => setChatOpen(false)} tripId={tripId} driverId={user?.id} otherPartyName={chatUser?.name} otherPartyId={chatUser?.id} />
        )}
      </MainLayout>
    </>
  );
};

export default ManageRide;