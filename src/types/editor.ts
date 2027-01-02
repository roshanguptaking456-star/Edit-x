export type AspectRatio = "16:9" | "9:16" | "1:1" | "4:5";

export type ExportResolution = "720p" | "1080p" | "4k";
export type ExportFps = 24 | 30 | 60;
export type ExportFormat = "auto" | "mp4" | "webm";

export interface ChromaKeyConfig {
  enabled: boolean;
  color: string; // hex e.g. #00ff00
  similarity: number; // 10 - 150
}

export type FilterPreset =
  | "none"
  | "warm"
  | "vintage"
  | "grayscale"
  | "bright"
  | "cool"
  | "cyberpunk"
  | "cinematic"
  | "dramatic";

export type TransitionType =
  | "none"
  | "fade"
  | "zoom"
  | "slide-left"
  | "slide-right"
  | "flash";

export type LayerAnimation =
  | "none"
  | "fade-in"
  | "pop"
  | "slide-up"
  | "slide-left"
  | "pulse"
  | "bounce"
  | "spin"
  | "float"
  | "typewriter";

export interface ColorAdjustments {
  brightness: number; // 50 - 150 (100 default)
  contrast: number; // 50 - 150 (100 default)
  saturation: number; // 0 - 200 (100 default)
  blur: number; // 0 - 10 (0 default)
  vignette: number; // 0 - 100 (0 default)
  hue?: number; // -180 to 180 (0 default)
}

export interface ClipTransform {
  scale: number; // 0.5 - 2.5 (1 default)
  rotation: number; // -180 to 180 (0 default)
  flipX: boolean;
  flipY: boolean;
  opacity: number; // 0 - 1 (1 default)
  fitMode: "contain" | "cover";
}

export interface MediaClip {
  id: string;
  name: string;
  type: "video" | "image" | "color";
  url: string;
  bgGradient?: string;
  duration: number; // seconds
  trimStart: number;
  trimEnd: number;
  volume: number; // 0 - 1
  muted: boolean;
  speed: number; // 0.5 - 2
  filter: FilterPreset;
  adjustments: ColorAdjustments;
  transition: TransitionType;
  transform?: ClipTransform;
  chromaKey?: ChromaKeyConfig;
}

export interface TextLayer {
  id: string;
  text: string;
  x: number; // 0 - 100 percentage
  y: number; // 0 - 100 percentage
  fontSize: number;
  color: string;
  bgColor: string;
  fontFamily: "sans" | "serif" | "mono" | "impact";
  bold: boolean;
  italic?: boolean;
  align?: "left" | "center" | "right";
  strokeColor?: string;
  strokeWidth?: number; // 0 - 6
  animation: LayerAnimation;
  startTime: number;
  endTime: number;
  rotation: number;
  opacity: number;
}

export interface StickerLayer {
  id: string;
  content: string;
  kind: "emoji" | "badge";
  x: number; // 0 - 100 percentage
  y: number; // 0 - 100 percentage
  size: number;
  rotation: number;
  flipX?: boolean;
  opacity: number;
  bgColor?: string;
  textColor?: string;
  animation: LayerAnimation;
  startTime: number;
  endTime: number;
}

export interface AudioTrackItem {
  id: string;
  name: string;
  url: string;
  source: "upload" | "voiceover" | "sfx" | "tts";
  volume: number; // 0 - 1
  muted: boolean;
  startTime: number;
  duration: number;
  fadeIn?: boolean;
  fadeOut?: boolean;
  speed?: number; // 0.5 - 2
}

export interface ProjectItem {
  id: string;
  name: string;
  aspectRatio: AspectRatio;
  updatedAt: string;
  gradient: string;
  templateId?: string;
}

export interface EditorTemplate {
  id: string;
  name: string;
  category: string;
  aspectRatio: AspectRatio;
  duration: number;
  gradient: string;
  description: string;
  filter: FilterPreset;
  transition: TransitionType;
  texts: Omit<TextLayer, "id">[];
  stickers: Omit<StickerLayer, "id">[];
}

export interface BrandKit {
  brandName: string;
  primaryColor: string;
  accentColor: string;
  watermarkText: string;
}

export type AiProviderId =
  | "openai"
  | "anthropic"
  | "gemini"
  | "xai"
  | "openrouter"
  | "groq"
  | "custom";

export interface AiConnectionConfig {
  provider: AiProviderId;
  apiKey: string;
  model: string;
  baseUrl?: string;
  verified?: boolean;
  verifiedAt?: string;
}
