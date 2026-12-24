import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/layout/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import EventsPage from './pages/EventsPage';
import EventDetail from './pages/EventDetail';
import MyRegistrations from './pages/MyRegistrations';
import ManageEvents from './pages/ManageEvents';
import AdminDashboard from './pages/AdminDashboard';

const PrivateRoute = ({ children, roles }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="spinner" style={{ marginTop: 80 }} />;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/events" replace />;
  return children;
};

const AppRoutes = () => (
  <>
    <Navbar />
    <Routes>
      <Route path="/" element={<Navigate to="/events" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/events" element={<EventsPage />} />
      <Route path="/events/:id" element={<EventDetail />} />
      <Route path="/my-registrations" element={
        <PrivateRoute><MyRegistrations /></PrivateRoute>
      } />
      <Route path="/manage-events" element={
        <PrivateRoute roles={['ORGANIZER', 'ADMIN']}><ManageEvents /></PrivateRoute>
      } />
      <Route path="/admin" element={
        <PrivateRoute roles={['ADMIN']}><AdminDashboard /></PrivateRoute>
      } />
      <Route path="*" element={<Navigate to="/events" replace />} />
    </Routes>
  </>
);

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  </BrowserRouter>
);

export default App;
