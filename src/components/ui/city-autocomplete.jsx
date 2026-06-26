import React, { useState, useEffect, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { CITIES } from '@/lib/cities';
import { MapPin, History, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export const CityAutocomplete = ({ value, onChange, placeholder, className, required = false }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [filteredCities, setFilteredCities] = useState([]);
  const [history, setHistory] = useState([]);
  const containerRef = useRef(null);

  // Užkrauname paieškos istoriją iš localStorage
  const loadHistory = () => {
    try {
      const saved = JSON.parse(localStorage.getItem('weep_recent_searches') || '[]');
      setHistory(saved.slice(0, 5));
    } catch (e) {
      setHistory([]);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [isOpen]);

  const handleInput = (e) => {
    const inputVal = e.target.value;
    onChange(inputVal);
    
    if (!inputVal) {
      setFilteredCities([]);
      // Jei tekstas ištrintas, paliekame atidarytą istoriją, jei ji yra
      setIsOpen(history.length > 0);
      return;
    }

    const normalizedInput = inputVal.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    
    const matches = CITIES.filter(city => 
      city.normalized.includes(normalizedInput)
    ).slice(0, 10);

    setFilteredCities(matches);
    setIsOpen(true);
  };

  const handleSelect = (cityName) => {
    onChange(cityName);
    setIsOpen(false);
    
    // Išsaugome sėkmingai pasirinktą miestą į paieškų istoriją
    try {
      const saved = JSON.parse(localStorage.getItem('weep_recent_searches') || '[]');
      const updated = [cityName, ...saved.filter(c => c !== cityName)].slice(0, 5);
      localStorage.setItem('weep_recent_searches', JSON.stringify(updated));
      setHistory(updated);
    } catch (e) {}
  };

  const removeHistoryItem = (e, cityName) => {
    e.stopPropagation();
    try {
      const saved = JSON.parse(localStorage.getItem('weep_recent_searches') || '[]');
      const updated = saved.filter(c => c !== cityName);
      localStorage.setItem('weep_recent_searches', JSON.stringify(updated));
      setHistory(updated.slice(0, 5));
      if (updated.length === 0 && !value) {
        setIsOpen(false);
      }
    } catch (err) {}
  };

  const handleFocus = () => {
    loadHistory();
    if (!value) {
      setIsOpen(history.length > 0);
    } else {
      handleInput({ target: { value } });
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      if (isOpen) {
        if (filteredCities.length > 0) {
          e.preventDefault();
          handleSelect(filteredCities[0].name);
        } else if (!value && history.length > 0) {
          e.preventDefault();
          handleSelect(history[0]);
        }
      }
    }
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative w-full" ref={containerRef}>
      <Input
        value={value}
        onChange={handleInput}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className={cn("bg-white pr-8", className)}
        required={required}
        onFocus={handleFocus}
      />
      
      {isOpen && (
        <div className="absolute z-50 w-full bg-white border border-gray-200 rounded-2xl shadow-xl mt-1.5 py-2 max-h-64 overflow-y-auto">
          
          {/* Antraštė virš istorijos sąrašo */}
          {!value && history.length > 0 && (
            <div className="px-4 pt-1 pb-1 text-[10px] font-bold text-gray-400 uppercase tracking-wider border-b border-gray-50 mb-1">
              Neseniai ieškota
            </div>
          )}

          {/* Rodyti paieškos istoriją kai įvesties laukas tuščias */}
          {!value && history.map((cityName, index) => (
            <div
              key={`history-${index}`}
              className="px-4 py-3 hover:bg-gray-50 cursor-pointer text-sm text-[#1C1C1C] flex items-center justify-between transition-colors group"
              onClick={() => handleSelect(cityName)}
            >
              <div className="flex items-center gap-3">
                <History className="w-4 h-4 text-gray-400 shrink-0" />
                <span className="font-semibold text-gray-600 group-hover:text-gray-900">{cityName}</span>
              </div>
              <button
                type="button"
                onClick={(e) => removeHistoryItem(e, cityName)}
                className="p-1 hover:bg-gray-200 rounded-full text-gray-400 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}

          {/* Rodyti atitinkančius miestus iš sąrašo, kai vartotojas rašo tekstą */}
          {value && filteredCities.map((city, index) => (
            <div
              key={`city-${index}`}
              className={cn(
                "px-4 py-3 hover:bg-gray-50 cursor-pointer text-sm text-[#1C1C1C] flex items-center gap-3 transition-colors",
                index === 0 && "bg-gray-50/50"
              )}
              onClick={() => handleSelect(city.name)}
            >
              <MapPin className="w-4 h-4 text-gray-400 shrink-0" />
              <span className="font-semibold">{city.name}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};