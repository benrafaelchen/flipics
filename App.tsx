
import React, { useState, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { FeedPage } from './pages/FeedPage';
import { ItemDetail } from './pages/ItemDetail';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ProfilePage } from './pages/ProfilePage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { LogoExport } from './pages/LogoExport';
import { dbService } from './services/db';
import { User } from './types';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(dbService.getCurrentUser());

  // Periodically sync user state to handle login/logout across the app reactively
  useEffect(() => {
    const interval = setInterval(() => {
      const current = dbService.getCurrentUser();
      if (JSON.stringify(current) !== JSON.stringify(user)) {
        setUser(current);
      }
    }, 500);
    return () => clearInterval(interval);
  }, [user]);

  return (
    <Router>
      <Routes>
        {/* Isolated route outside of Layout */}
        <Route path="/logo-export" element={<LogoExport />} />

        {/* Rest of the app inside Layout */}
        <Route
          path="*"
          element={
            <Layout>
              <Routes>
                {/* Auth Routes */}
                <Route path="/login" element={!user ? <LoginPage /> : <Navigate to="/" replace />} />
                <Route path="/register" element={!user ? <RegisterPage /> : <Navigate to="/" replace />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />

                {/* Protected Content Routes */}
                <Route path="/" element={user ? <FeedPage /> : <Navigate to="/login" replace />} />
                <Route path="/image/:id" element={user ? <ItemDetail /> : <Navigate to="/login" replace />} />
                <Route path="/profile/:username" element={user ? <ProfilePage /> : <Navigate to="/login" replace />} />

                {/* Global Fallback */}
                <Route path="*" element={<Navigate to={user ? "/" : "/login"} replace />} />
              </Routes>
            </Layout>
          }
        />
      </Routes>
    </Router>
  );
};

export default App;
