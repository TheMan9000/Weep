import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { ArrowLeft, MapPin, Calendar, Users, FileText } from 'lucide-react';
import PreferencesForm from '@/components/PreferencesForm';
import { CityAutocomplete } from '@/components/ui/city-autocomplete';

const LookingForRide = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    from: '',
    to: '',
    date: '',
    time: '',
    seats: 1,
    notes: ''
  });
  const [preferences, setPreferences] = useState({
      smoking: false,
      vape: false,
      iqos: false,
      pets: false,
      disabledFriendly: false,
      chat: 'any',
      ageRange: [],
  });

  const handlePublish = () => {
    toast({
      title: '🚀 Ride Signal Sent!',
      description: "We've notified drivers about your request.",
    });
    setTimeout(() => navigate('/home'), 1500);
  };

  const updateField = (field, value) => {
    setFormData({ ...formData, [field]: value });
  };

  return (
    <>
      <Helmet>
        <title>Looking for a Ride - Weep</title>
        <meta name="description" content="Let drivers know where you want to go" />
      </Helmet>
      <div className="min-h-screen bg-[#F2F2F2] pb-24">
        <div className="bg-[#FFD43B] px-6 py-6 flex items-center gap-4 shadow-md sticky top-0 z-10">
          <button onClick={() => navigate(-1)}>
            <ArrowLeft className="w-6 h-6 text-[#1C1C1C]" />
          </button>
          <h1 className="text-xl font-bold text-[#1C1C1C]">Looking for a Ride</h1>
        </div>

        <div className="px-6 py-8 space-y-6">
            <div className="bg-white p-6 rounded-2xl shadow-sm space-y-4">
              <h2 className="text-xl font-bold">Your Trip</h2>
              <div>
                <Label className="text-[#1C1C1C] font-semibold mb-2 flex items-center gap-2">
                  <MapPin className="w-4 h-4" /> From
                </Label>
                <CityAutocomplete 
                  placeholder="Departure city" 
                  value={formData.from} 
                  onChange={(val) => updateField('from', val)} 
                  className="rounded-xl h-12 bg-gray-100 border-none" 
                />
              </div>
              <div>
                <Label className="text-[#1C1C1C] font-semibold mb-2 flex items-center gap-2">
                  <MapPin className="w-4 h-4" /> To
                </Label>
                <CityAutocomplete 
                  placeholder="Destination city" 
                  value={formData.to} 
                  onChange={(val) => updateField('to', val)} 
                  className="rounded-xl h-12 bg-gray-100 border-none" 
                />
              </div>
               <div>
                <Label className="text-[#1C1C1C] font-semibold mb-2 flex items-center gap-2">
                  <Calendar className="w-4 h-4" /> Date
                </Label>
                <Input 
                  type="date" 
                  min={new Date().toISOString().split('T')[0]}
                  value={formData.date} 
                  onChange={(e) => updateField('date', e.target.value)} 
                  className="rounded-xl h-12 bg-gray-100 border-none" 
                />
              </div>
              <div>
                <Label className="text-[#1C1C1C] font-semibold mb-2 flex items-center gap-2">
                  <Users className="w-4 h-4" /> Seats needed
                </Label>
                <div className="flex gap-3">
                  {[1, 2, 3].map((num) => (
                    <button
                      key={num}
                      onClick={() => updateField('seats', num)}
                      className={`flex-1 h-12 rounded-xl font-semibold transition-all ${ formData.seats === num ? 'bg-[#FFD43B] text-[#1C1C1C] shadow-sm' : 'bg-gray-100 text-[#1C1C1C]/60' }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-2xl shadow-sm space-y-4">
                <h2 className="text-xl font-bold">Your Preferences</h2>
                <PreferencesForm preferences={preferences} setPreferences={setPreferences} type="passenger" />
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm space-y-2">
                <Label className="text-[#1C1C1C] font-semibold flex items-center gap-2">
                  <FileText className="w-4 h-4" /> Optional notes
                </Label>
                <textarea placeholder="e.g., Flexible timing, have a small dog..." value={formData.notes} onChange={(e) => updateField('notes', e.target.value)} className="w-full rounded-xl p-4 bg-gray-100 border-none resize-none h-24" />
            </div>
        </div>

        <div className="fixed bottom-0 left-0 right-0 bg-white p-4 shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
          <Button
            onClick={handlePublish}
            className="w-full bg-[#FFD43B] text-[#1C1C1C] hover:bg-[#FFD43B]/90 rounded-full h-14 text-lg font-bold shadow-md"
          >
            Publish Ride Signal
          </Button>
        </div>
      </div>
    </>
  );
};

export default LookingForRide;