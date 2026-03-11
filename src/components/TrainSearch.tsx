import { useState, useEffect, useRef } from 'react';
import { Train } from 'lucide-react';

interface TrainData {
    properties: {
        name: string;
        number: string;
    };
}

interface TrainSearchProps {
    label?: string;
    placeholder?: string;
    onSelect: (train: TrainData | null) => void;
    required?: boolean;
}

const TrainSearch: React.FC<TrainSearchProps> = ({
    label = "Find Train",
    placeholder = "Type Train Name or Number",
    onSelect,
    required = false
}) => {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<TrainData[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [selectedTrain, setSelectedTrain] = useState<TrainData | null>(null);
    const wrapperRef = useRef<HTMLDivElement>(null);

    // Click outside to close
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Debounced Search
    useEffect(() => {
        const timeoutId = setTimeout(async () => {
            if (query.length < 2) {
                setResults([]);
                setIsOpen(false);
                return;
            }

            // Only search if the query doesn't match the currently selected train's number
            if (selectedTrain && query === selectedTrain.properties.number) {
                return;
            }

            setIsLoading(true);
            try {
                const response = await fetch(`/api/trains/autocomplete?q=${encodeURIComponent(query)}`);
                if (response.ok) {
                    const data = await response.json();
                    setResults(data);
                    setIsOpen(true);
                }
            } catch (err) {
                console.error("Failed to fetch trains:", err);
            } finally {
                setIsLoading(false);
            }
        }, 400);

        return () => clearTimeout(timeoutId);
    }, [query, selectedTrain]);

    const handleSelect = (train: TrainData) => {
        setSelectedTrain(train);
        setQuery(train.properties.number); // Display train number in input
        setIsOpen(false);
        onSelect(train);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setQuery(e.target.value);
        if (selectedTrain) {
            setSelectedTrain(null);
            onSelect(null);
        }
    };

    return (
        <div className="flex-1 w-full relative" ref={wrapperRef}>
            {label && <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>}
            <div className="relative">
                <Train className="h-5 w-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                    type="text"
                    value={query}
                    onChange={handleInputChange}
                    onFocus={() => { if (results.length > 0) setIsOpen(true); }}
                    placeholder={placeholder}
                    required={required}
                    autoComplete="off"
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                />

                {isLoading && (
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
                    </div>
                )}
            </div>

            {/* Dropdown Results */}
            {isOpen && results.length > 0 && (
                <div className="absolute z-[100] mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden max-h-60 overflow-y-auto">
                    {results.map((train, idx) => (
                        <div
                            key={idx}
                            onClick={() => handleSelect(train)}
                            className="px-4 py-3 hover:bg-blue-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                        >
                            <div className="font-semibold text-gray-900">{train.properties.number}</div>
                            <div className="text-sm text-gray-500">{train.properties.name}</div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default TrainSearch;
