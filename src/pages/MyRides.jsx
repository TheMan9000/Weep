import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { motion, AnimatePresence } from 'framer-motion';
import MainLayout from '@/components/MainLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { useBookings } from '@/contexts/BookingsContext';
import { useRideRequests } from '@/contexts/RideRequestsContext';
import { useUser } from '@/contexts/UserContext';
import { useTrips } from '@/contexts/TripsContext';
import { supabase } from '@/lib/supabase';
import ChatInterface from '@/components/ChatInterface';
import BookingDetailsModal from '@/components/BookingDetailsModal';
import DriverTripDetailsModal from '@/components/DriverTripDetailsModal';
import RideRequestModal from '@/components/RideRequestModal';
import { format } from "date-fns";
import { Calendar, Clock, Users, MessageCircle, Car, User, ChevronRight, Loader2, ArrowRight, Trash2, Info, Euro, X, Play, Pause } from 'lucide-react';

const RouteWithAvailability = ({ trip, bookings =[] }) => {
    const fullRoute = [trip.origin, ...(trip.stops || []), trip.destination];
    const totalCapacity = trip.seats_total || 4;
    const segmentOccupancy = new Array(fullRoute.length - 1).fill(0);

    bookings.forEach(b => {
        const startIndex = fullRoute.indexOf(b.pickup_location || trip.origin);
        const endIndex = fullRoute.indexOf(b.dropoff_location || trip.destination);
        if (startIndex === -1 || endIndex === -1) return;
        for(let i = startIndex; i < endIndex; i++) {
            if(i < segmentOccupancy.length) segmentOccupancy[i] += b.seats_booked;
        }
    });

    return (
        <div className="relative pl-1 py-2">
            <div className="absolute top-2 bottom-2 left-[5px] w-0.5 bg-gray-200" />
            <div className="flex flex-col gap-3">
                {fullRoute.map((stop, i) => {
                    const isLast = i === fullRoute.length - 1;
                    let dotColor = "bg-yellow-400 border-yellow-400";
                    if(i === 0) dotColor = "bg-green-500 border-green-500";
                    if(isLast) dotColor = "bg-red-500 border-red-500";

                    let availabilityText = null;
                    if (!isLast) {
                        const used = segmentOccupancy[i] || 0;
                        const free = Math.max(0, totalCapacity - used);
                        availabilityText = <div className="ml-5 text-xs text-gray-500 font-medium">↓ {free} seats free to next stop</div>;
                    }

                    return (
                        <div key={i} className="relative z-0">
                            <div className="flex items-center gap-2">
                                <div className={`w-3 h-3 rounded-full border ${dotColor} bg-white flex-shrink-0 z-10`} style={{ backgroundColor: i===0||isLast ? '' : '#FACC15' }} /> 
                                <span className={`text-sm ${i===0||isLast ? 'font-bold text-[#1C1C1C]' : 'text-gray-600'}`}>{stop}</span>
                            </div>
                            {availabilityText}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

const formatTime = (minutes) => {
    if (typeof minutes !== 'number') return 'Any';
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
};

const MyRides = () => {
  const navigate = useNavigate();
  const { user } = useUser();
  const { getUpcomingBookings, getPastBookings, getBookingsForTrip } = useBookings();
  const { deleteTrip } = useTrips();
  const { getUserRideRequests, deleteRideRequest, updateRideRequest } = useRideRequests();
  
  const bookings = getUpcomingBookings();
  const pastBookings = getPastBookings();
  const myRequests = getUserRideRequests();

  const [driverUpcoming, setDriverUpcoming] = useState([]);
  const[driverHistory, setDriverHistory] = useState([]);
  const [loadingTrips, setLoadingTrips] = useState(false);
  
  const [activeTab, setActiveTab] = useState('passenger');
  const[driverSubTab, setDriverSubTab] = useState('upcoming');
  const[passengerSubTab, setPassengerSubTab] = useState('upcoming');

  const [selectedBooking, setSelectedBooking] = useState(null);
  const[selectedDriverTrip, setSelectedDriverTrip] = useState(null);
  const[bookingModalOpen, setBookingModalOpen] = useState(false);
  const [driverModalOpen, setDriverModalOpen] = useState(false);
  const[requestModalOpen, setRequestModalOpen] = useState(false);
  const[requestToEdit, setRequestToEdit] = useState(null);
  const [chatConfig, setChatConfig] = useState({ isOpen: false, tripId: null, driverId: null, otherPartyName: '' });

  useEffect(() => {
    if (!user || activeTab !== 'driver') return;
    const fetchMyDriverTrips = async () => {
      setLoadingTrips(true);
      try {
        const { data: tripsData, error } = await supabase
          .from('trips')
          .select('*')
          .eq('driver_id', user.id)
          .order('date', { ascending: false });

        if (error) throw error;
        
        const now = new Date();
        const upcoming = [];
        const history =[];

        // Enhance with bookings for calc
        const enhanced = await Promise.all(tripsData.map(async t => {
             const bs = await getBookingsForTrip(t.id);
             return { ...t, bookings: bs };
        }));

        enhanced.forEach(trip => {
            const timeStr = trip.time ? trip.time.slice(0, 5) : '00:00';
            const tripDate = new Date(`${trip.date}T${timeStr}:00`);
            if (isNaN(tripDate.getTime()) || tripDate < now) history.push({ ...trip, status: 'completed' });
            else upcoming.push({ ...trip, status: 'upcoming' });
        });

        setDriverUpcoming(upcoming);
        setDriverHistory(history);
      } catch (error) { console.error(error); } finally { setLoadingTrips(false); }
    };
    fetchMyDriverTrips();
  },[user, activeTab]);

  const openChat = (e, tripId, driverId, otherPartyName) => {
    e.stopPropagation(); 
    setChatConfig({ isOpen: true, tripId, driverId, otherPartyName });
  };

  const handleBookingClick = (booking) => {
      setSelectedBooking(booking);
      setBookingModalOpen(true);
  };

  const handleDriverTripClick = (trip) => {
      if (trip.status === 'upcoming') navigate(`/rides/${trip.id}/manage`);
      else { setSelectedDriverTrip(trip); setDriverModalOpen(true); }
  };

  const handleEditRequest = (req) => {
      setRequestToEdit(req);
      setRequestModalOpen(true);
  };

  const handleToggleRequestStatus = (e, req) => {
      e.stopPropagation();
      const newStatus = req.status === 'active' ? 'paused' : 'active';
      updateRideRequest(req.id, { status: newStatus });
  };

  const handleDeleteRequest = (e, id) => {
      e.stopPropagation();
      deleteRideRequest(id);
  };

  return (
    <>
      <Helmet><title>My Rides - Weep</title></Helmet>
      <MainLayout>
        <div className="max-w-4xl mx-auto px-4 md:px-6 py-6 pb-24">
          <h1 className="text-3xl font-bold text-[#1C1C1C] mb-6">My rides</h1>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="w-full grid grid-cols-2 bg-gray-100 p-1 rounded-2xl mb-8">
              <TabsTrigger value="passenger" className="rounded-xl py-3 font-bold">Passenger</TabsTrigger>
              <TabsTrigger value="driver" className="rounded-xl py-3 font-bold">Driver</TabsTrigger>
            </TabsList>

            <TabsContent value="passenger">
               <Tabs value={passengerSubTab} onValueChange={setPassengerSubTab}>
                 <TabsList className="bg-transparent p-0 mb-4 justify-start w-full border-b border-gray-100">
                    <TabsTrigger value="upcoming" className="rounded-full border px-4 py-2 text-xs font-bold data-[state=active]:bg-black data-[state=active]:text-white">Upcoming</TabsTrigger>
                    <TabsTrigger value="requests" className="rounded-full border px-4 py-2 text-xs font-bold data-[state=active]:bg-black data-[state=active]:text-white ml-2">My Requests</TabsTrigger>
                    <TabsTrigger value="history" className="rounded-full border px-4 py-2 text-xs font-bold data-[state=active]:bg-black data-[state=active]:text-white ml-2">History</TabsTrigger>
                 </TabsList>
                 <TabsContent value="upcoming">
                    {bookings.length > 0 ? bookings.map(booking => (
                        <div key={booking.id} onClick={() => handleBookingClick(booking)} className="bg-white rounded-2xl p-5 mb-4 shadow-sm border border-gray-100 cursor-pointer hover:border-yellow-400 transition-all">
                             <div className="flex justify-between items-start mb-3">
                                 <h3 className="font-bold text-lg flex items-center gap-2">
                                    {booking.pickup} <ArrowRight className="w-4 h-4 text-gray-400"/> {booking.dropoff}
                                 </h3>
                                 <span className="text-green-600 text-xs bg-green-50 px-2 py-1 rounded-full font-bold">Confirmed</span>
                             </div>
                             <p className="text-sm text-gray-500 mb-3">Driver: {booking.driverName}</p>
                             <div className="flex gap-3 text-sm text-gray-600 mb-4 bg-gray-50 p-3 rounded-xl">
                                <span><Calendar className="w-3 h-3 inline"/> {booking.date}</span>
                                <span><Clock className="w-3 h-3 inline"/> {booking.time?.slice(0, 5)}</span>
                                <span><Users className="w-3 h-3 inline"/> {booking.seats}</span>
                                <span><Euro className="w-3 h-3 inline"/> {booking.totalPrice}</span>
                             </div>
                             <div className="flex gap-3">
                                <Button variant="outline" className="flex-1 rounded-xl" onClick={(e) => openChat(e, booking.trip_id, booking.driverId, booking.driverName)}>
                                    <MessageCircle className="w-4 h-4 mr-2" /> Chat
                                </Button>
                                <Button className="flex-1 rounded-xl bg-[#1C1C1C] text-white hover:bg-[#1C1C1C]/90">
                                    <Info className="w-4 h-4 mr-2" /> Details
                                </Button>
                             </div>
                        </div>
                    )) : <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-gray-200 text-gray-400">No upcoming rides.</div>}
                 </TabsContent>
                 <TabsContent value="requests">
                    {myRequests.length > 0 ? myRequests.map(req => (
                        <div key={req.id} className="bg-white rounded-2xl p-5 mb-4 shadow-sm border border-gray-100">
                            <div className="flex justify-between items-start mb-2">
                               <h3 className="font-bold text-lg flex items-center gap-2">
                                   {req.from} <ArrowRight className="w-4 h-4 text-gray-400"/> {req.to}
                               </h3>
                               <span className={`text-xs px-2 py-1 rounded-full font-bold ${
                                  req.status === 'active' ? 'bg-blue-50 text-blue-600' :
                                  req.status === 'paused' ? 'bg-gray-100 text-gray-600' :
                                  req.status === 'fulfilled' ? 'bg-green-50 text-green-600' :
                                  'bg-red-50 text-red-600'
                               }`}>
                                  {req.status === 'active' ? 'Active' :
                                   req.status === 'paused' ? 'Paused' :
                                   req.status === 'fulfilled' ? 'Fulfilled' : 'Expired'}
                               </span>
                            </div>
                            <div className="flex flex-wrap gap-3 text-sm text-gray-600 mb-4 bg-gray-50 p-3 rounded-xl">
                                <span><Calendar className="w-3 h-3 inline mr-1"/>
                                   {req.dateRange?.from ? format(new Date(req.dateRange.from), "MMM dd") : 'Any'}
                                   {req.dateRange?.to ? ` - ${format(new Date(req.dateRange.to), "MMM dd")}` : ''}
                                </span>
                                <span><Clock className="w-3 h-3 inline mr-1"/>
                                   {req.timeRange ? `${formatTime(req.timeRange[0])} - ${formatTime(req.timeRange[1])}` : 'Any'}
                                </span>
                                <span><Users className="w-3 h-3 inline mr-1"/> {req.seatsNeeded}</span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                               <Button variant="outline" className="flex-1 rounded-xl" onClick={() => handleEditRequest(req)}>
                                   Edit
                               </Button>
                               {(req.status === 'active' || req.status === 'paused') && (
                                  <Button variant="outline" className="flex-1 rounded-xl" onClick={(e) => handleToggleRequestStatus(e, req)}>
                                      {req.status === 'active' ? <Pause className="w-4 h-4 mr-2" /> : <Play className="w-4 h-4 mr-2" />}
                                      {req.status === 'active' ? 'Pause' : 'Resume'}
                                  </Button>
                               )}
                               <Button variant="ghost" className="flex-1 rounded-xl text-red-600 hover:text-red-700 hover:bg-red-50" onClick={(e) => handleDeleteRequest(e, req.id)}>
                                   <Trash2 className="w-4 h-4 mr-2" /> Delete
                               </Button>
                            </div>
                        </div>
                    )) : <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-gray-200 text-gray-400">No active requests.</div>}
                 </TabsContent>
                 <TabsContent value="history">
                    {pastBookings.length > 0 ? pastBookings.map(booking => (
                        <div key={booking.id} onClick={() => handleBookingClick(booking)} className="bg-white rounded-2xl p-5 mb-4 shadow-sm border border-gray-100 cursor-pointer">
                             <div className="flex justify-between items-center mb-2">
                                <h3 className="font-bold text-lg flex items-center gap-2 text-gray-500">
                                  {booking.pickup} <ArrowRight className="w-4 h-4"/> {booking.dropoff}
                                </h3>
                                <span className="bg-gray-100 text-gray-500 text-xs px-2 py-1 rounded-full font-bold">Completed</span>
                             </div>
                             <p className="text-sm text-gray-400">{booking.date}</p>
                        </div>
                    )) : <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-gray-200 text-gray-400">No history available.</div>}
                 </TabsContent>
               </Tabs>
            </TabsContent>

            <TabsContent value="driver">
                <Tabs value={driverSubTab} onValueChange={setDriverSubTab}>
                     <TabsList className="bg-transparent p-0 mb-4 justify-start w-full border-b border-gray-100">
                        <TabsTrigger value="upcoming" className="rounded-full border px-4 py-2 text-xs font-bold data-[state=active]:bg-black data-[state=active]:text-white">Upcoming</TabsTrigger>
                        <TabsTrigger value="history" className="rounded-full border px-4 py-2 text-xs font-bold data-[state=active]:bg-black data-[state=active]:text-white ml-2">History</TabsTrigger>
                     </TabsList>
                     <TabsContent value="upcoming">
                        {loadingTrips ? <Loader2 className="w-8 h-8 animate-spin mx-auto"/> : (
                            driverUpcoming.length > 0 ? driverUpcoming.map(trip => (
                                <div key={trip.id} onClick={() => navigate(`/rides/${trip.id}/manage`)} className="bg-white rounded-2xl p-5 mb-4 shadow-sm border border-gray-100 cursor-pointer hover:border-yellow-400 transition-all">
                                    <div className="flex justify-between items-start">
                                        <div className="flex-1">
                                            <RouteWithAvailability trip={trip} bookings={trip.bookings} />
                                            <div className="mt-3 flex gap-3 text-sm text-gray-500 pl-1">
                                                <span><Calendar className="w-3 h-3 inline"/> {trip.date}</span>
                                                <span><Clock className="w-3 h-3 inline"/> {trip.time?.slice(0, 5)}</span>
                                            </div>
                                        </div>
                                        <ChevronRight className="text-gray-300" />
                                    </div>
                                </div>
                            )) : <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-gray-200 text-gray-400">No upcoming trips offered.</div>
                        )}
                     </TabsContent>
                     <TabsContent value="history">
                        {driverHistory.length > 0 ? driverHistory.map(trip => (
                            <div key={trip.id} onClick={() => handleDriverTripClick(trip)} className="bg-white rounded-2xl p-5 mb-4 shadow-sm border border-gray-100 cursor-pointer">
                                <div className="flex justify-between items-center">
                                    <h3 className="font-bold text-gray-500">{trip.origin} → {trip.destination}</h3>
                                    <span className="bg-gray-100 text-gray-500 text-xs px-2 py-1 rounded-full font-bold">Ended</span>
                                </div>
                                <p className="text-sm text-gray-400 mt-1">{trip.date}</p>
                            </div>
                        )) : <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-gray-200 text-gray-400">No past trips.</div>}
                     </TabsContent>
                </Tabs>
            </TabsContent>
         </Tabs>
      </div>
      
      <BookingDetailsModal isOpen={bookingModalOpen} onClose={() => setBookingModalOpen(false)} booking={selectedBooking} />
      <DriverTripDetailsModal isOpen={driverModalOpen} onClose={() => setDriverModalOpen(false)} trip={selectedDriverTrip} />
      <ChatInterface isOpen={chatConfig.isOpen} onClose={() => setChatConfig({ ...chatConfig, isOpen: false })} tripId={chatConfig.tripId} driverId={chatConfig.driverId} otherPartyName={chatConfig.otherPartyName} />
      <RideRequestModal
          isOpen={requestModalOpen}
          onClose={() => setRequestModalOpen(false)}
          isEditMode={true}
          existingRequest={requestToEdit}
      />
    </MainLayout>
    </>
  );
};

export default MyRides;