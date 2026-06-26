import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { CITY_COORDS } from './city-coords';

export function cn(...inputs) {
	return twMerge(clsx(inputs));
}

export function getDistanceFromLatLonInKm(lat1, lon1, lat2, lon2) {
  const R = 6371; 
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function deg2rad(deg) {
  return deg * (Math.PI / 180);
}

export function findNearestCity(lat, lon) {
  let nearestCity = null;
  let minDistance = Infinity;
  const THRESHOLD_KM = 150; 

  Object.entries(CITY_COORDS).forEach(([city, coords]) => {
    const dist = getDistanceFromLatLonInKm(lat, lon, coords[0], coords[1]);
    if (dist < minDistance) {
      minDistance = dist;
      nearestCity = city;
    }
  });

  return minDistance <= THRESHOLD_KM ? nearestCity : null;
}

export function findNearestLocationWithTrips(userLat, userLon, trips) {
    if (!trips || trips.length === 0) return null;

    const activeLocations = new Set();
    trips.forEach(trip => {
        activeLocations.add(trip.from);
        if (trip.stops) trip.stops.forEach(stop => activeLocations.add(stop));
    });

    let nearestLocation = null;
    let minDistance = Infinity;

    activeLocations.forEach(locationName => {
        const cityEntry = Object.entries(CITY_COORDS).find(([key]) => key.toLowerCase() === locationName.toLowerCase());
        
        if (cityEntry) {
            const [_, coords] = cityEntry;
            const dist = getDistanceFromLatLonInKm(userLat, userLon, coords[0], coords[1]);
            
            if (dist < minDistance) {
                minDistance = dist;
                nearestLocation = locationName; 
            }
        }
    });

    return nearestLocation;
}

export function getCityCoordsInUtils(cityName) {
  if (!cityName) return [55.1694, 23.8813];
  const key = Object.keys(CITY_COORDS).find(c => c.toLowerCase() === cityName.toLowerCase());
  return key ? CITY_COORDS[key] : [55.1694, 23.8813];
}

// Apskaičiuoja daugmaž kada automobilis bus tarpiniuose miestuose
export function calculateRouteTimes(fromCity, stops = [], toCity, startTimeStr) {
  const fullRoute = [fromCity, ...(stops || []), toCity];
  const times = [startTimeStr || "12:00"];
  
  let currentMinutes = 0;
  if (startTimeStr) {
    const [h, m] = startTimeStr.split(':').map(Number);
    currentMinutes = h * 60 + (m || 0);
  } else {
    currentMinutes = 12 * 60;
  }

  for (let i = 1; i < fullRoute.length; i++) {
    const prevCity = fullRoute[i - 1];
    const currCity = fullRoute[i];
    
    const prevCoords = getCityCoordsInUtils(prevCity);
    const currCoords = getCityCoordsInUtils(currCity);
    
    const distance = getDistanceFromLatLonInKm(
      prevCoords[0], prevCoords[1],
      currCoords[0], currCoords[1]
    );
    
    // Priimame vidutinį 80 km/h judėjimo greitį regioniniuose keliuose
    const travelMinutes = Math.round((distance / 80) * 60);
    currentMinutes += travelMinutes;
    
    const h = Math.floor((currentMinutes / 60) % 24);
    const m = Math.floor(currentMinutes % 60);
    times.push(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`);
    
    if (i < fullRoute.length - 1) {
      currentMinutes += 10; // Pridedame 10 minučių sustojimo pertraukėlę tarpiniame taške
    }
  }
  return times;
}