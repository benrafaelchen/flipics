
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
  const [step, setStep] = useState(1);
  const [image, setImage] = useState<string | null>(null);
  const [story, setStory] = useState('');
  const [textStyle, setTextStyle] = useState<'white' | 'black'>('black');
  const [voiceId, setVoiceId] = useState(VOICES[1].id);
  const [musicId, setMusicId] = useState(MOOD_MUSIC[1].id);
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<Tag[]>([]);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewNarrationRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopPreview();
      stopCamera();
    };
  }, []);

  const stopPreview = () => {
    if (previewAudioRef.current) { 
      previewAudioRef.current.pause(); 
      previewAudioRef.current.src = ""; 
    }
    if (previewNarrationRef.current) { 
      try { previewNarrationRef.current.source.stop(); } catch(e) {} 
      previewNarrationRef.current = null; 
    }
    setIsPreviewing(false);
  };

  const stopCamera = () => {
    if (streamRef.current) {
      // Explicitly stop every track to turn off the hardware light
      streamRef.current.getTracks().forEach(track => {
        track.stop();
        track.enabled = false;
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const handleClose = () => {
    stopCamera();
    stopPreview();
    onClose();
  };

  const handlePreview = async () => {
    if (isPreviewing) { stopPreview(); return; }
    if (!story) return;
    setIsPreviewing(true);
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
    stopCamera(); // Clean up existing
    
    // Only enumerate devices when actually trying to use the camera
    if (cameras.length === 0) {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter(d => d.kind === 'videoinput');
      setCameras(videoDevices);
      if (videoDevices.length > 0 && !selectedCameraId) {
        setSelectedCameraId(videoDevices[0].deviceId);
      }
    }

    setIsCameraOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          deviceId: selectedCameraId ? { exact: selectedCameraId } : undefined,
          width: { ideal: 1280 },
          height: { ideal: 720 }
        } 
      });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (e) {
      console.error("Camera access denied or error:", e);
      alert("Please grant camera access to take a photo.");
      setIsCameraOpen(false);
    }
  };

  const takePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      // Capture at video native resolution
      canvasRef.current.width = videoRef.current.videoWidth;
      canvasRef.current.height = videoRef.current.videoHeight;
      ctx?.drawImage(videoRef.current, 0, 0);
      
      const dataUrl = canvasRef.current.toDataURL('image/jpeg', 0.9);
      setImage(dataUrl);
      
      // IMMEDIATE CLEANUP
      stopCamera();
      setIsCameraOpen(false);
      setStep(2);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => { 
        setImage(ev.target?.result as string); 
        setStep(2); 
      };
      reader.readAsDataURL(file);
    }
  };

  const handleTagInputChange = async (val: string) => {
    const cleaned = val.toLowerCase().replace(/[^a-z0-9_]/g, '');
    setTagInput(cleaned);
    if (cleaned.trim()) {
      const res = await dbService.searchGlobal(cleaned);
      setSuggestions(res.tags);
    } else {
      setSuggestions([]);
    }
  };

  const handleAddTag = (raw: string) => {
    const cleaned = raw.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (cleaned && cleaned.length <= 15 && !tags.includes(`#${cleaned}`) && tags.length < 5) {
      setTags([...tags, `#${cleaned}`]);
      setTagInput('');
      setSuggestions([]);
    }
  };

  const handlePublish = async () => {
    if (!image || !story || !currentUser) return;
    setIsPublishing(true);
    stopPreview();
    try {
      let audio = "";
      if (voiceId !== 'none') {
        audio = await generateNarration(story, voiceId);
      }
      const post: HushPost = {
        id: Math.random().toString(36).substr(2, 9),
        userId: currentUser.id,
        createdAt: Date.now(),
        nickname: currentUser.username,
        storyText: story,
        textStyle,
        tags,
        imageUrl: image,
        voiceId,
        musicId,
        narrationAudioUrl: audio,
        likesCount: 0,
        viewsCount: 1, 
        commentsCount: 0,
        likedBy: [],
        viewedBy: [currentUser.id]
      };
      await dbService.publishPost(post);
      window.dispatchEvent(new CustomEvent('refresh-feed'));
      onSuccess();
      navigate('/'); 
    } catch (err) { 
      setIsPublishing(false); 
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/95 backdrop-blur-2xl overflow-y-auto">
      <div className="glass w-full max-w-xl rounded-[3rem] p-6 md:p-10 shadow-2xl relative border border-white/10 animate-in zoom-in-95 duration-300">
        
        {step === 1 && !isCameraOpen && (
          <>
            <button onClick={handleClose} className="absolute top-6 right-6 text-slate-500 hover:text-white transition-colors bg-white/5 w-10 h-10 rounded-xl flex items-center justify-center">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
            <div className="text-center space-y-8 py-10">
              <div><h2 className="text-4xl font-black text-white uppercase tracking-tighter italic">New Flipic</h2><p className="text-purple-400 font-black uppercase tracking-[0.2em] text-[9px] mt-2">Pick an image to give it a voice</p></div>
              <div className="grid grid-cols-2 gap-6">
                <div onClick={() => fileInputRef.current?.click()} className="group h-44 glass rounded-3xl border border-white/5 hover:border-purple-500 flex flex-col items-center justify-center cursor-pointer transition-all hover:scale-105 shadow-xl"><div className="w-14 h-14 rounded-2xl bg-purple-600/10 flex items-center justify-center text-purple-500 mb-4 border border-purple-500/20"><svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg></div><span className="font-black text-[10px] uppercase tracking-widest text-white">Upload</span></div>
                <div onClick={startCamera} className="group h-44 glass rounded-3xl border border-white/5 hover:border-pink-500 flex flex-col items-center justify-center cursor-pointer transition-all hover:scale-105 shadow-xl"><div className="w-14 h-14 rounded-2xl bg-pink-600/10 flex items-center justify-center text-pink-500 mb-4 border border-pink-500/20"><svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812-1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg></div><span className="font-black text-[10px] uppercase tracking-widest text-white">Camera</span></div>
              </div>
              <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
            </div>
          </>
        )}

        {isCameraOpen && (
          <div className="space-y-6 py-6">
            <h2 className="text-2xl font-black text-white uppercase italic text-center">Capture Photo</h2>
            <div className="relative aspect-video bg-black rounded-3xl overflow-hidden shadow-2xl border border-white/10">
              <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
            </div>
            <div className="flex flex-col gap-4">
              {cameras.length > 1 && (
                <button 
                  onClick={() => { 
                    const currentIdx = cameras.findIndex(c => c.deviceId === selectedCameraId);
                    const nextIdx = (currentIdx + 1) % cameras.length;
                    setSelectedCameraId(cameras[nextIdx].deviceId);
                    startCamera(); 
                  }}
                  className="bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-[10px] font-bold text-white outline-none hover:bg-white/10 transition-colors"
                >
                  Switch Camera
                </button>
              )}
              <div className="flex gap-4">
                <Button onClick={() => { stopCamera(); setIsCameraOpen(false); }} variant="ghost" className="flex-1 rounded-xl text-[10px] uppercase">Cancel</Button>
                <Button onClick={takePhoto} className="flex-2 bg-pink-600 rounded-xl font-black text-[10px] uppercase">Snap Photo</Button>
              </div>
            </div>
            <canvas ref={canvasRef} className="hidden" />
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6 pt-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 md:gap-5 min-w-0 flex-1">
                <div 
                  onClick={() => { stopCamera(); setStep(1); }}
                  className="group relative w-16 h-16 md:w-20 md:h-20 rounded-2xl overflow-hidden shadow-2xl border border-white/10 ring-2 ring-purple-500/20 flex-shrink-0 cursor-pointer"
                >
                  <img src={image!} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                    <span className="text-[8px] font-black text-white uppercase text-center leading-tight">Change</span>
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg md:text-2xl font-black text-white uppercase tracking-tighter italic truncate">Design Flipic</h2>
                </div>
              </div>
              <div className="flex items-center gap-2 md:gap-4 flex-shrink-0">
                <button onClick={handlePreview} className={`w-12 h-12 md:w-14 md:h-14 rounded-2xl flex items-center justify-center shadow-xl transition-all active:scale-95 ${isPreviewing ? 'bg-pink-600 text-white animate-pulse' : 'bg-white/5 text-purple-400 hover:bg-white/10'}`}>
                  {isPreviewing ? <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" /></svg> : <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>}
                </button>
                <button onClick={handleClose} className="w-10 h-10 text-slate-500 hover:text-white transition-colors bg-white/5 rounded-xl flex items-center justify-center">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
            </div>
            
            <div className="space-y-4">
              <textarea value={story} onChange={(e) => setStory(e.target.value.slice(0, 1000))} placeholder="What's the text behind this picture?" className="w-full h-32 bg-white/5 rounded-[2rem] p-6 font-medium text-slate-100 outline-none border border-white/5 resize-none shadow-inner focus:border-purple-500/30 transition-colors" />
              <div className="flex items-center gap-4">
                <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-2">Flip Background:</span>
                <button onClick={() => setTextStyle('black')} className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${textStyle === 'black' ? 'bg-black text-white border border-white/30' : 'bg-white/5 text-slate-500'}`}>Black</button>
                <button onClick={() => setTextStyle('white')} className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${textStyle === 'white' ? 'bg-white text-black border border-slate-300' : 'bg-white/5 text-slate-500'}`}>White</button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><label className="text-[9px] font-black text-slate-500 uppercase">AI Voice</label><select value={voiceId} onChange={(e) => { stopPreview(); setVoiceId(e.target.value); }} className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-3.5 font-bold text-xs text-white outline-none focus:ring-1 focus:ring-purple-500">{VOICES.map(v => <option key={v.id} value={v.id} className="bg-slate-900">{v.name}</option>)}</select></div>
              <div className="space-y-2"><label className="text-[9px] font-black text-slate-500 uppercase">Audio Vibes</label><select value={musicId} onChange={(e) => { stopPreview(); setMusicId(e.target.value); }} className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-3.5 font-bold text-xs text-white outline-none focus:ring-1 focus:ring-purple-500">{MOOD_MUSIC.map(m => <option key={m.id} value={m.id} className="bg-slate-900">{m.name}</option>)}</select></div>
            </div>
            <div className="relative">
               <input 
                 type="text" 
                 value={tagInput} 
                 disabled={tags.length >= 5} 
                 onChange={(e) => handleTagInputChange(e.target.value)} 
                 onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddTag(tagInput); } }} 
                 placeholder={tags.length >= 5 ? "Max 5 tags" : "Add tag... (lowercase, underscores)"} 
                 className="w-full bg-white/5 border border-white/5 rounded-2xl px-5 py-3.5 text-xs font-bold text-white outline-none focus:border-purple-500 shadow-inner" 
               />
               {suggestions.length > 0 && (
                 <div className="absolute bottom-full left-0 right-0 mb-2 glass rounded-2xl overflow-hidden z-20 border border-white/10 shadow-2xl max-h-48 overflow-y-auto">
                   {suggestions.map(s => (
                     <button key={s.name} onClick={() => handleAddTag(s.name)} className="w-full text-left px-5 py-3 text-[11px] font-black text-slate-300 hover:bg-purple-600 hover:text-white flex justify-between items-center transition-colors">
                       <span>{s.name}</span>
                       <span className="text-[9px] font-bold text-slate-500 uppercase">{formatCount(s.count)} used</span>
                     </button>
                   ))}
                 </div>
               )}
            </div>
            <div className="flex flex-wrap gap-2">{tags.map(t => <span key={t} className="px-2 py-1 rounded-lg bg-purple-600/20 text-purple-400 text-[8px] font-black border border-purple-500/30 flex items-center gap-1.5">{t}<button onClick={() => setTags(tags.filter(tag => tag !== t))}>×</button></span>)}</div>
            <Button onClick={handlePublish} isLoading={isPublishing} className="w-full h-14 bg-gradient-to-r from-purple-600 to-pink-500 rounded-2xl font-black uppercase tracking-widest text-[10px] text-white shadow-2xl hover:brightness-110 active:scale-[0.98] transition-all">Post Flipic</Button>
          </div>
        )}
      </div>
    </div>
  );
};
