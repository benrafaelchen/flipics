
import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { dbService } from '../services/db';
import { Composer } from './Composer';
import { User } from '../types';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(dbService.getCurrentUser());
  const [isComposerOpen, setIsComposerOpen] = useState(false);

  useEffect(() => {
    const checkUser = () => {
      const current = dbService.getCurrentUser();
      if (JSON.stringify(current) !== JSON.stringify(user)) {
        setUser(current);
      }
    };
    const interval = setInterval(checkUser, 1000);
    return () => clearInterval(interval);
  }, [user]);

  const handleNavClick = (path: string) => {
    if (location.pathname === path) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      navigate(path);
    }
  };

  const handleSearchClick = () => {
    if (location.pathname === '/') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      window.dispatchEvent(new CustomEvent('focus-search'));
    } else {
      navigate('/?focus=search');
    }
  };

  return (
    <div className="min-h-screen flex flex-col pb-20 md:pb-0 bg-slate-950 text-slate-50 overflow-hidden font-inter">
      {/* Fixed Header */}
      <header className="fixed top-0 left-0 right-0 z-[60] glass shadow-lg border-b border-white/5 h-16 md:h-20 flex items-center">
        <div className="container mx-auto px-4 relative flex items-center justify-between">
          
          <div className="flex-1 hidden md:flex items-center gap-8">
            <button 
              onClick={() => handleNavClick('/')}
              className={`flex items-center gap-2 font-black uppercase text-[10px] tracking-[0.2em] transition-colors ${location.pathname === '/' ? 'text-purple-400' : 'text-slate-500 hover:text-white'}`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path></svg>
              <span>Feed</span>
            </button>
            <button 
              onClick={handleSearchClick}
              className="flex items-center gap-2 font-black uppercase text-[10px] tracking-[0.2em] text-slate-500 hover:text-white transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
              <span>Search</span>
            </button>
          </div>

          <Link to="/" onClick={() => handleNavClick('/')} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center gap-3">
            <span className="cursive text-4xl md:text-5xl text-white tracking-normal drop-shadow-[0_2px_10px_rgba(168,85,247,0.4)] hover:scale-105 transition-transform select-none">
              FliPics
            </span>
          </Link>

          <div className="flex-1 flex justify-end items-center gap-3 md:gap-5">
            {user ? (
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => setIsComposerOpen(true)}
                  className="hidden md:flex px-6 py-2.5 bg-gradient-to-r from-purple-600 to-pink-500 hover:brightness-110 rounded-full text-[10px] font-black uppercase tracking-widest transition-all text-white shadow-xl"
                >
                  + Post
                </button>
                <button onClick={() => handleNavClick(`/profile/${user.username}`)} className="group">
                  <div className="w-9 h-9 md:w-10 md:h-10 rounded-full overflow-hidden border-2 border-purple-500 group-hover:scale-110 transition-transform bg-slate-800 shadow-lg">
                    <img src={user.profilePic || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`} className="w-full h-full object-cover" alt="Profile" />
                  </div>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 md:gap-3">
                 <Link to="/login" className="text-[9px] md:text-[10px] font-black uppercase text-slate-400 hover:text-white transition-colors px-2 py-1">Login</Link>
                 <Link to="/register" className="px-3 md:px-5 py-1.5 md:py-2 bg-white/5 border border-white/10 rounded-full text-[9px] md:text-[10px] font-black uppercase text-white hover:bg-white/10 transition-colors">Join</Link>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="flex-grow pt-16 md:pt-20">
        {children}
      </main>

      {/* Bottom Nav Mobile */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 glass border-t border-white/5 px-4 py-3 flex justify-around items-center shadow-[0_-10px_30px_rgba(0,0,0,0.5)]">
        <button onClick={() => handleNavClick('/')} className={`flex flex-col items-center gap-1 min-w-[50px] ${location.pathname === '/' ? 'text-purple-400' : 'text-slate-500'}`}>
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path></svg>
          <span className="text-[7px] font-black uppercase tracking-wider">Feed</span>
        </button>

        <button onClick={handleSearchClick} className={`flex flex-col items-center gap-1 min-w-[50px] text-slate-500 active:text-purple-400 transition-colors`}>
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
          <span className="text-[7px] font-black uppercase tracking-wider">Search</span>
        </button>
        
        <button 
          onClick={() => user ? setIsComposerOpen(true) : navigate('/login')}
          className="flex flex-col items-center gap-1 min-w-[50px] text-slate-500 active:scale-90 transition-transform"
        >
          <div className="w-8 h-8 bg-gradient-to-tr from-purple-600 to-pink-500 rounded-lg flex items-center justify-center text-white shadow-lg">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4"></path></svg>
          </div>
          <span className="text-[7px] font-black uppercase tracking-wider">Post</span>
        </button>

        <button onClick={() => user ? handleNavClick(`/profile/${user.username}`) : navigate('/login')} className={`flex flex-col items-center gap-1 min-w-[50px] ${location.pathname.includes('/profile') ? 'text-purple-400' : 'text-slate-500'}`}>
           <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>
          <span className="text-[7px] font-black uppercase tracking-wider">Me</span>
        </button>
      </nav>

      {isComposerOpen && (
        <Composer 
          onClose={() => setIsComposerOpen(false)} 
          onSuccess={() => setIsComposerOpen(false)} 
        />
      )}
    </div>
  );
};
