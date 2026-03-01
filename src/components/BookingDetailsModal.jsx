import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { useBookings } from '@/contexts/BookingsContext';
import { useToast } from '@/components/ui/use-toast';
import { X, Calendar, Clock, Star } from 'lucide-react';
import BookingModal from './BookingModal';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from '@/components/ui/alert-dialog';

const BookingDetailsModal = ({ isOpen, onClose, booking }) => {
  const { cancelBooking } = useBookings();
  const { toast } = useToast();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [showCancelAlert, setShowCancelAlert] = useState(false);

  if (!booking) return null;

  // Construct edit context carefully to ensure all route data exists
  const tripContextForEdit = {
      ...booking.trip,
      from: booking.trip?.origin || booking.from, // Fallback to booking data if trip data missing
      to: booking.trip?.destination || booking.to,
      stops: booking.trip?.stops || [], // Ensure stops array exists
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

  return (
    <AnimatePresence>
      {isOpen && (
        <>
        <motion.div 
            key="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50" 
            onClick={onClose} 
        />
        <motion.div 
            key="content"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed inset-x-0 bottom-0 md:inset-0 md:flex md:items-center md:justify-center z-50 pointer-events-none"
        >
            <div className="bg-white rounded-t-3xl md:rounded-3xl p-6 max-w-lg w-full mx-auto pointer-events-auto shadow-2xl">
                <div className="flex justify-between mb-4">
                    <h2 className="text-2xl font-bold text-[#1C1C1C]">Booking Details</h2>
                    <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full"><X className="w-6 h-6 text-[#1C1C1C]" /></button>
                </div>
                
                {/* Visual of specific segment */}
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

                <div className="flex gap-3">
                    <Button variant="outline" className="flex-1 rounded-full border-gray-300 h-12" onClick={() => { setIsEditModalOpen(true); onClose(); }}>Edit Booking</Button>
                    <Button variant="destructive" className="flex-1 rounded-full h-12" onClick={() => setShowCancelAlert(true)}>Cancel Trip</Button>
                </div>
            </div>
        </motion.div>
        </>
      )}

      {/* Re-use the smart booking modal for editing */}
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