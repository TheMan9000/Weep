import React, { useState, useEffect, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { CITIES } from '@/lib/cities';
import { MapPin } from 'lucide-react';
import { cn } from '@/lib/utils';

export const CityAutocomplete = ({ value, onChange, placeholder, className, required = false }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [filteredCities, setFilteredCities] = useState([]);
  const containerRef = useRef(null);

  // Filter logic
  const handleInput = (e) => {
    const inputVal = e.target.value;
    onChange(inputVal);
    
    if (!inputVal) {
      setFilteredCities([]);
      setIsOpen(false);
      return;
    }

    const normalizedInput = inputVal.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    
    const matches = CITIES.filter(city => 
      city.normalized.includes(normalizedInput)
    ).slice(0, 10); // Limit to top 10 results for performance

    setFilteredCities(matches);
    setIsOpen(matches.length > 0);
  };

  const handleSelect = (cityName) => {
    onChange(cityName);
    setIsOpen(false);
  };

  // Handle Enter key to select top result
  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      if (isOpen && filteredCities.length > 0) {
        e.preventDefault(); // Prevent form submission if inside a form
        handleSelect(filteredCities[0].name);
      }
    }
  };

  // Close when clicking outside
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
        onKeyDown={handleKeyDown} // Listen for Enter key
        placeholder={placeholder}
        className={cn("bg-white", className)}
        required={required}
        onFocus={() => value && handleInput({ target: { value } })}
      />
      
      {isOpen && (
        <ul className="absolute z-50 w-full bg-white border border-gray-200 rounded-lg shadow-lg mt-1 max-h-60 overflow-y-auto">
          {filteredCities.map((city, index) => (
            <li
              key={index}
              className={cn(
                "px-4 py-2 hover:bg-gray-100 cursor-pointer text-sm text-[#1C1C1C] flex items-center gap-2",
                index === 0 && "bg-gray-50" // Highlight top choice
              )}
              onClick={() => handleSelect(city.name)}
            >
              <MapPin className="w-4 h-4 text-gray-400" />
              <span>{city.name}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};