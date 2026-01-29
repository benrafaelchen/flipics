
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { dbService } from '../services/db';
import { HushPost, SortOption, MOOD_MUSIC, User, Tag } from '../types';
import { Button } from '../components/Button';
import { formatTime, formatCount } from '../constants';
import { playRawPcm } from '../services/gemini';

export const FeedPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [posts, setPosts] = useState<HushPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [sort, setSort] = useState<SortOption>(SortOption.NEWEST);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(dbService.getCurrentUser());
  
  const [globalMute, setGlobalMute] = useState(true);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [flippedPosts, setFlippedPosts] = useState<Record<string, boolean>>({});
  
  // Ref to keep track of posts for audio effect without re-triggering it
  const postsRef = useRef<HushPost[]>([]);
  useEffect(() => {
    postsRef.current = posts;
  }, [posts]);

  // Search Dropdown States
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{ users: User[], tags: Tag[] }>({ users: [], tags: [] });
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);

  const musicAudioRef = useRef<HTMLAudioElement | null>(null);
  const narrationRef = useRef<{ source: AudioBufferSourceNode, ctx: AudioContext } | null>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  
  const navigate = useNavigate();

  const fetchPosts = async (isInitial = false) => {
    setLoading(true);
    const currentPage = isInitial ? 1 : page;
    const result = await dbService.getPosts(currentPage, 6, filter, sort);
    if (isInitial) setPosts(result.data);
    else setPosts(prev => [...prev, ...result.data]);
    setHasMore(posts.length + result.data.length < result.total);
    setLoading(false);
  };

  useEffect(() => {
    fetchPosts(true);
    setCurrentUser(dbService.getCurrentUser());
  }, [filter, sort]);

  useEffect(() => {
    const handleFocus = () => {
      searchInputRef.current?.focus();
    };
    const handleRefresh = () => fetchPosts(true);

    window.addEventListener('focus-search', handleFocus);
    window.addEventListener('refresh-feed', handleRefresh);

    if (searchParams.get('focus') === 'search') {
      setTimeout(handleFocus, 100);
    }

    return () => {
      window.removeEventListener('focus-search', handleFocus);
      window.removeEventListener('refresh-feed', handleRefresh);
    };
  }, [searchParams]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSearchDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Audio effect - triggered only by ID or Mute change
  useEffect(() => {
    let isCancelled = false;
    const stopAllAudio = () => {
      if (musicAudioRef.current) { musicAudioRef.current.pause(); musicAudioRef.current.src = ""; }
      if (narrationRef.current) { try { narrationRef.current.source.stop(); } catch(e) {} narrationRef.current = null; }
    };

    if (playingId && !globalMute) {
      const post = postsRef.current.find(p => p.id === playingId);
      if (post && !isCancelled) {
        const mood = MOOD_MUSIC.find(m => m.id === post.musicId);
        if (mood && mood.url) {
          stopAllAudio();
          const audio = new Audio(mood.url);
          musicAudioRef.current = audio;
          audio.loop = true;
          audio.muted = false;
          audio.volume = 0.3;
          audio.play().catch(() => {});
        }
        if (post.narrationAudioUrl && post.voiceId !== 'none') {
          playRawPcm(post.narrationAudioUrl).then(res => {
            if (res && !isCancelled) narrationRef.current = res;
          }).catch(() => {});
        }
      }
    } else {
      stopAllAudio();
    }
    return () => { isCancelled = true; stopAllAudio(); };
  }, [playingId, globalMute]);

  const handleSearchChange = async (val: string) => {
    setSearchQuery(val);
    if (val.trim()) {
      const res = await dbService.searchGlobal(val);
      setSearchResults(res);
      setShowSearchDropdown(true);
    } else {
      setSearchResults({ users: [], tags: [] });
      setShowSearchDropdown(false);
    }
  };

  const handleSearchSelect = (val: string, type: 'tag' | 'user') => {
    if (type === 'tag') {
      setFilter(val);
      setSearchQuery('');
      setShowSearchDropdown(false);
    } else {
      navigate(`/profile/${val}`);
      setShowSearchDropdown(false);
    }
  };

  const handleVote = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const userId = currentUser?.id || 'anon_id';
    const updated = await dbService.vote(id, userId);
    if (updated) setPosts(prev => prev.map(p => p.id === id ? (updated as HushPost) : p));
  };

  const toggleFlip = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const userId = currentUser?.id || 'anon_view';
    setFlippedPosts(prev => ({ ...prev, [id]: !prev[id] }));
    // Counts as a view via getPostById
    dbService.getPostById(id, userId).then(updated => {
       if (updated) setPosts(prev => prev.map(p => p.id === id ? (updated as HushPost) : p));
    });
  };

  const togglePlayback = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const userId = currentUser?.id || 'anon_view';
    if (playingId === id && !globalMute) {
      setPlayingId(null);
      setGlobalMute(true);
    } else {
      setPlayingId(id);
      setGlobalMute(false);
      // Sound button counts as a view
      dbService.getPostById(id, userId).then(updated => {
        if (updated) setPosts(prev => prev.map(p => p.id === id ? (updated as HushPost) : p));
      });
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-6 md:py-8">
      <div className="mb-6 relative" ref={searchRef}>
        <input 
          ref={searchInputRef}
          type="text" 
          placeholder="search..." 
          value={searchQuery} 
          onChange={(e) => handleSearchChange(e.target.value)} 
          className="w-full bg-white/5 border border-white/5 rounded-2xl px-12 py-3.5 font-bold focus:ring-1 focus:ring-purple-500 outline-none text-white text-sm shadow-inner" 
        />
        <svg className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
        
        {showSearchDropdown && (
          <div className="absolute top-full left-0 right-0 mt-2 glass rounded-3xl overflow-hidden z-50 border border-white/10 shadow-2xl animate-in fade-in slide-in-from-top-2">
            {searchResults.users.length > 0 && (
              <div className="p-2 border-b border-white/5">
                <p className="text-[9px] font-black text-slate-500 uppercase px-4 py-1 tracking-widest">People</p>
                {searchResults.users.map(u => (
                  <button key={u.id} onClick={() => handleSearchSelect(u.username, 'user')} className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/5 rounded-2xl transition-colors text-left">
                    <img src={u.profilePic || `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.username}`} className="w-8 h-8 rounded-full bg-slate-800" />
                    <div>
                      <p className="text-xs font-black text-white">@{u.username.toLowerCase()}</p>
                      <p className="text-[9px] font-bold text-slate-500">{u.fullName}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
            {searchResults.tags.length > 0 && (
              <div className="p-2">
                <p className="text-[9px] font-black text-slate-500 px-4 py-1 uppercase tracking-widest">Tags</p>
                {searchResults.tags.map(t => (
                  <button key={t.name} onClick={() => handleSearchSelect(t.name, 'tag')} className="w-full flex items-center justify-between px-4 py-3 hover:bg-white/5 rounded-2xl transition-colors text-left">
                    <span className="text-xs font-black text-white">{t.name}</span>
                    <span className="text-[9px] font-bold text-slate-500 uppercase">{formatCount(t.count)} used</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="mb-10 flex justify-center">
        <div className="flex flex-wrap justify-center gap-2 w-full max-w-sm">
          {Object.values(SortOption).map(opt => (
            <button key={opt} onClick={() => { setSort(opt); setFilter(''); }} className={`px-3 py-1.5 rounded-xl font-black text-[9px] uppercase tracking-wider transition-all border ${sort === opt && !filter ? 'bg-purple-600 border-purple-500 text-white shadow-lg' : 'bg-white/5 border-white/5 text-slate-500 hover:bg-white/10'}`}>{opt}</button>
          ))}
          {filter && (
            <button onClick={() => setFilter('')} className="px-3 py-1.5 rounded-xl font-black text-[9px] uppercase tracking-wider transition-all border bg-purple-600/20 border-purple-500/30 text-purple-400 flex items-center gap-2">
              #{filter.replace(/^#+/, '')} <span>×</span>
            </button>
          )}
        </div>
      </div>

      <div className="space-y-12">
        {posts.map(post => (
          <div key={post.id} className="group space-y-4">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-3">
                <Link to={`/profile/${post.nickname}`} className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center font-black text-white text-[10px] uppercase shadow-lg overflow-hidden ring-1 ring-white/10">
                   <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${post.nickname}`} className="w-full h-full object-cover" />
                </Link>
                <Link to={`/profile/${post.nickname}`}>
                  <p className="font-black text-xs text-white hover:text-purple-400 transition-colors">@{post.nickname.toLowerCase()}</p>
                  <p className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.1em]">{formatTime(post.createdAt)}</p>
                </Link>
              </div>
            </div>

            <div className="relative aspect-square md:aspect-[4/5] shadow-2xl overflow-hidden rounded-[2.5rem] bg-slate-900 ring-1 ring-white/5">
              <div className="absolute top-4 right-4 z-40">
                <button onClick={(e) => togglePlayback(e, post.id)} className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all shadow-xl glass border border-white/20 ${playingId === post.id && !globalMute ? 'bg-purple-600 text-white shadow-[0_0_20px_rgba(147,51,234,0.4)]' : 'text-slate-200 hover:bg-white/10'}`}>
                  {playingId === post.id && !globalMute ? <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /></svg> : <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" /></svg>}
                </button>
              </div>

              <div className={`w-full h-full cursor-pointer transition-all duration-700 ${flippedPosts[post.id] ? 'flipped' : ''}`} style={{ perspective: '1500px' }} onClick={() => navigate(`/image/${post.id}`)}>
                <div className="flip-card-inner w-full h-full relative">
                  <div className="flip-card-front w-full h-full bg-slate-900 absolute top-0 left-0">
                    <img src={post.imageUrl} alt="Post" className={`w-full h-full object-cover transition-transform duration-1000 ${playingId === post.id && !globalMute ? 'scale-110' : 'scale-100'}`} />
                    <div className="absolute top-4 left-4 z-30">
                       <button 
                        onClick={(e) => toggleFlip(e, post.id)} 
                        className="w-10 h-10 glass rounded-xl flex items-center justify-center font-black uppercase text-[8px] tracking-widest text-white border border-white/20 hover:bg-white/10 shadow-lg transition-all active:scale-95"
                       >
                         Flip
                       </button>
                    </div>
                  </div>
                  <div className={`flip-card-back w-full h-full flex items-center justify-center p-8 absolute top-0 left-0 overflow-y-auto shadow-inner relative ${post.textStyle === 'white' ? 'bg-white text-black' : 'bg-black text-white'}`}>
                     <div className="absolute top-4 left-4 z-30">
                       <button 
                        onClick={(e) => toggleFlip(e, post.id)} 
                        className={`w-10 h-10 rounded-xl flex items-center justify-center font-black uppercase text-[8px] tracking-widest border shadow-lg transition-all active:scale-95 ${post.textStyle === 'white' ? 'bg-black text-white border-white/20' : 'bg-white text-black border-black/20'}`}
                       >
                         Pic
                       </button>
                    </div>
                     <p className="typewriter text-sm md:text-lg leading-relaxed text-center">{post.storyText}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-4">
                <button onClick={(e) => handleVote(e, post.id)} className="flex items-center gap-1.5 group/like">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center bg-white/5 transition-all border border-white/5 ${currentUser && post.likedBy?.includes(currentUser.id) ? 'bg-rose-600/20 border-rose-500/50' : ''} group-hover/like:bg-rose-600/10`}>
                    <svg className={`w-4.5 h-4.5 transition-colors ${currentUser && post.likedBy?.includes(currentUser.id) ? 'text-rose-500 fill-rose-500 scale-110' : 'text-slate-400 group-hover/like:text-rose-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>
                  </div>
                  <span className={`font-black text-xs ${currentUser && post.likedBy?.includes(currentUser.id) ? 'text-rose-400' : 'text-white'}`}>{formatCount(post.likesCount)}</span>
                </button>
                
                <button onClick={() => navigate(`/image/${post.id}`)} className="flex items-center gap-1.5 group/feedback">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-white/5 transition-all border border-white/5 group-hover/feedback:bg-indigo-600/20">
                    <svg className="w-4.5 h-4.5 text-slate-400 group-hover/feedback:text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                  </div>
                  <span className="font-black text-xs text-white">{formatCount(post.commentsCount)}</span>
                </button>

                <div className="flex items-center gap-1.5">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-white/5 border border-white/5">
                    <svg className="w-4.5 h-4.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                  </div>
                  <span className="font-black text-xs text-white">{formatCount(post.viewsCount || 0)}</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
