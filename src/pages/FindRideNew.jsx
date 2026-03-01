import React, { useState } from 'react';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import MainLayout from '@/components/MainLayout';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import BookingModal from '@/components/BookingModal';
import RideRequestModal from '@/components/RideRequestModal';
import MapView from '@/components/MapView';
import { useRideRequests } from '@/contexts/RideRequestsContext';
import { useTrips } from '@/contexts/TripsContext';
import { Search, MapPin, Calendar, Clock, SlidersHorizontal, Euro, Users, Star, AlertCircle, PlusCircle, List, Map as MapIcon } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/use-toast';

const FindRideNew = () => {
  const { toast } = useToast();
  const { getAllRequests } = useRideRequests();
  const { trips } = useTrips();
  
  const [searchParams, setSearchParams] = useState({ from: '', to: '', date: '', time: '' });
  const [view, setView] = useState('list');
  const [filteredRides, setFilteredRides] = useState(trips);
  const [selectedRide, setSelectedRide] = useState(null);
  const [isBookingModalOpen, setBookingModalOpen] = useState(false);
  const [isRequestModalOpen, setRequestModalOpen] = useState(false);

  React.useEffect(() => {
      handleSearch();
  }, [trips]);

  const handleSearch = () => {
    let results = trips;
    
    if (searchParams.from) {
      results = results.filter(r => r.from.toLowerCase().includes(searchParams.from.toLowerCase()));
    }
    if (searchParams.to) {
      results = results.filter(r => r.to.toLowerCase().includes(searchParams.to.toLowerCase()));
    }
    if (searchParams.date) {
       results = results.filter(r => r.date === searchParams.date);
    }
    
    setFilteredRides(results);
  };

  const handleBookClick = (ride) => {
    setSelectedRide(ride);
    setBookingModalOpen(true);
  };

  const handlePostRequest = () => {
    setRequestModalOpen(true);
  };

  return (
    <>
      <Helmet>
        <title>Find a Ride - Weep</title>
        <meta name="description" content="Search for available carpool rides or post a request" />
      </Helmet>
      <MainLayout>
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-8">
          <h1 className="text-3xl md:text-4xl font-bold text-[#1C1C1C] mb-6 md:mb-8">Find a ride</h1>

          <div className="bg-white rounded-3xl p-6 shadow-md mb-8">
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
              <div>
                <Label className="font-semibold mb-2 flex items-center gap-2">
                  <MapPin className="w-4 h-4" />From
                </Label>
                <Input
                  placeholder="e.g., Vilnius"
                  value={searchParams.from}
                  onChange={(e) => setSearchParams({ ...searchParams, from: e.target.value })}
                  className="rounded-xl h-12 bg-gray-100 border-none"
                />
              </div>

              <div>
                <Label className="font-semibold mb-2 flex items-center gap-2">
                  <MapPin className="w-4 h-4" />To
                </Label>
                <Input
                  placeholder="e.g., Kaunas"
                  value={searchParams.to}
                  onChange={(e) => setSearchParams({ ...searchParams, to: e.target.value })}
                  className="rounded-xl h-12 bg-gray-100 border-none"
                />
              </div>

              <div>
                <Label className="font-semibold mb-2 flex items-center gap-2">
                  <Calendar className="w-4 h-4" />Date
                </Label>
                <Input
                  type="date"
                  value={searchParams.date}
                  onChange={(e) => setSearchParams({ ...searchParams, date: e.target.value })}
                  className="rounded-xl h-12 bg-gray-100 border-none"
                />
              </div>

              <div>
                <Label className="font-semibold mb-2 flex items-center gap-2">
                  <Clock className="w-4 h-4" />Time
                </Label>
                <Input
                  type="time"
                  value={searchParams.time}
                  onChange={(e) => setSearchParams({ ...searchParams, time: e.target.value })}
                  className="rounded-xl h-12 bg-gray-100 border-none"
                />
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                onClick={handleSearch}
                className="flex-1 bg-[#FFD43B] text-[#1C1C1C] hover:bg-[#FFD43B]/90 rounded-full h-12 font-semibold"
              >
                <Search className="w-5 h-5 mr-2" />
                Search
              </Button>
              <Button
                variant="outline"
                className="rounded-full h-12 w-12 p-0 bg-white border-2 border-[#1C1C1C]"
                onClick={() => toast({
                  title: "🚧 Filters not implemented",
                  description: "This feature isn't implemented yet—but don't worry! You can request it in your next prompt! 🚀",
                })}
              >
                <SlidersHorizontal className="w-5 h-5" />
              </Button>
            </div>
          </div>

          <Tabs value={view} onValueChange={setView} className="w-full">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-[#1C1C1C]">
                {filteredRides.length} ride{filteredRides.length !== 1 ? 's' : ''} found
              </h2>
              <TabsList className="bg-white rounded-full p-1 shadow-sm">
                <TabsTrigger value="list" className="rounded-full data-[state=active]:bg-[#FFD43B] p-2">
                  <List className="w-5 h-5" />
                </TabsTrigger>
                <TabsTrigger value="map" className="rounded-full data-[state=active]:bg-[#FFD43B] p-2">
                  <MapIcon className="w-5 h-5" />
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="list" className="mt-0">
              <div className="grid lg:grid-cols-2 gap-6">
                <div className="space-y-6">
                  {filteredRides.length > 0 ? (
                    filteredRides.map((ride, index) => (
                      <motion.div
                        key={ride.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="bg-white rounded-2xl p-4 shadow-md hover:shadow-lg transition-shadow"
                      >
                        <div className="flex items-start gap-4 mb-4">
                          <img src={ride.photo} alt={ride.driver} className="w-14 h-14 rounded-full object-cover" />
                          <div className="flex-1">
                            <h3 className="font-bold text-[#1C1C1C]">{ride.driver}</h3>
                            <div className="flex items-center gap-1 text-sm text-[#1C1C1C]/60">
                              <Star className="w-4 h-4 fill-[#FFD43B] text-[#FFD43B]" />
                              <span>{ride.rating}</span>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2 mb-4">
                          <div className="flex items-center gap-2 text-[#1C1C1C]">
                            <MapPin className="w-4 h-4 text-[#1C1C1C]/60" />
                            <span className="text-sm font-medium">{ride.from} → {ride.to}</span>
                          </div>

                          <div className="flex items-center gap-4 text-sm text-[#1C1C1C]/70">
                            <div className="flex items-center gap-2">
                              <Clock className="w-4 h-4" />
                              <span>{ride.date}, {ride.time}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Users className="w-4 h-4" />
                              <span>{ride.seats} seats</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-[#1C1C1C]/10">
                          <div className="flex items-center gap-2">
                            <Euro className="w-5 h-5 text-[#1C1C1C]/60" />
                            <span className="text-2xl font-bold text-[#1C1C1C]">{ride.price}</span>
                            <span className="text-sm text-[#1C1C1C]/60">per seat</span>
                          </div>
                          <Button
                            onClick={() => handleBookClick(ride)}
                            className="bg-[#FFD43B] text-[#1C1C1C] hover:bg-[#FFD43B]/90 rounded-full h-9 px-6 font-semibold"
                          >
                            Book
                          </Button>
                        </div>
                      </motion.div>
                    ))
                  ) : (
                    <div className="bg-white rounded-2xl p-8 text-center shadow-sm border border-gray-100">
                      <AlertCircle className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                      <h3 className="text-lg font-bold text-[#1C1C1C] mb-1">No rides found</h3>
                      <p className="text-gray-500 mb-6">We couldn't find any rides matching your criteria.</p>
                    </div>
                  )}

                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    className={`rounded-3xl p-6 shadow-lg border-2 ${
                      filteredRides.length === 0 
                        ? 'bg-[#1C1C1C] text-white border-[#1C1C1C]' 
                        : 'bg-blue-50 border-blue-100'
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <div className={`p-3 rounded-full ${
                        filteredRides.length === 0 ? 'bg-[#FFD43B]' : 'bg-blue-100'
                      }`}>
                        <PlusCircle className={`w-6 h-6 ${
                          filteredRides.length === 0 ? 'text-[#1C1C1C]' : 'text-blue-600'
                        }`} />
                      </div>
                      <div>
                        <h3 className={`text-xl font-bold mb-2 ${
                          filteredRides.length === 0 ? 'text-white' : 'text-[#1C1C1C]'
                        }`}>
                          Didn't find a suitable ride?
                        </h3>
                        <p className={`mb-4 ${
                          filteredRides.length === 0 ? 'text-gray-300' : 'text-gray-600'
                        }`}>
                          {filteredRides.length === 0 
                            ? "No rides match your search. You can post your own ride request so drivers can see it and contact you."
                            : "Post a ride request to let drivers know where you want to go."}
                        </p>
                        <Button 
                          onClick={handlePostRequest}
                          className={`rounded-full px-6 py-2 font-bold h-12 ${
                            filteredRides.length === 0 
                              ? 'bg-[#FFD43B] text-[#1C1C1C] hover:bg-[#FFD43B]/90'
                              : 'bg-[#1C1C1C] text-white hover:bg-[#1C1C1C]/90'
                          }`}
                        >
                          Post "Looking for a ride"
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                </div>

                <div className="hidden lg:block sticky top-24 h-fit">
                  <div className="bg-white rounded-3xl overflow-hidden shadow-md h-[600px]">
                     <MapView trips={filteredRides} requests={getAllRequests()} />
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="map" className="mt-0">
              <div className="bg-white rounded-3xl overflow-hidden shadow-md h-[calc(100vh-250px)] min-h-[500px]">
                <MapView trips={filteredRides} requests={getAllRequests()} />
              </div>
            </TabsContent>
          </Tabs>
        </div>

        <BookingModal
          isOpen={isBookingModalOpen}
          onClose={() => setBookingModalOpen(false)}
          ride={selectedRide}
        />
        
        <RideRequestModal
          isOpen={isRequestModalOpen}
          onClose={() => setRequestModalOpen(false)}
          defaultValues={{
            from: searchParams.from,
            to: searchParams.to,
            date: searchParams.date,
            time: searchParams.time
          }}
        />
      </MainLayout>
    </>
  );
};

export default FindRideNew;