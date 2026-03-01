/**
 * Helper to parse "HH:MM" string into minutes from midnight
 */
export const parseTime = (timeStr) => {
  if (!timeStr) return 0;
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
};

/**
 * Pure function to match ride requests to a specific trip
 * Criteria:
 * - Same date
 * - Time difference <= 120 minutes (2 hours)
 * - Origin/Destination loose string matching
 */
export const matchRideRequestsToTrip = (trip, requests) => {
  if (!trip || !requests || requests.length === 0) return [];

  return requests.filter(req => {
    // 1. Date Match (Exact)
    if (req.date !== trip.date) return false;

    // 2. Route Match (Case-insensitive includes)
    const tripFrom = trip.from.toLowerCase().trim();
    const reqFrom = req.from.toLowerCase().trim();
    const tripTo = trip.to.toLowerCase().trim();
    const reqTo = req.to.toLowerCase().trim();

    const fromMatch = tripFrom.includes(reqFrom) || reqFrom.includes(tripFrom);
    const toMatch = tripTo.includes(reqTo) || reqTo.includes(tripTo);

    if (!fromMatch || !toMatch) return false;

    // 3. Time Match (±2 hours)
    const tripMinutes = parseTime(trip.time);
    const reqMinutes = parseTime(req.time);
    const diff = Math.abs(tripMinutes - reqMinutes);
    
    // Simple check for same day time difference
    // Note: Does not currently handle midnight wrapping (e.g. 23:00 vs 01:00 next day) 
    // as dates must match exactly per requirements
    return diff <= 120;
  });
};