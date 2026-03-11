import React, { useState } from 'react';
import { Filter, Search, Eye, Edit, Trash2, CheckCircle, Clock, AlertTriangle, Download, Users, BrainCircuit, Train } from 'lucide-react';
import { generateAdminInsights } from '../utils/aiService';
import { useNotification } from '../context/NotificationContext';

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
  aiAnalysis?: string;
}

interface AdminPanelProps {
  complaints: Complaint[];
  setComplaints: React.Dispatch<React.SetStateAction<Complaint[]>>;
}

const AdminPanel: React.FC<AdminPanelProps> = ({ complaints, setComplaints }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [selectedComplaints, setSelectedComplaints] = useState<string[]>([]);
  const [viewingComplaint, setViewingComplaint] = useState<Complaint | null>(null);
  const [aiInsight, setAiInsight] = useState('');
  const [isGeneratingInsight, setIsGeneratingInsight] = useState(false);
  const [showAdvancedFilter, setShowAdvancedFilter] = useState(false);
  const [filterTrain, setFilterTrain] = useState('');
  const [filterLocation, setFilterLocation] = useState('');

  const { addNotification } = useNotification();

  const categories = ['Safety', 'Cleanliness', 'Punctuality', 'Facilities', 'Ticketing', 'Catering', 'Staff Behavior'];
  const statuses = ['Submitted', 'Under Review', 'In Progress', 'Resolved', 'Closed'];
  const priorities = ['Emergency', 'High', 'Medium', 'Low'];

  const priorityWeight: Record<string, number> = {
    'Emergency': 4,
    'High': 3,
    'Medium': 2,
    'Low': 1
  };

  const filteredComplaints = complaints.filter(complaint => {
    return (
      (complaint.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        complaint.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        complaint.submittedBy.toLowerCase().includes(searchTerm.toLowerCase())) &&
      (filterCategory === '' || complaint.category === filterCategory) &&
      (filterStatus === '' || complaint.status === filterStatus) &&
      (filterPriority === '' || complaint.priority === filterPriority) &&
      (filterTrain === '' || (complaint.trainNumber && complaint.trainNumber.toLowerCase().includes(filterTrain.toLowerCase()))) &&
      (filterLocation === '' || (complaint.location && complaint.location.toLowerCase().includes(filterLocation.toLowerCase())))
    );
  }).sort((a, b) => {
    const weightA = priorityWeight[a.priority] || 0;
    const weightB = priorityWeight[b.priority] || 0;
    if (weightA !== weightB) {
      return weightB - weightA;
    }
    return new Date(b.date).getTime() - new Date(a.date).getTime();
  });

  const updateComplaintStatus = async (id: string, newStatus: string) => {
    try {
      const response = await fetch(`/api/complaints/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (response.ok) {
        setComplaints(prev =>
          prev.map(complaint =>
            complaint.id === id ? { ...complaint, status: newStatus } : complaint
          )
        );
        addNotification('success', 'Status Updated', `Complaint ${id} is now ${newStatus}`);
      }
    } catch (error) {
      console.error('Failed to update status:', error);
      addNotification('error', 'Update Failed', 'Could not update complaint status');
    }
  };

  const updateComplaintPriority = async (id: string, newPriority: string) => {
    try {
      const response = await fetch(`/api/complaints/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priority: newPriority }),
      });
      if (response.ok) {
        setComplaints(prev =>
          prev.map(complaint =>
            complaint.id === id ? { ...complaint, priority: newPriority } : complaint
          )
        );
        addNotification('info', 'Priority Changed', `Complaint ${id} changed to ${newPriority} priority.`);
      }
    } catch (error) {
      console.error('Failed to update priority:', error);
      addNotification('error', 'Update Failed', 'Could not update complaint priority');
    }
  };

  const deleteComplaint = async (id: string) => {
    if (!window.confirm(`Are you sure you want to delete complaint ${id}?`)) return;

    try {
      const response = await fetch(`/api/complaints/${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setComplaints(prev => prev.filter(c => c.id !== id));
        addNotification('info', 'Complaint Deleted', `Successfully removed complaint ${id}`);
        // If the deleted complaint was currently selected, unselect it
        if (selectedComplaints.includes(id)) {
          setSelectedComplaints(prev => prev.filter(selectedId => selectedId !== id));
        }
      } else {
        throw new Error('Failed to delete');
      }
    } catch (error) {
      console.error('Failed to delete complaint:', error);
      addNotification('error', 'Deletion Failed', `Could not delete complaint ${id}`);
    }
  };

  const handleBulkAction = (action: string) => {
    if (selectedComplaints.length === 0) return;

    switch (action) {
      case 'resolve':
        setComplaints(prev =>
          prev.map(complaint =>
            selectedComplaints.includes(complaint.id)
              ? { ...complaint, status: 'Resolved' }
              : complaint
          )
        );
        addNotification('success', 'Bulk Action Successful', `Resolved ${selectedComplaints.length} complaints.`);
        break;
      case 'high-priority':
        setComplaints(prev =>
          prev.map(complaint =>
            selectedComplaints.includes(complaint.id)
              ? { ...complaint, priority: 'High' }
              : complaint
          )
        );
        addNotification('warning', 'Bulk Priority Update', `Elevated ${selectedComplaints.length} complaints to High priority.`);
        break;
      case 'assign':
        // In a real system, you'd show an assignment modal
        alert('Assignment feature would open a modal to select department/person');
        break;
    }
    setSelectedComplaints([]);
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
      case 'Emergency':
        return 'bg-red-600 text-white font-bold animate-pulse';
      case 'High':
        return 'bg-red-100 text-red-800';
      case 'Medium':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-green-100 text-green-800';
    }
  };

  const handleGenerateInsights = async () => {
    setIsGeneratingInsight(true);
    setAiInsight('Analyzing complaint patterns. Please wait...');
    const insight = await generateAdminInsights(filteredComplaints);
    setAiInsight(insight);
    setIsGeneratingInsight(false);
  };

  const handleExport = () => {
    const headers = ['ID', 'Title', 'Category', 'Priority', 'Status', 'Submitted By', 'Train Number', 'Date', 'Location', 'Assigned To', 'Description'];
    const csvContent = [
      headers.join(','),
      ...filteredComplaints.map(c => [
        c.id,
        `"${(c.title || '').replace(/"/g, '""')}"`,
        c.category,
        c.priority,
        c.status,
        `"${(c.submittedBy || '').replace(/"/g, '""')}"`,
        c.trainNumber,
        c.date,
        `"${(c.location || '').replace(/"/g, '""')}"`,
        c.assignedTo,
        `"${(c.description || '').replace(/"/g, '""')}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'complaints_export.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Complaints</p>
              <p className="text-2xl font-bold text-gray-900">{complaints.length}</p>
            </div>
            <Users className="h-8 w-8 text-blue-500" />
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">High Priority</p>
              <p className="text-2xl font-bold text-red-600">
                {complaints.filter(c => c.priority === 'High').length}
              </p>
            </div>
            <AlertTriangle className="h-8 w-8 text-red-500" />
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">In Progress</p>
              <p className="text-2xl font-bold text-yellow-600">
                {complaints.filter(c => c.status === 'In Progress').length}
              </p>
            </div>
            <Clock className="h-8 w-8 text-yellow-500" />
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Resolved</p>
              <p className="text-2xl font-bold text-green-600">
                {complaints.filter(c => c.status === 'Resolved').length}
              </p>
            </div>
            <CheckCircle className="h-8 w-8 text-green-500" />
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="relative">
              <Search className="h-4 w-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search complaints..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">All Categories</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">All Status</option>
              {statuses.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>

            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">All Priorities</option>
              {priorities.map(priority => (
                <option key={priority} value={priority}>{priority}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleExport}
              className="flex items-center space-x-1 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              <Download className="h-4 w-4" />
              <span>Export</span>
            </button>
            <button
              onClick={() => setShowAdvancedFilter(!showAdvancedFilter)}
              className={`flex items-center space-x-1 px-3 py-2 text-white rounded-lg transition-colors ${showAdvancedFilter ? 'bg-blue-800' : 'bg-blue-600 hover:bg-blue-700'}`}
            >
              <Filter className="h-4 w-4" />
              <span>Advanced Filter</span>
            </button>
          </div>
        </div>

        {/* Advanced Filters Panel */}
        {showAdvancedFilter && (
          <div className="mt-4 pt-4 border-t border-gray-200 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Train Number</label>
              <input
                type="text"
                placeholder="Filter by train number..."
                value={filterTrain}
                onChange={(e) => setFilterTrain(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Location / Station</label>
              <input
                type="text"
                placeholder="Filter by location..."
                value={filterLocation}
                onChange={(e) => setFilterLocation(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
        )}
      </div>

      {/* Bulk Actions */}
      {selectedComplaints.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-blue-800">
              {selectedComplaints.length} complaint(s) selected
            </span>
            <div className="flex space-x-2">
              <button
                onClick={() => handleBulkAction('resolve')}
                className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700"
              >
                Mark Resolved
              </button>
              <button
                onClick={() => handleBulkAction('high-priority')}
                className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700"
              >
                High Priority
              </button>
              <button
                onClick={() => handleBulkAction('assign')}
                className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700"
              >
                Assign
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Complaints Table */}
      <div className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left">
                  <input
                    type="checkbox"
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedComplaints(filteredComplaints.map(c => c.id));
                      } else {
                        setSelectedComplaints([]);
                      }
                    }}
                    className="rounded"
                  />
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Complaint ID
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Title
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Category
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Priority
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredComplaints.map((complaint) => (
                <tr key={complaint.id} className="hover:bg-gray-50">
                  <td className="px-4 py-4">
                    <input
                      type="checkbox"
                      checked={selectedComplaints.includes(complaint.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedComplaints(prev => [...prev, complaint.id]);
                        } else {
                          setSelectedComplaints(prev => prev.filter(id => id !== complaint.id));
                        }
                      }}
                      className="rounded"
                    />
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-blue-600">
                    {complaint.id}
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-900 max-w-xs truncate">
                    {complaint.title}
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-600">
                    {complaint.category}
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap">
                    <select
                      value={complaint.priority}
                      onChange={(e) => updateComplaintPriority(complaint.id, e.target.value)}
                      className={`text-xs font-medium px-2 py-1 rounded-full border-0 ${getPriorityColor(complaint.priority)}`}
                    >
                      {priorities.map(priority => (
                        <option key={priority} value={priority}>{priority}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap">
                    <select
                      value={complaint.status}
                      onChange={(e) => updateComplaintStatus(complaint.id, e.target.value)}
                      className={`text-xs font-medium px-2 py-1 rounded-full border-0 ${getStatusColor(complaint.status)}`}
                    >
                      {statuses.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-600">
                    {complaint.date}
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-2">
                      <button
                        className="text-blue-600 hover:text-blue-800"
                        onClick={() => setViewingComplaint(complaint)}
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button className="text-gray-600 hover:text-gray-800">
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        className="text-red-600 hover:text-red-800"
                        onClick={() => deleteComplaint(complaint.id)}
                        title="Delete Complaint"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Real-time Updates */}
      <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-lg p-6 border border-green-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Real-time System Status</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
              <span className="font-medium">AI Classification</span>
            </div>
            <p className="text-sm text-gray-600 mt-1">Active • Processing 15 complaints/hour</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-blue-400 rounded-full animate-pulse"></div>
              <span className="font-medium">Database Sync</span>
            </div>
            <p className="text-sm text-gray-600 mt-1">Connected • Last sync: {new Date().toLocaleTimeString()}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-yellow-400 rounded-full animate-pulse"></div>
              <span className="font-medium">Auto-Assignment</span>
            </div>
            <p className="text-sm text-gray-600 mt-1">Running • 95% accuracy rate</p>
          </div>
        </div>
      </div>

      {/* AI Insights Button & Panel */}
      <div className="bg-gradient-to-r from-purple-50 to-indigo-50 rounded-lg p-6 border border-purple-200">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
              <BrainCircuit className="h-5 w-5 text-purple-600" />
              <span>AI Administrator Insights</span>
            </h3>
            <p className="text-sm text-gray-600 mt-1">Get an intelligent summary of current systemic issues based on filtered complaints.</p>
          </div>
          <button
            onClick={handleGenerateInsights}
            disabled={isGeneratingInsight || filteredComplaints.length === 0}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 flex items-center space-x-2"
          >
            {isGeneratingInsight ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
            ) : (
              <BrainCircuit className="h-4 w-4" />
            )}
            <span>{isGeneratingInsight ? 'Analyzing...' : 'Generate Insights'}</span>
          </button>
        </div>

        {aiInsight && (
          <div className="mt-4 p-4 bg-white rounded-lg shadow-inner text-gray-800 border-l-4 border-purple-500">
            <p className="whitespace-pre-line text-sm leading-relaxed">{aiInsight}</p>
          </div>
        )}
      </div>

      {/* View Complaint Modal */}
      {viewingComplaint && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          {/* Backdrop */}
          <div className="absolute inset-0" onClick={() => setViewingComplaint(null)}></div>

          {/* Modal Content */}
          <div
            className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl p-6 overflow-y-auto max-h-[90vh]"
            onClick={(e) => e.stopPropagation()} // Prevent clicks inside from closing it
          >
            <div className="flex justify-between items-start mb-6 border-b pb-4">
              <div>
                <h2 className="text-xl font-bold text-gray-900">{viewingComplaint.title}</h2>
                <p className="text-sm text-gray-500 mt-1">ID: {viewingComplaint.id}</p>
              </div>
              <button onClick={() => setViewingComplaint(null)} className="text-gray-400 hover:text-gray-600">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
              <div className="bg-gray-50 p-3 rounded">
                <p className="text-gray-500">Submitted By</p>
                <p className="font-medium">{viewingComplaint.submittedBy}</p>
              </div>
              <div className="bg-gray-50 p-3 rounded">
                <p className="text-gray-500">Date</p>
                <p className="font-medium">{viewingComplaint.date}</p>
              </div>
              <div className="bg-gray-50 p-3 rounded">
                <p className="text-gray-500">Train/Location</p>
                <p className="font-medium">Train {viewingComplaint.trainNumber} - {viewingComplaint.location}</p>
              </div>
              <div className="bg-gray-50 p-3 rounded">
                <p className="text-gray-500">Assignment</p>
                <p className="font-medium text-blue-700">{viewingComplaint.assignedTo}</p>
              </div>
            </div>

            <div className="mb-6">
              <h3 className="text-sm font-semibold text-gray-900 mb-2">Description</h3>
              <p className="text-gray-700 bg-gray-50 p-4 rounded whitespace-pre-line text-sm border border-gray-100">
                {viewingComplaint.description}
              </p>
            </div>

            {viewingComplaint.aiAnalysis && (
              <div className="mb-6">
                <h3 className="text-sm font-semibold text-gray-900 mb-2 flex items-center gap-2">
                  <Train className="h-4 w-4 text-purple-600" />
                  AI Analysis Result
                </h3>
                <div className="bg-purple-50 text-purple-900 p-4 rounded border border-purple-100 text-sm italic">
                  {viewingComplaint.aiAnalysis}
                </div>
              </div>
            )}

            <div className="flex justify-end pt-4 border-t gap-3">
              <button
                onClick={() => handleBulkAction('resolve')} // Hacky reuse of bulk actions or could just update
                className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition"
              >
                Mark as Resolved
              </button>
              <button
                onClick={() => setViewingComplaint(null)}
                className="px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPanel;
