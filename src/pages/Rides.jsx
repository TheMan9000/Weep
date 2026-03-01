import React from 'react';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import MainLayout from '@/components/MainLayout';
import { useBookings } from '@/contexts/BookingsContext';
import { useRideRequests } from '@/contexts/RideRequestsContext';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { MapPin, Clock, Users, Euro, Download, Calendar, MessageCircle } from 'lucide-react';

const Rides = () => {
  const { getUpcomingBookings, getPastBookings } = useBookings();
  const { getUserRideRequests } = useRideRequests();
  const { toast } = useToast();

  const upcomingBookings = getUpcomingBookings();
  const pastBookings = getPastBookings();
  const myRequests = getUserRideRequests();

  const handleDownloadReceipt = (bookingId) => {
    toast({
      title: '🚧 PDF receipts coming soon!',
      description: 'Download functionality will be available in the next update',
    });
  };

  const RideCard = ({ booking, isPast = false }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl p-6 shadow-md"
    >
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="font-bold text-lg text-[#1C1C1C] mb-1">{booking.from} → {booking.to}</h3>
          <p className="text-sm text-[#1C1C1C]/60">Driver: {booking.driverName}</p>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
          booking.status === 'upcoming' ? 'bg-green-100 text-green-700' :
          booking.status === 'completed' ? 'bg-blue-100 text-blue-700' :
          'bg-red-100 text-red-700'
        }`}>
          {booking.status === 'upcoming' ? 'Confirmed' : booking.status === 'completed' ? 'Completed' : 'Cancelled'}
        </span>
      </div>

      <div className="space-y-2 mb-4">
        <div className="flex items-center gap-2 text-[#1C1C1C]/70">
          <Calendar className="w-4 h-4" />
          <span className="text-sm">{booking.date} at {booking.time}</span>
        </div>

        <div className="flex items-center gap-2 text-[#1C1C1C]/70">
          <Users className="w-4 h-4" />
          <span className="text-sm">{booking.seats} seat{booking.seats !== 1 ? 's' : ''} booked</span>
        </div>

        <div className="flex items-center gap-2 text-[#1C1C1C]/70">
          <Euro className="w-4 h-4" />
          <span className="text-sm font-semibold">Total: €{booking.totalPrice.toFixed(2)}</span>
        </div>
      </div>

      {isPast && (
        <Button
          onClick={() => handleDownloadReceipt(booking.id)}
          variant="outline"
          className="w-full border-2 border-[#1C1C1C] text-[#1C1C1C] rounded-full h-10 font-semibold"
        >
          <Download className="w-4 h-4 mr-2" />
          Download receipt (PDF)
        </Button>
      )}
    </motion.div>
  );

  const RequestCard = ({ request }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl p-6 shadow-md border border-blue-100"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
             <MessageCircle className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h3 className="font-bold text-lg text-[#1C1C1C] mb-1">{request.from} → {request.to}</h3>
            <p className="text-sm text-[#1C1C1C]/60">You posted this request</p>
          </div>
        </div>
        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-700">
          Request posted
        </span>
      </div>

      <div className="space-y-2 mb-4">
        <div className="flex items-center gap-2 text-[#1C1C1C]/70">
          <Calendar className="w-4 h-4" />
          <span className="text-sm">{request.date} at {request.time}</span>
        </div>

        <div className="flex items-center gap-2 text-[#1C1C1C]/70">
          <Users className="w-4 h-4" />
          <span className="text-sm">{request.seatsNeeded} seat{request.seatsNeeded !== 1 ? 's' : ''} needed</span>
        </div>
        
        {request.note && (
          <div className="mt-3 p-3 bg-gray-50 rounded-lg text-sm text-gray-600 italic">
            "{request.note}"
          </div>
        )}
      </div>
    </motion.div>
  );

  const EmptyState = ({ message }) => (
    <div className="bg-white rounded-2xl p-12 text-center shadow-md">
      <Calendar className="w-16 h-16 text-[#1C1C1C]/20 mx-auto mb-4" />
      <p className="text-[#1C1C1C]/60">{message}</p>
    </div>
  );

  return (
    <>
      <Helmet>
        <title>My Rides - Weep</title>
        <meta name="description" content="View and manage your booked rides and requests" />
      </Helmet>
      <MainLayout>
        <div className="max-w-4xl mx-auto px-6 py-8">
          <h1 className="text-3xl md:text-4xl font-bold text-[#1C1C1C] mb-8">My rides</h1>

          <Tabs defaultValue="upcoming" className="w-full">
            <TabsList className="w-full bg-white rounded-full p-1 shadow-sm mb-8">
              <TabsTrigger
                value="upcoming"
                className="flex-1 rounded-full data-[state=active]:bg-[#FFD43B] data-[state=active]:text-[#1C1C1C]"
              >
                Upcoming
              </TabsTrigger>
              <TabsTrigger
                value="requests"
                className="flex-1 rounded-full data-[state=active]:bg-[#FFD43B] data-[state=active]:text-[#1C1C1C]"
              >
                My Requests
              </TabsTrigger>
              <TabsTrigger
                value="past"
                className="flex-1 rounded-full data-[state=active]:bg-[#FFD43B] data-[state=active]:text-[#1C1C1C]"
              >
                Past
              </TabsTrigger>
            </TabsList>

            <TabsContent value="upcoming" className="space-y-4">
              {upcomingBookings.length > 0 ? (
                upcomingBookings.map(booking => (
                  <RideCard key={booking.id} booking={booking} />
                ))
              ) : (
                <EmptyState message="No upcoming rides. Book your first ride now!" />
              )}
            </TabsContent>

             <TabsContent value="requests" className="space-y-4">
              {myRequests.length > 0 ? (
                myRequests.map(request => (
                  <RequestCard key={request.id} request={request} />
                ))
              ) : (
                <EmptyState message="You haven't posted any ride requests yet." />
              )}
            </TabsContent>

            <TabsContent value="past" className="space-y-4">
              {pastBookings.length > 0 ? (
                pastBookings.map(booking => (
                  <RideCard key={booking.id} booking={booking} isPast />
                ))
              ) : (
                <EmptyState message="No past rides yet" />
              )}
            </TabsContent>
          </Tabs>
        </div>
      </MainLayout>
    </>
  );
};

export default Rides;