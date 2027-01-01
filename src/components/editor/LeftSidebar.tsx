"use client";

import { useRef, useState } from "react";
import {
  ANIMATION_PRESETS,
  BADGE_STICKERS,
  EDITOR_TEMPLATES,
  EMOJI_CATEGORIES,
  FILTER_PRESETS,
  TRANSITION_PRESETS,
} from "@/data/presets";
import {
  ColorAdjustments,
  EditorTemplate,
  FilterPreset,
  LayerAnimation,
  MediaClip,
  TransitionType,
} from "@/types/editor";
import { BUILTIN_SOUNDS, BuiltinSoundId, generateBuiltinSound } from "@/utils/audioSynth";
import { AiEditPlan, TimelineSummary } from "@/utils/aiEngine";
import { AspectRatio } from "@/types/editor";
import AiCopilotPanel from "./AiCopilotPanel";
import {
  Bot,
  Film,
  LayoutTemplate,
  Type,
  Smile,
  Sparkles,
  Wand2,
  Music,
  Mic,
  Square,
  Upload,
  Plus,
  Volume2,
} from "lucide-react";

export type EditorTab =
  | "AI Studio"
  | "Media"
  | "Templates"
  | "Text"
  | "Stickers"
  | "Animations"
  | "Effects"
  | "Audio";

interface LeftSidebarProps {
  activeTab: EditorTab;
  onTabChange: (tab: EditorTab) => void;
  aspectRatio: AspectRatio;
  timelineSummary: TimelineSummary;
  clips: MediaClip[];
  activeClip: MediaClip | null;
  onUploadMedia: (files: FileList | null) => void;
  onAddColorSlide: () => void;
  onApplyTemplate: (template: EditorTemplate) => void;
  onApplyAiPlan: (plan: AiEditPlan) => void;
  onGenerateCaptions: (script: string) => void;
  onAddText: (text: string, fontFamily: "sans" | "serif" | "mono" | "impact", color: string, bgColor: string, anim: LayerAnimation) => void;
  onAddSticker: (content: string, kind: "emoji" | "badge", bgColor?: string, textColor?: string) => void;
  onUpdateClip: (id: string, patch: Partial<MediaClip>) => void;
  onUploadAudio: (files: FileList | null) => void;
  onAddAudioFromBlob: (name: string, url: string, duration: number, source: "voiceover" | "sfx") => void;
}

const TABS: { id: EditorTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "AI Studio", label: "AI Studio", icon: Bot },
  { id: "Media", label: "Media", icon: Film },
  { id: "Templates", label: "Templates", icon: LayoutTemplate },
  { id: "Text", label: "Text", icon: Type },
  { id: "Stickers", label: "Stickers", icon: Smile },
  { id: "Animations", label: "Animate", icon: Sparkles },
  { id: "Effects", label: "Effects", icon: Wand2 },
  { id: "Audio", label: "Audio", icon: Music },
];

export default function LeftSidebar({
  activeTab,
  onTabChange,
  aspectRatio,
  timelineSummary,
  clips,
  activeClip,
  onUploadMedia,
  onAddColorSlide,
  onApplyTemplate,
  onApplyAiPlan,
  onGenerateCaptions,
  onAddText,
  onAddSticker,
  onUpdateClip,
  onUploadAudio,
  onAddAudioFromBlob,
}: LeftSidebarProps) {
  // Text form state
  const [newText, setNewText] = useState("Your Headline Here");
  const [textFont, setTextFont] = useState<"sans" | "serif" | "mono" | "impact">("sans");
  const [textColor, setTextColor] = useState("#ffffff");
  const [textBg, setTextBg] = useState("transparent");
  const [textAnim, setTextAnim] = useState<LayerAnimation>("pop");

  // Voiceover recorder state
  const [recording, setRecording] = useState(false);
  const [recError, setRecError] = useState("");
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const recStartRef = useRef<number>(0);

  // TTS state
  const [ttsText, setTtsText] = useState("");

  async function toggleVoiceRecording() {
    setRecError("");
    if (recording && mediaRecRef.current) {
      mediaRecRef.current.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      recStartRef.current = Date.now();

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: "audio/webm" });
        const url = URL.createObjectURL(blob);
        const dur = Math.max(1, (Date.now() - recStartRef.current) / 1000);
        onAddAudioFromBlob(`Voiceover ${new Date().toLocaleTimeString()}`, url, dur, "voiceover");
      };

      mediaRecRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setRecError("Microphone access denied or unavailable.");
    }
  }

  async function addBuiltinSfx(id: BuiltinSoundId, name: string) {
    const { url, duration } = await generateBuiltinSound(id);
    onAddAudioFromBlob(name, url, duration, "sfx");
  }

  function speakPreview() {
    if (!ttsText.trim() || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(ttsText);
    window.speechSynthesis.speak(utter);
  }

  return (
    <aside className="flex flex-col border-b border-white/10 bg-[#10131e] lg:flex-row lg:border-b-0 lg:border-r">
      {/* Icon Rail */}
      <nav className="flex gap-1 overflow-x-auto border-b border-white/10 p-2 lg:w-20 lg:flex-col lg:border-b-0 lg:border-r">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`flex shrink-0 flex-col items-center justify-center gap-1 rounded-xl px-3 py-2.5 text-[11px] font-medium transition ${
                active
                  ? "bg-violet-600/25 text-violet-300"
                  : "text-gray-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Active Panel Content (Visible on BOTH mobile & desktop!) */}
      <div className="max-h-[340px] flex-1 overflow-y-auto p-4 lg:max-h-none lg:w-64">
        <h3 className="mb-3 text-sm font-semibold text-white">{activeTab}</h3>

        {activeTab === "AI Studio" && (
          <AiCopilotPanel
            aspectRatio={aspectRatio}
            timelineSummary={timelineSummary}
            onApplyAiPlan={onApplyAiPlan}
            onGenerateCaptions={onGenerateCaptions}
          />
        )}

        {activeTab === "Media" && (
          <div className="space-y-3">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-violet-400/40 bg-violet-500/5 p-4 text-center transition hover:bg-violet-500/10">
              <Upload className="mb-1.5 h-6 w-6 text-violet-300" />
              <span className="text-xs font-semibold">Import Video / Image</span>
              <span className="mt-0.5 text-[11px] text-gray-400">MP4, WebM, PNG, JPG</span>
              <input
                type="file"
                accept="video/*,image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  onUploadMedia(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>

            <button
              onClick={onAddColorSlide}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 py-2.5 text-xs font-medium text-gray-200 hover:bg-white/10"
            >
              <Plus className="h-3.5 w-3.5" /> Add Gradient Slide
            </button>

            <div className="pt-2">
              <div className="mb-2 flex justify-between text-[11px] text-gray-400">
                <span>Clips in Timeline</span>
                <span>{clips.length}</span>
              </div>
              <div className="space-y-1.5">
                {clips.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-2 text-xs"
                  >
                    <span className="truncate font-medium">{c.name}</span>
                    <span className="ml-2 shrink-0 text-[10px] text-gray-400">
                      {(c.trimEnd - c.trimStart).toFixed(1)}s
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === "Templates" && (
          <div className="space-y-2.5">
            <p className="text-[11px] text-gray-400">
              1-click ready-made designs with animations & stickers.
            </p>
            {EDITOR_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                onClick={() => onApplyTemplate(tpl)}
                className="group w-full overflow-hidden rounded-xl border border-white/10 bg-white/[0.03] text-left transition hover:border-violet-400/60"
              >
                <div
                  className="flex h-16 items-end justify-between p-2.5"
                  style={{ background: tpl.gradient }}
                >
                  <span className="rounded bg-black/50 px-1.5 py-0.5 text-[10px] font-semibold">
                    {tpl.aspectRatio}
                  </span>
                  <span className="rounded bg-violet-600/80 px-1.5 py-0.5 text-[10px] opacity-0 transition group-hover:opacity-100">
                    Apply
                  </span>
                </div>
                <div className="p-2.5">
                  <div className="text-xs font-semibold text-white">{tpl.name}</div>
                  <div className="mt-0.5 text-[11px] text-gray-400 line-clamp-2">
                    {tpl.description}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {activeTab === "Text" && (
          <div className="space-y-3">
            <textarea
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              rows={2}
              placeholder="Enter text..."
              className="w-full rounded-xl border border-white/10 bg-[#171b29] p-2.5 text-xs outline-none focus:border-violet-500"
            />
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[11px] text-gray-400">Font</label>
                <select
                  value={textFont}
                  onChange={(e) => setTextFont(e.target.value as typeof textFont)}
                  className="w-full rounded-lg border border-white/10 bg-[#171b29] p-2 text-xs outline-none"
                >
                  <option value="sans">Modern Sans</option>
                  <option value="impact">Bold Impact</option>
                  <option value="serif">Classic Serif</option>
                  <option value="mono">Tech Mono</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-gray-400">Animation</label>
                <select
                  value={textAnim}
                  onChange={(e) => setTextAnim(e.target.value as LayerAnimation)}
                  className="w-full rounded-lg border border-white/10 bg-[#171b29] p-2 text-xs outline-none"
                >
                  {ANIMATION_PRESETS.map((a) => (
                    <option key={a.value} value={a.value}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[11px] text-gray-400">Text Color</label>
                <input
                  type="color"
                  value={textColor}
                  onChange={(e) => setTextColor(e.target.value)}
                  className="h-8 w-full cursor-pointer rounded bg-transparent"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-gray-400">Background</label>
                <select
                  value={textBg}
                  onChange={(e) => setTextBg(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-[#171b29] p-2 text-xs outline-none"
                >
                  <option value="transparent">None</option>
                  <option value="rgba(0,0,0,0.65)">Dark Pill</option>
                  <option value="#7c3aed">Violet</option>
                  <option value="#dc2626">Red</option>
                  <option value="#eab308">Yellow</option>
                </select>
              </div>
            </div>

            <button
              onClick={() => {
                if (!newText.trim()) return;
                onAddText(newText.trim(), textFont, textColor, textBg, textAnim);
              }}
              className="w-full rounded-xl bg-violet-600 py-2.5 text-xs font-semibold hover:bg-violet-500"
            >
              + Add Text Layer
            </button>
          </div>
        )}

        {activeTab === "Stickers" && (
          <div className="space-y-4">
            <div>
              <div className="mb-2 text-[11px] font-semibold text-gray-400">
                Graphic Badges
              </div>
              <div className="flex flex-wrap gap-1.5">
                {BADGE_STICKERS.map((b) => (
                  <button
                    key={b.content}
                    onClick={() => onAddSticker(b.content, "badge", b.bgColor, b.textColor)}
                    style={{ backgroundColor: b.bgColor, color: b.textColor }}
                    className="rounded-lg px-2.5 py-1 text-[11px] font-black shadow transition hover:scale-105"
                  >
                    {b.content}
                  </button>
                ))}
              </div>
            </div>

            {EMOJI_CATEGORIES.map((cat) => (
              <div key={cat.label}>
                <div className="mb-1.5 text-[11px] font-semibold text-gray-400">
                  {cat.label}
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {cat.items.map((emoji) => (
                    <button
                      key={emoji}
                      onClick={() => onAddSticker(emoji, "emoji")}
                      className="rounded-lg border border-white/10 bg-white/[0.03] py-2 text-xl transition hover:scale-110 hover:bg-white/10"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "Animations" && (
          <div className="space-y-4">
            {!activeClip ? (
              <p className="text-xs text-gray-400">
                Add or select a clip to configure transitions & speed.
              </p>
            ) : (
              <>
                <div>
                  <div className="mb-2 text-[11px] font-semibold text-gray-400">
                    Clip Intro Transition
                  </div>
                  <div className="space-y-1.5">
                    {TRANSITION_PRESETS.map((tr) => (
                      <button
                        key={tr.value}
                        onClick={() =>
                          onUpdateClip(activeClip.id, { transition: tr.value as TransitionType })
                        }
                        className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs ${
                          activeClip.transition === tr.value
                            ? "border-violet-400 bg-violet-500/20 text-white"
                            : "border-white/10 bg-white/[0.03] text-gray-300 hover:bg-white/10"
                        }`}
                      >
                        <span className="font-medium">{tr.name}</span>
                        <span className="text-[10px] text-gray-400">{tr.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 flex justify-between text-[11px] text-gray-400">
                    <span>Playback Speed</span>
                    <span className="font-mono text-white">{activeClip.speed}x</span>
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[0.5, 1, 1.5, 2].map((sp) => (
                      <button
                        key={sp}
                        onClick={() => onUpdateClip(activeClip.id, { speed: sp })}
                        className={`rounded-lg border py-1.5 text-xs ${
                          activeClip.speed === sp
                            ? "border-violet-400 bg-violet-600/30 text-white"
                            : "border-white/10 bg-white/5 text-gray-300"
                        }`}
                      >
                        {sp}x
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === "Effects" && (
          <div className="space-y-4">
            {!activeClip ? (
              <p className="text-xs text-gray-400">
                Add or select a clip to apply filters & color grading.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-1.5">
                  {FILTER_PRESETS.map((f) => (
                    <button
                      key={f.value}
                      onClick={() =>
                        onUpdateClip(activeClip.id, { filter: f.value as FilterPreset })
                      }
                      className={`rounded-lg border p-2 text-left text-[11px] transition ${
                        activeClip.filter === f.value
                          ? "border-violet-400 bg-violet-500/20 text-white"
                          : "border-white/10 bg-white/[0.03] text-gray-300 hover:bg-white/10"
                      }`}
                    >
                      <div className={`mb-1 h-4 w-full rounded ${f.previewClass}`} />
                      {f.name}
                    </button>
                  ))}
                </div>

                <div className="space-y-2.5 border-t border-white/10 pt-3">
                  <div className="text-[11px] font-semibold text-gray-400">
                    Manual Adjustments
                  </div>
                  {(
                    [
                      { key: "brightness", label: "Brightness", min: 50, max: 150 },
                      { key: "contrast", label: "Contrast", min: 50, max: 150 },
                      { key: "saturation", label: "Saturation", min: 0, max: 200 },
                      { key: "hue", label: "Hue Rotate", min: -180, max: 180 },
                      { key: "blur", label: "Blur", min: 0, max: 10 },
                      { key: "vignette", label: "Vignette", min: 0, max: 100 },
                    ] as { key: keyof ColorAdjustments; label: string; min: number; max: number }[]
                  ).map((slider) => (
                    <div key={slider.key}>
                      <div className="flex justify-between text-[11px] text-gray-400">
                        <span>{slider.label}</span>
                        <span>{activeClip.adjustments[slider.key]}</span>
                      </div>
                      <input
                        type="range"
                        min={slider.min}
                        max={slider.max}
                        value={activeClip.adjustments[slider.key]}
                        onChange={(e) =>
                          onUpdateClip(activeClip.id, {
                            adjustments: {
                              ...activeClip.adjustments,
                              [slider.key]: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full accent-violet-500"
                      />
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === "Audio" && (
          <div className="space-y-4">
            {/* Upload Audio */}
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-emerald-400/40 bg-emerald-500/5 p-3.5 text-center hover:bg-emerald-500/10">
              <Upload className="mb-1 h-5 w-5 text-emerald-300" />
              <span className="text-xs font-semibold">Import Audio / Music</span>
              <span className="text-[10px] text-gray-400">MP3, WAV, M4A</span>
              <input
                type="file"
                accept="audio/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  onUploadAudio(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>

            {/* Mic Voiceover */}
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <div className="mb-2 text-[11px] font-semibold text-gray-300">
                Record Voiceover (Mic)
              </div>
              <button
                onClick={toggleVoiceRecording}
                className={`flex w-full items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold ${
                  recording
                    ? "animate-pulse bg-rose-600 text-white"
                    : "bg-emerald-600 text-white hover:bg-emerald-500"
                }`}
              >
                {recording ? (
                  <>
                    <Square className="h-3.5 w-3.5" /> Stop & Add Voiceover
                  </>
                ) : (
                  <>
                    <Mic className="h-3.5 w-3.5" /> Start Recording
                  </>
                )}
              </button>
              {recError && <p className="mt-1.5 text-[11px] text-rose-400">{recError}</p>}
            </div>

            {/* Built-in SFX & Loops */}
            <div>
              <div className="mb-2 text-[11px] font-semibold text-gray-400">
                Built-in SFX & Loops
              </div>
              <div className="space-y-1.5">
                {BUILTIN_SOUNDS.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => addBuiltinSfx(s.id, s.name)}
                    className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-2 text-left text-xs hover:bg-white/10"
                  >
                    <span className="truncate">{s.name}</span>
                    <span className="ml-2 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-300">
                      + {s.category}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Quick AI Voice Preview */}
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-gray-300">
                <Volume2 className="h-3.5 w-3.5 text-violet-300" /> AI Voiceover Preview
              </div>
              <input
                value={ttsText}
                onChange={(e) => setTtsText(e.target.value)}
                placeholder="Type script to test voice..."
                className="mb-2 w-full rounded-lg border border-white/10 bg-[#171b29] px-2.5 py-1.5 text-xs outline-none"
              />
              <button
                onClick={speakPreview}
                disabled={!ttsText.trim()}
                className="w-full rounded-lg border border-violet-400/30 bg-violet-500/15 py-1.5 text-xs font-medium text-violet-200 hover:bg-violet-500/25 disabled:opacity-40"
              >
                Speak Preview
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
