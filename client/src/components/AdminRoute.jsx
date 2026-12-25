import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/contexts';

const AdminRoute = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <span className="loading loading-spinner loading-lg text-primary"></span>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  return user.isAdmin ? <Outlet /> : <Navigate to="/" replace />;
};

export default AdminRoute;
