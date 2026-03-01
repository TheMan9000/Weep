import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import MainLayout from '@/components/MainLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/use-toast';
import { MapPin, Calendar, Clock, Users, Euro, CheckCircle, Plus, X } from 'lucide-react';
import { useTrips } from '@/contexts/TripsContext';
import { useUser } from '@/contexts/UserContext';
import { CityAutocomplete } from '@/components/ui/city-autocomplete';

const OfferRide = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { addTrip } = useTrips();
  const { requireAuth } = useUser();

  const [step, setStep] = useState('form'); 
  const [formData, setFormData] = useState({
    from: '',
    to: '',
    stops: [],
    date: '',
    time: '',
    seats: 1,
    price: '',
    notes: ''
  });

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Updated Validation to include price and seats
    if (!formData.from || !formData.to || !formData.date || !formData.time || !formData.price || !formData.seats) {
      toast({ variant: 'destructive', title: 'Missing Fields', description: 'Please fill in all required fields' });
      return;
    }

    if (formData.stops.some(s => !s.trim())) {
        toast({ variant: 'destructive', title: 'Empty Stops', description: 'Please fill in all stops or remove empty ones' });
        return;
    }

    const now = new Date();
    const selectedDate = new Date(`${formData.date}T${formData.time}`);
    if (selectedDate < now) {
        toast({ variant: "destructive", title: "Invalid Time", description: "You cannot schedule a ride in the past." });
        return;
    }

    requireAuth(async () => {
        try {
          await addTrip(formData);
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
                  
                  {/* Route Section */}
                  <div className="space-y-4">
                    <Label className="text-lg font-bold">Route</Label>
                    <div className="relative pl-8 space-y-4 border-l-2 border-dashed border-gray-200 ml-3">
                        {/* Start */}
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

                        {/* Stops */}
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

                        {/* Add Stop Button */}
                        <Button type="button" variant="outline" onClick={addStop} className="h-10 text-sm rounded-full">
                            <Plus className="w-4 h-4 mr-2" /> Add Stop
                        </Button>

                        {/* End */}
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
                            // Fix: Check for empty string to prevent NaN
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

                  <Button type="submit" className="w-full rounded-full h-14 text-lg font-bold bg-[#1C1C1C] text-white">Publish Ride</Button>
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