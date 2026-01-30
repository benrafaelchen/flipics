import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from './Button';
import { dbService } from '../services/db';
import { generateNarration, playRawPcm } from '../services/gemini';
import { HushPost, VOICES, MOOD_MUSIC, Tag, User } from '../types';
import { formatCount } from '../constants';

interface ComposerProps {
  onClose: () => void;
  onSuccess: () => void;
}

export const Composer: React.FC<ComposerProps> = ({ onClose, onSuccess }) => {
  const navigate = useNavigate();
  const [currentUser] = useState<User | null>(dbService.getCurrentUser());
  const [step, setStep] = useState(1); // 1: Source, 2: Preview, 3: Details
  const [image, setImage] = useState<string | null>(null);
  const [story, setStory] = useState('');
  const [textStyle, setTextStyle] = useState<'white' | 'black'>('black');
  const [voiceId, setVoiceId] = useState(VOICES[1].id);
  const [musicId, setMusicId] = useState(MOOD_MUSIC[1].id);
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagSuggestions, setTagSuggestions] = useState<Tag[]>([]);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [tagError, setTagError] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewNarrationRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  
  const [isCameraOpen, setIsCameraOpen] = useState(false);

  useEffect(() => {
    dbService.getTagSuggestions().then(setTagSuggestions);
  }, []);

  useEffect(() => {
    return () => {
      stopPreview();
      stopCamera();
    };
  }, []);

  const stopPreview = () => {
    if (previewAudioRef.current) { previewAudioRef.current.pause(); previewAudioRef.current.src = ""; }
    if (previewNarrationRef.current) { try { previewNarrationRef.current.source.stop(); } catch(e) {} previewNarrationRef.current = null; }
    setIsPreviewing(false);
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  };

  const handleClose = () => { stopCamera(); stopPreview(); onClose(); };

  const handlePreviewToggle = async () => {
    if (isPreviewing) { stopPreview(); return; }
    if (!story.trim()) { setErrorMsg('Please write something first!'); return; }
    setIsPreviewing(true);
    setErrorMsg('');
    try {
      const mood = MOOD_MUSIC.find(m => m.id === musicId);
      if (mood?.url) {
        const audio = new Audio(mood.url);
        previewAudioRef.current = audio;
        audio.volume = 0.2;
        audio.play().catch(() => {});
      }
      if (voiceId !== 'none') {
        const audioData = await generateNarration(story, voiceId);
        if (audioData) {
          const res = await playRawPcm(audioData);
          previewNarrationRef.current = res;
          res?.source.addEventListener('ended', () => stopPreview());
        }
      }
    } catch (err) { stopPreview(); }
  };

  const startCamera = async () => {
    stopCamera();
    setIsCameraOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'user', width: { ideal: 1080 }, height: { ideal: 1350 } } 
      });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (e) {
      alert("Camera access denied.");
      setIsCameraOpen(false);
    }
  };

  const takePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const v = videoRef.current;
      const c = canvasRef.current;
      const ctx = c.getContext('2d');
      c.width = v.videoWidth;
      c.height = v.videoHeight;
      ctx?.drawImage(v, 0, 0, c.width, c.height);
      const dataUrl = c.toDataURL('image/jpeg', 0.9);
      setImage(dataUrl);
      stopCamera();
      setIsCameraOpen(false);
      setStep(2);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => { setImage(ev.target?.result as string); setStep(2); };
      reader.readAsDataURL(file);
    }
  };

  const addTag = (val: string) => {
    if (tags.length >= 5) {
      setTagError('MAX 5 TAGS REACHED');
      setTimeout(() => setTagError(''), 2000);
      return;
    }
    const clean = val.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    if (clean && !tags.includes(clean)) {
      setTags([...tags, clean]);
      setTagInput('');
      setTagError('');
    } else {
      setTagInput('');
    }
  };

  const handlePublish = async () => {
    setErrorMsg('');
    if (!story.trim()) { setErrorMsg('Story text is required!'); return; }
    if (tags.length === 0) { setErrorMsg('Add at least one tag!'); return; }
    if (!image || !currentUser) return;

    setIsPublishing(true);
    stopPreview();
    try {
      let audio = "";
      if (voiceId !== 'none') audio = await generateNarration(story, voiceId);
      const post: HushPost = {
        id: Math.random().toString(36).substr(2, 9),
        userId: currentUser.id, createdAt: Date.now(), nickname: currentUser.username,
        storyText: story, textStyle, tags, imageUrl: image, voiceId, musicId,
        narrationAudioUrl: audio, likesCount: 0, viewsCount: 1, commentsCount: 0, likedBy: [], viewedBy: [currentUser.id]
      };
      await dbService.publishPost(post);
      window.dispatchEvent(new CustomEvent('refresh-feed'));
      onSuccess();
      navigate('/'); 
    } catch (err) { setIsPublishing(false); }
  };

  const overlayBtnClass = "w-11 h-11 bg-slate-800/80 backdrop-blur-lg text-white border border-white/10 rounded-2xl flex items-center justify-center shadow-xl transition-all active:scale-95 hover:bg-slate-700";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl overflow-y-auto">
      <div className="bg-app-light dark:bg-app-darkSurface w-full max-w-xl rounded-[3rem] p-6 md:p-10 shadow-2xl relative border border-black/5 dark:border-white/10 animate-in zoom-in-95 duration-300">
        
        {step === 1 && !isCameraOpen && (
          <div className="text-center space-y-8 py-10">
            <button onClick={handleClose} className="absolute top-6 right-6 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors bg-black/5 dark:bg-white/5 w-10 h-10 rounded-xl flex items-center justify-center">×</button>
            <h2 className="text-4xl font-extrabold font-jakarta text-slate-900 dark:text-white uppercase tracking-tight">Upload Image</h2>
            <div className="grid grid-cols-2 gap-6">
              <div onClick={() => fileInputRef.current?.click()} className="group h-44 bg-black/5 dark:bg-white/5 rounded-3xl border border-black/10 dark:border-white/10 hover:border-purple-500 flex flex-col items-center justify-center cursor-pointer transition-all">
                <div className="w-14 h-14 rounded-2xl bg-purple-600/10 flex items-center justify-center text-purple-600 mb-4"><svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" strokeWidth="2.5" /></svg></div>
                <span className="font-black text-[10px] uppercase tracking-widest text-slate-900 dark:text-white">Gallery</span>
              </div>
              <div onClick={startCamera} className="group h-44 bg-black/5 dark:bg-white/5 rounded-3xl border border-black/10 dark:border-white/10 hover:border-pink-500 flex flex-col items-center justify-center cursor-pointer transition-all">
                <div className="w-14 h-14 rounded-2xl bg-pink-600/10 flex items-center justify-center text-pink-600 mb-4"><svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812-1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg></div>
                <span className="font-black text-[10px] uppercase tracking-widest text-slate-900 dark:text-white">Camera</span>
              </div>
            </div>
            <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
          </div>
        )}

        {isCameraOpen && (
          <div className="space-y-6 py-6 text-center">
            <h2 className="text-2xl font-extrabold font-jakarta text-slate-900 dark:text-white uppercase tracking-tight">Take Photo</h2>
            <div className="relative aspect-[4/5] bg-black rounded-3xl overflow-hidden shadow-2xl border border-white/10 mx-auto max-w-sm">
              <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
              <div className="absolute inset-x-0 bottom-6 flex justify-center">
                <button onClick={takePhoto} className="w-16 h-16 rounded-full border-4 border-white bg-white/10 backdrop-blur-sm active:scale-90 transition-transform shadow-2xl"></button>
              </div>
            </div>
            <button onClick={() => { stopCamera(); setIsCameraOpen(false); }} className="text-[10px] font-black uppercase text-slate-500 tracking-widest hover:text-white">Cancel</button>
            <canvas ref={canvasRef} className="hidden" />
          </div>
        )}

        {step === 2 && image && (
          <div className="space-y-6 pt-4 text-center">
            <h2 className="text-2xl font-extrabold font-jakarta text-slate-900 dark:text-white uppercase tracking-tight">Preview</h2>
            <div className="relative aspect-[4/5] w-full max-w-[320px] mx-auto rounded-3xl overflow-hidden shadow-2xl bg-slate-100 dark:bg-slate-900 border border-black/5 dark:border-white/5 transition-colors">
               <img src={image} className="w-full h-full object-cover" alt="Review" />
            </div>
            <div className="flex gap-4 max-w-[320px] mx-auto">
               <button onClick={() => setStep(1)} className="flex-1 px-6 py-3 bg-black/5 dark:bg-white/5 rounded-xl font-black text-[10px] uppercase text-slate-500">Back</button>
               <button onClick={() => setStep(3)} className="flex-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-500 text-white rounded-xl font-black text-[10px] uppercase shadow-xl active:scale-95 transition-transform">Next Step</button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6 pt-4">
            <div className="flex items-center justify-between gap-5">
              <div className="flex items-center gap-4 group cursor-pointer" onClick={() => setStep(1)}>
                <div className="w-16 h-16 rounded-2xl overflow-hidden shadow-2xl border border-black/10 relative">
                  <img src={image!} className="w-full h-full object-cover" />
                </div>
                <h2 className="text-xl md:text-2xl font-extrabold font-jakarta text-slate-900 dark:text-white uppercase tracking-tight">Details</h2>
              </div>
              <div className="flex gap-3">
                <button 
                  onClick={handlePreviewToggle} 
                  className={`${overlayBtnClass} ${isPreviewing ? 'bg-pink-600 animate-pulse' : ''}`}
                >
                  {isPreviewing ? (
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>
                  ) : (
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                  )}
                </button>
                <button onClick={handleClose} className={overlayBtnClass}>×</button>
              </div>
            </div>

            <div className="space-y-5">
              <textarea 
                autoFocus 
                value={story} 
                onChange={(e) => setStory(e.target.value)} 
                placeholder="Share the story behind this flipic..." 
                className="w-full h-24 bg-black/5 dark:bg-white/5 rounded-3xl p-6 font-medium text-slate-900 dark:text-slate-100 outline-none border border-black/10 dark:border-white/10 resize-none shadow-inner" 
              />
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><label className="text-[9px] font-black text-slate-500 uppercase ml-1">AI Voice</label><select value={voiceId} onChange={(e) => setVoiceId(e.target.value)} className="w-full bg-black/5 dark:bg-white/5 border border-black/5 rounded-xl px-4 py-3.5 font-bold text-xs text-slate-900 dark:text-white outline-none focus:ring-1 focus:ring-purple-500">{VOICES.map(v => <option key={v.id} value={v.id} className="dark:bg-slate-900">{v.name}</option>)}</select></div>
                <div className="space-y-2"><label className="text-[9px] font-black text-slate-500 uppercase ml-1">Mood Music</label><select value={musicId} onChange={(e) => setMusicId(e.target.value)} className="w-full bg-black/5 dark:bg-white/5 border border-black/5 rounded-xl px-4 py-3.5 font-bold text-xs text-slate-900 dark:text-white outline-none focus:ring-1 focus:ring-purple-500">{MOOD_MUSIC.map(m => <option key={m.id} value={m.id} className="dark:bg-slate-900">{m.name}</option>)}</select></div>
              </div>

              <div className="flex flex-col gap-3">
                  <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">Color Palette:</span>
                  <div className="flex gap-3">
                    <button onClick={() => setTextStyle('black')} className={`flex-1 flex overflow-hidden rounded-xl border-2 transition-all h-10 ${textStyle === 'black' ? 'border-purple-600 scale-105 shadow-md' : 'border-transparent opacity-60'}`}>
                      <div className="flex-1 bg-white text-black font-black flex items-center justify-center text-[10px]">TXT [W]</div>
                      <div className="flex-1 bg-black text-white font-black flex items-center justify-center text-[10px]">BG [B]</div>
                    </button>
                    <button onClick={() => setTextStyle('white')} className={`flex-1 flex overflow-hidden rounded-xl border-2 transition-all h-10 ${textStyle === 'white' ? 'border-purple-600 scale-105 shadow-md' : 'border-transparent opacity-60'}`}>
                      <div className="flex-1 bg-black text-white font-black flex items-center justify-center text-[10px]">TXT [B]</div>
                      <div className="flex-1 bg-white text-black font-black flex items-center justify-center text-[10px]">BG [W]</div>
                    </button>
                  </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-black/5 dark:border-white/5">
                <div className="relative">
                  <input 
                    type="text" 
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); addTag(tagInput); } }}
                    placeholder="search or add tags..."
                    className="w-full bg-black/5 dark:bg-white/5 rounded-xl px-4 py-3 font-bold text-xs outline-none focus:ring-1 focus:ring-purple-500 border border-black/5 dark:text-white"
                  />
                  {tagError && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[8px] font-black text-rose-500 uppercase bg-rose-500/10 px-1.5 py-0.5 rounded animate-in fade-in zoom-in duration-200 pointer-events-none">
                      {tagError}
                    </span>
                  )}
                  {tagInput.trim() && !tagError && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-app-light dark:bg-app-darkSurface rounded-xl shadow-2xl z-50 border border-black/10 dark:border-white/10 overflow-hidden">
                      {tagSuggestions.filter(s => s.name.includes(tagInput.toLowerCase())).slice(0, 4).map(s => (
                        <button 
                          key={s.name} 
                          onClick={() => addTag(s.name)} 
                          className="w-full text-left px-4 py-2.5 text-[10px] font-black hover:bg-purple-600 hover:text-white flex justify-between items-center transition-colors dark:text-white"
                        >
                          <span>#{s.name}</span>
                          <span className="opacity-50 uppercase">{formatCount(s.count)} used</span>
                        </button>
                      ))}
                      {!tagSuggestions.find(s => s.name === tagInput.toLowerCase()) && (
                        <button onClick={() => addTag(tagInput)} className="w-full text-left px-4 py-2.5 text-[10px] font-black hover:bg-purple-600 hover:text-white flex justify-between items-center dark:text-white">
                          <span>#{tagInput.toLowerCase()}</span>
                          <span className="opacity-50 uppercase">0 used</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
                
                <div className="min-h-[36px] flex flex-wrap gap-1.5">
                  {tags.length > 0 ? tags.map(t => (
                    <span key={t} className="px-1.5 py-0.5 bg-purple-600/10 text-purple-600 dark:text-purple-400 border border-purple-500/5 text-[7px] font-black uppercase rounded-lg flex items-center gap-1 shadow-sm break-all max-w-full">
                      #{t} <button onClick={() => setTags(tags.filter(x => x !== t))} className="opacity-60 hover:opacity-100 text-[10px] leading-none">×</button>
                    </span>
                  )) : (
                    <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-1.5 ml-1">No tags added (up to 5)</p>
                  )}
                </div>
              </div>

              {errorMsg && (
                <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-3 text-center animate-in shake duration-300">
                  <p className="text-rose-500 text-[10px] font-black uppercase tracking-widest">{errorMsg}</p>
                </div>
              )}
              
              <Button onClick={handlePublish} isLoading={isPublishing} className="w-full h-14 bg-gradient-to-r from-purple-600 to-pink-500 rounded-2xl font-black uppercase text-[10px] text-white shadow-2xl active:scale-95 transition-transform mt-4">Post Flipic</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};