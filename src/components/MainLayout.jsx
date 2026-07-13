import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import BottomNav from '@/components/BottomNav';
import { UserCircle2 } from 'lucide-react';
import { useUser } from '@/contexts/UserContext'; 
import { useTrips } from '@/contexts/TripsContext';
import { useRideRequests } from '@/contexts/RideRequestsContext';
import { useBookings } from '@/contexts/BookingsContext';
import { useToast } from '@/components/ui/use-toast'; 
import { supabase } from '@/lib/supabase'; 
import { sendMatchEmail, sendDriverAutoAcceptEmail } from '@/lib/emails';  
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from '@/components/ui/alert-dialog';

const MainLayout = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, profile, openLoginModal } = useUser(); 
  const { trips, fetchTrips } = useTrips();
  const { getUserRideRequests, updateRideRequest, requests } = useRideRequests(); 
  const { getUpcomingBookings, fetchBookings } = useBookings();
  const { toast } = useToast(); 
  const [matchFound, setMatchFound] = useState(null);
  
  const [hasUnread, setHasUnread] = useState(false);

  const navLinks =[
    { to: '/find-ride', label: 'Find a ride' },
    { to: '/offer-ride', label: 'Offer a ride' },
    { to: '/rides', label: 'My rides' },
  ];

  const isActive = (path) => location.pathname === path;

  const myRequests = getUserRideRequests();
  const upcomingBookings = getUpcomingBookings();

  const setUnreadBadge = (unread) => {
    localStorage.setItem('weep_unread_rides', unread ? 'true' : 'false');
    window.dispatchEvent(new CustomEvent('unread-rides-changed'));
  };

  useEffect(() => {
    const checkUnread = () => {
      setHasUnread(localStorage.getItem('weep_unread_rides') === 'true');
    };
    checkUnread();

    window.addEventListener('unread-rides-changed', checkUnread);
    return () => window.removeEventListener('unread-rides-changed', checkUnread);
  }, []);

  useEffect(() => {
    if (!user || trips.length === 0 || requests.length === 0) return;

    const myDriverTrips = trips.filter(t => t.driverId === user.id && t.status === 'upcoming');
    if (myDriverTrips.length === 0) return;

    const notifiedDriverMatches = JSON.parse(localStorage.getItem('weep_notified_driver_matches') || '[]');

    const checkDriverMatches = async () => {
      for (const trip of myDriverTrips) {
        let autoAccept = false;
        try {
          const parsed = JSON.parse(trip.description);
          autoAccept = parsed.autoAccept || false;
        } catch (e) {}

        if (trip.seats <= 0) continue;

        const tripRoute = [trip.from, ...(trip.stops || []), trip.to].map(c => c.toLowerCase());
        const tripDate = new Date(trip.date);
        tripDate.setHours(0,0,0,0);

        const matchingReq = requests.find(req => {
          if (req.status && req.status !== 'active') return false;
          if (req.user === user.id) return false;

          if (notifiedDriverMatches.includes(`${trip.id}-${req.id}`)) return false;

          const fromIdx = tripRoute.findIndex(c => c.includes(req.from.toLowerCase()));
          const toIdx = tripRoute.findIndex(c => c.includes(req.to.toLowerCase()));
          if (fromIdx === -1 || toIdx === -1 || fromIdx >= toIdx) return false;

          if (req.dateRange?.from) {
              const reqFromDate = new Date(req.dateRange.from);
              reqFromDate.setHours(0,0,0,0);
              if (tripDate < reqFromDate) return false;
          }
          if (req.dateRange?.to) {
              const reqToDate = new Date(req.dateRange.to);
              reqToDate.setHours(0,0,0,0);
              if (tripDate > reqToDate) return false;
          } else if (req.dateRange?.from) {
              const reqFromDate = new Date(req.dateRange.from);
              reqFromDate.setHours(0,0,0,0);
              if (tripDate.getTime() !== reqFromDate.getTime()) return false;
          }

          if (parseInt(req.seatsNeeded, 10) > trip.seats) return false;

          return true;
        });

        if (matchingReq) {
          notifiedDriverMatches.push(`${trip.id}-${matchingReq.id}`);
          localStorage.setItem('weep_notified_driver_matches', JSON.stringify(notifiedDriverMatches));

          if (autoAccept) {
            try {
              const { error } = await supabase.from('bookings').insert([{
                trip_id: trip.id,
                passenger_id: matchingReq.user,
                seats_booked: parseInt(matchingReq.seatsNeeded, 10),
                total_price: parseFloat((trip.price * matchingReq.seatsNeeded).toFixed(2)),
                pickup_location: matchingReq.from,
                dropoff_location: matchingReq.to
              }]);

              if (error) throw error;

              setUnreadBadge(true);
              updateRideRequest(matchingReq.id, { status: 'fulfilled' });
              
              await fetchTrips();
              await fetchBookings();

              const { data: driverProfile } = await supabase
                .from('profiles')
                .select('full_name')
                .eq('id', trip.driverId)
                .maybeSingle();

              sendDriverAutoAcceptEmail({
                toEmail: user.email,
                driverName: driverProfile?.full_name || 'Vairuotojau',
                passengerName: 'Keleivis',
                fromCity: matchingReq.from,
                toCity: matchingReq.to,
                tripDate: trip.date,
                seatsBooked: matchingReq.seatsNeeded,
                tripId: trip.id
              });

              toast({
                title: "🚗 Keleivis priimtas automatiškai!",
                description: `Keleivis (${matchingReq.from} → ${matchingReq.to}, ${matchingReq.seatsNeeded} vt.) automatiškai rezervavo vietą jūsų kelionėje!`,
                duration: 6000
              });

            } catch (err) {
              console.error("Auto accept booking failed:", err);
            }
          } else {
            setUnreadBadge(true);
            toast({
              title: "🙋‍♂️ Naujas keleivio pasiūlymas!",
              description: `Keleivis ieško kelionės jūsų maršrutu (${matchingReq.from} → ${matchingReq.to}). Rankiniu būdu patvirtinkite jį per kelionės valdymą!`,
              duration: 6000
            });
          }
          break; 
        }
      }
    };

    checkDriverMatches();
  }, [user, trips, requests]);

  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('realtime-global-notifs')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
      }, (payload) => {
        const newMsg = payload.new;
        if (newMsg.sender_id === user.id) return;

        const isRecipient = newMsg.recipient_id === user.id;
        const isGroupParticipant = !newMsg.recipient_id && (
          upcomingBookings.some(b => b.trip_id === newMsg.trip_id) ||
          trips.some(t => t.id === newMsg.trip_id && t.driverId === user.id)
        );

        if (isRecipient || isGroupParticipant) {
          setUnreadBadge(true);
          toast({
            title: `💬 Nauja žinutė nuo ${newMsg.sender_name}`,
            description: newMsg.content.length > 55 ? `${newMsg.content.slice(0, 55)}...` : newMsg.content,
          });
        }
      })
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'bookings',
      }, (payload) => {
        const booking = payload.new || payload.old;
        if (booking && booking.passenger_id === user.id) {
          setUnreadBadge(true);
          if (payload.eventType === 'DELETE') {
            toast({
              variant: 'destructive',
              title: '❌ Rezervacija atšaukta',
              description: 'Jūsų kelionės rezervacija buvo pašalinta arba atšaukta.',
            });
          } else {
            toast({
              title: '🔄 Rezervacija atnaujinta',
              description: 'Kelionės rezervacijos detalės buvo pakeistos.',
            });
          }
        }
      })
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'trips',
      }, (payload) => {
        const trip = payload.new || payload.old;
        if (trip) {
          const isMyBookedTrip = upcomingBookings.some(b => b.trip_id === trip.id);
          if (isMyBookedTrip) {
            setUnreadBadge(true);
            if (payload.eventType === 'DELETE' || trip.status === 'cancelled') {
              toast({
                variant: 'destructive',
                title: '🚨 Kelionė atšaukta!',
                description: `Vairuotojas atšaukė jūsų būsimą kelionę ${trip.origin} -> ${trip.destination}.`,
              });
            } else {
              toast({
                title: '🔄 Kelionės pokytis!',
                description: `Pasikeitė jūsų būsimos kelionės ${trip.origin} -> ${trip.destination} detalės.`,
              });
            }
          }
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, upcomingBookings, trips]);

  useEffect(() => {
    if (!user || trips.length === 0 || myRequests.length === 0) return;

    const notifiedMatches = JSON.parse(localStorage.getItem('weep_notified_matches') || '[]');
    const now = new Date();

    for (const req of myRequests) {
      if (req.status && req.status !== 'active') continue;

      let isTooOld = false;
      if (req.dateRange?.to) {
        const toDate = new Date(req.dateRange.to);
        toDate.setHours(23, 59, 59, 999);
        if (now > toDate) isTooOld = true;
      } else if (req.dateRange?.from) {
        const fromDate = new Date(req.dateRange.from);
        fromDate.setHours(23, 59, 59, 999);
        if (now > fromDate) isTooOld = true;
      }

      if (isTooOld) {
        updateRideRequest(req.id, { status: 'expired' });
        continue;
      }

      const hasOverlappingBooking = upcomingBookings.some(b => {
        const bDate = new Date(b.date);
        bDate.setHours(0,0,0,0);
        
        const routeMatch = 
          (b.pickup?.toLowerCase().includes(req.from.toLowerCase()) || b.from?.toLowerCase().includes(req.from.toLowerCase())) &&
          (b.dropoff?.toLowerCase().includes(req.to.toLowerCase()) || b.to?.toLowerCase().includes(req.to.toLowerCase()));

        if (!routeMatch) return false;

        if (req.dateRange?.from && req.dateRange?.to) {
            const from = new Date(req.dateRange.from); from.setHours(0,0,0,0);
            const to = new Date(req.dateRange.to); to.setHours(0,0,0,0);
            return bDate >= from && bDate <= to;
        } else if (req.dateRange?.from) {
            const from = new Date(req.dateRange.from); from.setHours(0,0,0,0);
            return bDate.getTime() === from.getTime();
        }
        return false;
      });

      if (hasOverlappingBooking) {
        updateRideRequest(req.id, { status: 'fulfilled' });
        continue;
      }

      const match = trips.find(t => {
        if (t.status !== 'upcoming' || t.seats < req.seatsNeeded) return false;
        if (notifiedMatches.includes(`${req.id}-${t.id}`)) return false;

        const fullRoute =[t.from, ...(t.stops || []), t.to].map(c => c.toLowerCase());
        const fromIdx = fullRoute.findIndex(c => c.includes(req.from.toLowerCase()));
        const toIdx = fullRoute.findIndex(c => c.includes(req.to.toLowerCase()));
        if (fromIdx === -1 || toIdx === -1 || fromIdx >= toIdx) return false;

        const tripDate = new Date(t.date);
        tripDate.setHours(0,0,0,0);
        if (req.dateRange?.from) {
            const fromDate = new Date(req.dateRange.from); fromDate.setHours(0,0,0,0);
            if (tripDate < fromDate) return false;
        }
        if (req.dateRange?.to) {
            const toDate = new Date(req.dateRange.to); toDate.setHours(0,0,0,0);
            if (tripDate > toDate) return false;
        } else if (req.dateRange?.from) {
            const fromDate = new Date(req.dateRange.from); fromDate.setHours(0,0,0,0);
            if (tripDate.getTime() !== fromDate.getTime()) return false;
        }

        if (req.timeRange && t.time) {
            const[th, tm] = t.time.split(':').map(Number);
            const tripMin = th * 60 + tm;
            if (tripMin < req.timeRange[0] || tripMin > req.timeRange[1]) return false;
        }
        return true;
      });

      if (match) {
        setMatchFound({ request: req, trip: match });
        setUnreadBadge(true);

        toast({
          title: "🎉 Rastas kelionės atitikmuo!",
          description: `Rasta kelionė jūsų maršrutu: ${match.from} -> ${match.to}`,
        });

        if (req.emailNotify) {
          sendMatchEmail({
            toEmail: user.email,
            passengerName: user.user_metadata?.full_name || 'Vartotojau',
            fromCity: match.from,
            toCity: match.to,
            tripDate: match.date,
            tripTime: match.time,
            tripId: match.id
          });
        }

        localStorage.setItem('weep_notified_matches', JSON.stringify([...notifiedMatches, `${req.id}-${match.id}`]));
        break; 
      }
    }
  },[user, trips, myRequests.length, upcomingBookings.length]);

  return (
    <div className="min-h-screen bg-[#F2F2F2] flex flex-col">
      <nav className="bg-white shadow-sm border-b border-[#1C1C1C]/10 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-4">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2">
              <span className="text-xl md:text-2xl font-bold text-[#1C1C1C]">Weep</span>
            </Link>

            <div className="hidden md:flex items-center gap-8">
              {navLinks.map(link => {
                const isRidesLink = link.to === '/rides';
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={`font-bold text-sm transition-colors relative ${
                      isActive(link.to) 
                        ? 'text-[#1C1C1C]' 
                        : 'text-[#1C1C1C]/60 hover:text-[#1C1C1C]'
                    }`}
                  >
                    {link.label}
                    {isRidesLink && hasUnread && (
                      <span className="absolute -top-1 -right-2 w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                    )}
                  </Link>
                );
              })}
              
              {user && (
                <Link
                  to="/profile"
                  className={`font-bold text-sm transition-colors ${
                    isActive('/profile') 
                      ? 'text-[#1C1C1C]' 
                      : 'text-[#1C1C1C]/60 hover:text-[#1C1C1C]'
                  }`}
                >
                  Profile
                </Link>
              )}
              
              {user ? (
                <Link to="/profile">
                  <div className="w-10 h-10 rounded-full bg-[#FFD43B] flex items-center justify-center hover:brightness-95 transition-all border border-[#1C1C1C]/10 overflow-hidden">
                    {profile?.avatar_url ? (
                      <img src={profile.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-[#1C1C1C] font-bold text-sm">
                        {profile?.full_name ? profile.full_name[0].toUpperCase() : (user.email ? user.email[0].toUpperCase() : <UserCircle2 className="w-6 h-6" />)}
                      </span>
                    )}
                  </div>
                </Link>
              ) : (
                <Button 
                  onClick={openLoginModal}
                  className="rounded-full bg-[#1C1C1C] text-white hover:bg-[#1C1C1C]/90 font-bold px-6 h-10"
                >
                  Log in
                </Button>
              )}
            </div>
          </div>
        </div>
      </nav>

      <main className="flex-1 pb-20 md:pb-0">
        {children}
      </main>

      <BottomNav />

      <AlertDialog open={!!matchFound} onOpenChange={(isOpen) => { if (!isOpen) setMatchFound(null); }}>
        <AlertDialogContent>
           <AlertDialogTitle>We found a ride for you! 🎉</AlertDialogTitle>
           <AlertDialogDescription>
              A new trip from <strong className="text-black">{matchFound?.trip.from}</strong> to <strong className="text-black">{matchFound?.trip.to}</strong> on {matchFound?.trip.date} matches your request!
           </AlertDialogDescription>
           <div className="flex gap-2 justify-end mt-4">
              <AlertDialogCancel onClick={() => setMatchFound(null)}>Dismiss</AlertDialogCancel>
              <AlertDialogAction className="bg-[#1C1C1C] text-white hover:bg-[#1C1C1C]/90" onClick={() => {
                 navigate(`/trip/${matchFound?.trip.id}`);
                 setMatchFound(null);
              }}>
                 View Trip
              </AlertDialogAction>
           </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default MainLayout;