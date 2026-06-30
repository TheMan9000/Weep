import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar, Clock, Users, Info, Sparkles } from 'lucide-react';

// Preferencų atvaizdavimo žemėlapis (piktogramos)
const PREFERENCE_MAP = {
  women_only: { label: 'Tik moterys', desc: 'Kelionė skirta tik moterims', icon: '👩‍🦰' },
  quiet_trip: { label: 'Tyli kelionė', desc: 'Be pokalbių / ramus važiavimas', icon: '🤫' },
  no_smoking: { label: 'Nerūkoma', desc: 'Rūkyti draudžiama (smoke-free)', icon: '🚭' },
  iqos_friendly: { label: 'IQOS draugiška', desc: 'Leidžiama naudoti IQOS', icon: '⚡' },
  kids_friendly: { label: 'Tinka su vaikais', desc: 'Galima keliauti su nepilnamečiais', icon: '👶' },
  disabled_friendly: { label: 'Pritaikyta neįgaliesiems', desc: 'Patogu neįgaliesiems', icon: '♿' },
  pet_friendly: { label: 'Galima su augintiniais', desc: 'Leidžiami gyvūnai', icon: '🐾' },
  food_allowed: { label: 'Galima valgyti / gerti', desc: 'Leidžiama užkąsti kelionės metu', icon: '🍕' },
  luggage_space: { label: 'Vieta bagažui', desc: 'Yra vietos didesniam bagažui', icon: '🧳' },
  bank_transfer: { label: 'Apmokėjimas pavedimu', desc: 'Apmokėjimo tipas', icon: '💳' }
};

// Iššifruojame pastabas bei konkrečius kelionės preferencus iš JSON aprašymo lauko
const getTripDescriptionDetails = (descriptionField) => {
  if (!descriptionField) return { notes: '', preferences: {} };
  try {
    const parsed = JSON.parse(descriptionField);
    if (parsed && typeof parsed === 'object' && (parsed.notes !== undefined || parsed.preferences)) {
      return {
        notes: parsed.notes || '',
        preferences: parsed.preferences || {}
      };
    }
  } catch (e) {}
  return { notes: descriptionField, preferences: {} };
};

const DriverTripDetailsModal = ({ isOpen, onClose, trip }) => {
  if (!trip) return null;

  const isPast = trip.status === 'completed';
  const parsedDesc = getTripDescriptionDetails(trip.description);

  // Filtruojame aktyvius preferencus šiai kelionei
  const activePrefs = Object.entries(parsedDesc.preferences)
    .filter(([_, val]) => val)
    .map(([key, _]) => ({ id: key, ...PREFERENCE_MAP[key] }))
    .filter(p => p.label !== undefined);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Pakeista: z-50 -> z-[100] */}
          <motion.div
            className="fixed inset-0 bg-black/50 z-[100]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          {/* Pakeista: z-50 -> z-[101] */}
          <motion.div
            className="fixed inset-x-0 bottom-0 md:inset-0 md:flex md:items-center md:justify-center z-[101]"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          >
            <div className="bg-white rounded-t-3xl md:rounded-3xl p-6 pb-8 max-w-lg w-full mx-auto max-h-[82vh] md:max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-[#1C1C1C]">Trip Details</h2>
                <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="flex justify-between items-start mb-6">
                 <div className="space-y-1">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                        isPast ? 'bg-gray-100 text-gray-600' : 'bg-green-100 text-green-700'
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
                    <p className="font-bold text-sm truncate">#{String(trip.id).slice(0, 8)}</p>
                </div>
              </div>
              
              {/* Tekstinių pastabų išvedimas */}
              {parsedDesc.notes && (
                  <div className="mb-6">
                    <p className="font-bold text-xs text-gray-400 uppercase tracking-wider mb-2">Notes</p>
                    <p className="text-gray-700 bg-gray-50 p-3 rounded-xl text-sm italic">"{parsedDesc.notes}"</p>
                  </div>
              )}

              {/* Taisyklių / nuostatų išvedimas */}
              {activePrefs.length > 0 && (
                <div className="mb-2">
                  <p className="font-bold text-xs text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-[#FFD43B]" /> Rules & Amenities
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {activePrefs.map(pref => (
                      <div key={pref.id} className="bg-gray-50/50 p-2.5 rounded-xl border border-gray-100 flex items-center gap-2.5">
                        <span className="text-xl select-none">{pref.icon}</span>
                        <div>
                          <p className="font-bold text-xs text-[#1C1C1C]">{pref.label}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default DriverTripDetailsModal;