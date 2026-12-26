import { useEffect, useState } from 'react';
import { AuthProvider } from './Context/AuthProvider';
import { useAuth } from './Context/useAuth';
import Chatbot from './Pages/Chatbot';
import Login from './Auth/Login';
import AdminDashboard from './Pages/AdminDashboard';

const AppContent = () => {
  const { user, logout } = useAuth();

  const [currentView, setCurrentView] = useState('chatbot');

  // When the user logs in, choose the correct initial view.
  useEffect(() => {
    if (user?.role === 'admin') {
      setCurrentView('admin');
    } else if (user) {
      setCurrentView('chatbot');
    }
  }, [user]);

  // Not authenticated
  if (!user) {
    return <Login />;
  }

  // Admin Dashboard
  if (user.role === 'admin' && currentView === 'admin') {
    return (
      <AdminDashboard
        user={user}
        onLogout={logout}
        onNavigateToChat={() => setCurrentView('chatbot')}
      />
    );
  }

  // Chatbot
  return (
    <Chatbot
      user={user}
      onLogout={logout}
      onNavigateToAdmin={
        user.role === 'admin'
          ? () => setCurrentView('admin')
          : null
      }
    />
  );
};

export default function App() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans">
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </div>
  );
};