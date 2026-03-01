import React, { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import '../lib/leaflet-hotline.js'; 
import 'leaflet/dist/leaflet.css';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';
import { getCityCoords } from '@/lib/city-coords';
import { Clock, Users, ArrowRight, MapPin, MessageCircle } from 'lucide-react';

const SafeHotline = ({ positions, palette, weight, outlineWidth, selected }) => {
    const map = useMap();

    useEffect(() => {
        if (!map || !positions || positions.length < 2) return;

        // Ensure L.hotline exists before trying to use it
        if (!L.hotline) {
            console.error("Leaflet Hotline plugin not loaded");
            return;
        }

        // The plugin looks for 'alt' for the gradient value
        const hotlineData = positions.map(p => {
            const latlng = L.latLng(p[0], p[1]);
            latlng.alt = p[2]; 
            return latlng;
        });

        const hotlineLayer = L.hotline(hotlineData, {
            palette: palette,
            weight: weight,
            outlineWidth: outlineWidth,
            outlineColor: selected ? '#ffffff' : 'transparent',
            min: 0,
            max: 1
        });

        hotlineLayer.addTo(map);

        return () => {
            if (map.hasLayer(hotlineLayer)) {
                map.removeLayer(hotlineLayer);
            }
        };
    }, [map, positions, palette, weight, outlineWidth, selected]);

    return null;
};

// Fix for default icon issue with webpack
delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// --- Custom Colored Icons ---
const createIcon = (colorUrl) => new L.Icon({
    iconUrl: colorUrl,
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

const startIcon = createIcon('https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png');
const stopIcon = createIcon('https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-gold.png');
const endIcon = createIcon('https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png');
const requestIcon = createIcon('https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png');

// Single Trip View Component
const SingleTripView = ({ item, selectedStop, navigate, onBook, onChat }) => {
    const isDestination = selectedStop === item.to;
    
    const handleRequest = () => {
        if (onBook) {
            // If clicking the destination, don't set it as pickup (pass null)
            onBook(item, isDestination ? null : selectedStop);
        }
    };

    return (
        <div className="bg-white rounded-2xl p-4 shadow-xl border border-gray-100 w-[300px]">
            <div className="flex items-start gap-3 mb-3 border-b border-gray-100 pb-3">
                <img src={item.photo || "https://github.com/shadcn.png"} alt={item.driver} className="w-10 h-10 rounded-full object-cover border border-gray-200" />
                <div>
                    <h3 className="font-bold text-sm text-[#1C1C1C] leading-tight">{item.driver}</h3>
                    <p className="text-xs text-gray-500">{item.car || 'Standard Car'}</p>
                </div>
            </div>

            <div className="mb-3 pl-1">
                <div className="relative pl-4 border-l-2 border-gray-200 ml-1 space-y-2">
                    <div className="relative">
                        <div className={`absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full border-2 bg-white ${selectedStop === item.from ? 'border-green-500 bg-green-500' : 'border-green-500'}`} />
                        <p className={`text-sm ${selectedStop === item.from ? 'font-bold text-[#1C1C1C]' : 'text-gray-600'}`}>{item.from}</p>
                    </div>
                    
                    {item.stops && item.stops.map((stop, i) => (
                            <div key={i} className="relative">
                            <div className={`absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full border-2 bg-white ${selectedStop === stop ? 'border-yellow-400 bg-yellow-400' : 'border-yellow-400'}`} />
                            <p className={`text-sm ${selectedStop === stop ? 'font-bold text-[#1C1C1C]' : 'text-gray-600'}`}>{stop}</p>
                        </div>
                    ))}

                    <div className="relative">
                        <div className={`absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full border-2 bg-white ${selectedStop === item.to ? 'border-red-500 bg-red-500' : 'border-red-500'}`} />
                        <p className={`text-sm ${selectedStop === item.to ? 'font-bold text-[#1C1C1C]' : 'text-gray-600'}`}>{item.to}</p>
                    </div>
                </div>
            </div>

            <div className="flex items-center justify-between text-xs text-gray-500 mb-4 bg-gray-50 p-2 rounded-lg">
                <div className="flex items-center gap-1"><Clock className="w-3 h-3"/> {item.date}, {item.time}</div>
                <div className="flex items-center gap-1"><Users className="w-3 h-3"/> {item.seats} left</div>
            </div>

            <div className="flex items-center justify-between gap-3">
                <div>
                    <span className="text-lg font-bold text-[#1C1C1C]">€{item.price}</span>
                    <span className="text-xs text-gray-400 block -mt-1">per seat</span>
                </div>
                <div className="flex gap-2 flex-1">
                        <Button 
                            size="sm" 
                            onClick={() => onChat ? onChat(item) : navigate(`/trip/${item.id}`)} 
                            variant="outline" 
                            className="flex-1 rounded-full text-xs h-9 border-gray-200 hover:bg-gray-50 text-[#1C1C1C]"
                        >
                            <MessageCircle className="w-4 h-4 mr-1" /> Chat
                        </Button>
                        <Button size="sm" onClick={handleRequest} className="flex-1 bg-[#FFD43B] text-[#1C1C1C] hover:bg-[#FFD43B]/90 rounded-full text-xs h-9 font-bold">Select</Button>
                </div>
            </div>
        </div>
    );
}

// Multi Trip List Component
const MultiTripList = ({ groupItems, navigate, onBook, onChat }) => {
    return (
        <div className="w-[300px] bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden font-sans">
            <div className="bg-[#1C1C1C] text-white p-3 flex justify-between items-center">
                <h3 className="font-bold text-sm flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#FFD43B]" /> 
                    {groupItems.length} Trips Found
                </h3>
            </div>
            <div className="max-h-[300px] overflow-y-auto">
                {groupItems.map(({ trip, stopName, type }, index) => {
                     const isDestination = type === 'end';
                     const fullRoute = [trip.from, ...(trip.stops || []), trip.to];
                     
                     return (
                        <div key={index} className="p-3 border-b border-gray-50 last:border-none hover:bg-gray-50 transition-colors">
                            <div className="flex justify-between items-start mb-2">
                                <div className="flex items-center gap-2">
                                    <img src={trip.photo || "https://github.com/shadcn.png"} alt={trip.driver} className="w-8 h-8 rounded-full object-cover border border-gray-200" />
                                    <div>
                                        <div className="font-bold text-xs text-[#1C1C1C]">{trip.driver}</div>
                                        <div className="text-[10px] text-gray-500">{trip.date}, {trip.time}</div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="font-bold text-sm">€{trip.price}</div>
                                </div>
                            </div>
                            
                            {/* Full Route Display - Shows all stops */}
                            <div className="flex flex-wrap items-center gap-1 text-xs text-gray-600 mb-3 bg-gray-100/50 p-2 rounded">
                                {fullRoute.map((city, i) => (
                                    <React.Fragment key={i}>
                                        <span className={`font-medium ${city === stopName ? 'text-[#1C1C1C] font-bold' : ''}`}>
                                            {city}
                                        </span>
                                        {i < fullRoute.length - 1 && (
                                            <ArrowRight className="w-3 h-3 text-gray-400" />
                                        )}
                                    </React.Fragment>
                                ))}
                            </div>

                            <div className="flex gap-2">
                                <Button 
                                    size="sm" 
                                    onClick={() => onChat ? onChat(trip) : navigate(`/trip/${trip.id}`)} 
                                    variant="outline" 
                                    className="flex-1 h-7 text-xs"
                                >
                                    <MessageCircle className="w-3 h-3 mr-1" /> Chat
                                </Button>
                                <Button 
                                    size="sm" 
                                    onClick={() => onBook(trip, isDestination ? null : stopName)} 
                                    className="flex-1 h-7 text-xs bg-[#FFD43B] text-[#1C1C1C] hover:bg-[#FFD43B]/90"
                                >
                                    Select
                                </Button>
                            </div>
                        </div>
                     );
                })}
            </div>
        </div>
    );
};

const RidePopupContent = ({ groupItems, navigate, onBook, onChat }) => {
    // If only one trip at this location, show the detailed single view
    if (groupItems.length === 1) {
        const { trip, stopName } = groupItems[0];
        return <SingleTripView item={trip} selectedStop={stopName} navigate={navigate} onBook={onBook} onChat={onChat} />;
    }

    // Otherwise show the list view
    return <MultiTripList groupItems={groupItems} navigate={navigate} onBook={onBook} onChat={onChat} />;
}

const RequestPopupContent = ({ item, navigate }) => (
    <div className="w-[280px] p-2 bg-transparent border-none font-sans">
         <div className="bg-white rounded-2xl p-4 shadow-xl border border-blue-100">
            <div className="flex items-start gap-3 mb-2">
                 <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-lg">{item.user.charAt(0)}</div>
                <div>
                    <h3 className="font-bold text-sm text-[#1C1C1C]">{item.user} is looking</h3>
                    <p className="text-xs text-gray-500">{item.from} <ArrowRight className="w-3 h-3 inline"/> {item.to}</p>
                </div>
            </div>
            <p className="text-xs text-gray-600 my-2 italic bg-gray-50 p-2 rounded-lg">"{item.note}"</p>
            <div className="flex gap-2 mt-3">
                <Button size="sm" onClick={() => navigate('/offer-ride')} className="flex-1 bg-[#1C1C1C] text-white hover:bg-[#1C1C1C]/90 rounded-full text-xs h-8">Offer Ride</Button>
                <Button size="sm" onClick={() => navigate(`/chat/${item.id}`)} variant="outline" className="flex-1 rounded-full border-gray-200 text-xs h-8">Message</Button>
            </div>
        </div>
    </div>
);

const AutoZoom = ({ bounds }) => {
    const map = useMap();
    useEffect(() => {
        if (bounds && bounds.length > 0) {
            map.fitBounds(bounds, { padding: [50, 50], maxZoom: 13 });
        }
    }, [bounds, map]);
    return null;
};

const MapView = ({ trips, requests, selectedTrip = null, onBook, onChat }) => {
  const center = [55.1694, 23.8813]; 
  const displayTrips = selectedTrip ? [selectedTrip] : trips;

  const hotlinePalette = {
    0.0: '#22c55e', // Green
    0.5: '#facc15', // Yellow
    1.0: '#ef4444'  // Red
  };

  // 1. Calculate Routes (Polylines)
  const tripRoutes = useMemo(() => {
    return displayTrips.map(trip => {
        const start = getCityCoords(trip.from);
        const end = getCityCoords(trip.to);
        const stopCoords = (trip.stops || []).map(s => getCityCoords(s)).filter(Boolean);
        const allPoints = [start, ...stopCoords, end];
        
        const hotlinePositions = allPoints.map((p, i) => {
           let val = 0.5;
           if (i === 0) val = 0.0;
           else if (i === allPoints.length - 1) val = 1.0;
           return [p[0], p[1], val];
        });

        return { ...trip, hotlinePositions, start, end, stopCoords };
    });
  }, [displayTrips]);

  const groupedMarkers = useMemo(() => {
    const groups = {};
    tripRoutes.forEach(trip => {
        const addToGroup = (coords, type, stopName) => {
            const key = `${coords[0]},${coords[1]}`;
            if (!groups[key]) {
                groups[key] = { coords, items: [] };
            }
            groups[key].items.push({ trip, type, stopName });
        };
        addToGroup(trip.start, 'start', trip.from);
        addToGroup(trip.end, 'end', trip.to);
        trip.stopCoords.forEach((coord, index) => {
            addToGroup(coord, 'stop', trip.stops[index]);
        });
    });
    return Object.values(groups);
  }, [tripRoutes]);

  const bounds = useMemo(() => {
    const allCoords = [];
    tripRoutes.forEach(t => {
        allCoords.push(t.start);
        allCoords.push(t.end);
        t.stopCoords.forEach(s => allCoords.push(s));
    });
    return allCoords.length > 0 ? allCoords : [[54.0, 21.0], [56.5, 26.5]];
  }, [tripRoutes]);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
        <div className="h-[450px] w-full rounded-3xl overflow-hidden shadow-lg z-10">
        <MapContainer center={center} zoom={7} scrollWheelZoom={true} style={{ height: '100%', width: '100%' }}>
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <AutoZoom bounds={bounds} />

            {/* Draw Lines */}
            {tripRoutes.map((trip) => (
                <SafeHotline 
                    key={`line-${trip.id}`}
                    positions={trip.hotlinePositions}
                    palette={hotlinePalette}
                    weight={selectedTrip ? 7 : 4}
                    outlineWidth={selectedTrip ? 2 : 0}
                    selected={!!selectedTrip}
                />
            ))}

            {/* Draw Grouped Markers */}
            {groupedMarkers.map((group, idx) => {
                let icon = stopIcon;
                const types = group.items.map(i => i.type);
                if (types.includes('start')) icon = startIcon;
                else if (types.includes('end')) icon = endIcon;

                return (
                    <Marker key={`marker-${idx}`} position={group.coords} icon={icon}>
                        <Popup className="custom-popup" minWidth={300}>
                            <RidePopupContent 
                                groupItems={group.items} 
                                onBook={onBook} 
                                onChat={onChat}
                                navigate={() => {}} 
                            />
                        </Popup>
                    </Marker>
                );
            })}

            {!selectedTrip && requests.map((request) => (
            <React.Fragment key={`request-${request.id}`}>
                <Marker position={request.coords.from} icon={requestIcon}>
                    <Popup className="custom-popup">
                        <RequestPopupContent item={request} navigate={() => {}} />
                    </Popup>
                </Marker>
                <Polyline
                    positions={[request.coords.from, request.coords.to]}
                    color="#007BFF"
                    weight={3}
                    opacity={0.7}
                    dashArray="5, 5"
                />
            </React.Fragment>
            ))}
        </MapContainer>
        </div>
        
        {selectedTrip ? (
             <div className="flex justify-center">
                 <Button onClick={() => window.dispatchEvent(new CustomEvent('reset-map-selection'))} variant="outline" className="rounded-full border-gray-300">
                    Show All Rides
                 </Button>
             </div>
        ) : (
            <div className="flex flex-wrap justify-center items-center gap-3 sm:gap-6 text-xs sm:text-sm font-medium text-gray-600 p-3 bg-white rounded-2xl shadow-sm border border-gray-100">
                <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-[#22c55e] border border-green-600"></div>
                    <span>Start</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-[#facc15] border border-yellow-500"></div>
                    <span>Stop</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-[#ef4444] border border-red-600"></div>
                    <span>End</span>
                </div>
                <div className="w-px h-4 bg-gray-300 hidden sm:block"></div>
                <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-[#007BFF] border border-blue-600"></div>
                    <span>Ride Request</span>
                </div>
            </div>
        )}
    </motion.div>
  );
};

export default MapView;