
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { dbService } from '../services/db';
import { Button } from '../components/Button';

export const LoginPage: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const user = await dbService.login(username, password);
    if (user) {
      navigate('/');
    } else {
      setError('Invalid username or password');
    }
    setLoading(false);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[85vh] px-4 pt-12 md:pt-16">
      <div className="glass w-full max-w-sm rounded-[3rem] p-10 space-y-8 border border-white/5 shadow-2xl">
        <div className="text-center">
          <h1 className="text-3xl font-black text-white uppercase tracking-tighter italic">Welcome Back</h1>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">Sign in to your Flipics account</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-2">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Username</label>
            <input 
              type="text" 
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-white/5 border border-white/5 rounded-2xl px-5 py-4 font-bold outline-none focus:border-purple-500 text-sm text-white transition-all" 
              placeholder="Your username"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Password</label>
            <input 
              type="password" 
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-white/5 border border-white/5 rounded-2xl px-5 py-4 font-bold outline-none focus:border-purple-500 text-sm text-white transition-all" 
              placeholder="••••••••"
            />
          </div>

          <div className="text-right">
             <Link to="/forgot-password" title="Forgot Password" className="text-[9px] font-black uppercase text-slate-600 hover:text-purple-400 transition-colors">Forgot Password?</Link>
          </div>

          {error && <p className="text-rose-500 text-[10px] font-black uppercase text-center">{error}</p>}

          <Button 
            type="submit" 
            isLoading={loading}
            className="w-full h-14 bg-gradient-to-r from-purple-600 to-pink-500 rounded-2xl font-black uppercase tracking-widest text-[10px] text-white"
          >
            Login
          </Button>
        </form>

        <p className="text-center text-[10px] font-bold text-slate-500 uppercase tracking-widest">
          New here? <Link to="/register" className="text-purple-400 hover:text-white transition-colors">Create an account</Link>
        </p>
      </div>
    </div>
  );
};
