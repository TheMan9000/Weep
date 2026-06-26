import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useRideRequests } from '@/contexts/RideRequestsContext';
import { useToast } from '@/components/ui/use-toast';
import { X, MapPin, Calendar as CalendarIcon, Clock, Users, MessageSquare } from 'lucide-react';
import { CityAutocomplete } from '@/components/ui/city-autocomplete';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { format } from 'date-fns';
import { enUS } from 'date-fns/locale';
import { cn } from '@/lib/utils';

const CITY_COORDS = {
  'Vilnius': [54.6872, 25.2797],
  'Kaunas': [54.8985, 23.9036],
  'Klaipėda':[55.7033, 21.1443],
  'Šiauliai':[55.9349, 23.3137],
  'Panevėžys':[55.7348, 24.3575],
  'Alytus':[54.3963, 24.0414],
  'Marijampolė':[54.5599, 23.3541],
  'Mažeikiai':[56.3167, 22.3333],
  'Jonava':[55.0833, 24.2833],
  'Utena':[55.5000, 25.6000]
};

const formatTime = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
};

const RideRequestModal = ({ isOpen, onClose, defaultValues, isEditMode = false, existingRequest = null }) => {
  const { addRideRequest, updateRideRequest } = useRideRequests();
  const { toast } = useToast();
  const[isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [formData, setFormData] = useState({
    from: '',
    to: '',
    dateRange: undefined,
    timeRange:[0, 1439],
    seatsNeeded: 1,
    note: '',
    emailNotify: true
  });

  // Užrakiname fono slinkimą (body scroll lock), kol atidarytas modalinis langas
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      if (isEditMode && existingRequest) {
        setFormData({
          ...existingRequest,
          dateRange: existingRequest.dateRange ? {
             from: new Date(existingRequest.dateRange.from),
             to: existingRequest.dateRange.to ? new Date(existingRequest.dateRange.to) : undefined
          } : undefined
        });
      } else if (defaultValues) {
        setFormData(prev => ({
          ...prev,
          ...defaultValues,
          dateRange: defaultValues.dateRange ? (typeof defaultValues.dateRange === 'string' ? { from: new Date(defaultValues.dateRange) } : defaultValues.dateRange) : undefined
        }));
      }
    }
  },[isOpen, defaultValues, isEditMode, existingRequest]);

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.from || !formData.to || !formData.dateRange?.from) {
      toast({
        title: 'Trūksta laukų',
        description: 'Prašome užpildyti visus privalomus laukus (Iš kur, Kur, Data)',
        variant: 'destructive'
      });
      return;
    }

    const fromCoords = CITY_COORDS[Object.keys(CITY_COORDS).find(c => formData.from.toLowerCase().includes(c.toLowerCase()))] || [55.1694, 23.8813];
    const toCoords = CITY_COORDS[Object.keys(CITY_COORDS).find(c => formData.to.toLowerCase().includes(c.toLowerCase()))] ||[54.6872, 25.2797];

    const requestToSave = {
      ...formData,
      dateRange: formData.dateRange ? {
        from: formData.dateRange.from ? formData.dateRange.from.toISOString() : undefined,
        to: formData.dateRange.to ? formData.dateRange.to.toISOString() : undefined
      } : undefined,
      coords: { from: fromCoords, to: toCoords }
    };

    if (isEditMode && existingRequest) {
      updateRideRequest(existingRequest.id, requestToSave);
      toast({ title: 'Request updated!' });
    } else {
      addRideRequest(requestToSave);
      toast({
        title: '🎉 Request posted!',
        description: 'Your ride request is now visible to drivers.',
      });
    }

    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Padidintas z-index fono dangalui iki z-[100] */}
          <motion.div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          {/* Padidintas z-index modalinio lango konteineriui iki z-[101] */}
          <motion.div
            className="fixed inset-x-0 bottom-0 md:inset-0 md:flex md:items-center md:justify-center z-[101] pointer-events-none"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          >
            {/* Užtikrintas saugus max-h-[78vh] bei apatinis pb-8 */}
            <div className="bg-white rounded-t-3xl md:rounded-3xl p-6 pb-8 md:pb-6 max-w-md w-full mx-auto max-h-[78vh] md:max-h-[90vh] overflow-y-auto pointer-events-auto shadow-2xl">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-[#1C1C1C]">
                  {isEditMode ? 'Edit Ride Request' : 'Request a Ride'}
                </h2>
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

                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2 font-semibold">
                      <CalendarIcon className="w-4 h-4" /> Travel Dates
                    </Label>
                    <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
                      <PopoverTrigger asChild>
                         <Button variant="outline" className={cn("w-full justify-start text-left font-normal h-10 bg-gray-50 border-none", !formData.dateRange && "text-muted-foreground")}>
                            {formData.dateRange?.from ? (
                                formData.dateRange.to ? (
                                    `${format(formData.dateRange.from, "LLL dd", { locale: enUS })} - ${format(formData.dateRange.to, "LLL dd", { locale: enUS })}`
                                ) : format(formData.dateRange.from, "LLL dd", { locale: enUS })
                            ) : <span>Select travel dates</span>}
                         </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0 border-none shadow-xl rounded-2xl z-[110]" align="start">
                         <Calendar selected={formData.dateRange} onSelect={(val) => setFormData({...formData, dateRange: val})} />
                         <div className="p-3 bg-white border-t rounded-b-2xl flex gap-2">
                             <Button type="button" variant="outline" className="flex-1 rounded-xl border-gray-200" onClick={() => { setFormData(p => ({...p, dateRange: undefined})); setIsCalendarOpen(false); }}>Clear</Button>
                             <Button type="button" className="flex-1 bg-[#1C1C1C] text-white rounded-xl" onClick={() => setIsCalendarOpen(false)}>Done</Button>
                         </div>
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                       <Label className="flex items-center gap-2 font-semibold"><Clock className="w-4 h-4" /> Time Window</Label>
                       <span className="text-xs font-mono text-gray-500 bg-gray-100 px-2 rounded font-bold">
                           {formatTime(formData.timeRange[0])} - {formatTime(formData.timeRange[1])}
                       </span>
                    </div>
                    <Slider
                       defaultValue={[0, 1439]}
                       max={1439}
                       step={30}
                       value={formData.timeRange}
                       onValueChange={(val) => setFormData({...formData, timeRange: val})}
                       className="py-2 px-1"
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

                <div className="flex items-start space-x-3 bg-blue-50/50 p-3 rounded-xl mt-4">
                   <Checkbox id="emailNotify" checked={formData.emailNotify} onCheckedChange={(val) => setFormData({...formData, emailNotify: val})} className="mt-1" />
                   <Label htmlFor="emailNotify" className="text-sm font-medium leading-tight cursor-pointer text-blue-900">
                       Notify me via email when a driver offers a trip matching these details.
                   </Label>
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
                    {isEditMode ? 'Save Changes' : 'Post Request'}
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