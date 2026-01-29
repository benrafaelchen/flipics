
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { dbService } from '../services/db';
import { Button } from '../components/Button';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    const success = await dbService.resetPasswordByEmail(email);
    if (success) setSent(true);
    else setError('No user found with this email.');
    setLoading(false);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-160px)] px-4 overflow-hidden">
      <div className="glass w-full max-w-sm rounded-[2.5rem] p-6 md:p-8 space-y-5 border border-black/5 dark:border-white/5 shadow-2xl transition-all duration-500">
        <div className="text-center">
          <h1 className="text-2xl font-extrabold font-jakarta text-slate-900 dark:text-white uppercase tracking-tight">Recovery</h1>
          <p className="text-[8px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">Reset your access</p>
        </div>

        {!sent ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-[7px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">Email Address</label>
              <input 
                type="email" 
                required
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/5 rounded-xl px-4 py-2.5 font-bold outline-none focus:border-purple-500 text-xs text-slate-900 dark:text-white transition-all shadow-inner" 
                placeholder="email@example.com"
              />
            </div>
            {error && <p className="text-rose-500 text-[8px] font-black uppercase text-center animate-in shake duration-300">{error}</p>}
            <p className="text-[7px] font-bold text-slate-500 uppercase text-center tracking-widest opacity-60">We will reset your password to 'ben'</p>
            <Button type="submit" isLoading={loading} className="w-full h-11 bg-gradient-to-r from-purple-600 to-pink-500 rounded-xl font-black uppercase tracking-widest text-[8px] text-white shadow-xl hover:brightness-110 active:scale-95 transition-all mt-1">Reset</Button>
          </form>
        ) : (
          <div className="text-center space-y-4 animate-in fade-in zoom-in duration-500">
            <div className="w-14 h-14 bg-green-500/10 rounded-2xl flex items-center justify-center text-green-500 mx-auto mb-1 border border-green-500/20 shadow-lg">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>
            </div>
            <div>
              <p className="text-[8px] font-black uppercase tracking-widest text-slate-500">Reset Successful</p>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mt-0.5">Temp password: <span className="text-slate-900 dark:text-white font-black tracking-widest">ben</span></p>
            </div>
            <Link to="/login" className="inline-block mt-1 text-[8px] font-black uppercase text-purple-600 dark:text-purple-400 hover:brightness-125 transition-all tracking-widest border-b-2 border-purple-500/20 pb-0.5">Back to Login</Link>
          </div>
        )}
        
        {!sent && <p className="text-center text-[8px] font-bold text-slate-500 uppercase tracking-widest mt-1">
          <Link to="/login" className="text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors">Return to Login</Link>
        </p>}
      </div>
    </div>
  );
};
