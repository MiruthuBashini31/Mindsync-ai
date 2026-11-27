import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import EmotionDetection from './pages/EmotionDetection';
import VoiceDetection from './pages/VoiceDetection';
import AIChat from './pages/AIChat';
import MentalHealth from './pages/MentalHealth';
import AdaptiveLearning from './pages/AdaptiveLearning';
import TeacherDashboard from './pages/TeacherDashboard';
import Reports from './pages/Reports';
import Gamification from './pages/Gamification';
import Privacy from './pages/Privacy';
import Integrations from './pages/Integrations';
import Notifications from './pages/Notifications';
import ToastContainer from './components/ToastContainer';
import FAB from './components/FAB';

function ProtectedRoute({ children }) {
  const { user } = useApp();
  return user ? children : <Navigate to="/" replace />;
}

function AppRoutes() {
  const { user } = useApp();
  return (
    <>
      <Routes>
        <Route path="/" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/emotion" element={<ProtectedRoute><EmotionDetection /></ProtectedRoute>} />
        <Route path="/voice" element={<ProtectedRoute><VoiceDetection /></ProtectedRoute>} />
        <Route path="/chat" element={<ProtectedRoute><AIChat /></ProtectedRoute>} />
        <Route path="/mental" element={<ProtectedRoute><MentalHealth /></ProtectedRoute>} />
        <Route path="/learning" element={<ProtectedRoute><AdaptiveLearning /></ProtectedRoute>} />
        <Route path="/teacher" element={<ProtectedRoute><TeacherDashboard /></ProtectedRoute>} />
        <Route path="/reports" element={<ProtectedRoute><Reports /></ProtectedRoute>} />
        <Route path="/achievements" element={<ProtectedRoute><Gamification /></ProtectedRoute>} />
        <Route path="/privacy" element={<ProtectedRoute><Privacy /></ProtectedRoute>} />
        <Route path="/integrations" element={<ProtectedRoute><Integrations /></ProtectedRoute>} />
        <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastContainer />
      {user && <FAB />}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppRoutes />
      </AppProvider>
    </BrowserRouter>
  );
}
