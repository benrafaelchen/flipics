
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
    <div className="flex flex-col items-center justify-center min-h-[80vh] px-4">
      <div className="glass w-full max-w-sm rounded-[3rem] p-10 space-y-8 border border-white/5 shadow-2xl">
        <div className="text-center">
          <h1 className="text-3xl font-black text-white uppercase tracking-tighter italic">Reset Password</h1>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">We'll reset your password to '123456'</p>
        </div>

        {!sent ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Email Address</label>
              <input 
                type="email" 
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white/5 border border-white/5 rounded-2xl px-5 py-4 font-bold outline-none focus:border-purple-500 text-sm text-white" 
                placeholder="email@example.com"
              />
            </div>
            {error && <p className="text-rose-500 text-[10px] font-black uppercase text-center">{error}</p>}
            <Button type="submit" isLoading={loading} className="w-full h-14 bg-gradient-to-r from-purple-600 to-pink-500 rounded-2xl font-black uppercase tracking-widest text-[10px] text-white">Reset Now</Button>
          </form>
        ) : (
          <div className="text-center space-y-4">
            <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center text-green-500 mx-auto mb-4 border border-green-500/20">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" /></svg>
            </div>
            <p className="text-xs font-medium text-slate-300">Your password has been reset to: <span className="text-white font-black">123456</span></p>
            <Link to="/login" className="inline-block mt-4 text-[10px] font-black uppercase text-purple-400">Back to Login</Link>
          </div>
        )}
        
        {!sent && <p className="text-center text-[10px] font-bold text-slate-500 uppercase tracking-widest"><Link to="/login" className="hover:text-white transition-colors">Remembered it? Back to Login</Link></p>}
      </div>
    </div>
  );
};
