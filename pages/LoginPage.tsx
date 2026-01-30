import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { dbService } from '../services/db';
import { Button } from '../components/Button';

export const LoginPage: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
      setError('Incorrect username or password.');
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 top-16 md:top-20 bottom-20 md:bottom-0 flex flex-col items-center justify-center px-4 overflow-hidden touch-none pointer-events-auto">
      <div className="bg-app-light dark:bg-app-darkSurface w-[325px] h-[480px] rounded-[3rem] p-8 flex flex-col justify-center space-y-6 border border-black/5 dark:border-white/10 shadow-2xl transition-all duration-500 animate-in zoom-in-95 duration-300 overflow-y-auto no-scrollbar">
        <div className="text-center">
          <h1 className="text-3xl md:text-4xl font-extrabold font-jakarta text-slate-900 dark:text-white uppercase tracking-tight">Hello</h1>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-2">Login to your account</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">Username</label>
            <input 
              type="text" 
              required
              autoFocus
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/5 rounded-2xl px-5 py-3.5 font-bold outline-none focus:border-purple-500 text-xs text-slate-900 dark:text-white transition-all shadow-inner" 
              placeholder="Username"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">Password</label>
            <div className="relative">
              <input 
                type={showPassword ? "text" : "password"} 
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/5 rounded-2xl px-5 py-3.5 pr-12 font-bold outline-none focus:border-purple-500 text-xs text-slate-900 dark:text-white transition-all shadow-inner" 
                placeholder="••••••••"
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-purple-500 transition-colors"
              >
                {showPassword ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" /></svg>
                )}
              </button>
            </div>
          </div>

          {error && <p className="text-rose-500 text-[9px] font-black uppercase text-center animate-in shake duration-300">{error}</p>}

          <Button 
            type="submit" 
            isLoading={loading}
            className="w-full h-14 bg-gradient-to-r from-purple-600 to-pink-500 rounded-2xl font-black uppercase tracking-widest text-[10px] text-white shadow-xl hover:brightness-110 active:scale-95 transition-all mt-2"
          >
            Login
          </Button>
        </form>

        <div className="space-y-6 text-center pt-2">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
            New here? <Link to="/register" className="text-purple-500 dark:text-purple-400 hover:brightness-125 transition-all font-black">Join Now</Link>
          </p>
          <div className="flex justify-center pt-1">
             <Link to="/forgot-password" title="Forgot Password" className="text-[9px] font-black uppercase text-slate-400 hover:text-purple-400 transition-colors tracking-widest">Forgot Password?</Link>
          </div>
        </div>
      </div>
    </div>
  );
};