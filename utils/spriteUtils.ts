import { BoundingBox, SpriteFrame } from "../types";
import JSZip from 'jszip';

// Helper to parse hex
const hexToRgb = (hex: string) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : null;
};

export const detectSpritesAlgorithmically = async (
  imageSource: string,
  aiSuggestedBgColor: string
): Promise<{ boxes: BoundingBox[], detectedBgColor: {r:number, g:number, b:number} | null }> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject("No Canvas Context");

      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, w, h);
      const data = imageData.data;

      // Determine Background Color
      let bgR = 0, bgG = 0, bgB = 0, bgA = 0;
      
      // Get top-left pixel
      const tlR = data[0];
      const tlG = data[1];
      const tlB = data[2];
      const tlA = data[3];

      let useAlpha = false;
      let detectedBgColor = null;

      // Logic: If AI says transparent, or Top-Left is transparent, look for alpha.
      // Otherwise use Top-Left as solid background key.
      
      if (aiSuggestedBgColor === 'transparent' || tlA === 0) {
        useAlpha = true;
      } else {
        bgR = tlR;
        bgG = tlG;
        bgB = tlB;
        bgA = tlA;
        detectedBgColor = { r: bgR, g: bgG, b: bgB };
      }

      const isBackground = (idx: number) => {
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const a = data[idx + 3];

        if (useAlpha) {
          return a < 20; 
        }
        
        const tol = 30; 
        return Math.abs(r - bgR) < tol && 
               Math.abs(g - bgG) < tol && 
               Math.abs(b - bgB) < tol;
      };

      const visited = new Uint8Array(w * h);
      const boxes: BoundingBox[] = [];

      // Helper to get array index
      const getIdx = (x: number, y: number) => (y * w + x) * 4;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const idx = getIdx(x, y);
          const visitedIdx = y * w + x;

          if (visited[visitedIdx] === 0 && !isBackground(idx)) {
            let minX = x, maxX = x, minY = y, maxY = y;
            let pixelCount = 0;
            
            const queue = [x, y];
            visited[visitedIdx] = 1;

            while (queue.length > 0) {
              const cy = queue.pop()!;
              const cx = queue.pop()!;
              
              pixelCount++;
              
              if (cx < minX) minX = cx;
              if (cx > maxX) maxX = cx;
              if (cy < minY) minY = cy;
              if (cy > maxY) maxY = cy;

              const neighbors = [
                [cx + 1, cy], [cx - 1, cy], 
                [cx, cy + 1], [cx, cy - 1]
              ];

              for (const [nx, ny] of neighbors) {
                if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
                  const nVIdx = ny * w + nx;
                  if (visited[nVIdx] === 0) {
                     const nIdx = getIdx(nx, ny);
                     if (!isBackground(nIdx)) {
                       visited[nVIdx] = 1;
                       queue.push(nx, ny);
                     }
                  }
                }
              }
            }

            const width = maxX - minX + 1;
            const height = maxY - minY + 1;

            if (width >= 2 && height >= 2 && pixelCount > 4) {
               boxes.push({ x: minX, y: minY, width, height });
            }
          }
        }
      }
      
      resolve({ boxes, detectedBgColor });
    };
    img.onerror = reject;
    img.src = imageSource;
  });
};

export const sliceImage = async (
  imageSource: string,
  boxes: BoundingBox[],
  removeBackground: boolean = false,
  backgroundColor?: { r: number, g: number, b: number }
): Promise<SpriteFrame[]> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      
      if (!ctx) {
        reject(new Error("Could not get canvas context"));
        return;
      }

      const frames: SpriteFrame[] = boxes.map((box, index) => {
        canvas.width = box.width;
        canvas.height = box.height;
        ctx.clearRect(0, 0, box.width, box.height);
        
        ctx.drawImage(
          img,
          box.x,
          box.y,
          box.width,
          box.height,
          0,
          0,
          box.width,
          box.height
        );
        
        // Background Removal
        if (removeBackground && backgroundColor) {
           const imageData = ctx.getImageData(0, 0, box.width, box.height);
           const data = imageData.data;
           const tol = 30; // Match detection tolerance
           
           for(let i=0; i < data.length; i+=4) {
               const r = data[i];
               const g = data[i+1];
               const b = data[i+2];
               
               if (
                   Math.abs(r - backgroundColor.r) < tol &&
                   Math.abs(g - backgroundColor.g) < tol &&
                   Math.abs(b - backgroundColor.b) < tol
               ) {
                   data[i+3] = 0; // Alpha 0
               }
           }
           ctx.putImageData(imageData, 0, 0);
        }
        
        return {
          ...box,
          id: `frame_${index}`,
          dataUrl: canvas.toDataURL("image/png")
        };
      });
      
      resolve(frames);
    };
    img.onerror = (err) => reject(err);
    img.src = imageSource;
  });
};

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const base64 = reader.result.split(',')[1];
        resolve(base64);
      } else {
        reject(new Error("Failed to convert file to base64"));
      }
    };
    reader.onerror = error => reject(error);
  });
};

export const loadImageDimensions = (url: string): Promise<{width: number, height: number}> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.src = url;
  });
};

export const generateZipBlob = async (frames: SpriteFrame[], prefix: string): Promise<Blob> => {
  const zip = new JSZip();
  frames.forEach((frame, idx) => {
    if (frame.dataUrl) {
       const base64Data = frame.dataUrl.split(',')[1];
       const padIndex = String(idx + 1).padStart(3, '0'); // sprite_001
       const filename = `${prefix}_${padIndex}.png`;
       zip.file(filename, base64Data, { base64: true });
    }
  });
  return await zip.generateAsync({ type: "blob" });
};
