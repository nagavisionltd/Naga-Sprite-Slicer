import React, { useState } from 'react';
import { SpriteFrame } from '../types';
import { Trash2, Square, CheckSquare, Layers, Eraser } from 'lucide-react';

interface ResultsPanelProps {
  frames: SpriteFrame[];
  prefix: string;
  onPrefixChange: (p: string) => void;
  onDelete: (indices: number[]) => void;
  onToggleBackgroundRemove?: (remove: boolean) => void;
  canRemoveBackground?: boolean;
  isRemovingBackground?: boolean;
}

export const ResultsPanel: React.FC<ResultsPanelProps> = ({ 
  frames, 
  prefix,
  onPrefixChange,
  onDelete,
  onToggleBackgroundRemove,
  canRemoveBackground,
  isRemovingBackground
}) => {
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [bgRemoved, setBgRemoved] = useState(false);

  const toggleSelection = (index: number) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(index)) {
      newSet.delete(index);
    } else {
      newSet.add(index);
    }
    setSelectedIds(newSet);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === frames.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(frames.map((_, i) => i)));
    }
  };

  const handleDeleteSelected = () => {
    if (selectedIds.size === 0) return;
    onDelete(Array.from(selectedIds));
    setSelectedIds(new Set());
  };

  const handleBgToggle = () => {
      const newState = !bgRemoved;
      setBgRemoved(newState);
      if (onToggleBackgroundRemove) onToggleBackgroundRemove(newState);
  };

  return (
    <div className="w-full h-full flex flex-col bg-[#0d1117] border-l border-gray-800">
      {/* Sidebar Header */}
      <div className="p-4 border-b border-gray-800">
        <div className="flex items-center mb-4">
            <Layers className="w-4 h-4 text-cyan-400 mr-2" />
            <h2 className="font-semibold text-gray-200">Detected Frames</h2>
            <span className="ml-auto text-xs bg-gray-800 text-gray-400 px-2 py-0.5 rounded-full">
                {frames.length}
            </span>
        </div>

        {/* Naming Input */}
        <div className="mb-4">
             <label className="text-[10px] uppercase text-gray-500 font-bold tracking-wider mb-1.5 block">Naming Scheme</label>
             <div className="flex items-center bg-gray-900 border border-gray-700 rounded px-2">
                 <input 
                     type="text" 
                     value={prefix}
                     onChange={(e) => onPrefixChange(e.target.value)}
                     className="bg-transparent border-none text-sm text-white focus:ring-0 outline-none w-full py-1.5 placeholder-gray-600 font-mono"
                 />
                 <span className="text-gray-500 text-xs font-mono opacity-50">_001</span>
             </div>
        </div>

        {/* Action Row */}
        <div className="flex items-center justify-between gap-2">
             <button 
                 onClick={toggleSelectAll}
                 className="flex items-center text-xs text-gray-400 hover:text-white transition-colors"
             >
                 {selectedIds.size > 0 && selectedIds.size === frames.length ? (
                     <CheckSquare className="w-3.5 h-3.5 mr-1.5 text-cyan-400" />
                 ) : (
                     <Square className="w-3.5 h-3.5 mr-1.5" />
                 )}
                 Select All
             </button>

             {selectedIds.size > 0 && (
                 <button 
                     onClick={handleDeleteSelected}
                     className="text-xs text-red-400 hover:text-red-300 flex items-center bg-red-950/30 px-2 py-1 rounded border border-red-900/50"
                 >
                     <Trash2 className="w-3 h-3 mr-1" />
                     Delete ({selectedIds.size})
                 </button>
             )}
        </div>
        
        {/* BG Removal Toggle (Hidden if not applicable to keep cleaner look, or small) */}
        {canRemoveBackground && (
             <button
                onClick={handleBgToggle}
                disabled={isRemovingBackground}
                className={`mt-3 w-full text-xs py-1.5 rounded border flex items-center justify-center transition-all ${
                    bgRemoved 
                    ? 'bg-cyan-950/30 border-cyan-800 text-cyan-300' 
                    : 'bg-gray-800 border-gray-700 text-gray-400 hover:bg-gray-750'
                }`}
             >
                 {isRemovingBackground ? (
                     <span className="animate-pulse">Processing...</span>
                 ) : (
                    <>
                        <Eraser className="w-3 h-3 mr-1.5" />
                        {bgRemoved ? 'Background Removed' : 'Remove Background'}
                    </>
                 )}
             </button>
        )}
      </div>

      {/* List Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-2">
         <div className="flex flex-col space-y-2">
             {frames.map((frame, idx) => {
                 const isSelected = selectedIds.has(idx);
                 const padIndex = String(idx + 1).padStart(3, '0');
                 const displayName = `${prefix}_${padIndex}`;

                 return (
                     <div 
                        key={frame.id} 
                        className={`
                            group flex items-center p-2 rounded-lg border transition-all cursor-pointer
                            ${isSelected ? 'bg-cyan-900/10 border-cyan-500/30' : 'bg-[#161b22] border-gray-800 hover:border-gray-700'}
                        `}
                        onClick={() => toggleSelection(idx)}
                     >
                         <div className={`mr-3 text-gray-600 ${isSelected ? 'text-cyan-400' : 'group-hover:text-gray-500'}`}>
                             {isSelected ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                         </div>

                         {/* Thumbnail */}
                         <div className="w-10 h-10 bg-gray-900 rounded border border-gray-800 flex items-center justify-center overflow-hidden mr-3 relative">
                             <img 
                                src={frame.dataUrl} 
                                className="max-w-full max-h-full object-contain pixelated"
                                alt="thumb"
                             />
                         </div>

                         {/* Info */}
                         <div className="flex-1 min-w-0">
                             <div className="text-sm text-gray-300 font-mono truncate">{displayName}</div>
                             <div className="text-[10px] text-gray-500 font-mono">
                                 {frame.width}×{frame.height}px
                             </div>
                         </div>

                         {/* Actions */}
                         <button 
                             onClick={(e) => { e.stopPropagation(); onDelete([idx]); }}
                             className="p-1.5 text-gray-600 hover:text-red-400 hover:bg-red-950/30 rounded opacity-0 group-hover:opacity-100 transition-all"
                             title="Delete Frame"
                         >
                             <Trash2 className="w-3.5 h-3.5" />
                         </button>
                     </div>
                 );
             })}
         </div>
      </div>
    </div>
  );
};
