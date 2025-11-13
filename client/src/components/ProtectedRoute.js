import React from 'react';
import { Navigate } from 'react-router-dom';

/**
 * ProtectedRoute component to enforce role-based access control
 * @param {React.Component} Component - The component to render if authorized
 * @param {string} requiredRole - 'admin' or 'user' (undefined allows any logged-in user)
 */
export const ProtectedRoute = ({ Component, requiredRole }) => {
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  // Not logged in
  if (!token || !user.id) {
    return <Navigate to="/login" replace />;
  }

  // Check role if specified
  if (requiredRole && user.role !== requiredRole) {
    // Redirect to appropriate dashboard based on actual role
    if (user.role === 'admin') {
      return <Navigate to="/admin-dashboard" replace />;
    } else {
      return <Navigate to="/dashboard" replace />;
    }
  }

  // All checks passed, render component
  return <Component />;
};

export default ProtectedRoute;
