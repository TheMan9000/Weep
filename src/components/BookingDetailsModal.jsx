import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { useBookings } from '@/contexts/BookingsContext';
import { useToast } from '@/components/ui/use-toast';
import { X, Calendar, Clock, Star, MapPin, CheckCircle2, AlertCircle } from 'lucide-react';
import BookingModal from './BookingModal';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { getCityCoords } from '@/lib/city-coords';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const parsePickupProposal = (pickupField, defaultCity) => {
  if (!pickupField) return { address: defaultCity || '', status: 'confirmed', proposedBy: 'system' };
  try {
    const parsed = JSON.parse(pickupField);
    if (parsed && typeof parsed === 'object' && parsed.address) {
      return parsed;
    }
  } catch (e) {}
  return { address: pickupField, status: 'confirmed', proposedBy: 'system' };
};

function MapClickHandler({ onMapClick }) {
  useMapEvents({
    click(e) {
      onMapClick([e.latlng.lat, e.latlng.lng]);
    },
  });
  return null;
}

const BookingDetailsModal = ({ isOpen, onClose, booking }) => {
  const { cancelBooking, proposePickup, confirmPickup } = useBookings();
  const { toast } = useToast();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [showCancelAlert, setShowCancelAlert] = useState(false);

  // Pick-up derybų lokalioji būsena
  const [isProposingPickup, setIsProposingPickup] = useState(false);
  const [proposeAddress, setProposeAddress] = useState('');
  const [proposeCoords, setProposeCoords] = useState(null);

  if (!booking) return null;

  const tripContextForEdit = {
      ...booking.trip,
      from: booking.trip?.origin || booking.from, 
      to: booking.trip?.destination || booking.to,
      stops: booking.trip?.stops || [], 
      id: booking.trip_id,
      bookingId: booking.id,
      seats: booking.seats,
      pickup: booking.pickup,
      dropoff: booking.dropoff
  };

  const handleCancel = async () => {
    try {
      await cancelBooking(booking.id);
      toast({ title: "Cancelled", description: "Booking removed." });
      onClose();
    } catch(e) { console.error(e); }
  };

  const handleStartProposal = (pickupData) => {
    setProposeAddress(pickupData.address || '');
    if (pickupData.lat && pickupData.lng) {
      setProposeCoords([pickupData.lat, pickupData.lng]);
    } else {
      setProposeCoords(null);
    }
    setIsProposingPickup(true);
  };

  const handleSaveProposal = async () => {
    if (!proposeAddress.trim()) {
      toast({ variant: 'destructive', title: 'Trūksta adreso tekstinio aprašymo' });
      return;
    }
    try {
      const lat = proposeCoords ? proposeCoords[0] : null;
      const lng = proposeCoords ? proposeCoords[1] : null;
      await proposePickup(booking.id, proposeAddress, lat, lng, 'passenger');
      toast({ title: 'Pasiūlymas pateiktas!', description: 'Laukiama vairuotojo patvirtinimo.' });
      setIsProposingPickup(false);
    } catch (err) {
      toast({ variant: 'destructive', title: 'Klaida', description: err.message });
    }
  };

  const handleConfirmSpot = async (currentProposal) => {
    try {
      await confirmPickup(booking.id, currentProposal);
      toast({ title: 'Suderinta!', description: 'Sėkmingai patvirtinta bendra pick-up lokacija!' });
    } catch (err) {
      toast({ variant: 'destructive', title: 'Klaida', description: err.message });
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
        <motion.div 
            key="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-[100]" 
            onClick={onClose} 
        />
        <motion.div 
            key="content"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed inset-x-0 bottom-0 md:inset-0 md:flex md:items-center md:justify-center z-[101] pointer-events-none animate-in" 
        >
            <div className="bg-white rounded-t-3xl md:rounded-3xl p-6 max-w-lg w-full mx-auto pointer-events-auto shadow-2xl max-h-[85vh] overflow-y-auto">                
                <div className="flex justify-between mb-4">
                    <h2 className="text-2xl font-bold text-[#1C1C1C]">Booking Details</h2>
                    <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full"><X className="w-6 h-6 text-[#1C1C1C]" /></button>
                </div>
                
                <div className="bg-gray-50 p-4 rounded-2xl mb-6 flex items-start gap-4">
                    <div className="flex flex-col items-center gap-1 mt-1">
                        <div className="w-3 h-3 rounded-full bg-green-500 border-2 border-green-500"/>
                        <div className="w-0.5 h-10 bg-gray-300"/>
                        <div className="w-3 h-3 rounded-full bg-red-500 border-2 border-red-500"/>
                    </div>
                    <div className="space-y-6 w-full">
                        <div>
                            <div className="font-bold text-lg text-[#1C1C1C]">{booking.pickup}</div>
                            <div className="text-xs text-gray-500 flex items-center gap-2">
                                <Calendar className="w-3 h-3" /> {booking.date}
                            </div>
                        </div>
                        <div>
                            <div className="font-bold text-lg text-[#1C1C1C]">{booking.dropoff}</div>
                            <div className="text-xs text-gray-500 flex items-center gap-2">
                                <Clock className="w-3 h-3" /> {booking.time}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Pick-up derybų modulis keleiviui */}
                <div className="bg-gray-50 p-4 rounded-2xl mb-6 text-left border">
                   <h3 className="font-bold text-sm text-[#1C1C1C] flex items-center gap-2 mb-3">
                      <MapPin className="w-4 h-4 text-green-600" /> Pickup (Paėmimo) derybos
                   </h3>
                   {(() => {
                      const pickupData = parsePickupProposal(booking.raw_pickup, booking.from);
                      
                      if (isProposingPickup) {
                         return (
                            <div className="space-y-4">
                               <div>
                                  <Label className="text-xs font-bold text-gray-500">Pick-up adresas / patikslinimas</Label>
                                  <Input 
                                     value={proposeAddress} 
                                     onChange={(e) => setProposeAddress(e.target.value)} 
                                     placeholder="Pvz: Circle K Savanorių pr. 10, Kaunas"
                                     className="mt-1 bg-white"
                                  />
                               </div>
                               <div>
                                  <Label className="text-xs font-bold text-gray-500 block mb-1">Pasirinkite tašką žemėlapyje</Label>
                                  <div className="h-[180px] rounded-xl overflow-hidden relative border">
                                     <MapContainer 
                                        center={proposeCoords || getCityCoords(booking.from)} 
                                        zoom={12} 
                                        style={{ height: '100%', width: '100%' }}
                                     >
                                        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                                        {proposeCoords && <Marker position={proposeCoords} />}
                                        <MapClickHandler onMapClick={setProposeCoords} />
                                     </MapContainer>
                                  </div>
                               </div>
                               <div className="flex gap-2">
                                  <Button size="sm" variant="outline" className="flex-1 rounded-full h-10" onClick={() => setIsProposingPickup(false)}>Atšaukti</Button>
                                  <Button size="sm" className="flex-1 bg-black text-white hover:bg-black/90 rounded-full font-bold h-10 text-xs" onClick={handleSaveProposal}>Siūlyti šį tašką</Button>
                               </div>
                            </div>
                         );
                      }

                      if (pickupData.status === 'confirmed') {
                         return (
                            <div className="space-y-3">
                               <div className="flex items-center gap-2 bg-green-50 text-green-800 p-3 rounded-xl border border-green-100 text-xs">
                                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                                  <div>
                                     <p className="font-bold">Suderinta pick-up vieta!</p>
                                     <p className="opacity-90">{pickupData.address}</p>
                                  </div>
                               </div>
                               {pickupData.lat && pickupData.lng && (
                                   <div className="h-[120px] rounded-xl overflow-hidden shadow-sm relative border">
                                      <MapContainer 
                                         center={[pickupData.lat, pickupData.lng]} 
                                         zoom={14} 
                                         scrollWheelZoom={false} 
                                         dragging={false} 
                                         zoomControl={false}
                                         style={{ height: '100%', width: '100%' }}
                                      >
                                         <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                                         <Marker position={[pickupData.lat, pickupData.lng]} />
                                      </MapContainer>
                                   </div>
                                )}
                               <Button size="sm" variant="outline" className="w-full rounded-full" onClick={() => handleStartProposal(pickupData)}>Pasiūlyti naują vietą</Button>
                            </div>
                         );
                      }

                      // status === 'proposed'
                      const isMeProposer = pickupData.proposedBy === 'passenger';
                      return (
                         <div className="space-y-3">
                            <div className="flex items-start gap-2 bg-amber-50 text-amber-800 p-3 rounded-xl border border-amber-100 text-xs">
                               <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                               <div>
                                  <p className="font-bold">{isMeProposer ? 'Laukiama vairuotojo patvirtinimo...' : 'Vairuotojas siūlo pickup tašką:'}</p>
                                  <p className="opacity-90">{pickupData.address}</p>
                               </div>
                            </div>
                            {pickupData.lat && pickupData.lng && (
                               <div className="h-[120px] rounded-xl overflow-hidden shadow-sm relative border">
                                  <MapContainer 
                                     center={[pickupData.lat, pickupData.lng]} 
                                     zoom={14} 
                                     scrollWheelZoom={false} 
                                     dragging={false} 
                                     zoomControl={false}
                                     style={{ height: '100%', width: '100%' }}
                                  >
                                     <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                                     <Marker position={[pickupData.lat, pickupData.lng]} />
                                  </MapContainer>
                               </div>
                            )}
                            <div className="flex gap-2">
                               {!isMeProposer && (
                                  <Button size="sm" className="flex-1 bg-green-600 hover:bg-green-700 text-white rounded-full font-bold" onClick={() => handleConfirmSpot(pickupData)}>Patvirtinti tašką</Button>
                               )}
                               <Button size="sm" variant="outline" className="flex-1 rounded-full" onClick={() => handleStartProposal(pickupData)}>
                                  {isMeProposer ? 'Keisti pasiūlymą' : 'Siūlyti kitą'}
                               </Button>
                            </div>
                         </div>
                      );
                   })()}
                </div>

                <div className="flex gap-3">
                    <Button variant="outline" className="flex-1 rounded-full border-gray-300 h-12" onClick={() => { setIsEditModalOpen(true); onClose(); }}>Edit Booking</Button>
                    <Button variant="destructive" className="flex-1 rounded-full h-12" onClick={() => setShowCancelAlert(true)}>Cancel Trip</Button>
                </div>
            </div>
        </motion.div>
        </>
      )}

      <BookingModal 
        isOpen={isEditModalOpen} 
        onClose={() => setIsEditModalOpen(false)} 
        ride={tripContextForEdit} 
      />

      <AlertDialog open={showCancelAlert} onOpenChange={setShowCancelAlert}>
          <AlertDialogContent>
              <AlertDialogTitle>Cancel Booking?</AlertDialogTitle>
              <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
              <div className="flex justify-end gap-2">
                  <AlertDialogCancel>Back</AlertDialogCancel>
                  <AlertDialogAction onClick={handleCancel} className="bg-red-600">Confirm Cancel</AlertDialogAction>
              </div>
          </AlertDialogContent>
      </AlertDialog>
    </AnimatePresence>
  );
};

export default BookingDetailsModal;