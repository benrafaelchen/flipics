
import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { dbService } from '../services/db';
import { User, HushPost } from '../types';
import { Button } from '../components/Button';
import { formatCount } from '../constants';

export const ProfilePage: React.FC = () => {
  const { username } = useParams<{ username: string }>();
  const navigate = useNavigate();
  const [profileData, setProfileData] = useState<{ 
    user: User, 
    userPosts: HushPost[], 
    likedPosts: HushPost[],
    stats: { totalViews: number, totalCommentsMade: number, uniqueTagsCount: number }
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const currentUser = dbService.getCurrentUser();

  const [editForm, setEditForm] = useState({
    username: '',
    fullName: '',
    bio: '',
    profilePic: '',
    password: ''
  });
  const [editError, setEditError] = useState('');
  const [editLoading, setEditLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchProfile = async () => {
    if (username) {
      const data = await dbService.getUserProfile(username);
      if (data) {
        setProfileData(data);
        setEditForm({
          username: data.user.username,
          fullName: data.user.fullName,
          bio: data.user.bio || '',
          profilePic: data.user.profilePic || '',
          password: ''
        });
      }
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [username]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileData) return;
    setEditError('');
    setEditLoading(true);
    try {
      const updated = await dbService.updateUser(profileData.user.id, {
        username: editForm.username,
        fullName: editForm.fullName,
        bio: editForm.bio,
        profilePic: editForm.profilePic
      }, editForm.password || undefined);
      
      setIsEditing(false);
      if (updated.username.toLowerCase() !== username?.toLowerCase()) {
        navigate(`/profile/${updated.username}`);
      } else {
        fetchProfile();
      }
    } catch (err: any) {
      setEditError(err.message || 'Failed to update profile');
    }
    setEditLoading(false);
  };

  const handleUsernameChange = (val: string) => {
    const clean = val.toLowerCase().replace(/[^a-z0-9_]/g, '');
    setEditForm({...editForm, username: clean});
  };

  const handleDeleteUser = async () => {
    if (!profileData) return;
    if (window.confirm("ARE YOU SURE? This will permanently delete this account and all their flips. This cannot be undone.")) {
      await dbService.deleteUser(profileData.user.id);
      if (currentUser?.id === profileData.user.id) {
        navigate('/');
        window.location.reload();
      } else {
        navigate('/');
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setEditForm(prev => ({ ...prev, profilePic: reader.result as string }));
      reader.readAsDataURL(file);
    }
  };

  if (loading) return <div className="flex justify-center items-center h-[50vh]"><div className="w-12 h-12 border-4 border-purple-600 border-t-transparent rounded-full animate-spin"></div></div>;
  if (!profileData) return <div className="text-center py-20 text-slate-500 font-black uppercase tracking-widest">User not found</div>;

  const { user, userPosts, stats } = profileData;
  const isOwnProfile = currentUser?.id === user.id;
  const canEdit = isOwnProfile || currentUser?.role === 'admin';

  return (
    <div className="container mx-auto px-4 py-10 max-w-4xl">
      <div className="glass rounded-[3.5rem] p-8 md:p-14 mb-10 border border-white/5 flex flex-col md:flex-row items-center gap-10 md:gap-14 shadow-2xl relative overflow-hidden">
        <div className="absolute -top-32 -right-32 w-80 h-80 bg-purple-600/10 blur-[120px] rounded-full"></div>
        
        <div className="relative">
          <div className="w-40 h-40 rounded-full overflow-hidden border-4 border-purple-500 shadow-2xl bg-slate-800">
            <img src={user.profilePic || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`} className="w-full h-full object-cover" alt="Profile" />
          </div>
          {canEdit && (
            <button 
              onClick={() => setIsEditing(true)}
              className="absolute bottom-2 right-2 w-12 h-12 bg-white text-slate-900 rounded-full flex items-center justify-center shadow-2xl border-4 border-slate-950 hover:scale-110 active:scale-95 transition-all"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
            </button>
          )}
        </div>

        <div className="flex-grow text-center md:text-left space-y-4 md:space-y-6 z-10">
          <div>
            <div className="flex items-center justify-center md:justify-start gap-3">
              <h1 className="text-3xl md:text-5xl font-black text-white tracking-tighter uppercase italic">{user.fullName}</h1>
              {user.role === 'admin' && <span className="bg-purple-600/20 text-purple-400 text-[8px] font-black px-2 py-0.5 rounded-lg border border-purple-500/30">ADMIN</span>}
            </div>
            <p className="text-purple-400 font-black tracking-[0.3em] uppercase text-xs mt-1">@{user.username.toLowerCase()}</p>
          </div>
          
          {user.bio && (
             <p className="text-slate-300 text-sm font-medium leading-relaxed max-w-md italic">"{user.bio}"</p>
          )}

          <div className="grid grid-cols-4 gap-4 sm:gap-8 border-y border-white/5 py-4">
            <div className="flex flex-col"><span className="text-lg md:text-2xl font-black text-white">{formatCount(userPosts.length)}</span><span className="text-[7px] md:text-[10px] font-black text-slate-500 uppercase tracking-widest">Flipics</span></div>
            <div className="flex flex-col"><span className="text-lg md:text-2xl font-black text-white">{formatCount(stats.totalCommentsMade)}</span><span className="text-[7px] md:text-[10px] font-black text-slate-500 uppercase tracking-widest">Feedback</span></div>
            <div className="flex flex-col"><span className="text-lg md:text-2xl font-black text-white">{formatCount(stats.uniqueTagsCount)}</span><span className="text-[7px] md:text-[10px] font-black text-slate-500 uppercase tracking-widest">Tags</span></div>
            <div className="flex flex-col"><span className="text-lg md:text-2xl font-black text-white">{formatCount(stats.totalViews)}</span><span className="text-[7px] md:text-[10px] font-black text-slate-500 uppercase tracking-widest">Views</span></div>
          </div>

          <div className="flex justify-center gap-4 pt-2">
             {isOwnProfile ? (
               <button onClick={() => { dbService.logout(); navigate('/'); }} className="px-10 py-3 bg-rose-600/10 text-rose-500 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-rose-600 hover:text-white transition-all border border-rose-500/20 shadow-lg">Logout</button>
             ) : (
               <button className="px-12 py-3 bg-gradient-to-r from-purple-600 to-pink-500 rounded-2xl text-[10px] font-black uppercase tracking-widest text-white shadow-xl hover:scale-105 transition-transform">Follow</button>
             )}
          </div>
        </div>
      </div>

      <div className="flex justify-center gap-10 mb-12 border-b border-white/5">
        <div className="pb-5 px-4 text-[11px] font-black uppercase tracking-[0.2em] transition-all relative text-purple-400">
          Gallery
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-purple-400 rounded-full"></div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-8">
        {userPosts.map(post => (
          <Link key={post.id} to={`/image/${post.id}`} className="group relative aspect-square rounded-[3rem] overflow-hidden border border-white/5 hover:scale-[1.03] active:scale-95 transition-all shadow-2xl">
            <img src={post.imageUrl} className="w-full h-full object-cover" alt="Flipic" />
            <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center p-4">
              <div className="flex flex-row items-center gap-5">
                <div className="flex items-center gap-1.5"><svg className="w-3.5 h-3.5 text-white fill-white" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg><span className="text-white text-[10px] font-black">{formatCount(post.likesCount)}</span></div>
                <div className="flex items-center gap-1.5"><svg className="w-3.5 h-3.5 text-white fill-white" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10z"/></svg><span className="text-white text-[10px] font-black">{formatCount(post.commentsCount)}</span></div>
                <div className="flex items-center gap-1.5"><svg className="w-3.5 h-3.5 text-white fill-white" viewBox="0 0 24 24"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/></svg><span className="text-white text-[10px] font-black">{formatCount(post.viewsCount || 0)}</span></div>
              </div>
            </div>
          </Link>
        ))}
        {userPosts.length === 0 && (
          <div className="col-span-full py-32 text-center glass rounded-[3rem] border-dashed border-white/10">
             <p className="text-slate-600 font-black uppercase tracking-[0.4em] text-[11px]">The silence is beautiful</p>
          </div>
        )}
      </div>

      {isEditing && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-950/98 backdrop-blur-2xl">
          <div className="glass w-full max-w-md rounded-[3.5rem] p-10 md:p-12 space-y-6 shadow-2xl border border-white/10 animate-in zoom-in-95 duration-300 max-h-[90vh] overflow-y-auto no-scrollbar">
            <div className="text-center">
              <h2 className="text-3xl font-black text-white uppercase tracking-tighter italic">Manage Profile</h2>
              <p className="text-slate-500 text-[10px] font-bold uppercase tracking-[0.2em] mt-2">Updating {user.username}</p>
            </div>

            <form onSubmit={handleUpdateProfile} className="space-y-5">
              <div className="flex flex-col items-center gap-4">
                <div onClick={() => fileInputRef.current?.click()} className="w-28 h-28 rounded-full border-4 border-purple-500 overflow-hidden bg-slate-800 cursor-pointer hover:opacity-90 transition-all relative group shadow-2xl">
                  <img src={editForm.profilePic || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`} className="w-full h-full object-cover" alt="Preview" />
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /></svg>
                  </div>
                </div>
                <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-500 uppercase ml-3 tracking-widest">Full Name (any case)</label>
                  <input type="text" value={editForm.fullName} onChange={(e) => setEditForm({...editForm, fullName: e.target.value})} className="w-full bg-white/5 border border-white/5 rounded-2xl px-5 py-4 font-bold text-xs text-white outline-none focus:border-purple-500 shadow-inner" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-500 uppercase ml-3 tracking-widest">Username (lowercase_only)</label>
                  <input type="text" value={editForm.username} onChange={(e) => handleUsernameChange(e.target.value)} className="w-full bg-white/5 border border-white/5 rounded-2xl px-5 py-4 font-bold text-xs text-white outline-none focus:border-purple-500 shadow-inner" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-500 uppercase ml-3 tracking-widest">Short Bio</label>
                  <textarea value={editForm.bio} onChange={(e) => setEditForm({...editForm, bio: e.target.value.slice(0, 150)})} placeholder="A bit about them..." className="w-full h-20 bg-white/5 border border-white/5 rounded-2xl px-5 py-4 font-bold text-xs text-white outline-none focus:border-purple-500 shadow-inner resize-none" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-500 uppercase ml-3 tracking-widest">Reset Password</label>
                  <input type="password" placeholder="Leave blank to keep same" value={editForm.password} onChange={(e) => setEditForm({...editForm, password: e.target.value})} className="w-full bg-white/5 border border-white/5 rounded-2xl px-5 py-4 font-bold text-xs text-white outline-none focus:border-purple-500 shadow-inner" />
                </div>
              </div>

              {editError && <p className="text-rose-500 text-[10px] font-black uppercase text-center bg-rose-500/10 py-3 rounded-2xl border border-rose-500/20">{editError}</p>}

              <div className="flex flex-col gap-3 pt-4">
                <div className="flex gap-3">
                  <button type="button" onClick={() => setIsEditing(false)} className="flex-1 font-black text-slate-500 uppercase tracking-[0.2em] text-[10px] hover:text-white transition-colors">Cancel</button>
                  <Button type="submit" isLoading={editLoading} className="flex-2 bg-gradient-to-r from-purple-600 to-pink-500 rounded-2xl h-12 uppercase tracking-widest text-[10px] px-8 shadow-2xl">Update Profile</Button>
                </div>
                <button type="button" onClick={handleDeleteUser} className="text-[9px] font-black uppercase text-rose-500/50 hover:text-rose-500 tracking-widest transition-colors py-2">Delete Account Permanently</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
