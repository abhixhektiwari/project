import React, { useState } from 'react';
import { Search, Clock, Train, AlertTriangle, Calendar, Navigation, ArrowRight } from 'lucide-react';
import StationSearch from './StationSearch';

interface StationData {
    properties: {
        name: string;
        code: string;
    };
    geometry: {
        coordinates: number[];
    };
}

interface TrainSearchResult {
    properties: {
        number: string;
        name: string;
        from_station_name: string;
        to_station_name: string;
        duration_h: number;
        duration_m: number;
        type: string;
    };
}

const LiveTrainStatus: React.FC = () => {
    const [fromStation, setFromStation] = useState<StationData | null>(null);
    const [toStation, setToStation] = useState<StationData | null>(null);
    const [departureDate, setDepartureDate] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [trains, setTrains] = useState<TrainSearchResult[]>([]);
    const [hasSearched, setHasSearched] = useState(false);

    const getTodayDateString = () => {
        const today = new Date();
        return today.toISOString().split('T')[0];
    };

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!fromStation || !toStation || !departureDate) {
            setError('Please select both source and destination stations and a departure date.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setTrains([]);
        setHasSearched(true);

        try {
            const response = await fetch(
                `/api/trains/search?from=${fromStation.properties.code}&to=${toStation.properties.code}`
            );

            if (!response.ok) {
                throw new Error('Failed to fetch trains');
            }

            const data = await response.json();
            setTrains(data);

        } catch (err: unknown) {
            console.error(err);
            setError('Network error: Could not connect to our new railway database.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="max-w-6xl mx-auto space-y-6">
            {/* Search Header */}
            <div className="bg-white rounded-lg shadow-lg p-6 border-t-4 border-orange-500">
                <h2 className="text-2xl font-bold text-gray-900 flex items-center mb-6">
                    <Navigation className="h-6 w-6 mr-2 text-orange-500" />
                    Find Trains
                </h2>

                <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-6 items-end">

                    <StationSearch
                        label="From Station"
                        placeholder="Source station"
                        onSelect={setFromStation}
                    />

                    <div className="hidden md:flex items-center justify-center pb-2 text-gray-400">
                        <ArrowRight className="h-6 w-6" />
                    </div>

                    <StationSearch
                        label="To Station"
                        placeholder="Destination station"
                        onSelect={setToStation}
                    />

                    <div className="flex-1 w-full md:max-w-[200px]">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                        <div className="relative">
                            <Calendar className="h-5 w-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                            <input
                                type="date"
                                required
                                defaultValue={getTodayDateString()}
                                onChange={(e) => setDepartureDate(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full md:w-auto px-8 py-2 bg-orange-600 text-white font-medium rounded-lg hover:bg-orange-700 focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center min-h-[42px]"
                    >
                        {isLoading ? (
                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                        ) : (
                            <>
                                <Search className="h-5 w-5 mr-2" />
                                Search Trains
                            </>
                        )}
                    </button>
                </form>
            </div>

            {/* Error State */}
            {error && (
                <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-lg">
                    <div className="flex items-center">
                        <AlertTriangle className="h-5 w-5 text-red-500 mr-2" />
                        <p className="text-red-700">{error}</p>
                    </div>
                </div>
            )}

            {/* Results State */}
            {hasSearched && !isLoading && !error && (
                <div className="bg-white rounded-lg shadow-lg overflow-hidden border border-gray-200">
                    <div className="bg-gray-50 p-6 border-b border-gray-200 flex flex-col md:flex-row justify-between md:items-center">
                        <div>
                            <h3 className="text-xl font-bold text-gray-900">
                                {trains.length} Trains Found
                            </h3>
                            <p className="text-sm text-gray-500 mt-1">
                                From <span className="font-semibold">{fromStation?.properties.name}</span> to <span className="font-semibold">{toStation?.properties.name}</span> on {departureDate || getTodayDateString()}
                            </p>
                        </div>
                    </div>

                    {trains.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-gray-50 border-b border-gray-200 text-sm font-medium text-gray-500 tracking-wider">
                                        <th className="p-4">Train No.</th>
                                        <th className="p-4">Train Name</th>
                                        <th className="p-4">Origin / Dest</th>
                                        <th className="p-4">Duration</th>
                                        <th className="p-4">Type</th>
                                        <th className="p-4 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {trains.map((train, idx) => (
                                        <tr key={idx} className="hover:bg-orange-50 transition-colors">
                                            <td className="p-4 font-bold text-orange-600">
                                                {train.properties.number}
                                            </td>
                                            <td className="p-4 font-semibold text-gray-900">
                                                {train.properties.name}
                                            </td>
                                            <td className="p-4 text-sm text-gray-700">
                                                <div className="flex flex-col gap-1">
                                                    <span>{train.properties.from_station_name}</span>
                                                    <span className="text-gray-400 text-xs">to</span>
                                                    <span>{train.properties.to_station_name}</span>
                                                </div>
                                            </td>
                                            <td className="p-4 text-sm text-gray-600">
                                                <div className="flex items-center">
                                                    <Clock className="h-4 w-4 mr-1 text-gray-400" />
                                                    {train.properties.duration_h}h {train.properties.duration_m}m
                                                </div>
                                            </td>
                                            <td className="p-4">
                                                <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs font-medium">
                                                    {train.properties.type || 'Express'}
                                                </span>
                                            </td>
                                            <td className="p-4 text-right">
                                                <button className="px-4 py-2 bg-white border border-orange-500 text-orange-600 hover:bg-orange-50 font-medium rounded text-sm transition-colors">
                                                    View Route
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="p-8 text-center flex flex-col items-center justify-center text-gray-500">
                            <Train className="h-12 w-12 text-gray-300 mb-4" />
                            <p className="text-lg font-medium text-gray-900">No direct trains found</p>
                            <p className="mt-1">Try selecting different stations or check for connecting combinations.</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default LiveTrainStatus;
