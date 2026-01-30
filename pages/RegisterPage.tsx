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
  
  const [showPassword, setShowPassword] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');
  const [emailStatus, setEmailStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (formData.username.length >= 3) {
      const isAvail = dbService.isUsernameAvailable(formData.username);
      setUsernameStatus('available');
      if (!isAvail) setUsernameStatus('taken');
    } else {
      setUsernameStatus('idle');
    }
  }, [formData.username]);

  useEffect(() => {
    if (formData.email.includes('@') && formData.email.includes('.')) {
      const isAvail = dbService.isEmailAvailable(formData.email);
      setEmailStatus('available');
      if (!isAvail) setEmailStatus('taken');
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
      <div className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center text-white shadow-sm animate-in zoom-in duration-200">
        <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>
      </div>
    );
    if (status === 'taken') return (
      <div className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 bg-rose-500 rounded-full flex items-center justify-center text-white shadow-sm animate-in zoom-in duration-200">
        <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" /></svg>
      </div>
    );
    return null;
  };

  return (
    <div className="fixed inset-0 top-16 md:top-20 bottom-20 md:bottom-0 flex flex-col items-center justify-center px-4 overflow-hidden touch-none pointer-events-auto">
      <div className="bg-app-light dark:bg-app-darkSurface w-[325px] h-[480px] rounded-[3rem] p-8 flex flex-col justify-center space-y-4 border border-black/5 dark:border-white/10 shadow-2xl transition-all duration-500 animate-in zoom-in-95 duration-300 overflow-y-auto no-scrollbar">
        <div className="text-center">
          <h1 className="text-2xl font-extrabold font-jakarta text-slate-900 dark:text-white uppercase tracking-tight">Welcome</h1>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">Create your account</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="flex flex-col items-center gap-1.5">
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="w-12 h-12 rounded-2xl border-2 border-purple-500 overflow-hidden bg-slate-200 dark:bg-slate-800 cursor-pointer shadow-lg group relative transition-transform hover:scale-105 active:scale-95"
            >
              {formData.profilePic ? (
                <img src={formData.profilePic} className="w-full h-full object-cover" alt="Avatar" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400 group-hover:bg-purple-600/10 transition-colors">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" /></svg>
                </div>
              )}
            </div>
            <label className="text-[7px] font-black text-purple-600 dark:text-purple-400 uppercase tracking-widest cursor-pointer">Set Photo</label>
            <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
          </div>

          <div className="space-y-2">
            <input type="text" required placeholder="Full Name" value={formData.fullName} onChange={(e) => setFormData({...formData, fullName: e.target.value})} className="w-full bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-2xl px-5 py-2.5 font-bold outline-none focus:border-purple-500 text-xs text-slate-900 dark:text-white transition-all shadow-inner" />
            
            <div className="relative">
              <input type="text" required placeholder="Username" value={formData.username} onChange={(e) => handleUsernameChange(e.target.value)} className="w-full bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-2xl px-5 py-2.5 font-bold outline-none focus:border-purple-500 text-xs text-slate-900 dark:text-white transition-all shadow-inner" />
              <StatusIcon status={usernameStatus} />
            </div>

            <div className="relative">
              <input type="email" required placeholder="Email Address" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} className="w-full bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-2xl px-5 py-2.5 font-bold outline-none focus:border-purple-500 text-xs text-slate-900 dark:text-white transition-all shadow-inner" />
              <StatusIcon status={emailStatus} />
            </div>

            <div className="relative">
              <input 
                type={showPassword ? "text" : "password"} 
                required 
                placeholder="Password" 
                value={formData.password} 
                onChange={(e) => setFormData({...formData, password: e.target.value})} 
                className="w-full bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-2xl px-5 py-2.5 pr-12 font-bold outline-none focus:border-purple-500 text-xs text-slate-900 dark:text-white transition-all shadow-inner" 
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-purple-500 transition-colors"
              >
                {showPassword ? (
                  <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                ) : (
                  <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" /></svg>
                )}
              </button>
            </div>
          </div>

          {error && <p className="text-rose-500 text-[9px] font-black uppercase text-center animate-in shake duration-300">{error}</p>}

          <Button type="submit" isLoading={loading} className="w-full h-12 bg-gradient-to-r from-purple-600 to-pink-500 rounded-2xl font-black uppercase tracking-widest text-[9px] text-white shadow-xl hover:brightness-110 active:scale-95 transition-all mt-1">Join</Button>
        </form>

        <p className="text-center text-[10px] font-bold text-slate-500 uppercase tracking-widest pt-1">
          Member here? <Link to="/login" className="text-purple-500 dark:text-purple-400 font-black hover:brightness-125 transition-all">Login</Link>
        </p>
      </div>
    </div>
  );
};