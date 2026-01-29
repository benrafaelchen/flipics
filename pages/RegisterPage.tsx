
import React, { useState, useRef } from 'react';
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
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setFormData(prev => ({ ...prev, profilePic: reader.result as string }));
      reader.readAsDataURL(file);
    }
  };

  const handleUsernameChange = (val: string) => {
    // Strictly lowercase, numbers, underscores
    const clean = val.toLowerCase().replace(/[^a-z0-9_]/g, '');
    setFormData({...formData, username: clean});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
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

  return (
    <div className="flex flex-col items-center justify-center min-h-[95vh] px-4 py-10 pt-12 md:pt-16">
      <div className="glass w-full max-w-sm rounded-[3rem] p-10 space-y-8 border border-white/5 shadow-2xl">
        <div className="text-center">
          <h1 className="text-3xl font-black text-white uppercase tracking-tighter italic">Create Account</h1>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">Join the Flipics community</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col items-center gap-3 mb-6">
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="w-24 h-24 rounded-full border-4 border-white/5 overflow-hidden bg-slate-800 cursor-pointer hover:border-purple-500 transition-all"
            >
              {formData.profilePic ? (
                <img src={formData.profilePic} className="w-full h-full object-cover" alt="Profile Preview" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-500">
                  <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                </div>
              )}
            </div>
            <label className="text-[9px] font-black text-purple-400 uppercase tracking-widest">Upload Avatar</label>
            <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
          </div>

          <div className="space-y-4">
            <input type="text" required placeholder="Full Name (Any casing)" value={formData.fullName} onChange={(e) => setFormData({...formData, fullName: e.target.value})} className="w-full bg-white/5 border border-white/5 rounded-2xl px-5 py-4 font-bold outline-none focus:border-purple-500 text-sm text-white" />
            <input type="text" required placeholder="username (lowercase_only)" value={formData.username} onChange={(e) => handleUsernameChange(e.target.value)} className="w-full bg-white/5 border border-white/5 rounded-2xl px-5 py-4 font-bold outline-none focus:border-purple-500 text-sm text-white" />
            <input type="email" required placeholder="Email Address" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} className="w-full bg-white/5 border border-white/5 rounded-2xl px-5 py-4 font-bold outline-none focus:border-purple-500 text-sm text-white" />
            <input type="password" required placeholder="Password" value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} className="w-full bg-white/5 border border-white/5 rounded-2xl px-5 py-4 font-bold outline-none focus:border-purple-500 text-sm text-white" />
          </div>

          {error && <p className="text-rose-500 text-[10px] font-black uppercase text-center">{error}</p>}

          <Button type="submit" isLoading={loading} className="w-full h-14 bg-gradient-to-r from-purple-600 to-pink-500 rounded-2xl font-black uppercase tracking-widest text-[10px] text-white">Sign Up</Button>
        </form>

        <p className="text-center text-[10px] font-bold text-slate-500 uppercase tracking-widest">
          Already a member? <Link to="/login" className="text-purple-400 hover:text-white transition-colors">Sign in</Link>
        </p>
      </div>
    </div>
  );
};
