
import { HushPost, Comment, SortOption, Tag, User } from '../types';

const STORAGE_KEY = 'hushpic_db_v7'; 
const SESSION_KEY = 'hushpic_session';

interface DB {
  users: User[];
  posts: HushPost[];
  comments: Comment[];
}

const mockHash = (str: string) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return hash.toString(36);
};

const getInitialDB = (): DB => {
  const adminUser: User = {
    id: 'u-admin',
    fullName: 'admin',
    username: 'admin',
    email: 'djbenbass@gmail.com',
    bio: 'CleanCut Admin - Master Control',
    passwordHash: mockHash('ad123456'),
    role: 'admin',
    createdAt: Date.now(),
    profilePic: `https://api.dicebear.com/7.x/avataaars/svg?seed=admin`
  };

  const regularUser: User = {
    id: 'u-ben',
    fullName: 'ben',
    username: 'benrafaelchen',
    email: 'benrafaelchen@gmail.com',
    bio: 'I love clean cuts.',
    passwordHash: mockHash('bn11223344'),
    role: 'user',
    createdAt: Date.now(),
    profilePic: `https://api.dicebear.com/7.x/avataaars/svg?seed=benrafaelchen`
  };

  return {
    users: [adminUser, regularUser],
    posts: [],
    comments: []
  };
};

export const dbService = {
  _getDB(): DB {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) {
      const initial = getInitialDB();
      this._saveDB(initial);
      return initial;
    }
    return JSON.parse(data);
  },
  
  _saveDB(db: DB) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  },

  isValidUsername(username: string): boolean {
    // Only lowercase, numbers, underscores, no spaces.
    const regex = /^[a-z0-9_]+$/;
    return regex.test(username) && username.length >= 3 && username.length <= 30;
  },

  async register(user: Omit<User, 'id' | 'createdAt' | 'passwordHash'>, password: string): Promise<User> {
    const db = this._getDB();
    const cleanUsername = user.username.toLowerCase().trim();
    if (!this.isValidUsername(cleanUsername)) throw new Error('Username: only lowercase, numbers, underscores (min 3 chars).');
    if (db.users.find(u => u.username === cleanUsername)) throw new Error('Username taken.');
    
    const newUser: User = {
      ...user,
      username: cleanUsername,
      role: 'user',
      id: Math.random().toString(36).substr(2, 9),
      passwordHash: mockHash(password),
      createdAt: Date.now()
    };
    db.users.push(newUser);
    this._saveDB(db);
    this.setSession(newUser);
    return newUser;
  },

  async login(username: string, password: string): Promise<User | null> {
    const db = this._getDB();
    const user = db.users.find(u => u.username.toLowerCase() === username.toLowerCase());
    if (user && user.passwordHash === mockHash(password)) {
      this.setSession(user);
      return user;
    }
    return null;
  },

  async resetPasswordByEmail(email: string): Promise<boolean> {
    const db = this._getDB();
    const user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user) return false;
    user.passwordHash = mockHash('123456'); 
    this._saveDB(db);
    return true;
  },

  async updateUser(userId: string, updates: Partial<User>, newPassword?: string): Promise<User> {
    const db = this._getDB();
    const userIdx = db.users.findIndex(u => u.id === userId);
    if (userIdx === -1) throw new Error('User not found');
    const currentUser = db.users[userIdx];
    
    if (updates.username && updates.username !== currentUser.username) {
      const cleanUsername = updates.username.toLowerCase().trim();
      if (!this.isValidUsername(cleanUsername)) throw new Error('Invalid username.');
      if (db.users.find(u => u.username === cleanUsername && u.id !== userId)) throw new Error('Username taken.');
      updates.username = cleanUsername;
    }

    const updatedUser = { 
      ...currentUser, ...updates,
      passwordHash: newPassword ? mockHash(newPassword) : currentUser.passwordHash
    };
    db.users[userIdx] = updatedUser;
    db.posts.forEach(p => { if (p.userId === userId) p.nickname = updatedUser.username; });
    db.comments.forEach(c => { if (c.userId === userId) c.nickname = updatedUser.username; });
    this._saveDB(db);
    const activeUser = this.getCurrentUser();
    if (activeUser?.id === userId) this.setSession(updatedUser);
    return updatedUser;
  },

  async deleteUser(userId: string) {
    const db = this._getDB();
    db.users = db.users.filter(u => u.id !== userId);
    db.posts = db.posts.filter(p => p.userId !== userId);
    db.comments = db.comments.filter(c => c.userId !== userId);
    this._saveDB(db);
    const activeUser = this.getCurrentUser();
    if (activeUser?.id === userId) this.logout();
    return true;
  },

  setSession(user: User) { localStorage.setItem(SESSION_KEY, JSON.stringify(user)); },
  getCurrentUser(): User | null {
    const data = localStorage.getItem(SESSION_KEY);
    return data ? JSON.parse(data) : null;
  },
  logout() { localStorage.removeItem(SESSION_KEY); },

  async getPosts(page: number, limit: number, filter: string = '', sort: SortOption = SortOption.NEWEST) {
    const db = this._getDB();
    let filtered = db.posts.filter(p => 
      p.storyText.toLowerCase().includes(filter.toLowerCase()) || 
      p.nickname.toLowerCase().includes(filter.toLowerCase()) ||
      p.tags.some(t => t.toLowerCase().includes(filter.toLowerCase()))
    );
    if (sort === SortOption.TOP_LIKES) filtered.sort((a, b) => b.likesCount - a.likesCount);
    else if (sort === SortOption.TOP_COMMENTS) filtered.sort((a, b) => b.commentsCount - a.commentsCount);
    else if (sort === SortOption.TOP_VIEWS) filtered.sort((a, b) => b.viewsCount - a.viewsCount);
    else filtered.sort((a, b) => b.createdAt - a.createdAt);
    const start = (page - 1) * limit;
    return { data: filtered.slice(start, start + limit), total: filtered.length };
  },

  async getPostById(id: string, viewerId?: string) {
    const db = this._getDB();
    const post = db.posts.find(p => p.id === id);
    if (post && viewerId) {
      if (!post.viewedBy) post.viewedBy = [];
      if (!post.viewedBy.includes(viewerId)) {
        post.viewedBy.push(viewerId);
        post.viewsCount = (post.viewsCount || 0) + 1;
        this._saveDB(db);
      }
    }
    return post;
  },

  async publishPost(post: HushPost) {
    const db = this._getDB();
    if (!post.viewedBy) post.viewedBy = [];
    db.posts.unshift(post);
    this._saveDB(db);
    return post;
  },

  async deletePost(id: string) {
    const db = this._getDB();
    db.posts = db.posts.filter(p => p.id !== id);
    db.comments = db.comments.filter(c => c.postId !== id);
    this._saveDB(db);
    return true;
  },

  async vote(postId: string, userId: string): Promise<HushPost | null> {
    const db = this._getDB();
    const post = db.posts.find(p => p.id === postId);
    if (!post) return null;
    if (!post.likedBy) post.likedBy = [];
    if (!post.viewedBy) post.viewedBy = [];
    
    if (!post.viewedBy.includes(userId)) {
      post.viewedBy.push(userId);
      post.viewsCount++;
    }

    const idx = post.likedBy.indexOf(userId);
    if (idx > -1) {
      post.likedBy.splice(idx, 1);
      post.likesCount--;
    } else {
      post.likedBy.push(userId);
      post.likesCount++;
    }
    this._saveDB(db);
    return post;
  },

  async getComments(postId: string) {
    const db = this._getDB();
    return db.comments.filter(c => c.postId === postId).sort((a, b) => b.createdAt - a.createdAt);
  },

  async postComment(comment: Comment) {
    const db = this._getDB();
    const post = db.posts.find(p => p.id === comment.postId);
    if (post) post.commentsCount = (post.commentsCount || 0) + 1;
    db.comments.push(comment);
    this._saveDB(db);
    return comment;
  },

  async updateComment(commentId: string, content: string) {
    const db = this._getDB();
    const idx = db.comments.findIndex(c => c.id === commentId);
    if (idx !== -1) {
      db.comments[idx].content = content;
      this._saveDB(db);
      return db.comments[idx];
    }
    return null;
  },

  async deleteComment(commentId: string) {
    const db = this._getDB();
    const comment = db.comments.find(c => c.id === commentId);
    if (comment) {
      const post = db.posts.find(p => p.id === comment.postId);
      if (post) post.commentsCount = Math.max(0, post.commentsCount - 1);
      db.comments = db.comments.filter(c => c.id !== commentId);
      this._saveDB(db);
      return true;
    }
    return false;
  },

  async getTagSuggestions(): Promise<Tag[]> {
    const db = this._getDB();
    const map: Record<string, number> = {};
    db.posts.forEach(p => { p.tags.forEach(t => { map[t] = (map[t] || 0) + 1; }); });
    return Object.entries(map).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  },

  async searchGlobal(query: string) {
    const db = this._getDB();
    const q = query.toLowerCase();
    const users = db.users.filter(u => u.username.toLowerCase().includes(q) || u.fullName.toLowerCase().includes(q)).slice(0, 5);
    const tagsMap: Record<string, number> = {};
    db.posts.forEach(p => p.tags.forEach(t => {
      const name = t.replace(/^#+/, '').toLowerCase();
      if (name.includes(q.replace(/^#+/, ''))) tagsMap[name] = (tagsMap[name] || 0) + 1;
    }));
    const tags = Object.entries(tagsMap).map(([name, count]) => ({ name: `#${name}`, count })).sort((a, b) => b.count - a.count).slice(0, 5);
    if (query.trim() && !tags.find(t => t.name.toLowerCase() === `#${query.toLowerCase().replace(/^#+/, '')}`)) {
      tags.unshift({ name: `#${query.toLowerCase().replace(/^#+/, '')}`, count: 0 });
    }
    return { users, tags };
  },

  async getUserProfile(username: string) {
    const db = this._getDB();
    const user = db.users.find(u => u.username.toLowerCase() === username.toLowerCase());
    if (!user) return null;
    const userPosts = db.posts.filter(p => p.userId === user.id);
    const likedPosts = db.posts.filter(p => p.likedBy?.includes(user.id));
    const totalViews = userPosts.reduce((sum, p) => sum + (p.viewsCount || 0), 0);
    const totalCommentsMade = db.comments.filter(c => c.userId === user.id).length;
    const uniqueTags = new Set<string>();
    userPosts.forEach(p => p.tags.forEach(t => uniqueTags.add(t.toLowerCase().trim().replace(/^#+/, ''))));

    return { 
      user, userPosts, likedPosts,
      stats: {
        totalViews,
        totalCommentsMade,
        uniqueTagsCount: uniqueTags.size
      }
    };
  }
};