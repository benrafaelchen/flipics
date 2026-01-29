
import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { dbService } from '../services/db';
import { HushPost, Comment, MOOD_MUSIC, User } from '../types';
import { Button } from '../components/Button';
import { formatTime, formatCount } from '../constants';
import { playRawPcm } from '../services/gemini';

export const ItemDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [post, setPost] = useState<HushPost | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [flipped, setFlipped] = useState(false);
  const [currentUser] = useState<User | null>(dbService.getCurrentUser());
  
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  
  const [confirmDelete, setConfirmDelete] = useState<{ type: 'post' | 'comment', id: string } | null>(null);
  
  const [globalMute, setGlobalMute] = useState(true);
  const musicAudioRef = useRef<HTMLAudioElement | null>(null);
  const narrationRef = useRef<{ source: AudioBufferSourceNode, ctx: AudioContext } | null>(null);
  
  // Use a ref for post data to prevent audio restarts when post object updates (e.g. for view counts)
  const postRef = useRef<HushPost | null>(null);
  useEffect(() => {
    postRef.current = post;
  }, [post]);

  const isAdmin = currentUser?.role === 'admin';

  useEffect(() => {
    if (id) {
      const fetchData = async () => {
        const p = await dbService.getPostById(id, currentUser?.id || 'anon_' + Math.random().toString(36).substr(2, 5));
        const comms = await dbService.getComments(id);
        setPost(p || null);
        setComments(comms);
        setLoading(false);
      };
      fetchData();
    }
  }, [id, currentUser?.id]);

  useEffect(() => {
    let isCancelled = false;
    const stopAllAudio = () => {
      if (musicAudioRef.current) { musicAudioRef.current.pause(); musicAudioRef.current.src = ""; }
      if (narrationRef.current) { try { narrationRef.current.source.stop(); } catch(e) {} narrationRef.current = null; }
    };

    const currentPost = postRef.current;
    if (currentPost && !loading && !globalMute) {
      const mood = MOOD_MUSIC.find(m => m.id === currentPost.musicId);
      if (mood && mood.url && !isCancelled) {
        stopAllAudio();
        const audio = new Audio(mood.url);
        musicAudioRef.current = audio;
        audio.loop = true;
        audio.muted = false;
        audio.volume = 0.3;
        audio.play().catch(() => {});
      }
      if (currentPost.narrationAudioUrl && currentPost.voiceId !== 'none' && !isCancelled) {
        playRawPcm(currentPost.narrationAudioUrl).then(res => {
          if (res && !isCancelled) narrationRef.current = res;
        }).catch(() => {});
      }
    } else {
      stopAllAudio();
    }
    return () => { isCancelled = true; stopAllAudio(); };
  }, [loading, globalMute]); // Removed 'post' from dependencies to prevent restarts on update

  const handleVote = async () => {
    if (!post) return;
    const userId = currentUser?.id || 'anon_vote_' + Math.random().toString(36).substr(2, 5);
    const updated = await dbService.vote(post.id, userId);
    if (updated) setPost(updated as HushPost);
  };

  const handleFlip = async () => {
    setFlipped(!flipped);
    if (!post) return;
    const userId = currentUser?.id || 'anon_view_' + Math.random().toString(36).substr(2, 5);
    // Count flip as a view
    const updated = await dbService.getPostById(post.id, userId);
    if (updated) setPost(updated as HushPost);
  };

  const togglePlayback = () => {
    const newMute = !globalMute;
    setGlobalMute(newMute);
    if (!newMute && post) {
      const userId = currentUser?.id || 'anon_view_' + Math.random().toString(36).substr(2, 5);
      dbService.getPostById(post.id, userId).then(updated => {
        if (updated) setPost(updated as HushPost);
      });
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !content.trim() || !currentUser) return;
    setIsSubmitting(true);
    const newComment: Comment = {
      id: Math.random().toString(36).substr(2, 9),
      postId: id,
      userId: currentUser.id,
      nickname: currentUser.username,
      content: content.trim(),
      createdAt: Date.now()
    };
    await dbService.postComment(newComment);
    setComments(prev => [newComment, ...prev]);
    if (post) setPost({ ...post, commentsCount: post.commentsCount + 1 });
    setContent('');
    setIsSubmitting(false);
  };

  const executeDelete = async () => {
    if (!confirmDelete) return;
    if (confirmDelete.type === 'post') {
      const success = await dbService.deletePost(confirmDelete.id);
      if (success) navigate('/');
    } else {
      const success = await dbService.deleteComment(confirmDelete.id);
      if (success) {
        setComments(prev => prev.filter(c => c.id !== confirmDelete.id));
        if (post) setPost({ ...post, commentsCount: Math.max(0, post.commentsCount - 1) });
      }
    }
    setConfirmDelete(null);
  };

  const handleStartEdit = (comment: Comment) => {
    setEditingCommentId(comment.id);
    setEditContent(comment.content);
  };

  const handleSaveEdit = async () => {
    if (!editingCommentId || !editContent.trim()) return;
    const updated = await dbService.updateComment(editingCommentId, editContent.trim());
    if (updated) {
      setComments(prev => prev.map(c => c.id === editingCommentId ? (updated as Comment) : c));
      setEditingCommentId(null);
    }
  };

  if (loading) return <div className="flex justify-center items-center h-[70vh]"><div className="w-12 h-12 border-4 border-purple-600 border-t-transparent rounded-full animate-spin"></div></div>;
  if (!post) return <div className="text-center py-20 text-slate-500 font-black uppercase tracking-widest">Flipic not found</div>;

  const canDeletePost = post.userId === currentUser?.id || isAdmin;

  return (
    <div className="container mx-auto px-4 py-6 md:py-10 bg-slate-950 min-h-screen">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-8">
          <div className="relative aspect-[4/5] md:h-[650px] w-full rounded-[3.5rem] bg-slate-900 overflow-hidden ring-1 ring-white/5">
             <div className="absolute top-6 left-6 z-40 flex items-center gap-3">
                <button 
                  onClick={handleFlip} 
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black uppercase text-[9px] tracking-widest shadow-xl transition-all active:scale-95 border ${flipped ? (post.textStyle === 'white' ? 'bg-black text-white border border-white/20' : 'bg-white text-black border border-black/20') : 'glass text-white border border-white/20 hover:bg-white/10'}`}
                  title={flipped ? 'See Photo' : 'Read Story'}
                >
                  {flipped ? 'Pic' : 'Flip'}
                </button>
             </div>

             <div className="absolute top-6 right-6 z-40 flex items-center gap-3">
                {canDeletePost && (
                  <button 
                    onClick={() => setConfirmDelete({ type: 'post', id: post.id })} 
                    className="w-11 h-11 bg-rose-600/20 text-rose-500 rounded-2xl flex items-center justify-center border border-rose-500/30 hover:bg-rose-600 hover:text-white transition-all shadow-xl active:scale-90"
                    title="Delete Flipic"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                )}
                <button 
                  onClick={togglePlayback} 
                  className={`w-11 h-11 glass rounded-2xl flex items-center justify-center transition-all shadow-lg ${!globalMute ? 'bg-purple-600 text-white shadow-lg' : 'text-slate-200 hover:bg-white/10'}`}
                  title="Audio Control"
                >
                  {globalMute ? <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /><path d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" /></svg> : <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /></svg>}
                </button>
                <button 
                  onClick={() => navigate(-1)} 
                  className="w-11 h-11 glass rounded-2xl flex items-center justify-center text-white border border-white/10 shadow-lg hover:bg-white/10 transition-all font-black text-[9px] uppercase tracking-tighter"
                  title="Exit"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
             </div>

             <div className={`w-full h-full transition-all duration-700 ${flipped ? 'flipped' : ''}`} style={{ perspective: '1500px' }}>
                <div className="flip-card-inner w-full h-full">
                   <div className="flip-card-front w-full h-full bg-slate-900">
                      <img src={post.imageUrl} className="w-full h-full object-cover" alt="Post" />
                      <div className="absolute bottom-6 left-6 flex flex-wrap gap-1.5 z-10">
                        {post.tags.map(tag => (
                          <span key={tag} className="glass border border-white/20 px-2 py-1 rounded-lg text-[7px] font-black uppercase text-purple-200 tracking-[0.1em] shadow-lg">#{tag.replace(/^#+/, '')}</span>
                        ))}
                      </div>
                   </div>
                   <div className={`flip-card-back w-full h-full flex items-center justify-center p-10 overflow-y-auto shadow-inner relative ${post.textStyle === 'white' ? 'bg-white text-black' : 'bg-black text-white'}`}>
                      <p className="typewriter text-lg md:text-3xl text-center leading-relaxed px-4">{post.storyText}</p>
                   </div>
                </div>
             </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 md:gap-6 px-2 md:px-8 py-6 bg-white/5 rounded-[2.5rem] border border-white/5 shadow-2xl">
            <div className="grid grid-cols-3 w-full md:flex md:items-center md:gap-14">
              <button onClick={handleVote} className="group flex flex-col md:flex-row items-center gap-1 md:gap-3">
                <div className={`w-9 h-9 md:w-12 md:h-12 rounded-2xl flex items-center justify-center transition-all ${currentUser && post.likedBy?.includes(currentUser.id) ? 'bg-rose-600/20 ring-1 ring-rose-500/30' : 'bg-white/5'}`}>
                  <svg className={`w-4 md:w-6 h-4 md:h-6 ${currentUser && post.likedBy?.includes(currentUser.id) ? 'text-rose-500 fill-rose-500' : 'text-slate-400 group-hover:text-rose-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>
                </div>
                <div className="flex flex-col text-center md:text-left"><span className="text-sm md:text-xl font-black text-white">{formatCount(post.likesCount)}</span><span className="text-[7px] md:text-[9px] font-black text-slate-500 uppercase tracking-widest">Loves</span></div>
              </button>
              
              <div className="flex flex-col md:flex-row items-center gap-1 md:gap-3">
                <div className="w-9 h-9 md:w-12 md:h-12 rounded-2xl bg-white/5 flex items-center justify-center text-slate-400"><svg className="w-4 md:w-6 h-4 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg></div>
                <div className="flex flex-col text-center md:text-left"><span className="text-sm md:text-xl font-black text-white">{formatCount(post.commentsCount)}</span><span className="text-[7px] md:text-[9px] font-black text-slate-500 uppercase tracking-widest">Feedback</span></div>
              </div>

              <div className="flex flex-col md:flex-row items-center gap-1 md:gap-3">
                <div className="w-9 h-9 md:w-12 md:h-12 rounded-2xl bg-white/5 flex items-center justify-center text-slate-400"><svg className="w-4 md:w-6 h-4 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg></div>
                <div className="flex flex-col text-center md:text-left"><span className="text-sm md:text-xl font-black text-white">{formatCount(post.viewsCount || 0)}</span><span className="text-[7px] md:text-[9px] font-black text-slate-500 uppercase tracking-widest">Views</span></div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-8">
          <div className="glass p-8 rounded-[3rem] shadow-2xl space-y-6 border border-white/5">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-500 to-pink-500 flex items-center justify-center font-bold text-white uppercase shadow-lg overflow-hidden ring-2 ring-purple-500/20">
                <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${post.nickname}`} className="w-full h-full object-cover" />
              </div>
              <div>
                <Link to={`/profile/${post.nickname}`} className="font-black text-white text-sm uppercase hover:text-purple-400 transition-colors">@{post.nickname.toLowerCase()}</Link>
                <div className="text-[9px] font-bold text-slate-500 uppercase mt-0.5">{formatTime(post.createdAt)}</div>
              </div>
            </div>

            <div className="pt-6 space-y-6 border-t border-white/5">
              <h3 className="text-lg font-black text-white uppercase tracking-tighter">Community Feedback</h3>
              {currentUser ? (
                <form onSubmit={handleSubmitComment} className="space-y-4">
                  <textarea value={content} onChange={(e) => setContent(e.target.value.slice(0, 280))} placeholder="Drop your thoughts..." rows={3} className="w-full bg-white/5 border border-white/5 rounded-2xl px-5 py-4 font-bold outline-none text-xs text-white resize-none focus:border-purple-500/50 shadow-inner" />
                  <div className="flex justify-between items-center px-1">
                    <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest">{content.length}/280</span>
                    <Button isLoading={isSubmitting} type="submit" size="sm" className="rounded-xl px-8 bg-gradient-to-r from-purple-600 to-pink-500 uppercase tracking-widest text-[9px] h-10 shadow-xl">Post</Button>
                  </div>
                </form>
              ) : (
                <div className="p-6 bg-purple-600/10 rounded-3xl border border-purple-500/20 text-center space-y-3">
                  <p className="text-[10px] font-black uppercase text-purple-400 tracking-widest">Join the conversation</p>
                  <Link to="/login" className="px-6 py-2 bg-purple-600 rounded-xl text-[9px] font-black uppercase text-white inline-block shadow-lg">Sign In</Link>
                </div>
              )}
              
              <div className="space-y-4 max-h-[450px] overflow-y-auto no-scrollbar pr-2">
                {comments.map(c => (
                  <div key={c.id} className={`p-5 rounded-3xl border transition-all animate-in slide-in-from-bottom-2 duration-300 ${currentUser && c.userId === currentUser.id ? 'bg-purple-600/10 border-purple-500/30 ring-1 ring-purple-500/20' : 'bg-white/5 border-white/5 shadow-md'}`}>
                    <div className="flex justify-between items-start mb-2 px-1">
                      <div className="flex flex-col">
                        <Link to={`/profile/${c.nickname}`} className={`font-black text-[10px] uppercase tracking-widest hover:text-purple-400 transition-colors ${currentUser && c.userId === currentUser.id ? 'text-purple-400' : 'text-slate-200'}`}>
                          @{c.nickname.toLowerCase()}
                        </Link>
                        <span className="text-[8px] font-bold text-slate-600 uppercase mt-0.5">{formatTime(c.createdAt)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                         {(currentUser?.id === c.userId || isAdmin) && (
                           <div className="flex items-center gap-2">
                             <button onClick={() => handleStartEdit(c)} className="w-6 h-6 rounded-lg bg-white/5 flex items-center justify-center text-slate-500 hover:text-white transition-colors border border-white/5"><svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" strokeWidth="2.5" /></svg></button>
                             <button onClick={() => setConfirmDelete({ type: 'comment', id: c.id })} className="w-6 h-6 rounded-lg bg-rose-600/10 flex items-center justify-center text-rose-500 hover:bg-rose-600 hover:text-white transition-all border border-rose-500/20"><svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                           </div>
                         )}
                      </div>
                    </div>
                    {editingCommentId === c.id ? (
                      <div className="space-y-3 px-1">
                        <textarea value={editContent} autoFocus onChange={(e) => setEditContent(e.target.value)} className="w-full bg-slate-900 border border-white/10 rounded-xl p-3 text-xs text-white outline-none focus:border-purple-500" rows={2} />
                        <div className="flex gap-2">
                          <button onClick={handleSaveEdit} className="text-[9px] font-black uppercase text-purple-400">Save</button>
                          <button onClick={() => setEditingCommentId(null)} className="text-[9px] font-black uppercase text-slate-500">Cancel</button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-300 font-medium leading-relaxed px-1">{c.content}</p>
                    )}
                  </div>
                ))}
                {comments.length === 0 && (
                  <p className="text-center py-10 text-[10px] font-black text-slate-600 uppercase tracking-[0.2em]">Be the first to comment</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {confirmDelete && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md animate-in fade-in duration-300">
           <div className="glass w-full max-w-sm rounded-[2.5rem] p-10 text-center space-y-6 border border-white/10 shadow-2xl animate-in zoom-in-95 duration-300">
              <div className="w-20 h-20 bg-rose-600/10 rounded-full flex items-center justify-center text-rose-500 mx-auto border-4 border-rose-500/20">
                <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
              </div>
              <div>
                <h3 className="text-xl font-black text-white uppercase italic">Confirm Action</h3>
                <p className="text-slate-400 text-xs font-medium mt-2">Are you sure you want to delete this {confirmDelete.type}? This is permanent.</p>
              </div>
              <div className="flex gap-4">
                 <button onClick={() => setConfirmDelete(null)} className="flex-1 h-12 rounded-xl bg-white/5 text-slate-400 font-black uppercase text-[10px] hover:text-white transition-colors">Cancel</button>
                 <button onClick={executeDelete} className="flex-1 h-12 rounded-xl bg-rose-600 text-white font-black uppercase text-[10px] shadow-xl shadow-rose-600/20 hover:bg-rose-500 transition-all">Delete</button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};
