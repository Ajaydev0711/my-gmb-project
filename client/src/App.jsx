import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import ClientApp from './pages/ClientApp.jsx';
import AdminApp from './pages/AdminApp.jsx';

export default function App() {
  const { user, loading } = useAuth();
  if (loading) return <div className="spinner" />;
  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to={user.role === 'admin' ? '/admin' : '/app'} /> : <Landing />} />
      <Route path="/login" element={user ? <Navigate to="/app" /> : <Login />} />
      <Route path="/register" element={user ? <Navigate to="/app" /> : <Register />} />
      <Route path="/app/*" element={user ? (user.role === 'admin' ? <Navigate to="/admin" /> : <ClientApp />) : <Navigate to="/login" />} />
      <Route path="/admin/*" element={user?.role === 'admin' ? <AdminApp /> : <Navigate to={user ? '/app' : '/login'} />} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}
