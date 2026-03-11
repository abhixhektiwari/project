import { useState, useEffect } from 'react';
import { Bell, Map, Navigation, Train, Users, BarChart3, FileText } from 'lucide-react';
import Dashboard from './components/Dashboard';
import ComplaintForm from './components/ComplaintForm';
import AdminPanel from './components/AdminPanel';
import TrackComplaint from './components/TrackComplaint';
import Analytics from './components/Analytics';

import LiveMap from './components/LiveMap';
import LiveTrainStatus from './components/LiveTrainStatus';
import AIChatAssistant from './components/AIChatAssistant';

import { useAuth } from './context/AuthContext';
import AuthModal from './components/Auth/AuthModal';
import NotificationContainer from './components/Notifications/NotificationContainer';

function App() {
  const { user, isAuthenticated, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('submit'); // Default non-auth view
  const [authModal, setAuthModal] = useState<{ isOpen: boolean; view: 'login' | 'signup' }>({
    isOpen: false,
    view: 'login'
  });
  const [complaints, setComplaints] = useState<any[]>([]);

  useEffect(() => {
    // Fetch complaints from the backend
    fetch('/api/complaints')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setComplaints(data);
        }
      })
      .catch(err => console.error('Error fetching complaints:', err));
  }, []);

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3, requiresAuth: false },
    { id: 'submit', label: 'Submit Complaint', icon: FileText, requiresAuth: false },
    { id: 'track', label: 'Track Complaint', icon: Bell, requiresAuth: true },
    { id: 'admin', label: 'Admin Panel', icon: Users, requiresAuth: true, adminOnly: true },
    { id: 'analytics', label: 'Analytics', icon: BarChart3, requiresAuth: true, adminOnly: true },
    { id: 'map', label: 'Live Map', icon: Map, requiresAuth: false },
    { id: 'track-train', label: 'Track Train', icon: Navigation, requiresAuth: false }
  ];

  const visibleMenuItems = menuItems.filter((item) => {
    if (item.requiresAuth && !isAuthenticated) return false;
    if (item.adminOnly && user?.role !== 'admin') return false;
    return true;
  });

  // Automatically switch tabs if they logout while on an auth-required tab
  useEffect(() => {
    if (!isAuthenticated && ['dashboard', 'track', 'admin', 'analytics'].includes(activeTab)) {
      setActiveTab('submit');
    }
  }, [isAuthenticated, activeTab]);

  const userComplaints = user?.role === 'admin' 
    ? complaints 
    : complaints.filter(c => c.submittedBy === user?.name || c.submittedBy === user?.email);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-blue-900 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <Train className="h-8 w-8" />
              <div>
                <h1 className="text-xl font-bold">Indian Railways</h1>
                <p className="text-sm text-blue-200">Grievance Redressal System</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              {!isAuthenticated ? (
                <>
                  <button 
                    onClick={() => setAuthModal({ isOpen: true, view: 'login' })}
                    className="text-white hover:text-blue-200 font-medium text-sm transition-colors"
                  >
                    Log in
                  </button>
                  <button 
                    onClick={() => setAuthModal({ isOpen: true, view: 'signup' })}
                    className="bg-white text-blue-900 px-4 py-2 rounded-lg font-medium text-sm hover:bg-blue-50 transition-colors shadow-sm"
                  >
                    Sign up
                  </button>
                </>
              ) : (
                <div className="flex items-center space-x-4">
                  <div className="hidden sm:block text-right">
                    <p className="text-sm font-medium text-white">{user?.name}</p>
                    <p className="text-xs text-blue-200 capitalize">{user?.role}</p>
                  </div>
                  <button
                    onClick={logout}
                    className="text-blue-200 hover:text-white text-sm font-medium transition-colors"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-8 overflow-x-auto pb-2 sm:pb-0">
            {visibleMenuItems.map((item) => {
              const IconComponent = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center space-x-2 py-4 px-1 border-b-2 text-sm font-medium transition-colors ${activeTab === item.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                >
                  <IconComponent className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'dashboard' && <Dashboard complaints={userComplaints} />}
        {activeTab === 'submit' && <ComplaintForm setComplaints={setComplaints} />}
        {activeTab === 'track' && <TrackComplaint complaints={complaints} />}
        {activeTab === 'admin' && <AdminPanel complaints={complaints} setComplaints={setComplaints} />}
        {activeTab === 'analytics' && <Analytics complaints={complaints} />}
        {activeTab === 'map' && <LiveMap complaints={complaints} />}
        {activeTab === 'track-train' && <LiveTrainStatus />}
      </main>

      {/* Global AI Chat Assistant widget */}
      <AIChatAssistant complaints={complaints} setComplaints={setComplaints} />

      {/* Global Toast Notifications */}
      <NotificationContainer />

      {/* Auth Modal overlay handling */}
      <AuthModal
        isOpen={authModal.isOpen}
        initialView={authModal.view}
        onClose={() => setAuthModal(prev => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}

export default App;
