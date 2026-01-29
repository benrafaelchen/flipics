
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { dbService } from '../services/db';
// Fix: replaced missing GalleryImage with HushPost
import { HushPost, SortOption } from '../types';
import { Button } from '../components/Button';
import { formatTime, generateAnonId } from '../constants';

export const Gallery: React.FC = () => {
  // Fix: replaced GalleryImage with HushPost
  const [images, setImages] = useState<HushPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  // Fixed: Property 'FOR_YOU' does not exist on type 'typeof SortOption'. Defaulting to SortOption.NEWEST.
  const [sort, setSort] = useState<SortOption>(SortOption.NEWEST);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const navigate = useNavigate();

  const fetchImages = async (isInitial = false) => {
    setLoading(true);
    const currentPage = isInitial ? 1 : page;
    // Fix: replaced getImages with getPosts
    const result = await dbService.getPosts(currentPage, 6, filter, sort);
    
    if (isInitial) {
      setImages(result.data);
    } else {
      setImages(prev => [...prev, ...result.data]);
    }
    
    setHasMore(images.length + result.data.length < result.total);
    setLoading(false);
  };

  useEffect(() => {
    fetchImages(true);
  }, [filter, sort]);

  const handleVote = async (id: string, type: 'like' | 'dislike') => {
    const anonId = generateAnonId();
    // Fix: Corrected vote signature to match (postId: string, userId: string)
    const updated = await dbService.vote(id, anonId);
    if (updated) {
      setImages(prev => prev.map(img => img.id === id ? updated : img));
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-8">
      {/* Search & Tabs */}
      <div className="mb-10 space-y-6">
        <div className="relative">
          <input 
            type="text" 
            placeholder="Search Backdrops..." 
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="w-full bg-white/5 border border-white/5 rounded-[2rem] px-14 py-4 font-bold focus:ring-1 focus:ring-blue-500 outline-none text-white text-sm"
          />
          <svg className="w-6 h-6 absolute left-5 top-1/2 -translate-y-1/2 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
          </svg>
        </div>

        <div className="flex overflow-x-auto no-scrollbar gap-2 pb-2">
          {Object.values(SortOption).map(opt => (
            <button
              key={opt}
              onClick={() => setSort(opt)}
              className={`px-5 py-2 rounded-full font-black text-xs whitespace-nowrap transition-all ${sort === opt ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'bg-white/5 text-slate-500 hover:bg-white/10'}`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      {/* Feed */}
      <div className="space-y-16">
        {images.map(image => (
          <div key={image.id} className="feed-card space-y-4">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center font-black text-slate-400 text-[10px] uppercase">
                  {image.nickname.charAt(0)}
                </div>
                <div>
                  <p className="font-black text-xs text-white">{image.nickname}</p>
                  <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">{formatTime(image.createdAt)}</p>
                </div>
              </div>
              <button className="text-slate-600 hover:text-white transition-colors" onClick={() => navigate(`/image/${image.id}`)}>
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"></path></svg>
              </button>
            </div>

            {/* Fix: replaced title with storyText */}
            <h3 className="text-xl font-black leading-tight px-1 text-white">{image.storyText}</h3>

            <div 
              className="relative aspect-square md:aspect-[4/5] bg-slate-900 rounded-[2.5rem] overflow-hidden shadow-2xl ring-1 ring-white/10 cursor-pointer"
              onClick={() => navigate(`/image/${image.id}`)}
            >
              <img 
                // Fix: replaced afterUrl with imageUrl
                src={image.imageUrl} 
                alt={image.nickname} 
                className="w-full h-full object-contain bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]" 
                loading="lazy"
              />
            </div>

            <div className="flex items-center justify-between pt-2 px-1">
              <div className="flex items-center gap-6">
                <button 
                  onClick={() => handleVote(image.id, 'like')}
                  className="flex items-center gap-2 group"
                >
                  <div className="w-10 h-10 rounded-full flex items-center justify-center bg-white/5 group-hover:bg-blue-600/20 transition-colors">
                    <svg className="w-5 h-5 text-slate-400 group-hover:text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"></path>
                    </svg>
                  </div>
                  <span className="font-black text-xs text-white">{image.likesCount}</span>
                </button>

                <button 
                  onClick={() => navigate(`/image/${image.id}`)}
                  className="flex items-center gap-2 group"
                >
                  <div className="w-10 h-10 rounded-full flex items-center justify-center bg-white/5 group-hover:bg-indigo-600/20 transition-colors">
                    <svg className="w-5 h-5 text-slate-400 group-hover:text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path>
                    </svg>
                  </div>
                  <span className="font-black text-xs text-white">Reply</span>
                </button>
              </div>

              <button 
                onClick={() => {
                  const link = document.createElement('a');
                  // Fix: replaced afterUrl with imageUrl
                  link.href = image.imageUrl;
                  link.download = 'backdrop.png';
                  link.click();
                }}
                className="w-10 h-10 rounded-full flex items-center justify-center bg-white/5 hover:bg-white/10 transition-colors"
              >
                <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path>
                </svg>
              </button>
            </div>
          </div>
        ))}

        {loading && (
          <div className="space-y-16">
            {[1, 2].map(i => (
              <div key={i} className="animate-pulse space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/5 rounded-full"></div>
                  <div className="h-4 w-32 bg-white/5 rounded"></div>
                </div>
                <div className="aspect-square bg-white/5 rounded-[2.5rem]"></div>
              </div>
            ))}
          </div>
        )}

        {hasMore && !loading && (
          <div className="text-center pt-8">
            <Button onClick={() => setPage(p => p + 1)} variant="outline" className="rounded-2xl px-12 border-white/10 text-slate-500 font-black uppercase text-[10px] tracking-widest">Load More</Button>
          </div>
        )}
      </div>
    </div>
  );
};
