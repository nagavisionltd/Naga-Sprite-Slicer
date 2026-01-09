export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
  label?: string;
}

export interface SpriteFrame extends BoundingBox {
  id: string;
  dataUrl?: string; // The sliced image data
}

export interface AnalysisMetadata {
  name: string;
  backgroundColor: string; // "transparent" or hex
  description: string;
}

export interface AnalysisResult {
  frames: SpriteFrame[];
  metadata: AnalysisMetadata;
}

export enum AppState {
  IDLE = 'IDLE',
  ANALYZING = 'ANALYZING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}

export interface SpriteSheetData {
  file: File;
  imageUrl: string;
  width: number;
  height: number;
}
