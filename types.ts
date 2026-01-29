
export interface User {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  fullName: string;
  bio?: string;
  profilePic?: string;
  role?: 'admin' | 'user';
  createdAt: number;
  followers?: string[]; // user IDs
  following?: string[]; // user IDs
}

export interface HushPost {
  id: string;
  userId: string;
  createdAt: number;
  nickname: string;
  storyText: string;
  textStyle: 'white' | 'black'; // white = Black text on White bg, black = White text on Black bg
  tags: string[];
  imageUrl: string;
  voiceId: string;
  musicId: string;
  narrationAudioUrl?: string;
  likesCount: number;
  viewsCount: number;
  commentsCount: number;
  likedBy: string[]; 
  viewedBy: string[]; 
}

export interface Comment {
  id: string;
  postId: string;
  userId: string;
  nickname: string;
  content: string;
  createdAt: number;
}

export interface Tag {
  name: string;
  count: number;
}

export enum SortOption {
  NEWEST = 'Newest',
  TOP_LIKES = 'Likes',
  TOP_COMMENTS = 'Feedback',
  TOP_VIEWS = 'Views'
}

export const MOOD_MUSIC = [
  { id: 'none', name: 'No Music', url: '' },
  { id: 'piano', name: 'Soft Piano', url: 'https://actions.google.com/sounds/v1/water/rain_heavy_loud.ogg' }, 
  { id: 'guitar', name: 'Acoustic Guitar', url: 'https://actions.google.com/sounds/v1/ambiences/coffee_shop.ogg' },
  { id: 'lofi', name: 'Lo-Fi Chill', url: 'https://actions.google.com/sounds/v1/weather/wind_gentle_leaves.ogg' },
  { id: 'mystic', name: 'Mystic Flute', url: 'https://actions.google.com/sounds/v1/ambiences/forest_morning_birds.ogg' },
  { id: 'urban', name: 'Urban Beat', url: 'https://actions.google.com/sounds/v1/ambiences/city_street_traffic.ogg' }
];

export const VOICES = [
  { id: 'none', name: 'No Voice', gender: 'none' },
  { id: 'Zephyr', name: 'Zephyr (Male)', gender: 'male' },
  { id: 'Kore', name: 'Kore (Female)', gender: 'female' },
  { id: 'Puck', name: 'Puck (Male)', gender: 'male' },
  { id: 'Charon', name: 'Charon (Male)', gender: 'male' },
  { id: 'Fenrir', name: 'Fenrir (Male)', gender: 'male' }
];
