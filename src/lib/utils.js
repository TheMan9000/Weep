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