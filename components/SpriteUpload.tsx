import React, { useCallback } from 'react';
import { Upload, Image as ImageIcon } from 'lucide-react';

interface SpriteUploadProps {
  onFileSelect: (file: File) => void;
}

export const SpriteUpload: React.FC<SpriteUploadProps> = ({ onFileSelect }) => {
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onFileSelect(e.dataTransfer.files[0]);
    }
  }, [onFileSelect]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onFileSelect(e.target.files[0]);
    }
  };

  return (
    <div 
      className="w-full h-64 border-2 border-dashed border-gray-700 rounded-xl hover:border-indigo-500 hover:bg-gray-800/50 transition-all cursor-pointer group flex flex-col items-center justify-center text-center p-8 bg-gray-900/50"
      onDragOver={(e) => { e.preventDefault(); }}
      onDrop={handleDrop}
      onClick={() => document.getElementById('fileInput')?.click()}
    >
      <input 
        type="file" 
        id="fileInput" 
        className="hidden" 
        accept="image/png, image/jpeg, image/gif"
        onChange={handleChange}
      />
      <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-xl">
        <Upload className="w-8 h-8 text-indigo-400" />
      </div>
      <h3 className="text-lg font-medium text-white mb-2">Drop your sprite sheet here</h3>
      <p className="text-sm text-gray-400 max-w-xs mx-auto">
        Supports PNG, JPG (transparent background recommended). <br/>
        <span className="text-xs text-gray-500 mt-2 block">Click to browse files</span>
      </p>
    </div>
  );
};
