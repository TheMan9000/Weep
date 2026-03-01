import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { X, Cigarette, Wind, Dog, MessageSquare, PersonStanding, Users, Leaf, Music, Sparkles, Snowflake, Accessibility } from 'lucide-react';

const ageRanges = ['18-25', '25-30', '30-40', '40+'];
const chatOptions = ['any', 'quiet', 'chatty'];

const FilterSheet = ({ isOpen, setIsOpen, activeFilters, setActiveFilters }) => {
  const [localFilters, setLocalFilters] = React.useState(activeFilters);

  React.useEffect(() => {
    setLocalFilters(activeFilters);
  }, [activeFilters]);

  const handleApply = () => {
    setActiveFilters(localFilters);
    setIsOpen(false);
  };
  
  const handleReset = () => {
    setLocalFilters({});
    setActiveFilters({});
    setIsOpen(false);
  };

  const updateFilter = (key, value) => {
    setLocalFilters(prev => ({ ...prev, [key]: value }));
  };

  const toggleArrayFilter = (key, value) => {
    const currentValues = localFilters[key] || [];
    const newValues = currentValues.includes(value)
      ? currentValues.filter(v => v !== value)
      : [...currentValues, value];
    setLocalFilters(prev => ({ ...prev, [key]: newValues.length ? newValues : undefined }));
  };

  const backdropVariants = {
    visible: { opacity: 1 },
    hidden: { opacity: 0 },
  };

  const sheetVariants = {
    visible: { y: 0 },
    hidden: { y: "100%" },
  };

  const getFilterChipText = (key, value) => {
      if (typeof value === 'boolean' && value) return key.charAt(0).toUpperCase() + key.slice(1);
      if (Array.isArray(value)) return value.join(', ');
      if (value && value !== 'any') return `${key}: ${value}`;
      return null;
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className="fixed inset-0 bg-black/50 z-40"
            variants={backdropVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            onClick={() => setIsOpen(false)}
          />
          <motion.div
            className="fixed bottom-0 left-0 right-0 bg-[#F2F2F2] rounded-t-3xl p-6 z-50 max-h-[85vh] flex flex-col"
            variants={sheetVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
          >
            <header className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-[#1C1C1C]">Filters</h2>
              <button onClick={() => setIsOpen(false)} className="p-1 rounded-full hover:bg-black/10">
                <X className="w-6 h-6 text-[#1C1C1C]" />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto space-y-6">
              {/* Ride Comfort */}
              <div className="bg-white p-4 rounded-2xl shadow-sm">
                 <h3 className="font-bold mb-3 text-[#1C1C1C] flex items-center gap-2"><Sparkles className="w-5 h-5 text-[#FFD43B]"/>Ride Comfort</h3>
                 <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center space-x-2">
                        <Checkbox id="smoking" checked={!!localFilters.smoking} onCheckedChange={(c) => updateFilter('smoking', c)} />
                        <Label htmlFor="smoking" className="flex items-center gap-1 cursor-pointer"><Cigarette className="w-4 h-4"/>Smoking</Label>
                    </div>
                     <div className="flex items-center space-x-2">
                        <Checkbox id="vape" checked={!!localFilters.vape} onCheckedChange={(c) => updateFilter('vape', c)} />
                        <Label htmlFor="vape" className="flex items-center gap-1 cursor-pointer"><Wind className="w-4 h-4"/>Vaping</Label>
                    </div>
                     <div className="flex items-center space-x-2">
                        <Checkbox id="iqos" checked={!!localFilters.iqos} onCheckedChange={(c) => updateFilter('iqos', c)} />
                        <Label htmlFor="iqos" className="flex items-center gap-1 cursor-pointer"><Snowflake className="w-4 h-4"/>IQOS</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                        <Checkbox id="pets" checked={!!localFilters.pets} onCheckedChange={(c) => updateFilter('pets', c)} />
                        <Label htmlFor="pets" className="flex items-center gap-1 cursor-pointer"><Dog className="w-4 h-4"/>Pets</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                        <Checkbox id="music" checked={!!localFilters.music} onCheckedChange={(c) => updateFilter('music', c)} />
                        <Label htmlFor="music" className="flex items-center gap-1 cursor-pointer"><Music className="w-4 h-4"/>Music</Label>
                    </div>
                     <div className="flex items-center space-x-2">
                        <Checkbox id="eco" checked={!!localFilters.eco} onCheckedChange={(c) => updateFilter('eco', c)} />
                        <Label htmlFor="eco" className="flex items-center gap-1 cursor-pointer"><Leaf className="w-4 h-4"/>Eco-Friendly</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                        <Checkbox id="disabledFriendly" checked={!!localFilters.disabledFriendly} onCheckedChange={(c) => updateFilter('disabledFriendly', c)} />
                        <Label htmlFor="disabledFriendly" className="flex items-center gap-1 cursor-pointer"><Accessibility className="w-4 h-4" />Disabled Friendly</Label>
                    </div>
                 </div>
                 <Label className="mt-4 mb-2 block font-semibold">Chattiness</Label>
                 <div className="flex gap-2">
                    {chatOptions.map(opt => (
                        <button key={opt} onClick={() => updateFilter('chat', opt)} className={`flex-1 capitalize text-sm h-10 rounded-full font-semibold ${localFilters.chat === opt ? 'bg-[#FFD43B]' : 'bg-gray-200'}`}>{opt}</button>
                    ))}
                 </div>
              </div>

              {/* Demographics */}
              <div className="bg-white p-4 rounded-2xl shadow-sm">
                 <h3 className="font-bold mb-3 text-[#1C1C1C] flex items-center gap-2"><Users className="w-5 h-5 text-[#FFD43B]"/>Passenger Demographics</h3>
                 <div className="flex items-center space-x-2 mb-4">
                    <Checkbox id="womenOnly" checked={!!localFilters.womenOnly} onCheckedChange={(c) => updateFilter('womenOnly', c)} />
                    <Label htmlFor="womenOnly" className="flex items-center gap-1 cursor-pointer"><PersonStanding className="w-4 h-4"/>Women Only</Label>
                 </div>
                 <Label className="mt-4 mb-2 block font-semibold">Age Range</Label>
                 <div className="grid grid-cols-2 gap-2">
                    {ageRanges.map(range => (
                        <div key={range} className="flex items-center space-x-2">
                             <Checkbox id={`age-${range}`} checked={localFilters.ageRange?.includes(range)} onCheckedChange={() => toggleArrayFilter('ageRange', range)} />
                             <Label htmlFor={`age-${range}`} className="cursor-pointer">{range}</Label>
                        </div>
                    ))}
                 </div>
              </div>
            </div>

            <footer className="mt-6 flex gap-3">
              <Button variant="outline" onClick={handleReset} className="flex-1 rounded-full h-14 border-2 border-[#1C1C1C]">Reset</Button>
              <Button onClick={handleApply} className="flex-1 bg-[#FFD43B] text-[#1C1C1C] rounded-full h-14 text-lg font-bold">Apply Filters</Button>
            </footer>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default FilterSheet;