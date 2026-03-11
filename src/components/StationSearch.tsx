import { useState, useEffect, useRef } from 'react';
import { MapPin } from 'lucide-react';

interface Station {
    properties: {
        name: string;
        code: string;
    };
    geometry: {
        coordinates: number[];
    };
}

interface StationSearchProps {
    label: string;
    onSelect: (station: Station | null) => void;
    placeholder?: string;
}

export default function StationSearch({ label, onSelect, placeholder = "Enter station name or code" }: StationSearchProps) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<Station[]>([]);
    const [isOpen, setIsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const wrapperRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [wrapperRef]);

    useEffect(() => {
        const searchStations = async () => {
            if (query.length < 2) {
                setResults([]);
                return;
            }

            setIsLoading(true);
            try {
                const response = await fetch(`/api/stations/search?q=${encodeURIComponent(query)}`);
                if (response.ok) {
                    const data = await response.json();
                    setResults(data);
                    setIsOpen(true);
                }
            } catch (error) {
                console.error("Failed to search stations", error);
            } finally {
                setIsLoading(false);
            }
        };

        const debounceFn = setTimeout(() => {
            searchStations();
        }, 300); // 300ms debounce

        return () => clearTimeout(debounceFn);
    }, [query]);

    const handleSelect = (station: Station) => {
        setQuery(`${station.properties.name} (${station.properties.code})`);
        setIsOpen(false);
        onSelect(station);
    };

    return (
        <div className="flex-1 w-full relative" ref={wrapperRef}>
            <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
            <div className="relative">
                <MapPin className="h-5 w-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                    type="text"
                    placeholder={placeholder}
                    value={query}
                    onChange={(e) => {
                        setQuery(e.target.value);
                        if (e.target.value === '') {
                            onSelect(null);
                        }
                    }}
                    onFocus={() => { if (results.length > 0) setIsOpen(true) }}
                    className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 w-full"
                />
                {isLoading && (
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-orange-500"></div>
                    </div>
                )}
            </div>

            {isOpen && results.length > 0 && (
                <ul className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-auto">
                    {results.map((station, idx) => (
                        <li
                            key={idx}
                            onClick={() => handleSelect(station)}
                            className="cursor-pointer hover:bg-orange-50 px-4 py-2 flex items-center justify-between border-b last:border-b-0 border-gray-100"
                        >
                            <span className="font-medium text-gray-900">{station.properties.name}</span>
                            <span className="text-sm font-mono text-orange-600 bg-orange-100 px-2 py-0.5 rounded">{station.properties.code}</span>
                        </li>
                    ))}
                </ul>
            )}
            {isOpen && results.length === 0 && query.length >= 2 && !isLoading && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg p-4 text-center text-gray-500 text-sm">
                    No stations found
                </div>
            )}
        </div>
    );
}
