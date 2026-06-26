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
import { CityAutocomplete } from '@/components/ui/city-autocomplete';

// 10 privalomų kelionės preferencų sąrašas (pagal specifikaciją)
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

const OfferRide = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { addTrip } = useTrips();
  const { user, requireAuth } = useUser();

  const [step, setStep] = useState('form'); 
  const [driverCars, setDriverCars] = useState([]);
  const [selectedCarId, setSelectedCarId] = useState('');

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

  // Atskira būsena kelionės taisyklėms (preferencams)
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

  // Standartinis automobilio paveikslėlio šablonas
  const defaultCarPhoto = "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&q=80&w=400";

  // Įkrauname vairuotojo automobilius bei numatytąsias nuostatas iš profilio
  useEffect(() => {
    if (user) {
      // Automobiliai
      const savedCars = localStorage.getItem(`weep_user_cars_${user.id}`);
      if (savedCars) {
        const parsed = JSON.parse(savedCars);
        setDriverCars(parsed);
        if (parsed.length > 0) {
          setSelectedCarId(parsed[0].id);
          setFormData(prev => ({ ...prev, car_model: JSON.stringify(parsed[0]) }));
        }
      }

      // Nuostatos (Sinchronizavimas su profiliu kaip pradinė būsena)
      const savedPrefs = localStorage.getItem('weep_default_preferences');
      if (savedPrefs) {
        try {
          const parsed = JSON.parse(savedPrefs);
          setTripPrefs(prev => ({
            ...prev,
            women_only: parsed.women_only !== undefined ? parsed.women_only : (parsed.womenOnly || false),
            quiet_trip: parsed.quiet_trip !== undefined ? parsed.quiet_trip : (parsed.chat === 'quiet'),
            no_smoking: parsed.no_smoking !== undefined ? parsed.no_smoking : (parsed.smoking !== undefined ? !parsed.smoking : true),
            pet_friendly: parsed.pet_friendly !== undefined ? parsed.pet_friendly : (parsed.pets || false),
            disabled_friendly: parsed.disabled_friendly !== undefined ? parsed.disabled_friendly : (parsed.disabledFriendly || false),
            iqos_friendly: parsed.iqos_friendly !== undefined ? parsed.iqos_friendly : (parsed.iqos || false),
            kids_friendly: parsed.kids_friendly || false,
            food_allowed: parsed.food_allowed || false,
            luggage_space: parsed.luggage_space || false,
            bank_transfer: parsed.bank_transfer || false
          }));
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
      preferences: tripPrefs
    });

    requireAuth(async () => {
        try {
          await addTrip({
            ...formData,
            notes: serializedNotes 
          });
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

                  {/* Automobilio pasirinkimo vizualios kortelės (BananaCar stilius) */}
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
                              
                              {/* Pasirinkimo indikatorius */}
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

                  {/* Kelionės taisyklės */}
                  <div className="space-y-4 pt-4 border-t border-gray-100">
                    <Label className="text-lg font-bold flex items-center gap-2 text-[#1C1C1C]">
                      <Sparkles className="w-5 h-5 text-[#FFD43B]" /> Kelionės taisyklės ir patogumai
                    </Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {PREFERENCE_OPTIONS.map(pref => (
                        <div 
                          key={pref.id}
                          onClick={(e) => {
                            if (e.target.closest('button[role="checkbox"]') || e.target.tagName === 'INPUT') {
                              return;
                            }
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
              <p className="text-gray-500 mt-4 mb-8">
                  {formData.from} {formData.stops.length > 0 && `→ ${formData.stops.join(' → ')}`} → {formData.to}
              </p>
              <Button onClick={() => navigate('/rides')} variant="outline" className="rounded-full">Go to My Rides</Button>
            </motion.div>
          )}
        </div>
      </MainLayout>
    </>
  );
};

export default OfferRide;