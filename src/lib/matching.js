export const parseTime = (timeStr) => {
  if (!timeStr) return 0;
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
};

export const matchRideRequestsToTrip = (trip, requests) => {
  if (!trip || !requests || requests.length === 0) return [];

  return requests.filter(req => {
    if (req.date !== trip.date) return false;

    const tripFrom = trip.from.toLowerCase().trim();
    const reqFrom = req.from.toLowerCase().trim();
    const tripTo = trip.to.toLowerCase().trim();
    const reqTo = req.to.toLowerCase().trim();

    const fromMatch = tripFrom.includes(reqFrom) || reqFrom.includes(tripFrom);
    const toMatch = tripTo.includes(reqTo) || reqTo.includes(tripTo);

    if (!fromMatch || !toMatch) return false;

    const tripMinutes = parseTime(trip.time);
    const reqMinutes = parseTime(req.time);
    const diff = Math.abs(tripMinutes - reqMinutes);
    
    return diff <= 120;
  });
};