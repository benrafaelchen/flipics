
import React, { useRef, useEffect, useState } from 'react';

export const LogoExport: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fontLoaded, setFontLoaded] = useState(false);

  // Check if Pacifico font is loaded
  useEffect(() => {
    document.fonts.ready.then(() => {
      if (document.fonts.check('1em Pacifico')) {
        setFontLoaded(true);
      } else {
        // Fallback check
        setTimeout(() => setFontLoaded(true), 1000);
      }
    });
  }, []);

  const drawLogo = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    // Fill background
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);

    // Set font style exactly as navbar
    // Navbar uses 3xl/5xl. For a sharp export we use a much larger scale.
    const fontSize = width * 0.15; // Responsive scale
    ctx.font = `${fontSize}px "Pacifico", cursive`;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Draw text
    ctx.fillText('FliPics', width / 2, height / 2);
  };

  const handleDownload = () => {
    const canvas = document.createElement('canvas');
    // High res for "Clean and sharp" requirement
    canvas.width = 3000;
    canvas.height = 1500;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    drawLogo(ctx, canvas.width, canvas.height);

    const link = document.createElement('a');
    link.download = 'FliPics-Logo-Export.png';
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();
  };

  return (
    <div className="fixed inset-0 bg-black flex flex-col items-center justify-center p-8 z-[9999]">
      <div className="text-center space-y-12">
        {/* On-screen Preview */}
        <div className="select-none">
          <span className="cursive text-8xl md:text-[12rem] text-white tracking-normal drop-shadow-sm block">
            FliPics
          </span>
        </div>

        {/* Export Action */}
        <div className="space-y-4">
          <button
            onClick={handleDownload}
            className="px-10 py-4 bg-white text-black font-black uppercase tracking-widest rounded-2xl hover:bg-slate-200 transition-all active:scale-95 shadow-2xl"
          >
            Download High-Res PNG
          </button>
          <p className="text-slate-500 font-bold uppercase tracking-[0.3em] text-[10px]">
            3000 x 1500 • White on Black • Pacifico Font
          </p>
        </div>
      </div>

      {/* Hidden helper for testing font load if needed */}
      {!fontLoaded && (
        <div className="absolute top-4 left-4 text-white/20 text-[10px] uppercase font-black">
          Loading Font...
        </div>
      )}
    </div>
  );
};
