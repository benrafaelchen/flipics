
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
      setError('Incorrect username or password. Please try again.');
    }
    setLoading(false);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[85vh] px-4 pt-12 md:pt-16">
      <div className="glass w-full max-w-sm rounded-[3.5rem] p-10 md:p-12 space-y-8 border border-black/5 dark:border-white/5 shadow-2xl transition-all duration-500 hover:shadow-purple-500/5">
        <div className="text-center">
          <h1 className="text-4xl font-black text-slate-900 dark:text-white uppercase tracking-tighter italic">Welcome</h1>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-2">Login to your account</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-2">
            <label className="text-[9px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">Username</label>
            <input 
              type="text" 
              required
              autoFocus
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/5 rounded-2xl px-5 py-4 font-bold outline-none focus:border-purple-500 text-sm text-slate-900 dark:text-white transition-all shadow-inner" 
              placeholder="Your username"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[9px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">Password</label>
            <input 
              type="password" 
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/5 rounded-2xl px-5 py-4 font-bold outline-none focus:border-purple-500 text-sm text-slate-900 dark:text-white transition-all shadow-inner" 
              placeholder="••••••••"
            />
          </div>

          <div className="text-right px-1">
             <Link to="/forgot-password" title="Forgot Password" className="text-[9px] font-black uppercase text-slate-400 hover:text-purple-400 transition-colors tracking-widest">Forgot Password?</Link>
          </div>

          {error && <p className="text-rose-500 text-[10px] font-black uppercase text-center animate-in shake duration-300">{error}</p>}

          <Button 
            type="submit" 
            isLoading={loading}
            className="w-full h-14 bg-gradient-to-r from-purple-600 to-pink-500 rounded-2xl font-black uppercase tracking-[0.2em] text-[10px] text-white shadow-xl hover:brightness-110 active:scale-95 transition-all mt-2"
          >
            Login
          </Button>
        </form>

        <p className="text-center text-[10px] font-bold text-slate-500 uppercase tracking-widest">
          New here? <Link to="/register" className="text-purple-500 dark:text-purple-400 hover:brightness-125 transition-all font-black">Join</Link>
        </p>
      </div>
    </div>
  );
};
