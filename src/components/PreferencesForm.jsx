import React from 'react';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Cigarette, Wind, Dog, MessageSquare, Users, PersonStanding, Snowflake, Accessibility } from 'lucide-react';

const ageRanges = ['18-25', '25-30', '30-40', '40+'];

const PreferencesForm = ({ preferences, setPreferences, type = 'driver' }) => {
  const updatePreference = (key, value) => {
    setPreferences(prev => ({ ...prev, [key]: value }));
  };

  const toggleArrayFilter = (key, value) => {
    const currentValues = preferences[key] || [];
    const newValues = currentValues.includes(value)
      ? currentValues.filter(v => v !== value)
      : [...currentValues, value];
    setPreferences(prev => ({ ...prev, [key]: newValues.length ? newValues : undefined }));
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <h3 className="font-bold text-[#1C1C1C]">Ride Vibe</h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center space-x-2">
            <Checkbox id="smoking" checked={preferences.smoking} onCheckedChange={(c) => updatePreference('smoking', c)} />
            <Label htmlFor="smoking" className="flex items-center gap-1 cursor-pointer"><Cigarette className="w-4 h-4" />Smoking</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox id="vape" checked={preferences.vape} onCheckedChange={(c) => updatePreference('vape', c)} />
            <Label htmlFor="vape" className="flex items-center gap-1 cursor-pointer"><Wind className="w-4 h-4" />Vaping</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox id="iqos" checked={preferences.iqos} onCheckedChange={(c) => updatePreference('iqos', c)} />
            <Label htmlFor="iqos" className="flex items-center gap-1 cursor-pointer"><Snowflake className="w-4 h-4" />IQOS</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox id="pets" checked={preferences.pets} onCheckedChange={(c) => updatePreference('pets', c)} />
            <Label htmlFor="pets" className="flex items-center gap-1 cursor-pointer"><Dog className="w-4 h-4" />Pets</Label>
          </div>
           <div className="flex items-center space-x-2">
            <Checkbox id="disabledFriendly" checked={preferences.disabledFriendly} onCheckedChange={(c) => updatePreference('disabledFriendly', c)} />
            <Label htmlFor="disabledFriendly" className="flex items-center gap-1 cursor-pointer"><Accessibility className="w-4 h-4" />Disabled Friendly</Label>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label className="font-semibold flex items-center gap-2"><MessageSquare className="w-4 h-4" />Chat Style</Label>
        <Select value={preferences.chat} onValueChange={(v) => updatePreference('chat', v)}>
          <SelectTrigger className="w-full bg-white rounded-xl h-12">
            <SelectValue placeholder="Select chat style..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="quiet">Quiet ride preferred</SelectItem>
            <SelectItem value="chatty">Happy to chat</SelectItem>
            <SelectItem value="any">No preference</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label className="font-semibold flex items-center gap-2"><Users className="w-4 h-4" />Age Range Preference</Label>
        <div className="grid grid-cols-2 gap-2">
          {ageRanges.map(range => (
            <div key={range} className="flex items-center space-x-2">
              <Checkbox id={`age-${range}`} checked={preferences.ageRange?.includes(range)} onCheckedChange={() => toggleArrayFilter('ageRange', range)} />
              <Label htmlFor={`age-${range}`} className="cursor-pointer">{range}</Label>
            </div>
          ))}
        </div>
      </div>
      
      {type === 'driver' && (
        <div className="flex items-center space-x-2">
            <Checkbox id="womenOnly" checked={preferences.womenOnly} onCheckedChange={(c) => updatePreference('womenOnly', c)} />
            <Label htmlFor="womenOnly" className="flex items-center gap-1 cursor-pointer"><PersonStanding className="w-4 h-4" />Offer as Women-Only ride</Label>
        </div>
      )}
    </div>
  );
};

export default PreferencesForm;