
import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { removeBackground } from '../services/gemini';
import { dbService } from '../services/db';
import { SliderMode } from '../components/ImageSlider';

export const UploadPage: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [processed, setProcessed] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [sliderMode, setSliderMode] = useState<SliderMode>('after');
  
  const [title, setTitle] = useState('');
  const [nickname, setNickname] = useState('');
  
  // Smart Tag State
  const [tagInput, setTagInput] = useState('');
  const [tagList, setTagList] = useState<string[]>([]);
  const [allExistingTags, setAllExistingTags] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  
  const [showPublishModal, setShowPublishModal] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    // Fix: replaced getAllTags with getTagSuggestions and mapped to string array
    dbService.getTagSuggestions().then(tags => setAllExistingTags(tags.map(t => t.name)));
  }, [showPublishModal]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected && selected.size <= 10 * 1024 * 1024) {
      setFile(selected);
      const reader = new FileReader();
      reader.onloadend = () => setPreview(reader.result as string);
      reader.readAsDataURL(selected);
      setProcessed(null);
      setSliderMode('after');
    } else {
      alert("File too large. Max 10MB");
    }
  };

  const handleProcess = async () => {
    if (!preview) return;
    setIsProcessing(true);
    try {
      const result = await removeBackground(preview);
      setProcessed(result);
      setSliderMode('after');
    } catch (err) {
      alert("Processing error");
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePublish = async () => {
    if (!processed || !preview) return;
    setIsPublishing(true);
    try {
      const currentUser = dbService.getCurrentUser();
      // Fix: Mapped local state to HushPost structure and replaced publishImage with publishPost
      // Added missing viewedBy property
      const newPost = {
        id: Math.random().toString(36).substr(2, 9),
        userId: currentUser?.id || 'anon',
        createdAt: Date.now(),
        nickname: nickname || 'Anonymous',
        storyText: title || 'Untitled Backtrash',
        tags: tagList,
        imageUrl: processed,
        voiceId: 'none',
        musicId: 'none',
        likesCount: 0,
        viewsCount: 0,
        commentsCount: 0,
        likedBy: [],
        viewedBy: []
      };
      await dbService.publishPost(newPost as any);
      setShowPublishModal(false);
      navigate('/');
    } catch (err) {
      alert("Publish error");
    } finally {
      setIsPublishing(false);
    }
  };

  const addTag = (rawTag: string) => {
    const cleaned = rawTag.trim().toLowerCase().replace(/^#+/, '');
    if (!cleaned) return;
    const formatted = `#${cleaned}`;
    if (tagList.length < 5 && !tagList.includes(formatted)) {
      setTagList([...tagList, formatted]);
    }
    setTagInput('');
    setSuggestions([]);
  };

  const removeTag = (tagToRemove: string) => {
    setTagList(tagList.filter(t => t !== tagToRemove));
  };

  const handleTagInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setTagInput(val);
    
    if (val.trim()) {
      const search = val.toLowerCase();
      const filtered = allExistingTags
        .filter(t => t.toLowerCase().includes(search) && !tagList.includes(t))
        .slice(0, 5);
      setSuggestions(filtered);
    } else {
      setSuggestions([]);
    }
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ' ' || e.key === ',') {
      e.preventDefault();
      addTag(tagInput);
    }
  };

  return (
    <div className="w-full flex flex-col items-center justify-center px-4 py-4 md:py-6 overflow-hidden">
      <div className="text-center mb-4 md:mb-6">
        <h1 className="text-2xl md:text-3xl font-black mb-1 text-white uppercase tracking-tighter">Create Backtrash</h1>
        <p className="text-slate-500 text-[10px] md:text-xs font-bold uppercase tracking-widest leading-none">
          Clean & remove background for any photo
        </p>
      </div>

      <div className="w-full max-w-[360px] md:max-w-[380px] space-y-4">
        <div 
          className={`relative glass rounded-[2.5rem] overflow-hidden shadow-2xl transition-all duration-300 aspect-square w-full flex flex-col items-center justify-center ${!preview ? 'border border-dashed border-white/20 hover:border-rose-500/50 cursor-pointer' : ''}`}
          onClick={() => !preview && fileInputRef.current?.click()}
        >
          <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
          
          {!preview ? (
            <div className="text-center p-6">
              <div className="w-12 h-12 bg-rose-600/10 rounded-2xl flex items-center justify-center text-rose-500 mx-auto mb-3 border border-rose-500/20">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"></path>
                </svg>
              </div>
              <h3 className="text-base font-black text-white">Select Image</h3>
              <p className="text-slate-500 text-[9px] font-bold uppercase tracking-widest">JPG/PNG • 10MB</p>
            </div>
          ) : (
            <>
              <div className="w-full h-full relative bg-slate-900/50">
                <div className="w-full h-full flex items-center justify-center overflow-hidden">
                  {isProcessing ? (
                    <div className="text-center space-y-3">
                      <div className="w-8 h-8 border-4 border-rose-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
                      <p className="font-black text-rose-500 tracking-widest text-[8px] animate-pulse uppercase">Cleaning...</p>
                    </div>
                  ) : (
                    <img 
                      src={sliderMode === 'before' ? preview : (processed || preview)} 
                      alt="Preview" 
                      className="w-full h-full object-cover" 
                    />
                  )}
                </div>
              </div>

              {preview && !isProcessing && (
                <div className="absolute top-3 left-3 right-3 flex items-start justify-between z-20">
                  <div className="flex gap-1.5 glass p-1 rounded-xl shadow-xl border border-white/5">
                    <button 
                      onClick={(e) => { e.stopPropagation(); setSliderMode('before'); }}
                      className={`px-3 py-1.5 rounded-lg text-[9px] font-black transition-all ${sliderMode === 'before' ? 'bg-white/10 text-white shadow-md' : 'text-slate-400 hover:text-white'}`}
                    >
                      BEFORE
                    </button>
                    <button 
                      onClick={(e) => { e.stopPropagation(); setSliderMode('after'); }}
                      className={`px-3 py-1.5 rounded-lg text-[9px] font-black transition-all ${sliderMode === 'after' ? 'bg-rose-600 text-white shadow-md' : 'text-slate-400 hover:text-white'}`}
                    >
                      AFTER
                    </button>
                  </div>

                  <button 
                    onClick={(e) => { e.stopPropagation(); setPreview(null); setProcessed(null); }}
                    className="w-8 h-8 glass rounded-xl flex items-center justify-center text-white hover:bg-rose-500 transition-colors shadow-lg"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                    </svg>
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        <div className="min-h-[48px]">
          {preview && !isProcessing && (
            <div className="flex flex-col gap-2 animate-in fade-in slide-in-from-top-1 duration-200">
              {!processed ? (
                <Button onClick={handleProcess} className="w-full h-11 rounded-xl font-black bg-rose-600 hover:bg-rose-500 shadow-xl shadow-rose-600/10 uppercase tracking-widest text-[9px]">
                  Clean & Remove
                </Button>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Button 
                    onClick={() => {
                      const link = document.createElement('a');
                      link.href = processed;
                      link.download = 'backtrash.png';
                      link.click();
                    }}
                    variant="outline"
                    className="h-11 rounded-xl font-black border-white/10 hover:bg-white/5 uppercase tracking-widest text-[8px]"
                  >
                    Download
                  </Button>
                  <Button 
                    onClick={() => setShowPublishModal(true)}
                    className="h-11 rounded-xl font-black bg-rose-600 hover:bg-rose-500 uppercase tracking-widest text-[8px]"
                  >
                    Publish to Feed
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {showPublishModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/95 backdrop-blur-md">
          <div className="glass w-full max-w-sm rounded-[2rem] p-7 space-y-5 shadow-2xl animate-in zoom-in-95 duration-200 border border-white/10 relative">
            <div className="text-center">
              <h2 className="text-xl font-black mb-1 text-white uppercase tracking-tighter">Final Details</h2>
              <p className="text-slate-500 text-[9px] font-bold uppercase tracking-widest">Ready to share your backtrash?</p>
            </div>
            <div className="space-y-3">
              <input type="text" value={nickname} onChange={(e) => setNickname(e.target.value.slice(0, 20))} placeholder="Who's cleaning? (Nickname)" className="w-full bg-white/5 rounded-xl px-4 py-3 font-bold outline-none border border-white/5 focus:border-rose-500 text-xs text-white" />
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value.slice(0, 40))} placeholder="Name your backtrash..." className="w-full bg-white/5 rounded-xl px-4 py-3 font-bold outline-none border border-white/5 focus:border-rose-500 text-xs text-white" />
              
              {/* Smart Tag Input Area */}
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1.5 mb-1">
                  {tagList.map(tag => (
                    <span key={tag} className="bg-rose-600 text-white text-[9px] font-black px-2 py-1 rounded-lg flex items-center gap-1">
                      {tag}
                      <button onClick={() => removeTag(tag)} className="hover:text-black">×</button>
                    </span>
                  ))}
                </div>
                
                <div className="relative">
                  <input 
                    type="text" 
                    value={tagInput} 
                    onChange={handleTagInputChange}
                    onKeyDown={handleTagKeyDown}
                    disabled={tagList.length >= 5}
                    placeholder={tagList.length >= 5 ? "Max 5 tags" : "Add tags (logo, clean...)"} 
                    className="w-full bg-white/5 rounded-xl px-4 py-3 font-bold outline-none border border-white/5 focus:border-rose-500 text-xs text-white" 
                  />
                  
                  {suggestions.length > 0 && (
                    <div className="absolute left-0 right-0 top-full mt-1 glass rounded-xl overflow-hidden z-50 shadow-2xl border border-white/10">
                      {suggestions.map(s => (
                        <button 
                          key={s} 
                          onClick={() => addTag(s)}
                          className="w-full text-left px-4 py-2 text-[10px] font-black text-slate-300 hover:bg-rose-600 hover:text-white transition-colors"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <p className="text-[8px] font-bold text-slate-600 uppercase tracking-widest">Type words, press Enter or Space to add tags.</p>
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button onClick={() => setShowPublishModal(false)} className="flex-1 rounded-xl h-11 font-black text-[9px] uppercase tracking-widest text-slate-500 hover:text-white transition-colors">Cancel</button>
              <Button onClick={handlePublish} isLoading={isPublishing} className="flex-1 rounded-xl h-11 font-black bg-rose-600 text-[9px] uppercase tracking-widest">Post Now</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
