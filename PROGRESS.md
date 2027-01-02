# Edit-X Video Studio — Progress & Memory

**Repository:** `roshanguptaking456-star/Edit-x`  
**Live URL:** `https://edit-x.vercel.app/`  
**Last Updated:** 2027-01-02

## Completed Features

### 1. Core Editor (CapCut-style)
- Multi-track Timeline (`Visual`, `Text & Captions`, `Stickers & Emojis`, `Audio & Voice`) with stacked non-overlapping lanes, clickable ruler, playhead, Zoom In/Out, Split, Reorder, Duplicate, Trim In/Out, Delete, Undo/Redo, Spacebar Play/Pause.
- Clip Transform: Rotate (`90°`), Flip Horizontal/Vertical, Fit/Fill Crop toggle, Zoom/Scale (`0.5x–2.5x`), Opacity, Reset Transform, Freeze Current Frame.
- **Chroma Key (Green Screen Removal)**: Real-time canvas color keying (key color picker + strength slider) during export.
- Text & Captions: 5 Style Presets (*Neon Glow, YouTube Title, Subtitle Pill, Breaking News, Minimal Serif*), Bold/Italic, Left/Center/Right align, Stroke/Outline width & color, Opacity, 10 Animations, Drag-to-Position on preview stage.
- Stickers & Emojis: 4 emoji categories + Graphic Badges (*SUBSCRIBE, NEW, HOT, 50% OFF, LIVE*, etc.), Flip H, Opacity, Rotate, Size, Animations.
- Effects & Color Grading: 9 Filter Presets + Brightness, Contrast, Saturation, Hue Rotate, Blur, Vignette.
- Transitions & Speed: Fade, Zoom, Slide Left, Slide Right, Flash + `0.5x–2x` speed.
- Audio & Voice: Audio upload, Mic Voiceover Recorder, Built-in Web Audio SFX & Synth Loop, TTS preview, Fade In/Out (1s), Audio Speed, Duplicate.
- **Free Live Speech-to-Text Auto-Captions**: Browser Web Speech API (`en-US`, `hi-IN`, `ne-NP`) converts live voice to timed timeline captions.

### 2. Real AI Integration & MCP
- **BYO-AI API Connector (`/api/ai`)**: Supports OpenAI (ChatGPT), Anthropic (Claude), Google (Gemini), xAI (Grok), OpenRouter, Groq, and Custom/Ollama.
  - Strict format validation (`sk-`, `sk-ant-`, `AIza`, `xai-`, `sk-or-`, `gsk_`).
  - Real upstream verification (`mode: "verify"` hits `/models` endpoint) — arbitrary text is rejected.
- **MCP Server (`/api/mcp` & `/api/mcp/poll`)**: Full JSON-RPC 2.0 HTTP MCP server with 8 tools (`get_project_state`, `set_aspect_ratio`, `apply_filter`, `apply_transition`, `set_playback_speed`, `add_text_layer`, `add_sticker_layer`, `generate_storyboard_scenes`) + Live Sync polling and copyable `mcp.json` config.
- **Web AI Bridge (No Key Mode)**: Copy prompt with live timeline JSON → paste into ChatGPT/Claude/Gemini/Grok/Antigravity → paste JSON reply to apply edits.

### 3. Storage & Export
- **IndexedDB Auto-Save (`src/utils/projectStorage.ts`)**: Persists projects + uploaded video/image/audio blobs across reloads.
- **Project Backup (`.editx.json`)**: Export/Import project JSON for cross-device backup & manual sharing.
- **Export (`src/utils/exportVideo.ts`)**: `720p` / `1080p` / `4K`, `24` / `30` / `60 fps`, **Auto MP4/WebM** hardware codec detection + **Save Frame Snapshot (PNG)**.
- Dashboard (`src/app/page.tsx`): Projects, 6 Templates, Brand Kit.

## What Still Needs User Setup / Next Chat
1. **Free Stock Video/Music Library (Pexels / Pixabay API)**: Needs user's free API key from `pexels.com/api` (or `pixabay.com/api`).
2. **Real-Time Cloud Collaboration & Cross-Device Sync**: Needs free Supabase / Firebase project credentials.
3. **Direct YouTube / TikTok / Instagram Auto-Publish**: Needs OAuth Client IDs & app review from Google/TikTok/Meta.
4. **GPU-only Features (Paid/Server Required)**: Sora/Veo AI Text-to-Video, server Whisper, AI Lip-Sync/Avatars/Voice Cloning, Neural Background Matting, Motion Tracking/Stabilization, Stem Separation, Optical Flow Slow-Mo.
