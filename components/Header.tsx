import React from 'react';
import { Scissors, Github } from 'lucide-react';

export const Header: React.FC = () => {
  return (
    <header className="border-b border-gray-800 bg-[#0d1117] h-14 flex items-center justify-between px-4 sm:px-6">
      <div className="flex items-center space-x-3">
        <div className="flex items-center justify-center w-8 h-8 rounded bg-cyan-500/10">
          <Scissors className="w-5 h-5 text-cyan-400" />
        </div>
        <div className="flex flex-col">
            <h1 className="text-lg font-bold text-white leading-none">
            SpriteSlicer
            </h1>
            <p className="text-[10px] text-gray-500 font-medium uppercase tracking-wider mt-0.5">
            AI-Powered Frame Detection
            </p>
        </div>
      </div>
      
      <div className="flex items-center space-x-4">
        <a href="#" className="text-gray-500 hover:text-white transition-colors">
          <Github className="w-5 h-5" />
        </a>
      </div>
    </header>
  );
};
