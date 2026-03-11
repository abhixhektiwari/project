import React, { useState } from 'react';
import { Search, MapPin, Clock, User, Phone, CheckCircle, AlertCircle, XCircle } from 'lucide-react';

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

interface TrackComplaintProps {
  complaints: Complaint[];
}

const TrackComplaint: React.FC<TrackComplaintProps> = ({ complaints }) => {
  const [searchId, setSearchId] = useState('');
  const [searchPhone, setSearchPhone] = useState('');
  const [foundComplaints, setFoundComplaints] = useState<Complaint[]>([]);
  const [searchType, setSearchType] = useState('id');

  const priorityWeight: Record<string, number> = {
    'Emergency': 4,
    'High': 3,
    'Medium': 2,
    'Low': 1
  };

  const handleSearch = () => {
    let found: Complaint[] = [];
    if (searchType === 'id' && searchId) {
      found = complaints.filter(c => c.id.toLowerCase().includes(searchId.toLowerCase()));
    } else if (searchType === 'phone' && searchPhone) {
      // In a real system, you'd search by phone number in the database
      // For demo, we'll show all complaints for simplicity
      found = [...complaints];
    }

    found.sort((a, b) => {
      const weightA = priorityWeight[a.priority] || 0;
      const weightB = priorityWeight[b.priority] || 0;
      if (weightA !== weightB) {
        return weightB - weightA;
      }
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });

    setFoundComplaints(found);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Resolved':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'In Progress':
        return <AlertCircle className="h-5 w-5 text-yellow-500" />;
      case 'Under Review':
        return <Clock className="h-5 w-5 text-blue-500" />;
      default:
        return <XCircle className="h-5 w-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Resolved':
        return 'bg-green-100 text-green-800';
      case 'In Progress':
        return 'bg-yellow-100 text-yellow-800';
      case 'Under Review':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'High':
        return 'bg-red-100 text-red-800';
      case 'Medium':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-green-100 text-green-800';
    }
  };

  const getProgressPercentage = (status: string) => {
    switch (status) {
      case 'Submitted':
        return 25;
      case 'Under Review':
        return 50;
      case 'In Progress':
        return 75;
      case 'Resolved':
        return 100;
      default:
        return 0;
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Search Section */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Track Your Complaint</h2>

        <div className="space-y-4">
          <div className="flex space-x-4">
            <label className="flex items-center">
              <input
                type="radio"
                name="searchType"
                value="id"
                checked={searchType === 'id'}
                onChange={(e) => setSearchType(e.target.value)}
                className="mr-2"
              />
              Search by Complaint ID
            </label>
            <label className="flex items-center">
              <input
                type="radio"
                name="searchType"
                value="phone"
                checked={searchType === 'phone'}
                onChange={(e) => setSearchType(e.target.value)}
                className="mr-2"
              />
              Search by Phone Number
            </label>
          </div>

          <div className="flex space-x-4">
            {searchType === 'id' ? (
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Complaint ID
                </label>
                <input
                  type="text"
                  value={searchId}
                  onChange={(e) => setSearchId(e.target.value)}
                  placeholder="Enter complaint ID (e.g., RLY2025001)"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            ) : (
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={searchPhone}
                  onChange={(e) => {
                    const value = e.target.value;
                    const regex = /^[0-9+\-\s()]*$/;
                    if (regex.test(value)) {
                      setSearchPhone(value);
                    }
                  }}
                  placeholder="Enter registered phone number"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            )}
            <div className="flex items-end">
              <button
                onClick={handleSearch}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 flex items-center space-x-2"
              >
                <Search className="h-4 w-4" />
                <span>Search</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Results Section */}
      {foundComplaints.length > 0 && (
        <div className="space-y-6">
          {foundComplaints.map((complaint) => (
            <div key={complaint.id} className="bg-white rounded-lg shadow-lg overflow-hidden">
              {/* Header */}
              <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-bold">Complaint #{complaint.id}</h3>
                    <p className="text-blue-100 mt-1">{complaint.title}</p>
                  </div>
                  <div className="text-right">
                    <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(complaint.status)}`}>
                      {getStatusIcon(complaint.status)}
                      <span className="ml-1">{complaint.status}</span>
                    </div>
                    <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium mt-2 ${getPriorityColor(complaint.priority)}`}>
                      {complaint.priority} Priority
                    </div>
                  </div>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="px-6 py-4 bg-gray-50 border-b">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Progress</span>
                  <span className="text-sm text-gray-600">{getProgressPercentage(complaint.status)}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${getProgressPercentage(complaint.status)}%` }}
                  ></div>
                </div>
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>Submitted</span>
                  <span>Under Review</span>
                  <span>In Progress</span>
                  <span>Resolved</span>
                </div>
              </div>

              {/* Details */}
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div className="space-y-4">
                    <h4 className="font-semibold text-gray-900">Complaint Details</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center space-x-2">
                        <User className="h-4 w-4 text-gray-500" />
                        <span className="text-gray-600">Submitted by:</span>
                        <span className="font-medium">{complaint.submittedBy}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Clock className="h-4 w-4 text-gray-500" />
                        <span className="text-gray-600">Date:</span>
                        <span className="font-medium">{complaint.date}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <MapPin className="h-4 w-4 text-gray-500" />
                        <span className="text-gray-600">Category:</span>
                        <span className="font-medium">{complaint.category}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="font-semibold text-gray-900">Journey Information</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center space-x-2">
                        <span className="text-gray-600">Train Number:</span>
                        <span className="font-medium">{complaint.trainNumber}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-gray-600">Route:</span>
                        <span className="font-medium">{complaint.location}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="font-semibold text-gray-900">Assignment</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center space-x-2">
                        <span className="text-gray-600">Assigned to:</span>
                        <span className="font-medium">{complaint.assignedTo}</span>
                      </div>
                      <div className="flex flex-col space-y-1 mt-3 p-3 bg-gray-50 rounded-lg border border-gray-100">
                        <div className="flex items-center space-x-2">
                          <span className="text-gray-500 font-medium">Expected Resolution:</span>
                          <span className={`font-bold ${complaint.priority === 'Emergency' ? 'text-red-700 animate-pulse' :
                            complaint.priority === 'High' ? 'text-orange-600' :
                              complaint.priority === 'Medium' ? 'text-yellow-600' : 'text-green-600'
                            }`}>
                            {complaint.priority === 'Emergency' ? 'Immediate Response (< 30 mins)' :
                              complaint.priority === 'High' ? 'Within 2-4 hours' :
                                complaint.priority === 'Medium' ? 'Within 24 hours' : 'Within 3-5 days'}
                          </span>
                        </div>
                        {complaint.priority === 'Emergency' && (
                          <span className="text-xs text-red-500 flex items-center mt-1">
                            <AlertCircle className="w-3 h-3 mr-1" />
                            Emergency protocol activated. RPF notified.
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-6">
                  <h4 className="font-semibold text-gray-900 mb-2">Description</h4>
                  <p className="text-gray-600 text-sm leading-relaxed">{complaint.description}</p>
                </div>

                {/* Timeline */}
                <div className="mt-6 pt-6 border-t relative">
                  <h4 className="font-semibold text-gray-900 mb-6">Status Timeline</h4>
                  <div className="space-y-6 relative before:absolute before:inset-0 before:ml-4 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-gray-300 before:to-transparent">
                    {/* Step 1 */}
                    <div className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                      <div className="flex items-center justify-center w-8 h-8 rounded-full border border-white bg-blue-500 text-slate-50 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                        <CheckCircle className="w-4 h-4" />
                      </div>
                      <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded border border-gray-200 bg-white shadow-sm">
                        <div className="flex items-center justify-between mb-1">
                          <div className="font-bold text-slate-900 text-sm">Complaint Submitted</div>
                          <div className="text-xs text-gray-500">{complaint.date}</div>
                        </div>
                        <div className="text-slate-500 text-xs">Registered in system and awaiting AI Analysis.</div>
                      </div>
                    </div>

                    {/* Step 2 */}
                    {complaint.status !== 'Submitted' && (
                      <div className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                        <div className="flex items-center justify-center w-8 h-8 rounded-full border border-white bg-purple-500 text-slate-50 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                          <Clock className="w-4 h-4" />
                        </div>
                        <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded border border-gray-200 bg-white shadow-sm">
                          <div className="flex items-center justify-between mb-1">
                            <div className="font-bold text-slate-900 text-sm">AI Classification & Routing</div>
                          </div>
                          <div className="text-slate-500 text-xs text-purple-700 bg-purple-50 p-2 rounded mt-1 border border-purple-100">
                            <strong>AI Engine:</strong> Assessed priority as {complaint.priority} and routed to {complaint.assignedTo}.
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Step 3 */}
                    {(complaint.status === 'In Progress' || complaint.status === 'Resolved') && (
                      <div className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                        <div className="flex items-center justify-center w-8 h-8 rounded-full border border-white bg-orange-500 text-slate-50 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                          <User className="w-4 h-4" />
                        </div>
                        <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded border border-gray-200 bg-white shadow-sm">
                          <div className="flex items-center justify-between mb-1">
                            <div className="font-bold text-slate-900 text-sm">Action Initiated</div>
                          </div>
                          <div className="text-slate-500 text-xs">Investigation and resolution in progress by ground team.</div>
                        </div>
                      </div>
                    )}

                    {/* Step 4 */}
                    {complaint.status === 'Resolved' && (
                      <div className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                        <div className="flex items-center justify-center w-8 h-8 rounded-full border border-white bg-green-500 text-slate-50 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                          <CheckCircle className="w-4 h-4" />
                        </div>
                        <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded border border-green-200 bg-green-50 shadow-sm">
                          <div className="flex items-center justify-between mb-1">
                            <div className="font-bold text-green-900 text-sm">Resolved</div>
                          </div>
                          <div className="text-green-700 text-xs">Issue has been successfully resolved.</div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Quick Access Section */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-6 border border-blue-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Access</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <Phone className="h-8 w-8 text-blue-600 mb-2" />
            <h4 className="font-medium text-gray-900">Call Helpline</h4>
            <p className="text-sm text-gray-600 mt-1">139 (24x7 Railway Helpline)</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <User className="h-8 w-8 text-green-600 mb-2" />
            <h4 className="font-medium text-gray-900">SMS Updates</h4>
            <p className="text-sm text-gray-600 mt-1">Get SMS updates on your complaint status</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <MapPin className="h-8 w-8 text-purple-600 mb-2" />
            <h4 className="font-medium text-gray-900">Station Contact</h4>
            <p className="text-sm text-gray-600 mt-1">Contact your nearest railway station</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TrackComplaint;
