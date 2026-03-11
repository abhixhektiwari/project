import React from 'react';
import { AlertTriangle, CheckCircle, Clock, TrendingUp, Train, Users } from 'lucide-react';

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

interface DashboardProps {
  complaints: Complaint[];
}

const Dashboard: React.FC<DashboardProps> = ({ complaints }) => {
  const totalComplaints = complaints.length;
  const resolvedComplaints = complaints.filter(c => c.status === 'Resolved').length;
  const pendingComplaints = complaints.filter(c => c.status !== 'Resolved' && c.status !== 'Closed').length;
  const highPriorityComplaints = complaints.filter(c => c.priority === 'High').length;

  const priorityWeight: Record<string, number> = {
    'Emergency': 4,
    'High': 3,
    'Medium': 2,
    'Low': 1
  };

  const recentComplaints = [...complaints]
    .sort((a, b) => {
      const weightA = priorityWeight[a.priority] || 0;
      const weightB = priorityWeight[b.priority] || 0;
      if (weightA !== weightB) {
        return weightB - weightA;
      }
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    })
    .slice(0, 5);

  const stats = [
    {
      title: 'Total Complaints',
      value: totalComplaints,
      icon: Users,
      color: 'bg-blue-500',
      change: '+12% from last week'
    },
    {
      title: 'Resolved',
      value: resolvedComplaints,
      icon: CheckCircle,
      color: 'bg-green-500',
      change: '+8% resolution rate'
    },
    {
      title: 'Pending',
      value: pendingComplaints,
      icon: Clock,
      color: 'bg-yellow-500',
      change: '2.3 days avg response'
    },
    {
      title: 'High Priority',
      value: highPriorityComplaints,
      icon: AlertTriangle,
      color: 'bg-red-500',
      change: '24hr target resolution'
    }
  ];

  // Calculate dynamic category stats
  const categoryCounts = complaints.reduce((acc, current) => {
    acc[current.category] = (acc[current.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const colorMap = [
    'bg-blue-400', 'bg-red-400', 'bg-green-400',
    'bg-yellow-400', 'bg-purple-400', 'bg-pink-400', 'bg-indigo-400'
  ];

  const categoryStats = Object.entries(categoryCounts)
    .sort((a, b) => b[1] - a[1]) // highest first
    .map(([name, count], index) => ({
      name,
      count,
      percentage: totalComplaints > 0 ? Math.round((count / totalComplaints) * 100) : 0,
      color: colorMap[index % colorMap.length]
    }));

  return (
    <div className="space-y-6">
      {/* Live Updates Banner */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white p-4 rounded-lg shadow-lg">
        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-1">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
            <span className="text-sm font-medium">LIVE</span>
          </div>
          <span className="text-sm">
            Real-time complaint monitoring active • Last updated: {new Date().toLocaleTimeString()}
          </span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => {
          const IconComponent = stat.icon;
          return (
            <div key={index} className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">{stat.title}</p>
                  <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                  <p className="text-xs text-green-600 mt-1">{stat.change}</p>
                </div>
                <div className={`${stat.color} p-3 rounded-lg`}>
                  <IconComponent className="h-6 w-6 text-white" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Complaints */}
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Recent Complaints</h3>
            <TrendingUp className="h-5 w-5 text-blue-500" />
          </div>
          <div className="space-y-4">
            {recentComplaints.map((complaint) => (
              <div key={complaint.id} className="border-l-4 border-blue-500 pl-4 py-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium text-gray-900">{complaint.title}</h4>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${complaint.priority === 'High' ? 'bg-red-100 text-red-800' :
                    complaint.priority === 'Medium' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-green-100 text-green-800'
                    }`}>
                    {complaint.priority}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mt-1">{complaint.category} • Train {complaint.trainNumber}</p>
                <p className="text-xs text-gray-500">{complaint.date} • {complaint.submittedBy}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Category Distribution */}
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Complaint Categories</h3>
          <div className="space-y-4">
            {categoryStats.map((category, index) => (
              <div key={index}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium text-gray-700">{category.name}</span>
                  <span className="text-sm text-gray-600">{category.count} complaints</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`${category.color} h-2 rounded-full transition-all duration-500`}
                    style={{ width: `${category.percentage}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* AI Insights Panel */}
      <div className="bg-gradient-to-r from-purple-50 to-blue-50 p-6 rounded-lg border border-purple-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center space-x-2">
          <Train className="h-5 w-5 text-purple-600" />
          <span>AI-Powered Insights</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <h4 className="font-medium text-purple-900 mb-2">Peak Complaint Times</h4>
            <p className="text-sm text-gray-600">Most complaints received between 8-10 AM and 6-8 PM</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <h4 className="font-medium text-purple-900 mb-2">Route Analysis</h4>
            <p className="text-sm text-gray-600">Delhi-Mumbai route shows 23% higher cleanliness issues</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <h4 className="font-medium text-purple-900 mb-2">Predicted Trends</h4>
            <p className="text-sm text-gray-600">15% increase expected in punctuality complaints next week</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
