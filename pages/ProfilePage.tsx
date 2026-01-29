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
  const [showPassword, setShowPassword] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(dbService.getCurrentUser());

  // Social Modal States
  const [socialModal, setSocialModal] = useState<{ type: 'followers' | 'following', users: User[] } | null>(null);
  const [socialSearch, setSocialSearch] = useState('');

  const [editForm, setEditForm] = useState({
    username: '',
    fullName: '',
    bio: '',
    profilePic: '',
    password: ''
  });
  
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');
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
      } else {
        setProfileData(null);
      }
      setLoading(false);
    }
    setCurrentUser(dbService.getCurrentUser());
  };

  useEffect(() => {
    fetchProfile();
  }, [username]);

  // Fix: Removed incorrect setUsernameStatus call and simplified availability check logic
  useEffect(() => {
    if (isEditing && editForm.username.length >= 3) {
      // If it's the own current username, it's available
      if (editForm.username === profileData?.user.username) {
        setUsernameStatus('available');
      } else {
        const isAvail = dbService.isUsernameAvailable(editForm.username);
        setUsernameStatus(isAvail ? 'available' : 'taken');
      }
    } else {
      setUsernameStatus('idle');
    }
  }, [editForm.username, isEditing, profileData]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileData) return;
    if (usernameStatus === 'taken') { setEditError('Username is already taken by another user.'); return; }
    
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

  const handleFollow = async () => {
    if (!currentUser || !profileData) return;
    await dbService.toggleFollow(profileData.user.id, currentUser.id);
    fetchProfile();
  };

  const openSocialModal = async (type: 'followers' | 'following') => {
    if (!profileData) return;
    const ids = type === 'followers' ? (profileData.user.followers || []) : (profileData.user.following || []);
    const users = await dbService.getUsersByIds(ids);
    setSocialModal({ type, users });
    setSocialSearch('');
  };

  const handleUsernameChange = (val: string) => {
    const clean = val.toLowerCase().replace(/[^a-z0-9_]/g, '');
    setEditForm({...editForm, username: clean});
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setEditForm(prev => ({ ...prev, profilePic: reader.result as string }));
      reader.readAsDataURL(file);
    }
  };

  const StatusIcon = ({ status }: { status: 'idle' | 'checking' | 'available' | 'taken' }) => {
    if (status === 'available') return (
      <div className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center text-white shadow-sm animate-in zoom-in duration-200">
        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>
      </div>
    );
    if (status === 'taken') return (
      <div className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 bg-rose-500 rounded-full flex items-center justify-center text-white shadow-sm animate-in zoom-in duration-200">
        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" /></svg>
      </div>
    );
    return null;
  };

  if (loading) return <div className="flex justify-center items-center h-[50vh]"><div className="w-12 h-12 border-4 border-purple-600 border-t-transparent rounded-full animate-spin"></div></div>;
  if (!profileData) return <div className="text-center py-20 text-slate-500 font-black uppercase tracking-widest">User not found</div>;

  const { user, userPosts, stats } = profileData;
  const isOwnProfile = currentUser?.id === user.id;
  const canEdit = isOwnProfile || currentUser?.role === 'admin';
  const isFollowing = currentUser?.following?.includes(user.id);

  const filteredSocialUsers = socialModal?.users.filter(u => 
    u.username.toLowerCase().includes(socialSearch.toLowerCase()) || 
    u.fullName.toLowerCase().includes(socialSearch.toLowerCase())
  ) || [];

  return (
    <div className="container mx-auto px-4 py-10 max-w-4xl transition-colors duration-400">
      <div className="bg-app-lightNav dark:bg-app-darkSurface rounded-[3.5rem] p-8 md:p-14 mb-10 border border-black/5 dark:border-white/5 flex flex-col md:flex-row items-center gap-10 md:gap-14 shadow-2xl relative overflow-hidden">
        <div className="absolute -top-32 -right-32 w-80 h-80 bg-purple-600/10 blur-[120px] rounded-full"></div>
        
        <div className="relative">
          <div className="w-40 h-40 rounded-full overflow-hidden border-4 border-purple-500 shadow-2xl bg-slate-200 dark:bg-slate-800">
            <img src={user.profilePic || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`} className="w-full h-full object-cover" alt="Profile" />
          </div>
          {canEdit && (
            <button 
              onClick={() => setIsEditing(true)}
              className="absolute bottom-2 right-2 w-12 h-12 bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-full flex items-center justify-center shadow-2xl border-4 border-app-light dark:border-app-dark hover:scale-110 active:scale-95 transition-all"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
            </button>
          )}
        </div>

        <div className="flex-grow text-center md:text-left space-y-4 md:space-y-6 z-10 w-full">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="flex items-center justify-center md:justify-start gap-3">
                <h1 className="text-3xl md:text-5xl font-extrabold font-jakarta text-slate-900 dark:text-white uppercase tracking-tight">{user.fullName}</h1>
                {user.role === 'admin' && <span className="bg-purple-600/20 text-purple-600 dark:text-purple-400 text-[8px] font-black px-2 py-0.5 rounded-lg border border-purple-500/30">ADMIN</span>}
              </div>
              <p className="text-purple-600 dark:text-purple-400 font-black tracking-[0.3em] uppercase text-xs mt-1">@{user.username.toLowerCase()}</p>
            </div>
            
            {!isOwnProfile && currentUser && (
              <div className="flex justify-center md:justify-end">
                <button 
                  onClick={handleFollow}
                  className={`px-10 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl transition-all ${isFollowing ? 'bg-black/5 dark:bg-white/5 text-slate-500 border border-black/5 dark:border-white/5' : 'bg-gradient-to-r from-purple-600 to-pink-500 text-white shadow-purple-600/20 hover:brightness-110 active:scale-95'}`}
                >
                  {isFollowing ? 'Unfollow' : 'Follow'}
                </button>
              </div>
            )}
          </div>
          
          {user.bio && (
             <p className="text-slate-600 dark:text-slate-300 text-sm font-medium leading-relaxed max-w-md italic mx-auto md:mx-0">"{user.bio}"</p>
          )}

          <div className="grid grid-cols-4 gap-4 sm:gap-8 border-y border-black/5 dark:border-white/5 py-4">
            <div className="flex flex-col"><span className="text-lg md:text-2xl font-black text-slate-900 dark:text-white">{formatCount(userPosts.length)}</span><span className="text-[7px] md:text-[10px] font-black text-slate-500 uppercase tracking-widest">Flipics</span></div>
            <div className="flex flex-col cursor-pointer group" onClick={() => openSocialModal('followers')}><span className="text-lg md:text-2xl font-black text-slate-900 dark:text-white group-hover:text-purple-500 transition-colors">{formatCount(user.followers?.length || 0)}</span><span className="text-[7px] md:text-[10px] font-black text-slate-500 uppercase tracking-widest">Followers</span></div>
            <div className="flex flex-col cursor-pointer group" onClick={() => openSocialModal('following')}><span className="text-lg md:text-2xl font-black text-slate-900 dark:text-white group-hover:text-purple-500 transition-colors">{formatCount(user.following?.length || 0)}</span><span className="text-[7px] md:text-[10px] font-black text-slate-500 uppercase tracking-widest">Following</span></div>
            <div className="flex flex-col"><span className="text-lg md:text-2xl font-black text-slate-900 dark:text-white">{formatCount(stats.totalViews)}</span><span className="text-[7px] md:text-[10px] font-black text-slate-500 uppercase tracking-widest">Views</span></div>
          </div>

          {isOwnProfile && (
             <div className="flex justify-center w-full pt-2">
                <button onClick={() => { dbService.logout(); navigate('/'); }} className="px-14 py-3 bg-rose-600/10 text-rose-600 dark:text-rose-500 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-rose-600 hover:text-white transition-all border border-rose-500/20 shadow-lg mx-auto">Logout</button>
             </div>
          )}
        </div>
      </div>

      {isEditing && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/70 dark:bg-black/90 backdrop-blur-2xl transition-colors duration-400">
          <div className="bg-app-light dark:bg-app-darkSurface w-full max-md rounded-[3.5rem] p-10 md:p-12 space-y-6 shadow-2xl border border-black/5 dark:border-white/10 animate-in zoom-in-95 duration-300 max-h-[90vh] overflow-y-auto no-scrollbar transition-colors">
            <div className="text-center">
              <h2 className="text-3xl font-extrabold font-jakarta text-slate-900 dark:text-white uppercase tracking-tight">Edit Profile</h2>
            </div>

            <form onSubmit={handleUpdateProfile} className="space-y-5">
              <div className="flex flex-col items-center gap-4">
                <div onClick={() => fileInputRef.current?.click()} className="w-28 h-28 rounded-full border-4 border-purple-500 overflow-hidden bg-slate-200 dark:bg-slate-800 cursor-pointer hover:opacity-90 transition-all relative group shadow-2xl">
                  <img src={editForm.profilePic || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`} className="w-full h-full object-cover" alt="Preview" />
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812-1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /></svg>
                  </div>
                </div>
                <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
              </div>

              <div className="space-y-4">
                <input type="text" value={editForm.fullName} onChange={(e) => setEditForm({...editForm, fullName: e.target.value})} placeholder="Full Name" className="w-full bg-black/5 dark:bg-white/10 border border-black/10 dark:border-white/10 rounded-2xl px-5 py-4 font-bold text-xs text-slate-900 dark:text-white outline-none focus:border-purple-500" />
                <div className="relative">
                   <input type="text" value={editForm.username} onChange={(e) => handleUsernameChange(e.target.value)} placeholder="Username" className="w-full bg-black/5 dark:bg-white/10 border border-black/10 dark:border-white/10 rounded-2xl px-5 py-4 font-bold text-xs text-slate-900 dark:text-white outline-none focus:border-purple-500" />
                   <StatusIcon status={usernameStatus} />
                </div>
                <textarea value={editForm.bio} onChange={(e) => setEditForm({...editForm, bio: e.target.value.slice(0, 150)})} placeholder="Short Bio" className="w-full h-24 bg-black/5 dark:bg-white/10 border border-black/10 dark:border-white/10 rounded-2xl px-5 py-4 font-bold text-xs text-slate-900 dark:text-white outline-none focus:border-purple-500 resize-none" />
                <div className="relative">
                  <input 
                    type={showPassword ? "text" : "password"} 
                    value={editForm.password} 
                    onChange={(e) => setEditForm({...editForm, password: e.target.value})} 
                    placeholder="New Password (optional)" 
                    className="w-full bg-black/5 dark:bg-white/10 border border-black/10 dark:border-white/10 rounded-2xl px-5 py-4 pr-12 font-bold text-xs text-slate-900 dark:text-white outline-none focus:border-purple-500" 
                  />
                  <button 
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-purple-500 transition-colors"
                  >
                    {showPassword ? (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" /></svg>
                    )}
                  </button>
                </div>
              </div>

              {editError && <p className="text-rose-500 text-[10px] font-black uppercase text-center">{editError}</p>}

              <div className="flex flex-col gap-3">
                <Button type="submit" isLoading={editLoading} className="w-full bg-gradient-to-r from-purple-600 to-pink-500 rounded-2xl h-14 uppercase tracking-widest text-[10px]">Save Changes</Button>
                <button type="button" onClick={() => setIsEditing(false)} className="w-full font-black text-slate-500 uppercase tracking-widest text-[9px] py-2">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Social List Modal (Followers/Following) */}
      {socialModal && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/40 backdrop-blur-md animate-in fade-in duration-300">
           <div className="bg-app-light dark:bg-app-darkSurface w-full max-sm rounded-[2.5rem] p-8 space-y-6 border border-black/10 dark:border-white/10 shadow-2xl animate-in zoom-in-95 duration-300 flex flex-col max-h-[80vh]">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-extrabold font-jakarta text-slate-900 dark:text-white uppercase tracking-tight">{socialModal.type}</h3>
                <button onClick={() => setSocialModal(null)} className="w-8 h-8 rounded-full bg-black/5 dark:bg-white/5 flex items-center justify-center text-slate-500">×</button>
              </div>
              
              <div className="relative">
                <input 
                  type="text" 
                  placeholder="Search list..." 
                  value={socialSearch}
                  onChange={(e) => setSocialSearch(e.target.value)}
                  className="w-full bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-2xl px-10 py-3 font-bold outline-none text-xs text-slate-900 dark:text-white"
                />
                <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
              </div>

              <div className="flex-grow overflow-y-auto no-scrollbar space-y-3">
                {filteredSocialUsers.length > 0 ? filteredSocialUsers.map(u => (
                  <Link 
                    key={u.id} 
                    to={`/profile/${u.username}`} 
                    onClick={() => setSocialModal(null)}
                    className="flex items-center gap-3 p-3 hover:bg-black/5 dark:hover:bg-white/5 rounded-2xl transition-colors group"
                  >
                    <img src={u.profilePic || `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.username}`} className="w-10 h-10 rounded-full border-2 border-purple-500 shadow-md" />
                    <div>
                      <p className="text-xs font-black text-slate-900 dark:text-white uppercase">@{u.username.toLowerCase()}</p>
                      <p className="text-[9px] font-bold text-slate-500 uppercase">{u.fullName}</p>
                    </div>
                  </Link>
                )) : (
                  <div className="py-12 text-center opacity-50">
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                      {socialSearch ? "No matches found" : `No ${socialModal.type} to show`}
                    </p>
                  </div>
                )}
              </div>
           </div>
        </div>
      )}

      {userPosts.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-8 pb-20 md:pb-0">
          {userPosts.map(post => (
            <Link key={post.id} to={`/image/${post.id}`} className="group relative aspect-square rounded-[3rem] overflow-hidden border border-black/5 dark:border-white/5 hover:scale-[1.03] active:scale-95 transition-all shadow-2xl bg-slate-100 dark:bg-slate-900">
              <img src={post.imageUrl} className="w-full h-full object-cover" alt="Flipic" />
              <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center p-4">
                <div className="flex flex-row items-center gap-5">
                  <div className="flex items-center gap-1.5"><svg className="w-3.5 h-3.5 text-white fill-white" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg><span className="text-white text-[10px] font-black">{formatCount(post.likesCount)}</span></div>
                  <div className="flex items-center gap-1.5"><svg className="w-3.5 h-3.5 text-white fill-white" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10z"/></svg><span className="text-white text-[10px] font-black">{formatCount(post.commentsCount)}</span></div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="py-24 text-center">
          <p className="text-[10px] font-black uppercase text-slate-400 dark:text-slate-600 tracking-[0.2em] italic">No flipics created by this user yet...</p>
        </div>
      )}
    </div>
  );
};