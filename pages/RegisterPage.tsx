
import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { dbService } from '../services/db';
import { Button } from '../components/Button';

export const RegisterPage: React.FC = () => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    fullName: '',
    profilePic: ''
  });
  
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');
  const [emailStatus, setEmailStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (formData.username.length >= 3) {
      const isAvail = dbService.isUsernameAvailable(formData.username);
      setUsernameStatus(isAvail ? 'available' : 'taken');
    } else {
      setUsernameStatus('idle');
    }
  }, [formData.username]);

  useEffect(() => {
    if (formData.email.includes('@') && formData.email.includes('.')) {
      const isAvail = dbService.isEmailAvailable(formData.email);
      setEmailStatus(isAvail ? 'available' : 'taken');
    } else {
      setEmailStatus('idle');
    }
  }, [formData.email]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setFormData(prev => ({ ...prev, profilePic: reader.result as string }));
      reader.readAsDataURL(file);
    }
  };

  const handleUsernameChange = (val: string) => {
    const clean = val.toLowerCase().replace(/[^a-z0-9_]/g, '');
    setFormData({...formData, username: clean});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (usernameStatus === 'taken') { setError('Username is already taken'); return; }
    if (emailStatus === 'taken') { setError('Email is already taken'); return; }

    setLoading(true);
    try {
      await dbService.register({
        username: formData.username,
        email: formData.email,
        fullName: formData.fullName,
        profilePic: formData.profilePic
      }, formData.password);
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    }
    setLoading(false);
  };

  const StatusIcon = ({ status }: { status: 'idle' | 'checking' | 'available' | 'taken' }) => {
    if (status === 'available') return (
      <div className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center text-white shadow-sm animate-in zoom-in duration-200">
        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>
      </div>
    );
    if (status === 'taken') return (
      <div className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 bg-rose-500 rounded-full flex items-center justify-center text-white shadow-sm animate-in zoom-in duration-200">
        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" /></svg>
      </div>
    );
    return null;
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[95vh] px-4 py-10 pt-12 md:pt-16">
      <div className="glass w-full max-w-sm rounded-[3.5rem] p-10 md:p-12 space-y-8 border border-black/5 dark:border-white/5 shadow-2xl transition-all duration-500">
        <div className="text-center">
          <h1 className="text-4xl font-black text-slate-900 dark:text-white uppercase tracking-tighter italic">Join</h1>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-2">Join the community</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col items-center gap-3 mb-4">
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="w-24 h-24 rounded-3xl border-4 border-black/5 dark:border-white/10 overflow-hidden bg-slate-200 dark:bg-slate-800 cursor-pointer hover:border-purple-500 transition-all shadow-xl group relative"
            >
              {formData.profilePic ? (
                <img src={formData.profilePic} className="w-full h-full object-cover" alt="Avatar" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400 group-hover:bg-purple-600/10 transition-colors">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" /></svg>
                </div>
              )}
            </div>
            <label className="text-[9px] font-black text-purple-600 dark:text-purple-400 uppercase tracking-widest cursor-pointer">Set Avatar</label>
            <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
          </div>

          <div className="space-y-4">
            <input type="text" required placeholder="Full Name" value={formData.fullName} onChange={(e) => setFormData({...formData, fullName: e.target.value})} className="w-full bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/5 rounded-2xl px-5 py-4 font-bold outline-none focus:border-purple-500 text-sm text-slate-900 dark:text-white transition-all shadow-inner" />
            
            <div className="relative">
              <input type="text" required placeholder="username" value={formData.username} onChange={(e) => handleUsernameChange(e.target.value)} className="w-full bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/5 rounded-2xl px-5 py-4 font-bold outline-none focus:border-purple-500 text-sm text-slate-900 dark:text-white transition-all shadow-inner" />
              <StatusIcon status={usernameStatus} />
            </div>

            <div className="relative">
              <input type="email" required placeholder="Email Address" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} className="w-full bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/5 rounded-2xl px-5 py-4 font-bold outline-none focus:border-purple-500 text-sm text-slate-900 dark:text-white transition-all shadow-inner" />
              <StatusIcon status={emailStatus} />
            </div>

            <input type="password" required placeholder="Password" value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} className="w-full bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/5 rounded-2xl px-5 py-4 font-bold outline-none focus:border-purple-500 text-sm text-slate-900 dark:text-white transition-all shadow-inner" />
          </div>

          {error && <p className="text-rose-500 text-[10px] font-black uppercase text-center animate-in shake duration-300">{error}</p>}

          <Button type="submit" isLoading={loading} className="w-full h-14 bg-gradient-to-r from-purple-600 to-pink-500 rounded-2xl font-black uppercase tracking-[0.2em] text-[10px] text-white shadow-xl hover:brightness-110 active:scale-95 transition-all mt-4">Join</Button>
        </form>

        <p className="text-center text-[10px] font-bold text-slate-500 uppercase tracking-widest">
          Member? <Link to="/login" className="text-purple-500 dark:text-purple-400 font-black hover:brightness-125 transition-all">Login</Link>
        </p>
      </div>
    </div>
  );
};
