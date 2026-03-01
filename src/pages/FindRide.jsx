import React, { useState, useEffect, useMemo } from 'react';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion'; // Restored Import
import MainLayout from '@/components/MainLayout';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Search, List, Map as MapIcon, ChevronLeft, ChevronRight, AlertCircle, PlusCircle, MapPin, Loader2, Crosshair, ArrowUpDown, X, Calendar as CalendarIcon, History } from 'lucide-react';
import { format } from "date-fns";
import { enUS } from "date-fns/locale"; 
import BookingModal from '@/components/BookingModal';
import RideRequestModal from '@/components/RideRequestModal';
import MapView from '@/components/MapView';
import { useTrips } from '@/contexts/TripsContext';
import { useRideRequests } from '@/contexts/RideRequestsContext';
import { useToast } from '@/components/ui/use-toast';
import { useUser } from '@/contexts/UserContext';
import { useBookings } from '@/contexts/BookingsContext';
import { CityAutocomplete } from '@/components/ui/city-autocomplete';
import TripCard from '@/components/TripCard';
import ChatInterface from '@/components/ChatInterface';
import { useLocation } from 'react-router-dom';
import { findNearestCity, findNearestLocationWithTrips } from '@/lib/utils';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';

// Helper to convert slider value (0-1440 minutes) to HH:MM format
const formatTime = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
};

const FindRide = () => {
  const { trips, loading: tripsLoading } = useTrips();
  const { getAllRequests } = useRideRequests();
  const { bookings } = useBookings(); 
  const { toast } = useToast();
  const { user, requireAuth } = useUser();
  const location = useLocation();
  
  // -- Search State --
  const [searchParams, setSearchParams] = useState({ 
    from: location.state?.from || '', 
    to: location.state?.to || '', 
    date: undefined, // { from: Date, to: Date }
    timeRange:[0, 1439], // Actual filter value
    priceRange: [0, 50]   // Actual filter value
  });

  // -- Local Slider State (For smooth UI) --
  const[localTimeRange, setLocalTimeRange] = useState([0, 1439]);
  const [localPriceRange, setLocalPriceRange] = useState([0, 50]);

  const [maxPriceLimit, setMaxPriceLimit] = useState(50);
  const [quickLinks, setQuickLinks] = useState([]);
  const [filteredTrips, setFilteredTrips] = useState([]);
  const [view, setView] = useState('list');
  const[selectedRide, setSelectedRide] = useState(null);
  const [highlightedTrip, setHighlightedTrip] = useState(null);
  const [isBookingModalOpen, setBookingModalOpen] = useState(false);
  const[isRequestModalOpen, setRequestModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(15);
  const[chatConfig, setChatConfig] = useState({ isOpen: false, tripId: null, driverId: null, otherPartyName: '' });
  
  const [locationDetected, setLocationDetected] = useState(false);
  const[isLocating, setIsLocating] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);

  // 1. Initial Load & Adaptive Price Calculation
  useEffect(() => {
    setFilteredTrips(trips);
    
    if (trips.length > 0) {
        const highestPrice = Math.max(...trips.map(t => parseFloat(t.price) || 0));
        const newMax = Math.ceil(highestPrice / 5) * 5; // Round up to nearest 5
        const safeMax = Math.max(newMax, 10); // Minimum of 10 eur visual max
        
        setMaxPriceLimit(safeMax);
        
        setLocalPriceRange(prev => [prev[0], safeMax]);
        setSearchParams(prev => ({ ...prev, priceRange:[prev.priceRange[0], safeMax] }));
    }
  }, [trips]);

  // 2. Generate Quick Links
  useEffect(() => {
    const history =[];
    try {
        const savedSearches = JSON.parse(localStorage.getItem('weep_recent_searches') || '[]');
        savedSearches.slice(0, 2).forEach(s => history.push({ type: 'search', name: s }));
    } catch (e) {}

    if (bookings) {
        const recentPickups = [...new Set(bookings.map(b => b.pickup).filter(Boolean))];
        recentPickups.slice(0, 2).forEach(p => {
            if (!history.find(h => h.name === p)) {
                history.push({ type: 'ride', name: p });
            }
        });
    }
    setQuickLinks(history.slice(0, 4));
  }, [bookings]);

  // 3. Location Detection
  const detectSmartLocation = (coords) => {
      const simpleNearest = findNearestCity(coords.latitude, coords.longitude);
      const hasTrips = trips.some(t => 
          t.from.toLowerCase() === simpleNearest?.toLowerCase() || 
          (t.stops && t.stops.some(s => s.toLowerCase() === simpleNearest?.toLowerCase()))
      );

      if (hasTrips && simpleNearest) {
          setSearchParams(prev => ({ ...prev, from: simpleNearest }));
          setLocationDetected(true);
          toast({ description: `📍 Found trips near ${simpleNearest}` });
      } else {
          const smartLocation = findNearestLocationWithTrips(coords.latitude, coords.longitude, trips);
          if (smartLocation) {
              setSearchParams(prev => ({ ...prev, from: smartLocation }));
              setLocationDetected(true);
              toast({ title: "Smart Location", description: `Found nearest active rides from ${smartLocation}.` });
          } else if (simpleNearest) {
              setSearchParams(prev => ({ ...prev, from: simpleNearest }));
              setLocationDetected(true);
              toast({ description: `📍 Located near ${simpleNearest}` });
          } else {
              toast({ variant: "destructive", title: "Location Failed", description: "No supported cities found nearby." });
          }
      }
  };

  useEffect(() => {
    if (tripsLoading) return;
    if (!searchParams.from && !location.state?.from && !locationDetected && "geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => detectSmartLocation(position.coords),
        () => {}, { timeout: 5000 }
      );
    }
  },[location.state, locationDetected, searchParams.from, trips, tripsLoading]);

  const handleLocateMe = () => {
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
        (position) => {
            setIsLocating(false);
            detectSmartLocation(position.coords);
        },
        (error) => {
            setIsLocating(false);
            toast({ variant: "destructive", title: "Location Failed", description: "Could not access location." });
        },
        { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // 4. Search & Filter Logic
  useEffect(() => {
    setCurrentPage(1);
    
    if (searchParams.from) {
        const currentHistory = JSON.parse(localStorage.getItem('weep_recent_searches') || '[]');
        const newHistory =[searchParams.from, ...currentHistory.filter(s => s !== searchParams.from)].slice(0, 5);
        localStorage.setItem('weep_recent_searches', JSON.stringify(newHistory));
    }

    const results = trips.filter(r => {
      const fromQuery = searchParams.from?.toLowerCase().trim();
      const toQuery = searchParams.to?.toLowerCase().trim();
      const fullPath = [r.from, ...(r.stops || []), r.to].map(city => city.toLowerCase());
      
      let fromIndex = -1;
      let toIndex = -1;

      if (fromQuery) {
          fromIndex = fullPath.findIndex(city => city.includes(fromQuery));
          if (fromIndex === -1) return false;
      }
      if (toQuery) {
          toIndex = fullPath.findIndex(city => city.includes(toQuery));
          if (toIndex === -1) return false;
      }
      if (fromQuery && toQuery && fromIndex >= toIndex) return false;

      // Date Range Match
      if (searchParams.date?.from) {
          const tripDate = new Date(r.date);
          const fromDate = new Date(searchParams.date.from);
          tripDate.setHours(0,0,0,0);
          fromDate.setHours(0,0,0,0);
          
          if (tripDate < fromDate) return false;
          if (searchParams.date.to) {
              const toDate = new Date(searchParams.date.to);
              toDate.setHours(0,0,0,0);
              if (tripDate > toDate) return false;
          }
      }

      // Time Range
      const [h, m] = (r.time || "00:00").split(':').map(Number);
      const totalMin = h * 60 + m;
      if (totalMin < searchParams.timeRange[0] || totalMin > searchParams.timeRange[1]) return false;

      // Price Range
      if (r.price < searchParams.priceRange[0] || r.price > searchParams.priceRange[1]) return false;

      return true;
    });

    setFilteredTrips(results);
  }, [searchParams, trips]);

  const swapLocations = () => {
    setSearchParams(prev => ({ ...prev, from: prev.to, to: prev.from }));
  };

  const clearFilters = () => {
    setSearchParams({
      from: '',
      to: '',
      date: undefined,
      timeRange: [0, 1439],
      priceRange: [0, maxPriceLimit]
    });
    setLocalTimeRange([0, 1439]);
    setLocalPriceRange([0, maxPriceLimit]);
  };

  const handleBookClick = (ride, pickupCity = null) => {
    requireAuth(() => {
        const rideWithContext = pickupCity ? { ...ride, pickup: pickupCity } : ride;
        setSelectedRide(rideWithContext);
        setBookingModalOpen(true);
    });
  };

  const handleChatClick = (ride) => {
    requireAuth(() => {
        setChatConfig({ isOpen: true, tripId: ride.id, driverId: ride.driverId, otherPartyName: ride.driver });
    });
  };

  const handleCardClickCapture = (e, ride) => {
    if (e.target.closest('button')) return;
    e.stopPropagation();
    setHighlightedTrip(prev => prev?.id === ride.id ? null : ride);
  };

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentTrips = filteredTrips.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredTrips.length / itemsPerPage);

  const PaginationBar = () => {
    if (filteredTrips.length === 0) return null;
    return (
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-4 bg-gray-50/50 rounded-xl px-4 border border-gray-100">
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-500 font-medium">Rows per page:</span>
          <Select value={itemsPerPage.toString()} onValueChange={(val) => { setItemsPerPage(Number(val)); setCurrentPage(1); }}>
            <SelectTrigger className="w-[70px] h-9 bg-white"><SelectValue placeholder={itemsPerPage} /></SelectTrigger>
            <SelectContent>
              <SelectItem value="15">15</SelectItem>
              <SelectItem value="30">30</SelectItem>
              <SelectItem value="50">50</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500 font-medium mr-2">Page {currentPage} of {totalPages || 1}</span>
          <Button variant="outline" size="icon" className="h-9 w-9 rounded-full bg-white" onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))} disabled={currentPage === 1}><ChevronLeft className="w-4 h-4" /></Button>
          <Button variant="outline" size="icon" className="h-9 w-9 rounded-full bg-white" onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))} disabled={currentPage === totalPages || totalPages === 0}><ChevronRight className="w-4 h-4" /></Button>
        </div>
      </div>
    );
  };

  return (
    <>
      <Helmet><title>Find a Ride - Weep</title></Helmet>
      <MainLayout>
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-6">
          <h1 className="text-3xl font-bold text-[#1C1C1C] mb-6">Find a ride</h1>

          <div className="bg-white rounded-3xl p-6 shadow-md mb-8 border border-gray-100">
            
            {/* 1. Locations Row */}
            <div className="grid grid-cols-[1fr_auto_1fr] gap-4 items-end mb-4">
              
              {/* FROM INPUT */}
              <div className="w-full relative">
                <div className="flex justify-between items-center h-6 mb-1">
                   <Label className="flex items-center gap-2">From {locationDetected && <MapPin className="w-3 h-3 text-green-500 animate-pulse" />}</Label>
                   <button onClick={handleLocateMe} disabled={isLocating} className="text-[10px] uppercase font-bold text-blue-600 flex items-center gap-1 hover:underline">
                      {isLocating ? <Loader2 className="w-3 h-3 animate-spin"/> : <Crosshair className="w-3 h-3"/>} Locate
                   </button>
                </div>
                <div className="relative">
                    <CityAutocomplete 
                        placeholder="Start City" 
                        value={searchParams.from} 
                        onChange={(val) => setSearchParams({ ...searchParams, from: val })} 
                        className={`rounded-xl h-12 pr-8 border-none ${locationDetected ? 'bg-green-50/50' : 'bg-gray-100'}`} 
                    />
                    {searchParams.from && (
                        <button onClick={() => setSearchParams(p => ({...p, from: ''}))} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                            <X className="w-4 h-4" />
                        </button>
                    )}
                </div>
                
                {/* Quick Links */}
                {quickLinks.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2 absolute top-full left-0 w-full z-10">
                        {quickLinks.map((item, idx) => (
                            <button 
                                key={idx} 
                                onClick={() => setSearchParams(p => ({...p, from: item.name}))}
                                className={cn(
                                    "text-xs hover:underline px-2 py-0.5 rounded-md flex items-center gap-1 shadow-sm border border-gray-100",
                                    item.type === 'ride' ? "bg-white text-green-700" : "bg-white text-gray-600"
                                )}
                            >
                                {item.type === 'ride' ? <History className="w-3 h-3" /> : <Search className="w-3 h-3" />}
                                {item.name}
                            </button>
                        ))}
                    </div>
                )}
              </div>

              {/* SWAP BUTTON */}
              <button onClick={swapLocations} className="bg-gray-100 hover:bg-gray-200 p-2 rounded-full shadow-sm mb-[6px] transition-colors">
                <ArrowUpDown className="w-5 h-5 text-gray-600" />
              </button>

              {/* TO INPUT */}
              <div className="w-full relative">
                <div className="flex items-center h-6 mb-1">
                    <Label>To</Label>
                </div>
                <div className="relative">
                    <CityAutocomplete 
                        placeholder="Destination" 
                        value={searchParams.to} 
                        onChange={(val) => setSearchParams({ ...searchParams, to: val })} 
                        className="rounded-xl h-12 bg-gray-100 border-none pr-8" 
                    />
                     {searchParams.to && (
                        <button onClick={() => setSearchParams(p => ({...p, to: ''}))} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                            <X className="w-4 h-4" />
                        </button>
                    )}
                </div>
              </div>
            </div>

            <hr className="my-8 border-gray-100"/>

            {/* 2. Date & Filters Row */}
            <div className="grid md:grid-cols-3 gap-8 mb-8">
                {/* Date Range Picker */}
                <div className="space-y-3">
                    <Label>Travel Dates</Label>
                    <div className="relative">
                        <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
                            <PopoverTrigger asChild>
                                <Button
                                    variant={"outline"}
                                    className={cn(
                                        "w-full justify-start text-left font-normal h-12 rounded-xl bg-gray-100 border-none pr-8",
                                        !searchParams.date && "text-muted-foreground"
                                    )}
                                >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {searchParams.date?.from ? (
                                        searchParams.date.to ? (
                                            <>
                                                {format(searchParams.date.from, "LLL dd", { locale: enUS })} -{" "}
                                                {format(searchParams.date.to, "LLL dd", { locale: enUS })}
                                            </>
                                        ) : (
                                            format(searchParams.date.from, "LLL dd", { locale: enUS })
                                        )
                                    ) : (
                                        <span>Select a date</span>
                                    )}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0 border-none shadow-xl rounded-2xl" align="start">
                                <Calendar
                                    selected={searchParams.date}
                                    onSelect={(val) => setSearchParams({ ...searchParams, date: val })}
                                />
                                <div className="p-3 bg-white border-t rounded-b-2xl flex gap-2">
                                    <Button 
                                        variant="outline"
                                        className="flex-1 rounded-xl h-12 font-bold text-lg border-gray-200"
                                        onClick={() => {
                                            setSearchParams(p => ({...p, date: undefined}));
                                            setIsCalendarOpen(false);
                                        }}
                                    >
                                        Clear
                                    </Button>
                                    <Button 
                                        className="flex-1 bg-[#1C1C1C] hover:bg-[#1C1C1C]/90 text-white rounded-xl h-12 font-bold text-lg"
                                        onClick={() => setIsCalendarOpen(false)}
                                    >
                                        Done
                                    </Button>
                                </div>
                            </PopoverContent>
                        </Popover>
                        {searchParams.date && (
                            <button 
                                onClick={(e) => {
                                    e.stopPropagation();
                                    e.preventDefault();
                                    setSearchParams(p => ({...p, date: undefined}));
                                }} 
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 z-10"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                </div>

                {/* Time Range Slider */}
                <div className="space-y-3">
                    <div className="flex justify-between">
                        <Label>Time</Label>
                        <span className="text-xs font-mono text-gray-500 bg-gray-100 px-2 rounded font-bold">
                            {formatTime(localTimeRange[0])} - {formatTime(localTimeRange[1])}
                        </span>
                    </div>
                    <Slider 
                        defaultValue={[0, 1439]} 
                        max={1439} 
                        step={1} 
                        value={localTimeRange}
                        onValueChange={setLocalTimeRange}
                        onValueCommit={(val) => setSearchParams(prev => ({...prev, timeRange: val}))}
                        className="py-2"
                    />
                </div>

                {/* Price Range Slider */}
                <div className="space-y-3">
                    <div className="flex justify-between">
                        <Label>Price</Label>
                        <span className="text-xs font-mono text-gray-500 bg-gray-100 px-2 rounded font-bold">
                            €{localPriceRange[0]} - €{localPriceRange[1]}
                        </span>
                    </div>
                    <Slider 
                        defaultValue={[0, 50]} 
                        max={maxPriceLimit} 
                        step={1} 
                        value={localPriceRange}
                        onValueChange={setLocalPriceRange}
                        onValueCommit={(val) => setSearchParams(prev => ({...prev, priceRange: val}))}
                        className="py-2"
                    />
                </div>
            </div>

            <Button 
                onClick={() => setSearchParams({...searchParams})}
                className="w-full bg-[#FFD43B] text-[#1C1C1C] hover:bg-[#FFD43B]/90 rounded-full font-bold text-lg h-12 shadow-md mt-4"
            >
                <Search className="w-5 h-5 mr-2" /> Search Rides
            </Button>
          </div>

          <Tabs value={view} onValueChange={setView} className="w-full">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-[#1C1C1C]">{filteredTrips.length} ride{filteredTrips.length !== 1 ? 's' : ''} available</h2>
              <TabsList className="bg-white rounded-full p-1 shadow-sm">
                <TabsTrigger value="list" className="rounded-full data-[state=active]:bg-[#FFD43B] p-2 px-4"><List className="w-4 h-4 mr-2" /> List</TabsTrigger>
                <TabsTrigger value="map" className="rounded-full data-[state=active]:bg-[#FFD43B] p-2 px-4"><MapIcon className="w-4 h-4 mr-2" /> Map</TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="list" className="mt-0">
              <PaginationBar />
              <div className="grid lg:grid-cols-2 gap-6 mt-4">
                <div className="space-y-4">
                  {currentTrips.length > 0 ? (
                    currentTrips.map((ride, index) => {
                        const isOwner = user && user.id === ride.driverId;
                        const isBooked = bookings.some(b => b.trip_id === ride.id || b.id === ride.id);
                        const isHighlighted = highlightedTrip?.id === ride.id;

                        return (
                            <motion.div 
                                key={ride.id} 
                                initial={{ opacity: 0, y: 20 }} 
                                animate={{ opacity: 1, y: 0 }} 
                                transition={{ delay: index * 0.05 }}
                                onClickCapture={(e) => handleCardClickCapture(e, ride)}
                                className={`rounded-2xl transition-all border-2 ${isHighlighted ? 'border-[#FFD43B] scale-[1.02] shadow-xl z-10' : 'border-transparent'}`}
                            >
                                <TripCard 
                                    trip={ride} 
                                    onBook={() => handleBookClick(ride)}
                                    onChat={() => handleChatClick(ride)} 
                                    isOwner={isOwner}
                                    isBooked={isBooked}
                                />
                            </motion.div>
                        );
                    })
                  ) : (
                    <div className="bg-white rounded-2xl p-8 text-center border border-gray-100">
                      <AlertCircle className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                      <h3 className="text-lg font-bold mb-2">No rides found</h3>
                      <p className="text-gray-500">Try adjusting your filters.</p>
                      <Button onClick={clearFilters} variant="link">Clear Filters</Button>
                    </div>
                  )}

                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    className={`rounded-3xl p-6 shadow-lg border-2 ${
                      currentTrips.length === 0 
                        ? 'bg-[#1C1C1C] text-white border-[#1C1C1C]' 
                        : 'bg-blue-50 border-blue-100'
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <div className={`p-3 rounded-full ${
                        currentTrips.length === 0 ? 'bg-[#FFD43B]' : 'bg-blue-100'
                      }`}>
                        <PlusCircle className={`w-6 h-6 ${
                          currentTrips.length === 0 ? 'text-[#1C1C1C]' : 'text-blue-600'
                        }`} />
                      </div>
                      <div>
                        <h3 className={`text-xl font-bold mb-2 ${
                          currentTrips.length === 0 ? 'text-white' : 'text-[#1C1C1C]'
                        }`}>
                          Didn't find a suitable ride?
                        </h3>
                        <p className={`mb-4 ${
                          currentTrips.length === 0 ? 'text-gray-300' : 'text-gray-600'
                        }`}>
                          Post a ride request to let drivers know where you want to go.
                        </p>
                        <Button 
                          onClick={() => requireAuth(() => setRequestModalOpen(true))}
                          className={`rounded-full px-6 py-2 font-bold h-12 ${
                            currentTrips.length === 0 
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
                <div className="hidden lg:block h-[600px] sticky top-24">
                   <div className="h-full rounded-3xl overflow-hidden shadow-lg">
                       <MapView 
                           trips={currentTrips} 
                           requests={getAllRequests()} 
                           selectedTrip={highlightedTrip}
                           onBook={handleBookClick}
                           onChat={handleChatClick}
                       />
                   </div>
                </div>
              </div>
              <div className="mt-6"><PaginationBar /></div>
            </TabsContent>

            <TabsContent value="map" className="mt-0">
               <div className="h-[calc(100vh-250px)] min-h-[500px] rounded-3xl overflow-hidden shadow-lg relative z-0">
                  <MapView 
                    trips={filteredTrips} 
                    requests={getAllRequests()} 
                    selectedTrip={highlightedTrip}
                    onBook={handleBookClick}
                    onChat={handleChatClick}
                  />
               </div>
            </TabsContent>
          </Tabs>
        </div>

        <BookingModal isOpen={isBookingModalOpen} onClose={() => setBookingModalOpen(false)} ride={selectedRide} />
        <RideRequestModal isOpen={isRequestModalOpen} onClose={() => setRequestModalOpen(false)} defaultValues={{ from: searchParams.from, to: searchParams.to, date: searchParams.date?.from ? format(searchParams.date.from, 'yyyy-MM-dd') : '', time: '' }} />
        
        <ChatInterface 
            isOpen={chatConfig.isOpen} 
            onClose={() => setChatConfig({ ...chatConfig, isOpen: false })} 
            tripId={chatConfig.tripId} 
            driverId={chatConfig.driverId} 
            otherPartyName={chatConfig.otherPartyName} 
        />
      </MainLayout>
    </>
  );
};

export default FindRide;