
export const COLORS = {
  primary: '#3b82f6',
  secondary: '#8b5cf6',
  accent: '#f43f5e',
};

export const BG_COLORS = [
  '#ffffff',
  '#000000',
  '#ef4444',
  '#10b981',
  '#3b82f6',
  '#f59e0b',
  'linear-gradient(to right, #6366f1, #a855f7, #ec4899)'
];

export const generateAnonId = () => {
  let id = localStorage.getItem('backdrop_anon_id');
  if (!id) {
    id = 'user_' + Math.random().toString(36).substr(2, 9);
    localStorage.setItem('backdrop_anon_id', id);
  }
  return id;
};

export const formatTime = (timestamp: number) => {
  const date = new Date(timestamp);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = months[date.getMonth()].toLowerCase();
  const day = date.getDate().toString().padStart(2, '0');
  const year = date.getFullYear();
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  
  return `${month} ${day}-${year}, ${hours}:${minutes}`;
};

export const formatCount = (num: number): string => {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'm';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
  }
  return num.toString();
};