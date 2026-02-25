import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Box, CircularProgress, Typography } from '@mui/material';
import { useAuth } from './auth/AuthProvider';
import AppLayout from './components/Layout/AppLayout';
import LoginPage from './pages/Login/LoginPage';
import Dashboard from './pages/Dashboard';
import MessageList from './pages/Messages/MessageList';
import MessageForm from './pages/Messages/MessageForm';
import MessageDetail from './pages/Messages/MessageDetail';
import HOOList from './pages/HoursOfOperation/HOOList';
import HOOForm from './pages/HoursOfOperation/HOOForm';
import PhoneNumberList from './pages/PhoneNumbers/PhoneNumberList';
import PhoneNumberForm from './pages/PhoneNumbers/PhoneNumberForm';
import AuditLog from './pages/Audit/AuditLog';
import ApprovalsPage from './pages/Approvals/ApprovalsPage';
import ActiveConfigPage from './pages/ActiveConfig/ActiveConfigPage';

function LoadingScreen() {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', gap: 2 }}>
      <CircularProgress size={48} />
      <Typography variant="body1" color="text.secondary">Loading IVR Admin Console...</Typography>
    </Box>
  );
}

/** Wrapper: shows login page if not authenticated (local mode) or loading screen while Keycloak boots */
function ProtectedApp() {
  const { isLoading, isAuthenticated, authMode } = useAuth();

  if (isLoading) return <LoadingScreen />;

  // In local mode redirect unauthenticated users to the login page
  if (!isAuthenticated && authMode === 'local') {
    return <Navigate to="/login" replace />;
  }

  // In keycloak mode the provider handles the redirect itself; show spinner meanwhile
  if (!isAuthenticated) return <LoadingScreen />;

  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />

        {/* Messages */}
        <Route path="/messages" element={<MessageList />} />
        <Route path="/messages/new" element={<MessageForm />} />
        <Route path="/messages/:id" element={<MessageDetail />} />
        <Route path="/messages/:id/edit" element={<MessageForm />} />

        {/* Hours of Operation */}
        <Route path="/hours-of-operation" element={<HOOList />} />
        <Route path="/hours-of-operation/new" element={<HOOForm />} />
        <Route path="/hours-of-operation/:id/edit" element={<HOOForm />} />

        {/* Phone Numbers */}
        <Route path="/phone-numbers" element={<PhoneNumberList />} />
        <Route path="/phone-numbers/new" element={<PhoneNumberForm />} />
        <Route path="/phone-numbers/:id/edit" element={<PhoneNumberForm />} />

        {/* Approvals */}
        <Route path="/approvals" element={<ApprovalsPage />} />

        {/* Audit Log */}
        <Route path="/audit" element={<AuditLog />} />

        {/* Active Config Preview */}
        <Route path="/active-config" element={<ActiveConfigPage />} />

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AppLayout>
  );
}

export default function App() {
  const { isAuthenticated, authMode } = useAuth();

  return (
    <Routes>
      {/* Public login route (only used in local auth mode) */}
      <Route
        path="/login"
        element={
          isAuthenticated
            ? <Navigate to="/dashboard" replace />
            : authMode === 'local'
              ? <LoginPage />
              : <LoadingScreen />  // Keycloak handles its own redirect
        }
      />

      {/* Everything else is protected */}
      <Route path="/*" element={<ProtectedApp />} />
    </Routes>
  );
}
