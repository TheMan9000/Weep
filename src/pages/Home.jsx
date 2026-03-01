import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import BottomNav from '@/components/BottomNav';
import TripCard from '@/components/TripCard';
import MapView from '@/components/MapView';
import FilterSheet from '@/components/FilterSheet';
import { Search, SlidersHorizontal, Plus, List, Map, X, Sparkles } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';

const mockTrips = [
  {
    id: 1,
    driver: 'Jonas Petraitis',
    occupation: "Developer",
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
    coords: { from: [54.6872, 25.2797], to: [54.8985, 23.9036] },
    preferences: { smoking: false, pets: true, chat: 'chatty', music: true, eco: false, ageRange: ['25-30'], womenOnly: false, disabledFriendly: false, vape: false, iqos: false },
  },
  {
    id: 2,
    driver: 'Ieva Kazlauskaitė',
    occupation: "Marketeer",
    photo: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop',
    from: 'Vilnius',
    to: 'Klaipėda',
    time: '09:00',
    date: 'Tomorrow',
    seats: 2,
    totalSeats: 3,
    price: 15,
    car: 'VW Passat',
    verified: true,
    coords: { from: [54.6872, 25.2797], to: [55.7033, 21.1443] },
    preferences: { smoking: true, pets: false, chat: 'quiet', music: false, eco: true, ageRange: ['30-40'], womenOnly: true, disabledFriendly: false, vape: true, iqos: false },
  },
  {
    id: 3,
    driver: 'Tomas Jankauskas',
    occupation: "Entrepreneur",
    photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop',
    from: 'Kaunas',
    to: 'Vilnius',
    time: '18:00',
    date: 'Today',
    seats: 1,
    totalSeats: 4,
    price: 7,
    car: 'Audi A4',
    verified: false,
    coords: { from: [54.8985, 23.9036], to: [54.6872, 25.2797] },
    preferences: { smoking: false, pets: false, chat: 'any', music: true, eco: false, ageRange: ['30-40', '40+'], womenOnly: false, disabledFriendly: true, vape: false, iqos: true },
  }
];

const mockRideSignals = [
  { id: 1, user: 'Monika', from: 'Vilnius', to: 'Kaunas', time: 'around 15:00', note: 'Flexible timing', coords: { from: [54.6872, 25.2797], to: [54.8985, 23.9036] } },
  { id: 2, user: 'Lukas', from: 'Vilnius', to: 'Panevėžys', time: 'morning', note: 'Need space for a small bag', coords: { from: [54.6872, 25.2797], to: [55.7961, 24.3558] } },
]

const Home = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [fromLocation, setFromLocation] = useState('');
  const [toLocation, setToLocation] = useState('');
  const [view, setView] = useState('list');
  const [isFilterOpen, setFilterOpen] = useState(false);
  const [activeFilters, setActiveFilters] = useState({});

  const handleSearch = () => {
    if (!fromLocation || !toLocation) {
      toast({
        title: 'Please enter locations',
        description: 'Both departure and destination are required',
      });
      return;
    }
    navigate('/find-ride', { state: { from: fromLocation, to: toLocation } });
  };
  
  const getFilterChipText = (key, value) => {
    if (typeof value === 'boolean' && value) return key.charAt(0).toUpperCase() + key.slice(1);
    if (key === 'ageRange' && Array.isArray(value)) return value.join(', ');
    if (key === 'chat' && value !== 'any') return value.charAt(0).toUpperCase() + value.slice(1);
    return null;
  }

  const removeFilter = (key, valueToRemove) => {
    const newFilters = { ...activeFilters };
    if (key === 'ageRange' && Array.isArray(newFilters[key])) {
      newFilters[key] = newFilters[key].filter(v => v !== valueToRemove);
      if (newFilters[key].length === 0) delete newFilters[key];
    } else {
      delete newFilters[key];
    }
    setActiveFilters(newFilters);
  };
  
  const filteredTrips = mockTrips.filter(trip => {
    return Object.entries(activeFilters).every(([key, value]) => {
      if (value === undefined || value === 'any' || (Array.isArray(value) && value.length === 0)) return true;
      if (typeof value === 'boolean') return trip.preferences[key] === value;
      if (key === 'ageRange' && Array.isArray(value)) {
        return value.some(range => trip.preferences.ageRange.includes(range));
      }
      return trip.preferences[key] === value;
    });
  });

  return (
    <>
      <Helmet>
        <title>Home - Weep</title>
        <meta name="description" content="Find your next carpool ride or offer one" />
      </Helmet>
      <div className="min-h-screen bg-[#F2F2F2] pb-24">
        <div className="bg-[#FFD43B] rounded-b-3xl shadow-lg px-6 pt-8 pb-6">
          <h1 className="text-2xl font-bold text-[#1C1C1C] mb-6">Find a ride</h1>
          
          <div className="space-y-3">
            <div className="relative">
              <Input
                placeholder="From"
                value={fromLocation}
                onChange={(e) => setFromLocation(e.target.value)}
                className="rounded-full h-14 bg-white border-none shadow-sm text-base px-6 pr-12"
              />
              <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#1C1C1C]/40" />
            </div>
            
            <div className="relative">
              <Input
                placeholder="To"
                value={toLocation}
                onChange={(e) => setToLocation(e.target.value)}
                className="rounded-full h-14 bg-white border-none shadow-sm text-base px-6 pr-12"
              />
              <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#1C1C1C]/40" />
            </div>

            <div className="flex gap-3">
              <Button
                onClick={handleSearch}
                className="flex-1 bg-[#1C1C1C] text-white hover:bg-[#1C1C1C]/90 rounded-full h-12 font-semibold"
              >
                Search
              </Button>
              <Button
                onClick={() => setFilterOpen(true)}
                variant="outline"
                className="rounded-full h-12 w-12 p-0 bg-white border-none shadow-sm"
              >
                <SlidersHorizontal className="w-5 h-5" />
              </Button>
            </div>
            
            <AnimatePresence>
                {Object.keys(activeFilters).length > 0 && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="flex flex-wrap gap-2 pt-2">
                    {Object.entries(activeFilters).flatMap(([key, value]) => {
                        if (key === 'ageRange' && Array.isArray(value)) {
                            return value.map(v => ({key, value: v}));
                        }
                        return {key, value};
                    }).map(({key, value}, index) => {
                        const chipText = getFilterChipText(key, value);
                        if (!chipText) return null;
                        return (
                            <motion.div key={`${key}-${value}`} layout className="flex items-center gap-1 bg-white/80 rounded-full px-3 py-1 text-xs font-medium text-[#1C1C1C]">
                            <span>{chipText}</span>
                            <button onClick={() => removeFilter(key, value)} className="p-0.5 rounded-full hover:bg-black/10"><X className="w-3 h-3"/></button>
                            </motion.div>
                        )
                    })}
                </motion.div>
                )}
            </AnimatePresence>
          </div>
        </div>
        
        <div className="px-6 mt-6 space-y-6">
          <Tabs value={view} onValueChange={setView} className="w-full">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-[#1C1C1C]">Explore Rides & Requests</h2>
              <TabsList className="bg-white rounded-full p-1 shadow-sm">
                <TabsTrigger value="list" className="rounded-full data-[state=active]:bg-[#FFD43B] p-2 h-auto w-auto">
                  <List className="w-5 h-5" />
                </TabsTrigger>
                <TabsTrigger value="map" className="rounded-full data-[state=active]:bg-[#FFD43B] p-2 h-auto w-auto">
                  <Map className="w-5 h-5" />
                </TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value="list">
              <h3 className="text-lg font-bold text-[#1C1C1C] mb-3">Recommended Trips</h3>
              <div className="space-y-4 mb-6">
                {filteredTrips.map((trip, index) => (
                  <motion.div
                    key={trip.id}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <TripCard trip={trip} />
                  </motion.div>
                ))}
              </div>
              <h3 className="text-lg font-bold text-[#1C1C1C] mt-6 mb-3">People Looking For Rides</h3>
              <div className="space-y-3">
              {mockRideSignals.map((signal) => (
                <div key={signal.id} className="bg-white rounded-2xl p-4 shadow-sm">
                  <p className="font-bold">{signal.user} is looking for a ride:</p>
                  <p className="font-semibold text-lg my-1">{signal.from} → {signal.to}</p>
                  <p className="text-sm text-gray-500">{signal.note}</p>
                  <div className="flex gap-2 mt-3">
                    <Button onClick={() => navigate('/offer-ride')} size="sm" className="flex-1 bg-[#1C1C1C] text-white hover:bg-[#1C1C1C]/90 rounded-full">Offer Ride</Button>
                    <Button onClick={() => navigate(`/chat/${signal.id}`)} size="sm" variant="outline" className="flex-1 rounded-full border-2 border-[#1C1C1C]">Message</Button>
                  </div>
                </div>
              ))}
            </div>
            </TabsContent>
            <TabsContent value="map">
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <MapView trips={filteredTrips} requests={mockRideSignals} />
              </motion.div>
            </TabsContent>
          </Tabs>

          <div>
            <Button
              onClick={() => navigate('/looking-for-ride')}
              variant="outline"
              className="w-full bg-white rounded-2xl h-16 text-lg font-bold text-[#1C1C1C] border-none shadow-md flex items-center justify-center gap-2"
            >
              <Sparkles className="w-6 h-6 text-[#FFD43B]" />
              Looking for a ride?
            </Button>
          </div>
        </div>

        <motion.button
          onClick={() => navigate('/offer-ride')}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="fixed bottom-28 right-6 w-16 h-16 bg-[#1C1C1C] text-white rounded-full shadow-2xl flex items-center justify-center z-20"
        >
          <Plus className="w-8 h-8" />
        </motion.button>
        
        <FilterSheet isOpen={isFilterOpen} setIsOpen={setFilterOpen} activeFilters={activeFilters} setActiveFilters={setActiveFilters} />

        <BottomNav active="home" />
      </div>
    </>
  );
};

export default Home;