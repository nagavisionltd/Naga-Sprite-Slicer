import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { SpriteUpload } from './components/SpriteUpload';
import { AnalysisCanvas } from './components/AnalysisCanvas';
import { ResultsPanel } from './components/ResultsPanel';
import { analyzeSpriteMetadata, generatePythonScript } from './services/gemini';
import { fileToBase64, loadImageDimensions, sliceImage, detectSpritesAlgorithmically, generateZipBlob } from './utils/spriteUtils';
import { AppState, SpriteSheetData, SpriteFrame, AnalysisMetadata } from './types';
import { Loader2, AlertCircle, CheckCircle2, Download, FileJson, RefreshCw, Archive, BrainCircuit } from 'lucide-react';

export default function App() {
  const [state, setState] = useState<AppState>(AppState.IDLE);
  const [spriteData, setSpriteData] = useState<SpriteSheetData | null>(null);
  const [frames, setFrames] = useState<SpriteFrame[]>([]);
  const [metadata, setMetadata] = useState<AnalysisMetadata | null>(null);
  const [detectedBgColor, setDetectedBgColor] = useState<{r:number, g:number, b:number} | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [namingPrefix, setNamingPrefix] = useState("sprite");
  const [isProcessingBg, setIsProcessingBg] = useState(false);

  // Auto-set prefix from metadata
  useEffect(() => {
    if (metadata?.name) {
      const safeName = metadata.name.trim().replace(/[^a-z0-9]+/gi, '_').toLowerCase().replace(/^_+|_+$/g, '');
      if (safeName) setNamingPrefix(safeName);
    } else if (spriteData) {
       const namePart = spriteData.file.name.split('.')[0].replace(/[^a-z0-9]+/gi, '_').toLowerCase();
       setNamingPrefix(namePart || "sprite");
    }
  }, [metadata, spriteData]);

  const handleFileSelect = async (file: File) => {
    try {
      setState(AppState.IDLE);
      setFrames([]);
      setMetadata(null);
      setDetectedBgColor(null);
      setError(null);
      
      const imageUrl = URL.createObjectURL(file);
      const dims = await loadImageDimensions(imageUrl);
      
      setSpriteData({
        file,
        imageUrl,
        width: dims.width,
        height: dims.height
      });
    } catch (err) {
      setError("Failed to load image.");
    }
  };

  const runAnalysis = async () => {
    if (!spriteData) return;
    
    setState(AppState.ANALYZING);
    setError(null);
    
    try {
      const base64 = await fileToBase64(spriteData.file);
      const aiMetadata = await analyzeSpriteMetadata(base64);
      setMetadata(aiMetadata);
      
      const { boxes, detectedBgColor: color } = await detectSpritesAlgorithmically(spriteData.imageUrl, aiMetadata.backgroundColor);
      setDetectedBgColor(color);
      
      if (!boxes || boxes.length === 0) {
        throw new Error("No sprites detected. Try checking if the background color is consistent.");
      }

      const slicedFrames = await sliceImage(spriteData.imageUrl, boxes, false);
      
      setFrames(slicedFrames);
      setState(AppState.SUCCESS);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An error occurred during analysis.");
      setState(AppState.ERROR);
    }
  };

  const handleDeleteFrames = (indicesToRemove: number[]) => {
      // Filter out frames that match the indices
      const set = new Set(indicesToRemove);
      const newFrames = frames.filter((_, idx) => !set.has(idx));
      setFrames(newFrames);
  };

  const handleDownloadAll = async () => {
      if (frames.length === 0) return;
      const blob = await generateZipBlob(frames, namingPrefix);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${namingPrefix}_sprites.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
      if (frames.length === 0) return;
      const exportData = frames.map((f, i) => ({
        ...f,
        filename: `${namingPrefix}_${String(i + 1).padStart(3, '0')}.png`
      }));
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportData, null, 2));
      const downloadAnchorNode = document.createElement('a');
      downloadAnchorNode.setAttribute("href", dataStr);
      downloadAnchorNode.setAttribute("download", `${namingPrefix}_data.json`);
      document.body.appendChild(downloadAnchorNode);
      downloadAnchorNode.click();
      downloadAnchorNode.remove();
  };
  
  const handleReset = () => {
      setSpriteData(null);
      setFrames([]);
      setMetadata(null);
      setState(AppState.IDLE);
  };

  const handleToggleBackgroundRemove = async (remove: boolean) => {
    if (!spriteData || frames.length === 0) return;
    
    setIsProcessingBg(true);
    try {
        const boxes = frames.map(({ x, y, width, height }) => ({ x, y, width, height }));
        const slicedFrames = await sliceImage(
            spriteData.imageUrl, 
            boxes, 
            remove, 
            detectedBgColor || undefined
        );
        setFrames(slicedFrames);
    } catch (e) {
        console.error("Failed to re-process background", e);
    } finally {
        setIsProcessingBg(false);
    }
  };

  return (
    <div className="h-screen flex flex-col font-sans bg-[#0d1117] text-gray-100 overflow-hidden">
      <Header />

      {/* Main Layout */}
      {spriteData ? (
          <>
            {/* Toolbar */}
            <div className="h-16 border-b border-gray-800 bg-[#0d1117] flex items-center justify-between px-6 shrink-0">
                <div className="flex items-center space-x-6">
                    {state === AppState.SUCCESS && (
                         <div className="flex items-center space-x-2 px-3 py-1.5 rounded-full bg-cyan-950/30 border border-cyan-900/50">
                             <CheckCircle2 className="w-4 h-4 text-cyan-400" />
                             <span className="text-sm text-cyan-200 font-medium">{frames.length} frames detected</span>
                         </div>
                    )}
                    {state === AppState.ANALYZING && (
                        <div className="flex items-center space-x-2 text-indigo-400">
                             <Loader2 className="w-4 h-4 animate-spin" />
                             <span className="text-sm">Analyzing sprite sheet...</span>
                        </div>
                    )}
                    <span className="text-sm text-gray-400 font-mono truncate max-w-[300px]">
                        {spriteData.file.name}
                    </span>
                </div>
                
                <div className="flex items-center space-x-3">
                     <button
                        onClick={handleDownloadAll}
                        disabled={state !== AppState.SUCCESS}
                        className="bg-cyan-500 hover:bg-cyan-400 text-black px-4 py-2 rounded text-sm font-bold flex items-center transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                     >
                         <Download className="w-4 h-4 mr-2" />
                         DOWNLOAD ALL FRAMES
                     </button>
                     <button
                        onClick={handleExportJson}
                        disabled={state !== AppState.SUCCESS}
                        className="border border-gray-700 hover:border-gray-500 text-gray-300 px-4 py-2 rounded text-sm font-medium flex items-center transition-colors disabled:opacity-50"
                     >
                         <FileJson className="w-4 h-4 mr-2" />
                         EXPORT JSON
                     </button>
                     <button
                        onClick={handleReset}
                        className="border border-gray-700 hover:border-gray-500 text-gray-300 px-4 py-2 rounded text-sm font-medium flex items-center transition-colors"
                     >
                         <RefreshCw className="w-4 h-4 mr-2" />
                         NEW SHEET
                     </button>
                </div>
            </div>

            {/* Split View */}
            <div className="flex-1 flex min-h-0">
                {/* Canvas Area */}
                <div className="flex-1 bg-[#0d1117] relative flex flex-col">
                    {state === AppState.ANALYZING || state === AppState.SUCCESS ? (
                        <AnalysisCanvas 
                            imageUrl={spriteData.imageUrl}
                            boxes={frames}
                            width={spriteData.width}
                            height={spriteData.height}
                        />
                    ) : (
                         <div className="w-full h-full flex items-center justify-center">
                            <button
                                onClick={runAnalysis}
                                className="bg-indigo-600 hover:bg-indigo-500 text-white px-8 py-4 rounded-xl text-lg font-medium shadow-2xl flex items-center transition-all hover:scale-105"
                            >
                                <BrainCircuit className="w-6 h-6 mr-3" />
                                Start Analysis
                            </button>
                         </div>
                    )}
                </div>

                {/* Sidebar */}
                <div className="w-80 lg:w-96 shrink-0 h-full">
                    {state === AppState.SUCCESS && (
                         <ResultsPanel 
                            frames={frames}
                            prefix={namingPrefix}
                            onPrefixChange={setNamingPrefix}
                            onDelete={handleDeleteFrames}
                            onToggleBackgroundRemove={handleToggleBackgroundRemove}
                            canRemoveBackground={!!detectedBgColor}
                            isRemovingBackground={isProcessingBg}
                         />
                    )}
                </div>
            </div>
          </>
      ) : (
        /* Empty State */
        <div className="flex-1 flex flex-col justify-center items-center p-8">
             <div className="max-w-2xl w-full">
                <div className="text-center mb-10">
                    <h2 className="text-4xl font-extrabold text-white mb-4 tracking-tight">
                        SpriteSlicer
                    </h2>
                    <p className="text-gray-400 text-lg">
                      Upload a sprite sheet. AI will analyze it, CV will slice it.
                    </p>
                </div>
                <SpriteUpload onFileSelect={handleFileSelect} />
             </div>
        </div>
      )}

      {error && (
        <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 bg-red-900/90 border border-red-500 text-white px-6 py-3 rounded-full shadow-2xl flex items-center backdrop-blur-md">
            <AlertCircle className="w-5 h-5 mr-3" />
            <span>{error}</span>
        </div>
      )}
    </div>
  );
}
