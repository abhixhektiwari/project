import React, { useMemo, useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default Leaflet icon not showing correctly in React
// https://github.com/PaulLeCam/react-leaflet/issues/453
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';
import iconRetina from 'leaflet/dist/images/marker-icon-2x.png';

const DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconRetinaUrl: iconRetina,
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    tooltipAnchor: [16, -28],
    shadowSize: [41, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

interface Complaint {
    id: string;
    title: string;
    category: string;
    priority: string;
    status: string;
    submittedBy: string;
    trainNumber: string;
    date: string;
    description: string;
    assignedTo: string;
    location: string;
}

interface LiveMapProps {
    complaints: Complaint[];
}

// Approximate center of India
const defaultCenter: [number, number] = [21.1458, 79.0882];
const defaultZoom = 5;

// Simple mapping of locations to coordinates for demonstration purposes
const locationCoordinates: Record<string, [number, number]> = {
    'New Delhi': [28.6139, 77.2090],
    'Mumbai': [19.0760, 72.8777],
    'Chennai': [13.0827, 80.2707],
    'Kolkata': [22.5726, 88.3639],
    'Bangalore': [12.9716, 77.5946],
    'Hyderabad': [17.3850, 78.4867],
    'Ahmedabad': [23.0225, 72.5714],
    'Pune': [18.5204, 73.8567],
};

const LiveMap: React.FC<LiveMapProps> = ({ complaints }) => {
    const [coordsCache, setCoordsCache] = useState<Record<string, [number, number]>>(locationCoordinates);

    useEffect(() => {
        const fetchCoords = async () => {
            const newCache = { ...coordsCache };
            let updated = false;

            for (const complaint of complaints) {
                const loc = complaint.location;
                if (!loc) continue;

                // Skip if already in cache
                if (newCache[loc]) continue;

                // Skip if it strongly matches our simple hardcoded index
                const matchesStatic = Object.keys(locationCoordinates).some(k => loc.toLowerCase().includes(k.toLowerCase()));
                if (matchesStatic) continue;

                // Try checking the local station database first for precise coordinates
                try {
                    const [fromStation] = loc.split('-');
                    const searchTerm = fromStation ? fromStation.trim() : loc;

                    const localRes = await fetch(`/api/stations/search?q=${encodeURIComponent(searchTerm)}`);
                    if (localRes.ok) {
                        const localData = await localRes.json();
                        if (localData && localData.length > 0 && localData[0].geometry?.coordinates) {
                            // GeoJSON is [lng, lat], Leaflet is [lat, lng]
                            const [lng, lat] = localData[0].geometry.coordinates;
                            newCache[loc] = [lat, lng];
                            updated = true;
                            continue; // Success, go to next complaint
                        }
                    }
                } catch (e) {
                    console.error('Local geocoding failed, trying fallback...', e);
                }

                // Fallback to OSM Nominatim
                try {
                    // Respect Rate Limit
                    await new Promise(resolve => setTimeout(resolve, 1100));

                    const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(loc + ', India')}&limit=1`);
                    const data = await response.json();

                    if (data && data.length > 0) {
                        newCache[loc] = [parseFloat(data[0].lat), parseFloat(data[0].lon)];
                    } else {
                        // Mark as invalid
                        newCache[loc] = [-1, -1];
                    }
                    updated = true;
                } catch (error) {
                    console.error('Geocoding error:', error);
                    break;
                }
            }

            if (updated) {
                setCoordsCache(newCache);
            }
        };

        fetchCoords();
    }, [complaints, coordsCache]);

    const markers = useMemo(() => {
        return complaints.map(complaint => {
            let position: [number, number] | null = null;
            const loc = complaint.location;

            if (!loc) return { ...complaint, position: null };

            // Check hardcoded static cities first for mega-hubs
            const staticMatch = Object.keys(locationCoordinates).find(k => loc.toLowerCase().includes(k.toLowerCase()));
            if (staticMatch) {
                const [lat, lng] = locationCoordinates[staticMatch];
                position = [lat + (Math.random() - 0.5) * 0.1, lng + (Math.random() - 0.5) * 0.1];
            } else if (coordsCache[loc] && coordsCache[loc][0] !== -1) {
                // Use dynamically geocoded position
                position = coordsCache[loc];
            }

            return {
                ...complaint,
                position
            };
        });
    }, [complaints, coordsCache]);

    return (
        <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-lg p-6">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold text-gray-900">Live Complaint Map</h2>
                    <div className="flex space-x-4 text-sm">
                        <div className="flex items-center">
                            <span className="w-3 h-3 bg-red-600 rounded-full mr-2 animate-pulse"></span> Emergency
                        </div>
                        <div className="flex items-center">
                            <span className="w-3 h-3 bg-red-400 rounded-full mr-2"></span> High Priority
                        </div>
                        <div className="flex items-center">
                            <span className="w-3 h-3 bg-yellow-500 rounded-full mr-2"></span> Medium Priority
                        </div>
                    </div>
                </div>

                <div className="h-[600px] rounded-lg overflow-hidden border border-gray-200">
                    <MapContainer
                        center={defaultCenter}
                        zoom={defaultZoom}
                        style={{ height: '100%', width: '100%' }}
                    >
                        <TileLayer
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />
                        {markers.map((marker) => {
                            if (!marker.position) return null;

                            const isEmergency = marker.priority === 'Emergency';
                            const isHighPriority = marker.priority === 'High';

                            return (
                                <Marker key={marker.id} position={marker.position}>
                                    <Popup>
                                        <div className="p-1 min-w-[200px]">
                                            <div className="font-bold text-lg border-b pb-1 mb-2">{marker.title}</div>
                                            <div className="space-y-1 text-sm">
                                                <p><span className="font-semibold text-gray-700">ID:</span> {marker.id}</p>
                                                <p><span className="font-semibold text-gray-700">Category:</span> {marker.category}</p>
                                                <p><span className="font-semibold text-gray-700">Priority:</span> <span className={`${isEmergency ? 'text-red-600 font-bold animate-pulse' : isHighPriority ? 'text-orange-600 font-bold' : 'text-yellow-600'}`}>{marker.priority}</span></p>
                                                <p><span className="font-semibold text-gray-700">Status:</span> {marker.status}</p>
                                                <p><span className="font-semibold text-gray-700">Train:</span> {marker.trainNumber}</p>
                                                <p className="mt-2 pt-2 border-t text-gray-600 italic">"{marker.description.substring(0, 60)}..."</p>
                                            </div>
                                        </div>
                                    </Popup>
                                </Marker>
                            );
                        })}
                    </MapContainer>
                </div>
            </div>
        </div>
    );
};

export default LiveMap;
