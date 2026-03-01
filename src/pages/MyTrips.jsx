import React, { useState } from 'react';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import BottomNav from '@/components/BottomNav';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import TripCard from '@/components/TripCard';

const mockUpcoming = [
  {
    id: 1,
    driver: 'Jonas Petraitis',
    photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop',
    from: 'Vilnius',
    to: 'Kaunas',
    time: '14:30',
    date: 'Today',
    seats: 3,
    totalSeats: 4,
    price: 8,
    car: 'Toyota Corolla',
    verified: true,
    status: 'confirmed'
  }
];

const mockPast = [
  {
    id: 2,
    driver: 'Ieva Kazlauskaitė',
    photo: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop',
    from: 'Kaunas',
    to: 'Vilnius',
    time: '10:00',
    date: 'Yesterday',
    seats: 2,
    totalSeats: 3,
    price: 7,
    car: 'VW Passat',
    verified: true,
    status: 'completed'
  }
];

const MyTrips = () => {
  const [activeTab, setActiveTab] = useState('upcoming');

  return (
    <>
      <Helmet>
        <title>My Trips - Weep</title>
        <meta name="description" content="Manage your carpool reservations" />
      </Helmet>
      <div className="min-h-screen bg-[#F2F2F2] pb-24">
        <div className="bg-[#FFD43B] px-6 py-6 shadow-md">
          <h1 className="text-2xl font-bold text-[#1C1C1C]">My Trips</h1>
        </div>

        <div className="px-6 mt-6">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="w-full bg-white rounded-full p-1 shadow-sm mb-6">
              <TabsTrigger
                value="upcoming"
                className="flex-1 rounded-full data-[state=active]:bg-[#FFD43B] data-[state=active]:text-[#1C1C1C]"
              >
                Upcoming
              </TabsTrigger>
              <TabsTrigger
                value="past"
                className="flex-1 rounded-full data-[state=active]:bg-[#FFD43B] data-[state=active]:text-[#1C1C1C]"
              >
                Past
              </TabsTrigger>
              <TabsTrigger
                value="offered"
                className="flex-1 rounded-full data-[state=active]:bg-[#FFD43B] data-[state=active]:text-[#1C1C1C]"
              >
                Offered
              </TabsTrigger>
            </TabsList>

            <TabsContent value="upcoming" className="space-y-4">
              {mockUpcoming.map((trip, index) => (
                <motion.div
                  key={trip.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <TripCard trip={trip} showStatus />
                </motion.div>
              ))}
            </TabsContent>

            <TabsContent value="past" className="space-y-4">
              {mockPast.map((trip, index) => (
                <motion.div
                  key={trip.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <TripCard trip={trip} showStatus />
                </motion.div>
              ))}
            </TabsContent>

            <TabsContent value="offered" className="space-y-4">
              <div className="text-center py-12 text-[#1C1C1C]/60">
                <p>No offered trips yet</p>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        <BottomNav active="trips" />
      </div>
    </>
  );
};

export default MyTrips;