import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import MainLayout from '@/components/MainLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/use-toast';
import { MapPin, Calendar, Clock, Users, Euro, CheckCircle, Plus, X, Car, Sparkles } from 'lucide-react';
import { useTrips } from '@/contexts/TripsContext';
import { useUser } from '@/contexts/UserContext';
import { useRideRequests } from '@/contexts/RideRequestsContext'; 
import { useChat } from '@/contexts/ChatContext'; 
import { CityAutocomplete } from '@/components/ui/city-autocomplete';
import ChatInterface from '@/components/ChatInterface'; 

const PREFERENCE_OPTIONS = [
  { id: 'women_only', label: 'Tik moterys', desc: 'Kelionė skirta tik moterims' },
  { id: 'quiet_trip', label: 'Tyli kelionė', desc: 'Be pokalbių / ramus važiavimas' },
  { id: 'no_smoking', label: 'Nerūkoma', desc: 'Rūkyti draudžiama (smoke-free)' },
  { id: 'iqos_friendly', label: 'IQOS draugiška', desc: 'Leidžiama naudoti IQOS' },
  { id: 'kids_friendly', label: 'Tinka su vaikais', desc: 'Galima keliauti su nepilnamečiais' },
  { id: 'disabled_friendly', label: 'Pritaikyta neįgaliesiems', desc: 'Patogu neįgaliesiems (disabled-friendly)' },
  { id: 'pet_friendly', label: 'Galima su augintiniais', desc: 'Leidžiami gyvūnai (pet-friendly)' },
  { id: 'food_allowed', label: 'Galima valgyti / gerti', desc: 'Leidžiama užkąsti kelionės metu' },
  { id: 'luggage_space', label: 'Vieta bagažui', desc: 'Yra vietos didesniam bagažui' },
  { id: 'bank_transfer', label: 'Apmokėjimas pavedimu', desc: 'Apmokėjimo tipas' }
];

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

    if (parseInt(req.seatsNeeded, 10) > (parseInt(newTrip.seats, 10) || 1)) return false;

    return true;
  });
};

const OfferRide = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { addTrip } = useTrips();
  const { user, requireAuth } = useUser();
  const { requests } = useRideRequests(); 
  const { sendMessage } = useChat(); 

  const [step, setStep] = useState('form'); 
  const [driverCars, setDriverCars] = useState([]);
  const [selectedCarId, setSelectedCarId] = useState('');

  const [createdTrip, setCreatedTrip] = useState(null);
  const [matchedRequests, setMatchedRequests] = useState([]);
  const [autoAccept, setAutoAccept] = useState(false); 
  const [chatConfig, setChatConfig] = useState({ isOpen: false, tripId: null, otherPartyName: '', otherPartyId: null });

  const [formData, setFormData] = useState({
    from: '',
    to: '',
    stops: [],
    date: '',
    time: '',
    seats: 1,
    price: '',
    notes: '',
    car_model: '' 
  });

  const [tripPrefs, setTripPrefs] = useState({
    women_only: false,
    quiet_trip: false,
    no_smoking: true, 
    iqos_friendly: false,
    kids_friendly: false,
    disabled_friendly: false,
    pet_friendly: false,
    food_allowed: false,
    luggage_space: false,
    bank_transfer: false
  });

  const defaultCarPhoto = "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&q=80&w=400";

  useEffect(() => {
    if (user) {
      const savedCars = localStorage.getItem(`weep_user_cars_${user.id}`);
      if (savedCars) {
        const parsed = JSON.parse(savedCars);
        setDriverCars(parsed);
        if (parsed.length > 0) {
          setSelectedCarId(parsed[0].id);
          setFormData(prev => ({ ...prev, car_model: JSON.stringify(parsed[0]) }));
        }
      }

      const savedPrefs = localStorage.getItem('weep_default_preferences');
      if (savedPrefs) {
        try {
          const parsed = JSON.parse(savedPrefs);
          setAutoAccept(parsed.autoAccept || false); 
          setTripPrefs({
            women_only: parsed.women_only || false,
            quiet_trip: parsed.quiet_trip || false,
            no_smoking: parsed.no_smoking !== undefined ? parsed.no_smoking : true,
            pet_friendly: parsed.pet_friendly || false,
            disabled_friendly: parsed.disabled_friendly || false,
            iqos_friendly: parsed.iqos_friendly || false,
            kids_friendly: false,
            food_allowed: false,
            luggage_space: false,
            bank_transfer: false
          });
        } catch (e) {}
      }
    }
  }, [user]);

  const addStop = () => {
    setFormData(prev => ({ ...prev, stops: [...prev.stops, ''] }));
  };

  const removeStop = (index) => {
    setFormData(prev => ({ ...prev, stops: prev.stops.filter((_, i) => i !== index) }));
  };

  const updateStop = (index, value) => {
    const newStops = [...formData.stops];
    newStops[index] = value;
    setFormData(prev => ({ ...prev, stops: newStops }));
  };

  const handlePrefChange = (id, val) => {
    setTripPrefs(prev => ({ ...prev, [id]: val }));
  };

  const handleInvitePassenger = async (req) => {
    try {
      if (!createdTrip) return;

      const invitationText = `Sveiki! Ką tik sukūriau kelionę jūsų ieškomu maršrutu (${formData.from} → ${formData.to}, ${formData.date} ${formData.time}). Ar norėtumėte keliauti kartu? Prisijungti galite čia: ${window.location.origin}/trip/${createdTrip.id}`;
      await sendMessage(createdTrip.id, invitationText, req.user, user.user_metadata?.full_name || 'Driver');

      toast({
        title: "Kvietimas išsiųstas! ✉️",
        description: "Keleiviui sėkmingai išsiųsta asmeninė žinutė."
      });

      setChatConfig({
        isOpen: true,
        tripId: createdTrip.id,
        otherPartyName: "Keleivis",
        otherPartyId: req.user
      });
    } catch (err) {
      console.error(err);
      toast({ variant: 'destructive', title: "Klaida", description: "Nepavyko išsiųsti pasiūlymo." });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.from || !formData.to || !formData.date || !formData.time || !formData.price || !formData.seats) {
      toast({ variant: 'destructive', title: 'Trūksta laukų', description: 'Užpildykite visus privalomus laukus.' });
      return;
    }

    if (formData.stops.some(s => !s.trim())) {
        toast({ variant: 'destructive', title: 'Tušti tarpiniai sustojimai', description: 'Užpildykite arba pašalinkite tuščius sustojimus.' });
        return;
    }

    const now = new Date();
    const selectedDate = new Date(`${formData.date}T${formData.time}`);
    if (selectedDate < now) {
        toast({ variant: "destructive", title: "Negalimas laikas", description: "Negalite siūlyti kelionės praeityje." });
        return;
    }

    const serializedNotes = JSON.stringify({
      notes: formData.notes,
      preferences: tripPrefs,
      autoAccept: autoAccept 
    });

    requireAuth(async () => {
        try {
          const tripResult = await addTrip({
            ...formData,
            notes: serializedNotes 
          });

          const matches = findMatchingRequests(formData, requests);
          setMatchedRequests(matches);
          setCreatedTrip(tripResult);

          toast({ title: '🎉 Trip published!', description: 'Your ride is now visible to passengers.' });
          setStep('success');
        } catch (error) {
          console.error(error);
          toast({ variant: 'destructive', title: 'Error', description: error.message || "Failed to create trip" });
        }
    });
  };

  return (
    <>
      <Helmet><title>Offer a Ride - Weep</title></Helmet>
      <MainLayout>
        <div className="max-w-3xl mx-auto px-4 md:px-6 py-8">
          {step === 'form' ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <h1 className="text-3xl font-bold text-[#1C1C1C] mb-6">Offer a ride</h1>
              <div className="bg-white rounded-3xl p-6 md:p-8 shadow-lg">
                <form onSubmit={handleSubmit} className="space-y-6">
                  
                  {/* Maršrutas */}
                  <div className="space-y-4">
                    <Label className="text-lg font-bold">Route</Label>
                    <div className="relative pl-8 space-y-4 border-l-2 border-dashed border-gray-200 ml-3">
                        <div className="relative">
                            <div className="absolute -left-[41px] top-3 w-4 h-4 bg-green-500 rounded-full border-2 border-white shadow-sm" />
                            <CityAutocomplete 
                                value={formData.from}
                                onChange={val => setFormData({...formData, from: val})}
                                placeholder="Start City"
                                className="rounded-xl bg-gray-50 h-12"
                                required
                            />
                        </div>

                        {formData.stops.map((stop, index) => (
                            <div key={index} className="relative flex gap-2 items-center">
                                <div className="absolute -left-[41px] top-3 w-4 h-4 bg-yellow-400 rounded-full border-2 border-white shadow-sm" />
                                <CityAutocomplete 
                                    value={stop}
                                    onChange={val => updateStop(index, val)}
                                    placeholder={`Stop ${index + 1}`}
                                    className="rounded-xl bg-gray-50 h-12 flex-1"
                                    required
                                />
                                <Button type="button" variant="ghost" size="icon" onClick={() => removeStop(index)}>
                                    <X className="w-5 h-5 text-red-500" />
                                </Button>
                            </div>
                        ))}

                        <Button type="button" variant="outline" onClick={addStop} className="h-10 text-sm rounded-full">
                            <Plus className="w-4 h-4 mr-2" /> Add Stop
                        </Button>

                        <div className="relative">
                            <div className="absolute -left-[41px] top-3 w-4 h-4 bg-red-500 rounded-full border-2 border-white shadow-sm" />
                            <CityAutocomplete 
                                value={formData.to}
                                onChange={val => setFormData({...formData, to: val})}
                                placeholder="Destination"
                                className="rounded-xl bg-gray-50 h-12"
                                required
                            />
                        </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Label className="font-bold flex items-center gap-2 text-sm text-gray-700">
                      <Car className="w-4 h-4" /> Pasirinkite automobilį šiai kelionei *
                    </Label>
                    
                    {driverCars.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {driverCars.map(car => {
                          const isSelected = selectedCarId === car.id;
                          return (
                            <div
                              key={car.id}
                              onClick={() => {
                                setSelectedCarId(car.id);
                                setFormData(prev => ({ ...prev, car_model: JSON.stringify(car) }));
                              }}
                              className={`p-3 rounded-2xl border-2 transition-all cursor-pointer flex flex-row sm:flex-col items-center gap-3 sm:gap-1 text-left sm:text-center relative ${
                                isSelected 
                                  ? 'border-[#FFD43B] bg-yellow-50/10 ring-2 ring-[#FFD43B]/10' 
                                  : 'border-gray-100 hover:border-gray-200 bg-gray-50/50'
                              }`}
                            >
                              <img 
                                src={car.photo || defaultCarPhoto} 
                                alt={`${car.brand} ${car.model}`}
                                className="w-20 h-14 sm:w-full sm:h-20 rounded-xl object-cover border border-gray-100 shadow-sm shrink-0"
                              />
                              <div className="min-w-0 flex-1 sm:flex-none sm:w-full">
                                <p className="font-bold text-sm text-gray-800 truncate">{car.brand} {car.model}</p>
                                {car.year && <p className="text-[10px] text-gray-500 mt-0.5">{car.year} m.</p>}
                              </div>
                              {isSelected && (
                                <div className="absolute top-2 right-2 bg-[#FFD43B] rounded-full p-0.5 shadow-sm hidden sm:block">
                                  <CheckCircle className="w-4 h-4 fill-white text-[#FFD43B]" />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="bg-amber-50 p-4 rounded-2xl border border-amber-200/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div>
                          <p className="font-bold text-amber-800 text-sm">Dar nepridėjote jokių automobilių!</p>
                          <p className="text-xs text-amber-700 mt-0.5">Norint paskelbti kelionę, jūsų profilyje turi būti sukurtas bent vienas automobilis.</p>
                        </div>
                        <Button 
                          type="button" 
                          onClick={() => navigate('/profile', { state: { activeTab: 'cars' } })}
                          className="bg-[#1C1C1C] hover:bg-black text-white text-xs font-bold rounded-full h-9 px-4 shrink-0"
                        >
                          Sukurti dabar
                        </Button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-4 pt-4 border-t border-gray-100">
                    <Label className="text-lg font-bold flex items-center gap-2 text-[#1C1C1C]">
                      <Sparkles className="w-5 h-5 text-[#FFD43B]" /> Kelionės taisyklės ir patogumai
                    </Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {PREFERENCE_OPTIONS.map(pref => (
                        <div 
                          key={pref.id}
                          onClick={(e) => {
                            if (e.target.closest('button[role="checkbox"]') || e.target.tagName === 'INPUT') return;
                            handlePrefChange(pref.id, !tripPrefs[pref.id]);
                          }}
                          className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between ${
                            tripPrefs[pref.id] 
                              ? 'border-[#FFD43B] bg-yellow-50/10' 
                              : 'border-gray-100 hover:bg-gray-50'
                          }`}
                        >
                          <div className="text-left select-none">
                            <p className="font-bold text-sm text-[#1C1C1C]">{pref.label}</p>
                            <p className="text-[10px] text-gray-500 mt-0.5">{pref.desc}</p>
                          </div>
                          <Checkbox 
                            id={pref.id} 
                            checked={tripPrefs[pref.id]} 
                            onCheckedChange={(c) => handlePrefChange(pref.id, !!c)} 
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <Label>Date</Label>
                      <Input type="date" min={new Date().toISOString().split('T')[0]} value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} className="rounded-xl h-12 bg-gray-50" required />
                    </div>
                    <div>
                      <Label>Time</Label>
                      <Input type="time" value={formData.time} onChange={e => setFormData({...formData, time: e.target.value})} className="rounded-xl h-12 bg-gray-50" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <Label>Seats</Label>
                      <Input 
                        type="number" 
                        min="1" 
                        max="8" 
                        value={formData.seats} 
                        onChange={(e) => {
                            const val = e.target.value;
                            setFormData({ ...formData, seats: val === '' ? '' : parseInt(val) })
                        }} 
                        className="rounded-xl h-12 bg-gray-50" 
                      />
                    </div>
                    <div>
                      <Label>Total Price (€)</Label>
                      <Input 
                        type="number" 
                        min="0" 
                        value={formData.price} 
                        onChange={(e) => setFormData({...formData, price: e.target.value})} 
                        className="rounded-xl h-12 bg-gray-50" 
                      />
                      <p className="text-xs text-gray-500 mt-1">Full route price</p>
                    </div>
                  </div>
                  
                  <div>
                      <Label>Notes</Label>
                      <Textarea value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} />
                  </div>

                  <div className="flex items-start space-x-3 bg-yellow-50/50 p-4 rounded-2xl border border-yellow-200/50 mt-4">
                     <Checkbox 
                       id="autoAccept" 
                       checked={autoAccept} 
                       onCheckedChange={(val) => setAutoAccept(!!val)} 
                       className="mt-1" 
                     />
                     <Label htmlFor="autoAccept" className="text-sm font-semibold leading-tight cursor-pointer text-yellow-900">
                        Automatiškai priimti "Looking for a Ride" keleivius
                        <span className="block text-[10px] text-yellow-700 font-normal mt-1 leading-normal">
                          Jei keleivis vėliau sukurs užklausą jūsų siūlomu maršrutu, sistema jį priims į laisvas vietas automatiškai (vietoj rankinio kvietimo).
                        </span>
                     </Label>
                  </div>

                  <Button type="submit" disabled={driverCars.length === 0} className="w-full rounded-full h-14 text-lg font-bold bg-[#1C1C1C] text-white disabled:opacity-50">Publish Ride</Button>
                </form>
              </div>
            </motion.div>
          ) : (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-10 h-10 text-green-600" />
              </div>
              <h2 className="text-3xl font-bold text-[#1C1C1C]">Trip Published!</h2>
              <p className="text-gray-500 mt-4 mb-4">
                  {formData.from} {formData.stops.length > 0 && `→ ${formData.stops.join(' → ')}`} → {formData.to}
              </p>

              {matchedRequests.length > 0 && (
                 <div className="bg-white border rounded-3xl p-6 text-left my-8 shadow-sm">
                     <h3 className="font-bold text-xl text-[#1C1C1C] mb-3 flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-[#FFD43B]" /> Keleiviai, ieškantys kelionės jūsų maršrutu!
                     </h3>
                     <p className="text-xs text-gray-500 mb-6">Šie vartotojai yra paskelbę kelionės paieškos užklausą, kuri atitinka jūsų maršrutą. Pasiūlykite vykti kartu!</p>
                     
                     <div className="space-y-3">
                        {matchedRequests.map(req => (
                           <div key={req.id} className="bg-gray-50 p-4 rounded-2xl border border-gray-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                              <div>
                                 <div className="flex items-center gap-2 mb-1">
                                    <div className="w-6 h-6 bg-yellow-100 rounded-full flex items-center justify-center text-xs font-bold text-yellow-700">
                                       K
                                    </div>
                                    <span className="font-bold text-xs text-gray-500">Looking for a Ride • {req.seatsNeeded} vt.</span>
                                 </div>
                                 <p className="text-sm font-bold text-gray-800">{req.from} → {req.to}</p>
                                 {req.note && <p className="text-xs text-gray-500 italic mt-1">"{req.note}"</p>}
                              </div>
                              <Button 
                                onClick={() => handleInvitePassenger(req)}
                                className="bg-[#1C1C1C] text-white hover:bg-black rounded-full text-xs h-9 px-4 font-bold shrink-0"
                              >
                                 Pakviesti keliauti
                              </Button>
                           </div>
                        ))}
                     </div>
                 </div>
              )}

              <Button onClick={() => navigate('/rides')} variant="outline" className="rounded-full px-6 py-2 font-bold h-12">Go to My Rides</Button>
            </motion.div>
          )}
        </div>

        <ChatInterface 
          isOpen={chatConfig.isOpen} 
          onClose={() => setChatConfig({ ...chatConfig, isOpen: false })} 
          tripId={chatConfig.tripId} 
          driverId={user?.id}
          otherPartyName={chatConfig.otherPartyName} 
          otherPartyId={chatConfig.otherPartyId}
        />
      </MainLayout>
    </>
  );
};

export default OfferRide;