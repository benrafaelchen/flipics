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
    else setError('No user found.');
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 top-16 md:top-20 bottom-20 md:bottom-0 flex flex-col items-center justify-center px-4 overflow-hidden touch-none pointer-events-auto">
      <div className="bg-app-light dark:bg-app-darkSurface w-[325px] h-[480px] rounded-[3rem] p-8 flex flex-col justify-center space-y-8 border border-black/5 dark:border-white/10 shadow-2xl transition-all duration-500 animate-in zoom-in-95 duration-300 overflow-y-auto no-scrollbar">
        <div className="text-center">
          <h1 className="text-3xl font-extrabold font-jakarta text-slate-900 dark:text-white uppercase tracking-tight">Recovery</h1>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-2">Reset your access</p>
        </div>

        {!sent ? (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">Email</label>
              <input 
                type="email" 
                required
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/5 rounded-2xl px-5 py-3.5 font-bold outline-none focus:border-purple-500 text-xs text-slate-900 dark:text-white transition-all shadow-inner" 
                placeholder="Enter your email address"
              />
            </div>
            {error && <p className="text-rose-500 text-[9px] font-black uppercase text-center animate-in shake duration-300">{error}</p>}
            <Button type="submit" isLoading={loading} className="w-full h-14 bg-gradient-to-r from-purple-600 to-pink-500 rounded-2xl font-black uppercase tracking-widest text-[10px] text-white shadow-xl hover:brightness-110 active:scale-95 transition-all mt-2">Reset Password</Button>
          </form>
        ) : (
          <div className="text-center space-y-6 animate-in fade-in zoom-in duration-500">
            <div className="w-16 h-16 bg-green-500/10 rounded-[2rem] flex items-center justify-center text-green-500 mx-auto mb-2 border border-green-500/20 shadow-lg">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Recovery email sent</p>
              <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300 mt-2">Temporary password: <span className="text-slate-900 dark:text-white font-black tracking-widest">ben</span></p>
            </div>
            <Link to="/login" className="inline-block mt-4 text-[10px] font-black uppercase text-purple-600 dark:text-purple-400 hover:brightness-125 transition-all tracking-widest border-b-2 border-purple-500/20 pb-0.5">Back to Login</Link>
          </div>
        )}
        
        {!sent && <p className="text-center text-[10px] font-bold text-slate-500 uppercase tracking-widest pt-2">
          Remembered? <Link to="/login" className="text-purple-500 dark:text-purple-400 font-black hover:brightness-125 transition-all">Return to Login</Link>
        </p>}
      </div>
    </div>
  );
};