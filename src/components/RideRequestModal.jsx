import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useRideRequests } from '@/contexts/RideRequestsContext';
import { useToast } from '@/components/ui/use-toast';
import { X, MapPin, Calendar, Clock, Users, MessageSquare } from 'lucide-react';
import { CityAutocomplete } from '@/components/ui/city-autocomplete';

// Simple coordinate mapping for demo purposes
const CITY_COORDS = {
  'Vilnius': [54.6872, 25.2797],
  'Kaunas': [54.8985, 23.9036],
  'Klaipėda': [55.7033, 21.1443],
  'Šiauliai': [55.9349, 23.3137],
  'Panevėžys': [55.7348, 24.3575],
  'Alytus': [54.3963, 24.0414],
  'Marijampolė': [54.5599, 23.3541],
  'Mažeikiai': [56.3167, 22.3333],
  'Jonava': [55.0833, 24.2833],
  'Utena': [55.5000, 25.6000]
};

const RideRequestModal = ({ isOpen, onClose, defaultValues }) => {
  const { addRideRequest } = useRideRequests();
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    from: '',
    to: '',
    date: '',
    time: '',
    seatsNeeded: 1,
    note: ''
  });

  useEffect(() => {
    if (isOpen && defaultValues) {
      setFormData(prev => ({
        ...prev,
        ...defaultValues,
        seatsNeeded: 1
      }));
    }
  }, [isOpen, defaultValues]);

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.from || !formData.to || !formData.date) {
      toast({
        title: 'Missing fields',
        description: 'Please fill in all required fields',
        variant: 'destructive'
      });
      return;
    }

    // Attempt to get coordinates for map
    const fromCoords = CITY_COORDS[Object.keys(CITY_COORDS).find(c => formData.from.toLowerCase().includes(c.toLowerCase()))] || [55.1694, 23.8813];
    const toCoords = CITY_COORDS[Object.keys(CITY_COORDS).find(c => formData.to.toLowerCase().includes(c.toLowerCase()))] || [54.6872, 25.2797];

    addRideRequest({
      ...formData,
      coords: { from: fromCoords, to: toCoords }
    });

    toast({
      title: '🎉 Request posted!',
      description: 'Your ride request is now visible to drivers.',
    });

    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className="fixed inset-0 bg-black/50 z-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className="fixed inset-x-0 bottom-0 md:inset-0 md:flex md:items-center md:justify-center z-50 pointer-events-none"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          >
            <div className="bg-white rounded-t-3xl md:rounded-3xl p-6 max-w-md w-full mx-auto md:max-h-[90vh] overflow-y-auto pointer-events-auto shadow-2xl">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-[#1C1C1C]">Request a Ride</h2>
                <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                  <X className="w-6 h-6 text-[#1C1C1C]" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2 font-semibold">
                      <MapPin className="w-4 h-4" /> From
                    </Label>
                    <CityAutocomplete
                      value={formData.from}
                      onChange={(val) => setFormData({...formData, from: val})}
                      placeholder="City"
                      className="bg-gray-50 h-10"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2 font-semibold">
                      <MapPin className="w-4 h-4" /> To
                    </Label>
                    <CityAutocomplete
                      value={formData.to}
                      onChange={(val) => setFormData({...formData, to: val})}
                      placeholder="City"
                      className="bg-gray-50 h-10"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2 font-semibold">
                      <Calendar className="w-4 h-4" /> Date
                    </Label>
                    <Input
                      type="date"
                      min={new Date().toISOString().split('T')[0]} // Date Restriction
                      value={formData.date}
                      onChange={(e) => setFormData({...formData, date: e.target.value})}
                      className="bg-gray-50"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2 font-semibold">
                      <Clock className="w-4 h-4" /> Time
                    </Label>
                    <Input
                      type="time"
                      value={formData.time}
                      onChange={(e) => setFormData({...formData, time: e.target.value})}
                      className="bg-gray-50"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-2 font-semibold">
                    <Users className="w-4 h-4" /> Seats needed
                  </Label>
                  <div className="flex items-center gap-4 bg-gray-50 p-2 rounded-lg">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-8 w-8 rounded-full"
                      onClick={() => setFormData(p => ({...p, seatsNeeded: Math.max(1, p.seatsNeeded - 1)}))}
                      disabled={formData.seatsNeeded <= 1}
                    >
                      -
                    </Button>
                    <span className="font-bold text-lg w-8 text-center">{formData.seatsNeeded}</span>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-8 w-8 rounded-full"
                      onClick={() => setFormData(p => ({...p, seatsNeeded: Math.min(4, p.seatsNeeded + 1)}))}
                      disabled={formData.seatsNeeded >= 4}
                    >
                      +
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-2 font-semibold">
                    <MessageSquare className="w-4 h-4" /> Note for drivers (Optional)
                  </Label>
                  <Textarea
                    value={formData.note}
                    onChange={(e) => setFormData({...formData, note: e.target.value})}
                    placeholder="E.g. I have a small dog in a carrier..."
                    className="bg-gray-50"
                  />
                </div>

                <div className="pt-4 flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1 rounded-full h-12 font-semibold"
                    onClick={onClose}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1 bg-[#1C1C1C] text-white hover:bg-[#1C1C1C]/90 rounded-full h-12 font-semibold"
                  >
                    Post Request
                  </Button>
                </div>
              </form>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default RideRequestModal;