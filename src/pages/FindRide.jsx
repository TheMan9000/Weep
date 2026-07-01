import React, { useState, useEffect, useMemo } from 'react';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion'; 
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
import { findNearestCity, findNearestLocationWithTrips, getDistanceFromLatLonInKm } from '@/lib/utils'; // <-- Importuotas getDistanceFromLatLonInKm
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';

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
  
  const [searchParams, setSearchParams] = useState({ 
    from: location.state?.from || '', 
    to: location.state?.to || '', 
    date: undefined, 
    timeRange:[0, 1439], 
    priceRange: [0, 50]   
  });

  const[localTimeRange, setLocalTimeRange] = useState([0, 1439]);
  const [localPriceRange, setLocalPriceRange] = useState([0, 50]);

  const [maxPriceLimit, setMaxPriceLimit] = useState(50);
  const [filteredTrips, setFilteredTrips] = useState([]);
  const [view, setView] = useState('list');
  const[selectedRide, setSelectedRide] = useState(null);
  const [highlightedTrip, setHighlightedTrip] = useState(null);
  const [isBookingModalOpen, setBookingModalOpen] = useState(false);
  const[isRequestModalOpen, setRequestModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(15);
  const[chatConfig, setChatConfig] = useState({ isOpen: false, tripId: null, driverId: null, otherPartyName: '' });
  
  // Lokacijos sekimo būsenos intelektualiam filtravimui
  const [userCoords, setUserCoords] = useState(null);
  const [locationPermissionStatus, setLocationPermissionStatus] = useState('prompt'); // 'prompt' | 'granted' | 'denied'
  const [locationDetected, setLocationDetected] = useState(false);
  const[isLocating, setIsLocating] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);

  useEffect(() => {
    setFilteredTrips(trips);
    
    if (trips.length > 0) {
        const highestPrice = Math.max(...trips.map(t => parseFloat(t.price) || 0));
        const newMax = Math.ceil(highestPrice / 5) * 5; 
        const safeMax = Math.max(newMax, 10); 
        setMaxPriceLimit(safeMax);
        
        setLocalPriceRange(prev => [prev[0], safeMax]);
        setSearchParams(prev => ({ ...prev, priceRange:[prev.priceRange[0], safeMax] }));
    }
  }, [trips]);

  const detectSmartLocation = (coords) => {
      const simpleNearest = findNearestCity(coords.latitude, coords.longitude);
      const hasTrips = trips.some(t => 
          t.from.toLowerCase() === simpleNearest?.toLowerCase() || 
          (t.stops && t.stops.some(s => s.toLowerCase() === simpleNearest?.toLowerCase()))
      );

      if (hasTrips && simpleNearest) {
          setSearchParams(prev => ({ ...prev, from: simpleNearest }));
          setLocationDetected(true);
          toast({ description: `📍 Rasti aktyvūs maršrutai šalia ${simpleNearest}` });
      } else {
          const smartLocation = findNearestLocationWithTrips(coords.latitude, coords.longitude, trips);
          if (smartLocation) {
              setSearchParams(prev => ({ ...prev, from: smartLocation }));
              setLocationDetected(true);
              toast({ title: "Smart Location", description: `Rasti artimiausi aktyvūs maršrutai iš ${smartLocation}.` });
          } else if (simpleNearest) {
              setSearchParams(prev => ({ ...prev, from: simpleNearest }));
              setLocationDetected(true);
              toast({ description: `📍 Nustatyta vieta šalia ${simpleNearest}` });
          } else {
              toast({ variant: "destructive", title: "Nepavyko nustatyti vietos", description: "Nepavyko rasti palaikomų miestų aplinkui." });
          }
      }
  };

  // Pirminis lokacijos patikrinimas (užkraunamas koordinačių gavimas rikiavimui)
  useEffect(() => {
    if (tripsLoading) return;
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserCoords({ latitude: position.coords.latitude, longitude: position.coords.longitude });
          setLocationPermissionStatus('granted');
          
          // Tik jei nieko neįvesta, automatiškai užpildome „Iš kur“ lauką
          if (!searchParams.from && !location.state?.from && !locationDetected) {
            detectSmartLocation(position.coords);
          }
        },
        (error) => {
          if (error.code === error.PERMISSION_DENIED) {
            setLocationPermissionStatus('denied');
          } else {
            setLocationPermissionStatus('error');
          }
        },
        { timeout: 5000 }
      );
    } else {
      setLocationPermissionStatus('unsupported');
    }
  }, [location.state, tripsLoading]);

  const handleLocateMe = () => {
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
        (position) => {
            setIsLocating(false);
            setUserCoords({ latitude: position.coords.latitude, longitude: position.coords.longitude });
            setLocationPermissionStatus('granted');
            detectSmartLocation(position.coords);
        },
        (error) => {
            setIsLocating(false);
            if (error.code === error.PERMISSION_DENIED) {
              setLocationPermissionStatus('denied');
            }
            toast({ variant: "destructive", title: "Vietos nustatymas nepavyko", description: "Nepavyko gauti leidimo jūsų vietovei." });
        },
        { enableHighAccuracy: true, timeout: 8000 }
    );
  };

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

      const [h, m] = (r.time || "00:00").split(':').map(Number);
      const totalMin = h * 60 + m;
      if (totalMin < searchParams.timeRange[0] || totalMin > searchParams.timeRange[1]) return false;

      if (r.price < searchParams.priceRange[0] || r.price > searchParams.priceRange[1]) return false;

      return true;
    });

    // Intelektuali rikiavimo (rūšiavimo) logika
    if (userCoords) {
      // 1. Jeigu suteikta lokacija: apskaičiuojame atstumus ir rikiuojame nuo mažiausio
      const resultsWithDistance = results.map(trip => {
        const tripLat = trip.coords?.from?.[0];
        const tripLon = trip.coords?.from?.[1];
        if (tripLat !== undefined && tripLon !== undefined) {
          const distance = getDistanceFromLatLonInKm(userCoords.latitude, userCoords.longitude, tripLat, tripLon);
          return { ...trip, distanceToUser: distance };
        }
        return { ...trip, distanceToUser: Infinity };
      });

      resultsWithDistance.sort((a, b) => a.distanceToUser - b.distanceToUser);
      setFilteredTrips(resultsWithDistance);
    } else {
      // 2. Jeigu lokacija atmesta (fallback): rikiuojame chronologiškai pagal artimiausią kelionės laiką
      const resultsChronological = [...results].sort((a, b) => {
         const dateA = new Date(`${a.date}T${a.time || '00:00'}:00`);
         const dateB = new Date(`${b.date}T${b.time || '00:00'}:00`);
         return dateA - dateB;
      });
      setFilteredTrips(resultsChronological);
    }
  }, [searchParams, trips, userCoords]);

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
          <span className="text-sm text-gray-500 font-medium">Eilučių skaičius:</span>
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
          <span className="text-sm text-gray-500 font-medium mr-2">Puslapis {currentPage} iš {totalPages || 1}</span>
          <Button variant="outline" size="icon" className="h-9 w-9 rounded-full bg-white" onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))} disabled={currentPage === 1}><ChevronLeft className="w-4 h-4" /></Button>
          <Button variant="outline" size="icon" className="h-9 w-9 rounded-full bg-white" onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))} disabled={currentPage === totalPages || totalPages === 0}><ChevronRight className="w-4 h-4" /></Button>
        </div>
      </div>
    );
  };

  return (
    <>
      <Helmet><title>Rasti kelionę - Weep</title></Helmet>
      <MainLayout>
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-6">
          <h1 className="text-3xl font-bold text-[#1C1C1C] mb-6">Find a ride</h1>

          <div className="bg-white rounded-3xl p-6 shadow-md mb-8 border border-gray-100">
            
            <div className="grid grid-cols-[1fr_auto_1fr] gap-4 items-end mb-4">
              
              <div className="w-full relative">
                <div className="flex justify-between items-center h-6 mb-1">
                   <Label className="flex items-center gap-2">Pickup City {locationDetected && <MapPin className="w-3 h-3 text-green-500 animate-pulse" />}</Label>
                   <button onClick={handleLocateMe} disabled={isLocating} className="text-[10px] uppercase font-bold text-blue-600 flex items-center gap-1 hover:underline">
                      {isLocating ? <Loader2 className="w-3 h-3 animate-spin"/> : <Crosshair className="w-3 h-3"/>} Locate
                   </button>
                </div>
                <div className="relative">
                    <CityAutocomplete 
                        placeholder="Iš kur keliaujate?" 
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
              </div>

              <button onClick={swapLocations} className="bg-gray-100 hover:bg-gray-200 p-2 rounded-full shadow-sm mb-[6px] transition-colors">
                <ArrowUpDown className="w-5 h-5 text-gray-600" />
              </button>

              <div className="w-full relative">
                <div className="flex items-center h-6 mb-1">
                    <Label>Destination City</Label>
                </div>
                <div className="relative">
                    <CityAutocomplete 
                        placeholder="Kur keliaujate?" 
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

            <div className="grid md:grid-cols-3 gap-8 mb-8">
                <div className="space-y-3">
                    <Label>Trip Date</Label>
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
                                        <span>Pasirinkti datą</span>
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
                                        Išvalyti
                                    </Button>
                                    <Button 
                                        className="flex-1 bg-[#1C1C1C] hover:bg-[#1C1C1C]/90 text-white rounded-xl h-12 font-bold text-lg"
                                        onClick={() => setIsCalendarOpen(false)}
                                    >
                                        Atlikta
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

          {/* Išmanusis pranešimas nesant įjungtos lokacijos leidimo */}
          {locationPermissionStatus !== 'granted' && (
            <div className="bg-amber-50 border border-amber-100 rounded-3xl p-5 mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shadow-sm">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5 animate-bounce" />
                <div>
                  <h4 className="font-bold text-amber-900 text-sm">Rezultatai nerikiuojami pagal jūsų vietovę</h4>
                  <p className="text-xs text-amber-700 mt-1 max-w-xl leading-relaxed">
                    Suteikite leidimą naudoti jūsų vietovės koordinates, kad sistemoje matytumėte keliones, prasidedančias arčiausiai jūsų dabartinės vietos. Šiuo metu pasiūlymus rodome chronologine tvarka (pagal artimiausią datą).
                  </p>
                </div>
              </div>
              <Button 
                onClick={handleLocateMe} 
                disabled={isLocating}
                className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs h-10 px-5 rounded-full shrink-0 shadow-sm"
              >
                {isLocating ? <Loader2 className="w-4 h-4 animate-spin mr-1"/> : <Crosshair className="w-4 h-4 mr-1" />}
                Nustatyti mano vietą
              </Button>
            </div>
          )}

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
                      <h3 className="text-lg font-bold mb-2">Kelionių nerasta</h3>
                      <p className="text-gray-500">Pabandykite pakoreguoti paieškos parametrus.</p>
                      <Button onClick={clearFilters} variant="link">Išvalyti filtrus</Button>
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