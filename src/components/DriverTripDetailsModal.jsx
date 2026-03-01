import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { X, MapPin, Calendar, Clock, Users, Euro, Info } from 'lucide-react';

const DriverTripDetailsModal = ({ isOpen, onClose, trip }) => {
  if (!trip) return null;

  const isPast = trip.status === 'completed';

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className="fixed inset-0 bg-black/50 z-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className="fixed inset-x-0 bottom-0 md:inset-0 md:flex md:items-center md:justify-center z-50"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          >
            <div className="bg-white rounded-t-3xl md:rounded-3xl p-6 max-w-lg w-full mx-auto md:max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-[#1C1C1C]">Trip Details</h2>
                <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="flex justify-between items-start mb-6">
                 <div className="space-y-1">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                        isPast ? 'bg-gray-100 text-gray-500' : 'bg-green-100 text-green-700'
                    }`}>
                        {isPast ? 'Completed' : 'Upcoming'}
                    </span>
                 </div>
                 <div className="text-right">
                    <p className="text-2xl font-bold text-[#1C1C1C]">€{trip.price}</p>
                    <p className="text-xs text-gray-500">per seat</p>
                 </div>
              </div>

              <div className="flex items-start gap-4 mb-8">
                <div className="flex flex-col items-center gap-1 mt-1.5">
                    <div className="w-3 h-3 rounded-full bg-[#1C1C1C]" />
                    <div className="w-0.5 h-10 bg-gray-200" />
                    <div className="w-3 h-3 rounded-full border-2 border-[#1C1C1C] bg-white" />
                </div>
                <div className="space-y-6 flex-1">
                    <div>
                        <p className="font-bold text-lg">{trip.origin}</p>
                        <p className="text-sm text-gray-500 flex items-center gap-2">
                            <Calendar className="w-4 h-4" /> {trip.date}
                        </p>
                    </div>
                    <div>
                        <p className="font-bold text-lg">{trip.destination}</p>
                        <p className="text-sm text-gray-500 flex items-center gap-2">
                            <Clock className="w-4 h-4" /> {trip.time}
                        </p>
                    </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-gray-50 p-4 rounded-xl">
                    <div className="flex items-center gap-2 text-gray-500 mb-1">
                        <Users className="w-4 h-4" />
                        <span className="text-xs font-bold uppercase">Occupancy</span>
                    </div>
                    <p className="font-bold text-lg">
                        {trip.seats_total - trip.seats_available} / {trip.seats_total}
                    </p>
                </div>
                <div className="bg-gray-50 p-4 rounded-xl">
                    <div className="flex items-center gap-2 text-gray-500 mb-1">
                        <Info className="w-4 h-4" />
                        <span className="text-xs font-bold uppercase">Trip ID</span>
                    </div>
                    {/* Fixed: Convert ID to string before slicing */}
                    <p className="font-bold text-sm truncate">#{String(trip.id).slice(0, 8)}</p>
                </div>
              </div>
              
              {trip.description && (
                  <div className="mb-6">
                    <p className="font-bold text-sm mb-2">Notes</p>
                    <p className="text-gray-600 bg-gray-50 p-3 rounded-xl text-sm">{trip.description}</p>
                  </div>
              )}

              <Button onClick={onClose} className="w-full bg-[#1C1C1C] text-white rounded-full h-12">
                Close
              </Button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default DriverTripDetailsModal;