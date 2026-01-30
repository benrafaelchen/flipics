import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { dbService } from '../services/db';
import { Composer } from './Composer';
import { User } from '../types';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(dbService.getCurrentUser());
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
  });

  const isAuthPage = ['/login', '/register', '/forgot-password'].includes(location.pathname);

  // Headroom logic for mobile header
  const [headerVisible, setHeaderVisible] = useState(true);
  const lastScrollY = useRef(0);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      if (window.innerWidth < 768) {
        if (currentScrollY > lastScrollY.current && currentScrollY > 64) {
          setHeaderVisible(false);
        } else {
          setHeaderVisible(true);
        }
      } else {
        setHeaderVisible(true);
      }
      lastScrollY.current = currentScrollY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isComposerOpen) {
          setIsComposerOpen(false);
        } else if (location.pathname !== '/' && !isAuthPage) {
          navigate(-1);
        }
      }

      if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
        const target = e.target as HTMLElement;
        const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;
        if (!isInput) {
          const scrollAmount = e.key === 'ArrowUp' ? -150 : 150;
          window.scrollBy({ top: scrollAmount, behavior: 'smooth' });
        }
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [isComposerOpen, location.pathname, navigate, isAuthPage]);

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

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleNavClick = (path: string) => {
    if (location.pathname === path) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      navigate(path);
    }
  };

  const handleSearchClick = () => {
    if (location.pathname === '/') {
      window.dispatchEvent(new CustomEvent('focus-search'));
    } else {
      navigate('/?focus=search');
    }
  };

  return (
    <div className="min-h-screen flex flex-col pb-20 md:pb-0 bg-app-light dark:bg-app-dark text-slate-900 dark:text-slate-50 transition-colors duration-500 overflow-x-hidden font-jakarta">
      <header className={`fixed top-0 left-0 right-0 z-[60] bg-app-lightNav dark:bg-app-darkNav shadow-xl border-b border-black/5 dark:border-white/5 h-16 md:h-20 flex items-center transition-all duration-300 ${headerVisible ? 'translate-y-0' : '-translate-y-full md:translate-y-0'}`}>
        <div className="container mx-auto px-4 relative flex items-center justify-between">
          <div className="flex-1 flex items-center gap-4 md:gap-6">
            {!isAuthPage && (
              <>
                <button onClick={() => handleNavClick('/')} className={`hidden md:flex items-center gap-2 font-black uppercase text-[10px] tracking-[0.2em] transition-colors ${location.pathname === '/' ? 'text-purple-600 dark:text-purple-400' : 'text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path></svg>
                  <span>Feed</span>
                </button>
                <button onClick={handleSearchClick} className="hidden md:flex items-center gap-2 font-black uppercase text-[10px] tracking-[0.2em] text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
                  <span>Search</span>
                </button>
              </>
            )}
            <button onClick={toggleTheme} className={`items-center gap-2 font-black uppercase text-[10px] tracking-[0.2em] text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors ${isAuthPage ? 'flex' : 'hidden md:flex'}`}>
              {theme === 'light' ? <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m12.728 0l-.707-.707M6.343 6.343l-.707-.707M12 5a7 7 0 100 14 7 7 0 000-14z"></path></svg> : <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"></path></svg>}
              <span>{theme === 'light' ? 'Light' : 'Dark'}</span>
            </button>
          </div>
          <Link to="/" onClick={() => handleNavClick('/')} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center gap-3">
            <span className="cursive text-3xl md:text-5xl text-slate-900 dark:text-white tracking-normal drop-shadow-sm hover:scale-105 transition-transform select-none">FliPics</span>
          </Link>
          <div className="flex-1 flex justify-end items-center gap-3 md:gap-5">
            {!isAuthPage && user ? (
              <div className="flex items-center gap-4">
                <button onClick={() => setIsComposerOpen(true)} className="hidden md:flex px-6 py-2.5 bg-gradient-to-r from-purple-600 to-pink-500 hover:brightness-110 rounded-full text-[10px] font-black uppercase tracking-widest transition-all text-white shadow-xl">+ Post</button>
                <button onClick={() => handleNavClick(`/profile/${user.username}`)} className="group">
                  <div className="w-9 h-9 md:w-10 md:h-10 rounded-full overflow-hidden border-2 border-purple-500 group-hover:scale-110 transition-transform bg-slate-200 dark:bg-slate-800 shadow-lg">
                    <img src={user.profilePic || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`} className="w-full h-full object-cover" alt="Profile" />
                  </div>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 md:gap-3">
                 <Link to="/login" className={`text-[9px] md:text-[10px] font-black uppercase px-2 transition-colors ${location.pathname === '/login' ? 'text-purple-600 dark:text-purple-400' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}>Login</Link>
                 <Link to="/register" className={`px-5 py-2 rounded-full text-[10px] font-black uppercase text-white shadow-xl transition-all ${location.pathname === '/register' ? 'bg-purple-700' : 'bg-gradient-to-r from-purple-600 to-pink-500 hover:brightness-110'}`}>Join</Link>
              </div>
            )}
          </div>
        </div>
      </header>
      <main className="flex-grow pt-16 md:pt-24 md:pb-12">
        {children}
      </main>
      {!isAuthPage && (
        <nav className="fixed bottom-0 left-0 right-0 z-50 bg-app-lightNav dark:bg-app-darkNav border-t border-black/5 dark:border-white/5 px-4 py-3 flex justify-around items-center shadow-2xl transition-colors duration-400 md:hidden">
          <button onClick={() => handleNavClick('/')} className={`flex flex-col items-center gap-1 min-w-[50px] ${location.pathname === '/' ? 'text-purple-600 dark:text-purple-400' : 'text-slate-400 dark:text-slate-500'}`}>
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path></svg>
            <span className="text-[7px] font-black uppercase tracking-wider">Feed</span>
          </button>
          <button onClick={handleSearchClick} className="flex flex-col items-center gap-1 min-w-[50px] text-slate-400 dark:text-slate-500">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
            <span className="text-[7px] font-black uppercase tracking-wider">Search</span>
          </button>
          <button onClick={() => user ? setIsComposerOpen(true) : navigate('/login')} className="flex flex-col items-center gap-1 min-w-[50px] text-slate-500 active:scale-90 transition-transform">
            <div className="w-8 h-8 bg-gradient-to-tr from-purple-600 to-pink-500 rounded-lg flex items-center justify-center text-white shadow-lg">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4"></path></svg>
            </div>
            <span className="text-[7px] font-black uppercase tracking-wider">Post</span>
          </button>
          <button onClick={toggleTheme} className="flex flex-col items-center gap-1 min-w-[50px] text-slate-400 dark:text-slate-500">
             {theme === 'light' ? <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m12.728 0l-.707-.707M6.343 6.343l-.707-.707M12 5a7 7 0 100 14 7 7 0 000-14z"></path></svg> : <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"></path></svg>}
            <span className="text-[7px] font-black uppercase tracking-wider">{theme === 'light' ? 'Light' : 'Dark'}</span>
          </button>
          <button onClick={() => user ? handleNavClick(`/profile/${user.username}`) : navigate('/login')} className={`flex flex-col items-center gap-1 min-w-[50px] ${location.pathname.includes('/profile') ? 'text-purple-600 dark:text-purple-400' : 'text-slate-400 dark:text-slate-500'}`}>
             <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>
            <span className="text-[7px] font-black uppercase tracking-wider">Me</span>
          </button>
        </nav>
      )}
      {isComposerOpen && <Composer onClose={() => setIsComposerOpen(false)} onSuccess={() => setIsComposerOpen(false)} />}
    </div>
  );
};