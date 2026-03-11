import React from 'react';
import { BarChart3, TrendingUp, TrendingDown, Clock, CheckCircle, AlertTriangle } from 'lucide-react';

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

interface AnalyticsProps {
  complaints: Complaint[];
}

const Analytics: React.FC<AnalyticsProps> = ({ complaints }) => {
  // Calculate analytics data
  const totalComplaints = complaints.length;
  const resolvedComplaints = complaints.filter(c => c.status === 'Resolved').length;
  const resolutionRate = totalComplaints > 0 ? ((resolvedComplaints / totalComplaints) * 100).toFixed(1) : '0';

  const categoryStats = complaints.reduce((acc, complaint) => {
    acc[complaint.category] = (acc[complaint.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const priorityStats = complaints.reduce((acc, complaint) => {
    acc[complaint.priority] = (acc[complaint.priority] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Dynamic Monthly Data calculation
  const monthlyStats = complaints.reduce((acc, current) => {
    // Assuming date format is YYYY-MM-DD
    const dateObj = new Date(current.date);
    const month = dateObj.toLocaleString('default', { month: 'short' });

    if (!acc[month]) {
      acc[month] = { month, complaints: 0, resolved: 0, pending: 0 };
    }

    acc[month].complaints += 1;
    if (current.status === 'Resolved' || current.status === 'Closed') {
      acc[month].resolved += 1;
    } else {
      acc[month].pending += 1;
    }

    return acc;
  }, {} as Record<string, { month: string, complaints: number, resolved: number, pending: number }>);

  const monthlyData = Object.values(monthlyStats);

  // Sort by chronological month (naive approach assuming data is recent, 
  // in a real prod app with multi-year data we'd sort by actual date)
  const monthOrder = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  monthlyData.sort((a, b) => monthOrder.indexOf(a.month) - monthOrder.indexOf(b.month));

  // Dynamic Route Analysis
  const routeCounts = complaints.reduce((acc, current) => {
    const route = current.location || 'Unknown Route';
    acc[route] = (acc[route] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const routeAnalysis = Object.entries(routeCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6) // Top 6 routes
    .map(([route, count]) => ({
      route,
      complaints: count,
      trend: 'stable', // Static placeholder since we lack historical periods
      percentage: 0
    }));

  const performanceMetrics = [
    { metric: 'Resolution Rate', value: `${resolutionRate}%`, trend: 'stable', change: 'Live Data' },
    { metric: 'High Priority Load', value: priorityStats.High || 0, trend: 'stable', change: 'Live Data' },
    { metric: 'Total Tracked Routes', value: Object.keys(routeCounts).length, trend: 'stable', change: 'Live Data' },
    { metric: 'Emergency Escalations', value: priorityStats.Emergency || 0, trend: 'stable', change: 'Live Data' }
  ];

  const maxComplaints = Math.max(...monthlyData.map(d => d.complaints), 1); // Avoid div by 0

  return (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-700 text-white p-6 rounded-lg shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm">Total Complaints</p>
              <p className="text-3xl font-bold">{totalComplaints}</p>
              <p className="text-blue-200 text-xs mt-2 flex items-center">
                <TrendingUp className="h-3 w-3 mr-1" />
                Live Data
              </p>
            </div>
            <BarChart3 className="h-8 w-8 text-blue-200" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-700 text-white p-6 rounded-lg shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm">Resolution Rate</p>
              <p className="text-3xl font-bold">{resolutionRate}%</p>
              <p className="text-green-200 text-xs mt-2 flex items-center">
                <TrendingUp className="h-3 w-3 mr-1" />
                Live Data
              </p>
            </div>
            <CheckCircle className="h-8 w-8 text-green-200" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-yellow-500 to-yellow-700 text-white p-6 rounded-lg shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-100 text-sm">Avg Response Time</p>
              <p className="text-3xl font-bold">In Progress</p>
              <p className="text-yellow-200 text-xs mt-2 flex items-center">
                <TrendingDown className="h-3 w-3 mr-1" />
                Live Data
              </p>
            </div>
            <Clock className="h-8 w-8 text-yellow-200" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-red-500 to-red-700 text-white p-6 rounded-lg shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-100 text-sm">High Priority</p>
              <p className="text-3xl font-bold">{priorityStats.High || 0}</p>
              <p className="text-red-200 text-xs mt-2 flex items-center">
                <AlertTriangle className="h-3 w-3 mr-1" />
                Live Data
              </p>
            </div>
            <AlertTriangle className="h-8 w-8 text-red-200" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Trends */}
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Monthly Complaint Trends</h3>
          <div className="space-y-4">
            {monthlyData.length > 0 ? monthlyData.map((data, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <span className="text-sm font-medium text-gray-700 w-8">{data.month}</span>
                  <div className="flex-1 min-w-[200px]">
                    <div className="flex space-x-2">
                      <div className="bg-blue-200 rounded-full h-2 relative transition-all duration-500" style={{ width: `${(data.complaints / maxComplaints) * 100}%` }}>
                        <div className="bg-green-500 rounded-full h-2 transition-all duration-500" style={{ width: `${(data.resolved / data.complaints) * 100}%` }}></div>
                      </div>
                    </div>
                    <div className="flex justify-between text-xs text-gray-500 mt-1">
                      <span>{data.resolved} resolved</span>
                      <span>{data.pending} pending</span>
                    </div>
                  </div>
                </div>
                <span className="text-sm font-medium text-gray-900">{data.complaints}</span>
              </div>
            )) : <p className="text-gray-500 text-sm italic">No data recorded yet.</p>}
          </div>
        </div>

        {/* Category Distribution */}
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Complaint Categories</h3>
          <div className="space-y-4">
            {Object.entries(categoryStats).map(([category, count], index) => {
              const percentage = ((count / totalComplaints) * 100).toFixed(1);
              const colors = ['bg-blue-400', 'bg-green-400', 'bg-yellow-400', 'bg-red-400', 'bg-purple-400', 'bg-pink-400', 'bg-indigo-400'];

              return (
                <div key={category} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`w-4 h-4 rounded ${colors[index % colors.length]}`}></div>
                    <span className="text-sm font-medium text-gray-700">{category}</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-24 bg-gray-200 rounded-full h-2">
                      <div
                        className={`${colors[index % colors.length]} h-2 rounded-full transition-all duration-500`}
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-medium text-gray-900 w-12 text-right">{count}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Route Analysis */}
      <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-6">Route-wise Analysis</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {routeAnalysis.map((route, index) => (
            <div key={index} className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-medium text-gray-900 text-sm">{route.route}</h4>
                <div className="flex items-center space-x-1">
                  {route.trend === 'up' ? (
                    <TrendingUp className="h-4 w-4 text-red-500" />
                  ) : route.trend === 'down' ? (
                    <TrendingDown className="h-4 w-4 text-green-500" />
                  ) : (
                    <div className="w-4 h-4 bg-gray-400 rounded-full"></div>
                  )}
                  <span className={`text-xs font-medium ${route.trend === 'up' ? 'text-red-600' :
                    route.trend === 'down' ? 'text-green-600' : 'text-gray-600'
                    }`}>
                    {route.percentage > 0 ? '+' : ''}{route.percentage}%
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold text-gray-900">{route.complaints}</span>
                <span className="text-sm text-gray-500">complaints</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Performance Metrics */}
      <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-6">Performance Metrics</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {performanceMetrics.map((metric, index) => (
            <div key={index} className="text-center">
              <h4 className="text-sm font-medium text-gray-600 mb-2">{metric.metric}</h4>
              <div className="text-2xl font-bold text-gray-900 mb-1">{metric.value}</div>
              <div className="flex items-center justify-center space-x-1 text-sm text-blue-600">
                <span>{metric.change}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* AI Insights */}
      <div className="bg-gradient-to-r from-purple-50 to-blue-50 p-6 rounded-lg border border-purple-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-6">AI-Powered Insights</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <h4 className="font-medium text-purple-900 mb-2">Predictive Analysis</h4>
            <p className="text-sm text-gray-600 mb-3">
              Cleanliness complaints expected to increase by 15% during monsoon season.
            </p>
            <div className="text-xs text-purple-600 font-medium">Recommendation: Increase cleaning frequency</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <h4 className="font-medium text-purple-900 mb-2">Pattern Recognition</h4>
            <p className="text-sm text-gray-600 mb-3">
              AC failures most common in coaches manufactured before 2018.
            </p>
            <div className="text-xs text-purple-600 font-medium">Recommendation: Schedule preventive maintenance</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <h4 className="font-medium text-purple-900 mb-2">Optimization</h4>
            <p className="text-sm text-gray-600 mb-3">
              Deploying staff during 8-10 AM reduces complaint response time by 40%.
            </p>
            <div className="text-xs text-purple-600 font-medium">Recommendation: Adjust staff scheduling</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
