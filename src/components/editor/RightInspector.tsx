"use client";

import { ANIMATION_PRESETS } from "@/data/presets";
import {
  AspectRatio,
  AudioTrackItem,
  LayerAnimation,
  MediaClip,
  StickerLayer,
  TextLayer,
} from "@/types/editor";
import { Download, Trash2 } from "lucide-react";

interface RightInspectorProps {
  aspectRatio: AspectRatio;
  onAspectRatioChange: (ratio: AspectRatio) => void;
  totalDuration: number;
  selectedTarget: { type: "clip" | "text" | "sticker" | "audio"; id: string } | null;
  selectedClip: MediaClip | null;
  selectedText: TextLayer | null;
  selectedSticker: StickerLayer | null;
  selectedAudio: AudioTrackItem | null;
  onUpdateClip: (id: string, patch: Partial<MediaClip>) => void;
  onUpdateText: (id: string, patch: Partial<TextLayer>) => void;
  onUpdateSticker: (id: string, patch: Partial<StickerLayer>) => void;
  onUpdateAudio: (id: string, patch: Partial<AudioTrackItem>) => void;
  onDeleteTarget: (type: "clip" | "text" | "sticker" | "audio", id: string) => void;
  onExport: () => void;
  isExporting: boolean;
  exportProgress: number;
  canExport: boolean;
}

export default function RightInspector({
  aspectRatio,
  onAspectRatioChange,
  totalDuration,
  selectedTarget,
  selectedClip,
  selectedText,
  selectedSticker,
  selectedAudio,
  onUpdateClip,
  onUpdateText,
  onUpdateSticker,
  onUpdateAudio,
  onDeleteTarget,
  onExport,
  isExporting,
  exportProgress,
  canExport,
}: RightInspectorProps) {
  return (
    <aside className="flex flex-col justify-between border-t border-white/10 bg-[#10131e] p-4 lg:w-68 lg:border-l lg:border-t-0">
      <div className="space-y-5">
        <div>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
            Canvas & Project
          </h3>
          <label className="mb-1.5 block text-xs text-gray-400">Aspect Ratio</label>
          <select
            value={aspectRatio}
            onChange={(e) => onAspectRatioChange(e.target.value as AspectRatio)}
            className="w-full rounded-xl border border-white/10 bg-[#171b29] px-3 py-2 text-xs outline-none"
          >
            <option value="16:9">16:9 YouTube / Landscape</option>
            <option value="9:16">9:16 Reels / Shorts / TikTok</option>
            <option value="1:1">1:1 Instagram Square</option>
            <option value="4:5">4:5 Portrait Post</option>
          </select>
        </div>

        {/* Context-sensitive Inspector */}
        {selectedClip && selectedTarget?.type === "clip" && (
          <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-violet-300">Clip Properties</span>
              <button
                onClick={() => onDeleteTarget("clip", selectedClip.id)}
                className="text-rose-400 hover:text-rose-300"
                title="Delete clip"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="truncate text-xs text-gray-300">{selectedClip.name}</div>

            <div>
              <label className="flex justify-between text-[11px] text-gray-400">
                <span>Trim Start</span>
                <span>{selectedClip.trimStart.toFixed(1)}s</span>
              </label>
              <input
                type="range"
                min={0}
                max={Math.max(0.1, selectedClip.trimEnd - 0.5)}
                step={0.1}
                value={selectedClip.trimStart}
                onChange={(e) =>
                  onUpdateClip(selectedClip.id, { trimStart: Number(e.target.value) })
                }
                className="w-full accent-violet-500"
              />
            </div>

            <div>
              <label className="flex justify-between text-[11px] text-gray-400">
                <span>Trim End / Duration</span>
                <span>{selectedClip.trimEnd.toFixed(1)}s</span>
              </label>
              <input
                type="range"
                min={selectedClip.trimStart + 0.5}
                max={selectedClip.type === "video" ? selectedClip.duration : 30}
                step={0.1}
                value={selectedClip.trimEnd}
                onChange={(e) =>
                  onUpdateClip(selectedClip.id, { trimEnd: Number(e.target.value) })
                }
                className="w-full accent-violet-500"
              />
            </div>

            {selectedClip.type === "video" && (
              <div>
                <label className="flex justify-between text-[11px] text-gray-400">
                  <span>Video Volume</span>
                  <span>{Math.round(selectedClip.volume * 100)}%</span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={selectedClip.muted ? 0 : selectedClip.volume}
                  onChange={(e) =>
                    onUpdateClip(selectedClip.id, {
                      volume: Number(e.target.value),
                      muted: Number(e.target.value) === 0,
                    })
                  }
                  className="w-full accent-violet-500"
                />
              </div>
            )}
          </div>
        )}

        {selectedText && selectedTarget?.type === "text" && (
          <div className="space-y-3 rounded-xl border border-amber-400/20 bg-amber-500/5 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-amber-300">Text Properties</span>
              <button
                onClick={() => onDeleteTarget("text", selectedText.id)}
                className="text-rose-400 hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <input
              value={selectedText.text}
              onChange={(e) => onUpdateText(selectedText.id, { text: e.target.value })}
              className="w-full rounded-lg border border-white/10 bg-[#171b29] px-2.5 py-1.5 text-xs outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-gray-400">Size: {selectedText.fontSize}</label>
                <input
                  type="range"
                  min={14}
                  max={72}
                  value={selectedText.fontSize}
                  onChange={(e) =>
                    onUpdateText(selectedText.id, { fontSize: Number(e.target.value) })
                  }
                  className="w-full accent-amber-400"
                />
              </div>
              <div>
                <label className="text-[10px] text-gray-400">Rotate: {selectedText.rotation}°</label>
                <input
                  type="range"
                  min={-45}
                  max={45}
                  value={selectedText.rotation}
                  onChange={(e) =>
                    onUpdateText(selectedText.id, { rotation: Number(e.target.value) })
                  }
                  className="w-full accent-amber-400"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[10px] text-gray-400">Animation</label>
              <select
                value={selectedText.animation}
                onChange={(e) =>
                  onUpdateText(selectedText.id, {
                    animation: e.target.value as LayerAnimation,
                  })
                }
                className="w-full rounded-lg border border-white/10 bg-[#171b29] p-1.5 text-xs outline-none"
              >
                {ANIMATION_PRESETS.map((a) => (
                  <option key={a.value} value={a.value}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-gray-400">Start (s)</label>
                <input
                  type="number"
                  min={0}
                  max={Math.max(1, totalDuration)}
                  step={0.5}
                  value={selectedText.startTime}
                  onChange={(e) =>
                    onUpdateText(selectedText.id, { startTime: Number(e.target.value) })
                  }
                  className="w-full rounded border border-white/10 bg-[#171b29] px-2 py-1 text-xs"
                />
              </div>
              <div>
                <label className="text-[10px] text-gray-400">End (s)</label>
                <input
                  type="number"
                  min={0.5}
                  max={Math.max(1, totalDuration + 10)}
                  step={0.5}
                  value={selectedText.endTime}
                  onChange={(e) =>
                    onUpdateText(selectedText.id, { endTime: Number(e.target.value) })
                  }
                  className="w-full rounded border border-white/10 bg-[#171b29] px-2 py-1 text-xs"
                />
              </div>
            </div>
          </div>
        )}

        {selectedSticker && selectedTarget?.type === "sticker" && (
          <div className="space-y-3 rounded-xl border border-cyan-400/20 bg-cyan-500/5 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-cyan-300">
                Sticker ({selectedSticker.content})
              </span>
              <button
                onClick={() => onDeleteTarget("sticker", selectedSticker.id)}
                className="text-rose-400 hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-gray-400">Size: {selectedSticker.size}</label>
                <input
                  type="range"
                  min={14}
                  max={96}
                  value={selectedSticker.size}
                  onChange={(e) =>
                    onUpdateSticker(selectedSticker.id, { size: Number(e.target.value) })
                  }
                  className="w-full accent-cyan-400"
                />
              </div>
              <div>
                <label className="text-[10px] text-gray-400">
                  Rotate: {selectedSticker.rotation}°
                </label>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  value={selectedSticker.rotation}
                  onChange={(e) =>
                    onUpdateSticker(selectedSticker.id, { rotation: Number(e.target.value) })
                  }
                  className="w-full accent-cyan-400"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[10px] text-gray-400">Animation</label>
              <select
                value={selectedSticker.animation}
                onChange={(e) =>
                  onUpdateSticker(selectedSticker.id, {
                    animation: e.target.value as LayerAnimation,
                  })
                }
                className="w-full rounded-lg border border-white/10 bg-[#171b29] p-1.5 text-xs outline-none"
              >
                {ANIMATION_PRESETS.map((a) => (
                  <option key={a.value} value={a.value}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {selectedAudio && selectedTarget?.type === "audio" && (
          <div className="space-y-3 rounded-xl border border-emerald-400/20 bg-emerald-500/5 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-300">Audio Track</span>
              <button
                onClick={() => onDeleteTarget("audio", selectedAudio.id)}
                className="text-rose-400 hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="truncate text-xs text-gray-200">{selectedAudio.name}</div>
            <div>
              <label className="flex justify-between text-[11px] text-gray-400">
                <span>Volume</span>
                <span>{Math.round(selectedAudio.volume * 100)}%</span>
              </label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={selectedAudio.volume}
                onChange={(e) =>
                  onUpdateAudio(selectedAudio.id, { volume: Number(e.target.value) })
                }
                className="w-full accent-emerald-400"
              />
            </div>
            <div>
              <label className="text-[11px] text-gray-400">Start Time (s)</label>
              <input
                type="number"
                min={0}
                step={0.5}
                value={selectedAudio.startTime}
                onChange={(e) =>
                  onUpdateAudio(selectedAudio.id, { startTime: Number(e.target.value) })
                }
                className="mt-1 w-full rounded border border-white/10 bg-[#171b29] px-2 py-1 text-xs"
              />
            </div>
          </div>
        )}

        {!selectedTarget && (
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3 text-xs leading-5 text-gray-400">
            Click any clip, text, sticker, or audio track on the stage or timeline to edit its properties. Drag text & stickers directly on the preview!
          </div>
        )}
      </div>

      {/* Export Section */}
      <div className="mt-6 border-t border-white/10 pt-4">
        <button
          onClick={onExport}
          disabled={isExporting || !canExport}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-3 text-sm font-semibold text-white shadow-lg transition hover:from-violet-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Download className="h-4 w-4" />
          {isExporting ? `Exporting ${exportProgress}%...` : "Export Video"}
        </button>

        {isExporting && (
          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-violet-400 transition-all"
              style={{ width: `${exportProgress}%` }}
            />
          </div>
        )}
      </div>
    </aside>
  );
}
