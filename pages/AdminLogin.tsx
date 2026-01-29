
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { dbService } from '../services/db';
import { Button } from '../components/Button';

export const AdminLogin: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const success = await dbService.login(username, password);
    if (success) {
      navigate('/');
    } else {
      setError('Invalid username or password.');
    }
    setLoading(false);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] px-4">
      <div className="glass w-full max-w-sm rounded-[2.5rem] p-8 space-y-8 shadow-2xl border border-white/5">
        <div className="text-center">
          <h1 className="text-2xl font-black text-white uppercase tracking-tighter">Admin Portal</h1>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">Authorized Access Only</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-2">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Username</label>
            <input 
              type="text" 
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-3 font-bold outline-none focus:border-purple-500 text-sm text-white transition-colors" 
              placeholder="Username"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Password</label>
            <input 
              type="password" 
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-3 font-bold outline-none focus:border-purple-500 text-sm text-white transition-colors" 
              placeholder="••••••••"
            />
          </div>

          {error && <p className="text-rose-500 text-[10px] font-black uppercase text-center">{error}</p>}

          <Button 
            type="submit" 
            isLoading={loading}
            className="w-full h-12 bg-gradient-to-r from-purple-600 to-pink-500 hover:scale-[1.02] rounded-xl font-black uppercase tracking-widest text-xs text-white"
          >
            Authenticate
          </Button>
        </form>
      </div>
    </div>
  );
};
