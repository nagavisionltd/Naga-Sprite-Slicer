import React, { useEffect, useRef, useState } from 'react';
import { BoundingBox } from '../types';

interface AnalysisCanvasProps {
  imageUrl: string;
  boxes: BoundingBox[];
  width: number;
  height: number;
}

export const AnalysisCanvas: React.FC<AnalysisCanvasProps> = ({ imageUrl, boxes, width, height }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  // Handle responsive scaling
  useEffect(() => {
    const updateScale = () => {
      if (containerRef.current) {
        const containerWidth = containerRef.current.clientWidth - 48; // Padding
        const containerHeight = containerRef.current.clientHeight - 48;
        
        const scaleX = containerWidth / width;
        const scaleY = containerHeight / height;
        
        // Fit contained
        const newScale = Math.min(scaleX, scaleY, 1);
        setScale(newScale);
      }
    };
    
    window.addEventListener('resize', updateScale);
    updateScale();
    // Tiny delay to ensure container size is ready
    setTimeout(updateScale, 100);
    
    return () => window.removeEventListener('resize', updateScale);
  }, [width, height]);

  // Draw image and boxes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.src = imageUrl;
    img.onload = () => {
      // Clear
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Draw Image
      ctx.drawImage(img, 0, 0);
      
      // Draw Boxes
      boxes.forEach((box, i) => {
        // Box
        ctx.strokeStyle = '#22d3ee'; // Cyan 400
        ctx.lineWidth = 2 / scale; // Keep line width consistent visually
        ctx.strokeRect(box.x, box.y, box.width, box.height);
        
        // Label
        const padIndex = String(i + 1).padStart(3, '0');
        ctx.fillStyle = '#22d3ee';
        ctx.font = `${10 / scale}px 'JetBrains Mono'`;
        const text = `sprite_${padIndex}`;
        const textWidth = ctx.measureText(text).width;
        
        ctx.globalAlpha = 0.9;
        ctx.fillRect(box.x, box.y - (14/scale), textWidth + 4, (14/scale));
        ctx.globalAlpha = 1.0;
        
        ctx.fillStyle = '#000';
        ctx.fillText(text, box.x + 2, box.y - (3/scale));
      });
    };
  }, [imageUrl, boxes, width, height, scale]);

  return (
    <div ref={containerRef} className="w-full h-full relative flex justify-center items-center overflow-hidden bg-[#0d1117]">
       {/* Dark Grid Background */}
      <div className="absolute inset-0 pointer-events-none opacity-20" 
           style={{
             backgroundImage: `
               linear-gradient(to right, #30363d 1px, transparent 1px),
               linear-gradient(to bottom, #30363d 1px, transparent 1px)
             `,
             backgroundSize: '20px 20px'
           }} 
      />
      
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        style={{
          width: width * scale,
          height: height * scale,
          imageRendering: 'pixelated'
        }}
        className="relative z-10 shadow-2xl shadow-black/50"
      />
    </div>
  );
};
