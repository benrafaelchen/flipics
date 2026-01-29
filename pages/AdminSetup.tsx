
import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export const AdminSetup: React.FC = () => {
  const navigate = useNavigate();

  useEffect(() => {
    localStorage.setItem('backtrash_admin', 'true');
    navigate('/feed');
  }, [navigate]);

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-center space-y-4">
        <div className="w-12 h-12 border-4 border-rose-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
        <p className="font-black text-rose-500 uppercase tracking-widest text-xs">Entering Admin Mode...</p>
      </div>
    </div>
  );
};
