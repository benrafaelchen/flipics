
import React from 'react';

export type SliderMode = 'before' | 'after' | 'compare';

interface ImageSliderProps {
  beforeUrl: string;
  afterUrl: string;
  className?: string;
  mode?: SliderMode;
}

/**
 * Note: Dragging and slider bars have been removed as per strict requirements.
 * This component now acts as a display layer for the different view modes.
 */
export const ImageSlider: React.FC<ImageSliderProps> = ({ 
  beforeUrl, 
  afterUrl, 
  className = "", 
  mode = 'after' 
}) => {
  // If we are in 'compare' mode, the parent component handles the toggling state.
  // This component simply renders based on current 'mode'.
  const showBefore = mode === 'before';

  return (
    <div className={`relative overflow-hidden select-none ${className}`}>
      <img 
        src={showBefore ? beforeUrl : afterUrl} 
        alt={showBefore ? "Original" : "Backdrop"} 
        className="w-full h-full object-cover bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] transition-opacity duration-300"
      />
      
      {/* Labels */}
      <div className="absolute bottom-6 left-6 flex gap-2">
        <div className="bg-black/40 backdrop-blur-md text-white text-[9px] font-black tracking-widest px-2 py-0.5 rounded border border-white/10 uppercase">
          {showBefore ? 'ORIGINAL' : 'BACKDROP'}
        </div>
      </div>
    </div>
  );
};
