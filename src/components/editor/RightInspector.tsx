"use client";

import { ANIMATION_PRESETS, DEFAULT_TRANSFORM, TEXT_STYLE_PRESETS } from "@/data/presets";
import {
  AspectRatio,
  AudioTrackItem,
  ExportFormat,
  ExportFps,
  ExportResolution,
  LayerAnimation,
  MediaClip,
  StickerLayer,
  TextLayer,
} from "@/types/editor";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Camera,
  Copy,
  Download,
  FlipHorizontal,
  FlipVertical,
  Italic,
  RotateCcw,
  RotateCw,
  Snowflake,
  Trash2,
} from "lucide-react";

interface RightInspectorProps {
  aspectRatio: AspectRatio;
  onAspectRatioChange: (ratio: AspectRatio) => void;
  exportResolution: ExportResolution;
  onExportResolutionChange: (res: ExportResolution) => void;
  exportFps: ExportFps;
  onExportFpsChange: (fps: ExportFps) => void;
  exportFormat: ExportFormat;
  onExportFormatChange: (fmt: ExportFormat) => void;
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
  onDuplicateTarget: (type: "clip" | "text" | "sticker" | "audio", id: string) => void;
  onFreezeFrame: () => void;
  onSnapshotPng: () => void;
  onDeleteTarget: (type: "clip" | "text" | "sticker" | "audio", id: string) => void;
  onExport: () => void;
  isExporting: boolean;
  exportProgress: number;
  canExport: boolean;
}

export default function RightInspector({
  aspectRatio,
  onAspectRatioChange,
  exportResolution,
  onExportResolutionChange,
  exportFps,
  onExportFpsChange,
  exportFormat,
  onExportFormatChange,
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
  onDuplicateTarget,
  onFreezeFrame,
  onSnapshotPng,
  onDeleteTarget,
  onExport,
  isExporting,
  exportProgress,
  canExport,
}: RightInspectorProps) {
  const tr = selectedClip?.transform || DEFAULT_TRANSFORM;

  return (
    <aside className="flex flex-col justify-between overflow-y-auto border-t border-white/10 bg-[#10131e] p-4 lg:w-72 lg:border-l lg:border-t-0">
      <div className="space-y-4">
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
            Canvas & Project
          </h3>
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

        {/* Clip Inspector */}
        {selectedClip && selectedTarget?.type === "clip" && (
          <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-violet-300">Clip Properties</span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => onDuplicateTarget("clip", selectedClip.id)}
                  className="text-gray-400 hover:text-white"
                  title="Duplicate clip"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => onDeleteTarget("clip", selectedClip.id)}
                  className="text-rose-400 hover:text-rose-300"
                  title="Delete clip"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="truncate text-[11px] text-gray-300">{selectedClip.name}</div>

            {/* Trim */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-gray-400">
                  Trim In: {selectedClip.trimStart.toFixed(1)}s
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
                <label className="text-[10px] text-gray-400">
                  Trim Out: {selectedClip.trimEnd.toFixed(1)}s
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
            </div>

            {/* Transform Controls (CapCut) */}
            <div className="space-y-2 border-t border-white/10 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase text-gray-400">Transform</span>
                <button
                  onClick={() =>
                    onUpdateClip(selectedClip.id, { transform: { ...DEFAULT_TRANSFORM } })
                  }
                  className="flex items-center gap-1 text-[10px] text-gray-400 hover:text-white"
                >
                  <RotateCcw className="h-3 w-3" /> Reset
                </button>
              </div>

              <div className="grid grid-cols-4 gap-1">
                <button
                  onClick={() =>
                    onUpdateClip(selectedClip.id, {
                      transform: { ...tr, rotation: (tr.rotation + 90) % 360 },
                    })
                  }
                  title="Rotate 90°"
                  className="flex items-center justify-center rounded-lg border border-white/10 bg-white/5 py-1.5 text-gray-300 hover:bg-white/10"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() =>
                    onUpdateClip(selectedClip.id, { transform: { ...tr, flipX: !tr.flipX } })
                  }
                  title="Flip Horizontal"
                  className={`flex items-center justify-center rounded-lg border py-1.5 ${
                    tr.flipX
                      ? "border-violet-400 bg-violet-500/20 text-white"
                      : "border-white/10 bg-white/5 text-gray-300"
                  }`}
                >
                  <FlipHorizontal className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() =>
                    onUpdateClip(selectedClip.id, { transform: { ...tr, flipY: !tr.flipY } })
                  }
                  title="Flip Vertical"
                  className={`flex items-center justify-center rounded-lg border py-1.5 ${
                    tr.flipY
                      ? "border-violet-400 bg-violet-500/20 text-white"
                      : "border-white/10 bg-white/5 text-gray-300"
                  }`}
                >
                  <FlipVertical className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() =>
                    onUpdateClip(selectedClip.id, {
                      transform: {
                        ...tr,
                        fitMode: tr.fitMode === "contain" ? "cover" : "contain",
                      },
                    })
                  }
                  title="Toggle Fit / Fill Crop"
                  className={`rounded-lg border py-1.5 text-[10px] font-semibold ${
                    tr.fitMode === "cover"
                      ? "border-violet-400 bg-violet-500/20 text-white"
                      : "border-white/10 bg-white/5 text-gray-300"
                  }`}
                >
                  {tr.fitMode === "cover" ? "FILL" : "FIT"}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-gray-400">
                    Zoom: {tr.scale.toFixed(1)}x
                  </label>
                  <input
                    type="range"
                    min={0.5}
                    max={2.5}
                    step={0.1}
                    value={tr.scale}
                    onChange={(e) =>
                      onUpdateClip(selectedClip.id, {
                        transform: { ...tr, scale: Number(e.target.value) },
                      })
                    }
                    className="w-full accent-violet-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-gray-400">
                    Opacity: {Math.round(tr.opacity * 100)}%
                  </label>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={tr.opacity}
                    onChange={(e) =>
                      onUpdateClip(selectedClip.id, {
                        transform: { ...tr, opacity: Number(e.target.value) },
                      })
                    }
                    className="w-full accent-violet-500"
                  />
                </div>
              </div>
            </div>

            {selectedClip.type === "video" && (
              <div className="space-y-2 border-t border-white/10 pt-2">
                <div>
                  <label className="flex justify-between text-[10px] text-gray-400">
                    <span>Video Volume</span>
                    <span>{selectedClip.muted ? "Muted" : `${Math.round(selectedClip.volume * 100)}%`}</span>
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
                <button
                  onClick={onFreezeFrame}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-sky-400/30 bg-sky-500/10 py-1.5 text-[11px] font-medium text-sky-200 hover:bg-sky-500/20"
                >
                  <Snowflake className="h-3.5 w-3.5" /> Freeze Current Frame
                </button>
              </div>
            )}

            {/* Free Background Removal Alternative: Chroma Key (Green Screen) */}
            {(selectedClip.type === "video" || selectedClip.type === "image") && (
              <div className="space-y-2 border-t border-white/10 pt-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase text-emerald-300">
                    Chroma Key (Green Screen)
                  </span>
                  <input
                    type="checkbox"
                    checked={Boolean(selectedClip.chromaKey?.enabled)}
                    onChange={(e) =>
                      onUpdateClip(selectedClip.id, {
                        chromaKey: {
                          enabled: e.target.checked,
                          color: selectedClip.chromaKey?.color || "#00ff00",
                          similarity: selectedClip.chromaKey?.similarity || 70,
                        },
                      })
                    }
                    className="h-3.5 w-3.5 accent-emerald-500"
                  />
                </div>
                {selectedClip.chromaKey?.enabled && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-gray-400">Key Color</label>
                      <input
                        type="color"
                        value={selectedClip.chromaKey.color}
                        onChange={(e) =>
                          onUpdateClip(selectedClip.id, {
                            chromaKey: {
                              ...selectedClip.chromaKey!,
                              color: e.target.value,
                            },
                          })
                        }
                        className="mt-0.5 h-6 w-full cursor-pointer rounded bg-transparent"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-gray-400">
                        Strength: {selectedClip.chromaKey.similarity}
                      </label>
                      <input
                        type="range"
                        min={15}
                        max={150}
                        value={selectedClip.chromaKey.similarity}
                        onChange={(e) =>
                          onUpdateClip(selectedClip.id, {
                            chromaKey: {
                              ...selectedClip.chromaKey!,
                              similarity: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full accent-emerald-500"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Text Inspector */}
        {selectedText && selectedTarget?.type === "text" && (
          <div className="space-y-2.5 rounded-xl border border-amber-400/20 bg-amber-500/5 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-amber-300">Text Properties</span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => onDuplicateTarget("text", selectedText.id)}
                  className="text-gray-400 hover:text-white"
                  title="Duplicate text"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => onDeleteTarget("text", selectedText.id)}
                  className="text-rose-400 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <input
              value={selectedText.text}
              onChange={(e) => onUpdateText(selectedText.id, { text: e.target.value })}
              className="w-full rounded-lg border border-white/10 bg-[#171b29] px-2.5 py-1.5 text-xs outline-none"
            />

            {/* Quick Style Presets */}
            <div className="flex flex-wrap gap-1">
              {TEXT_STYLE_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  onClick={() => onUpdateText(selectedText.id, preset.patch)}
                  className={`rounded border px-1.5 py-0.5 text-[9px] font-semibold ${preset.previewClass}`}
                >
                  {preset.name}
                </button>
              ))}
            </div>

            {/* Bold / Italic / Align */}
            <div className="grid grid-cols-5 gap-1">
              <button
                onClick={() => onUpdateText(selectedText.id, { bold: !selectedText.bold })}
                className={`flex items-center justify-center rounded border py-1 ${
                  selectedText.bold
                    ? "border-amber-400 bg-amber-500/20 text-white"
                    : "border-white/10 text-gray-400"
                }`}
              >
                <Bold className="h-3 w-3" />
              </button>
              <button
                onClick={() => onUpdateText(selectedText.id, { italic: !selectedText.italic })}
                className={`flex items-center justify-center rounded border py-1 ${
                  selectedText.italic
                    ? "border-amber-400 bg-amber-500/20 text-white"
                    : "border-white/10 text-gray-400"
                }`}
              >
                <Italic className="h-3 w-3" />
              </button>
              <button
                onClick={() => onUpdateText(selectedText.id, { align: "left" })}
                className={`flex items-center justify-center rounded border py-1 ${
                  selectedText.align === "left"
                    ? "border-amber-400 bg-amber-500/20 text-white"
                    : "border-white/10 text-gray-400"
                }`}
              >
                <AlignLeft className="h-3 w-3" />
              </button>
              <button
                onClick={() => onUpdateText(selectedText.id, { align: "center" })}
                className={`flex items-center justify-center rounded border py-1 ${
                  !selectedText.align || selectedText.align === "center"
                    ? "border-amber-400 bg-amber-500/20 text-white"
                    : "border-white/10 text-gray-400"
                }`}
              >
                <AlignCenter className="h-3 w-3" />
              </button>
              <button
                onClick={() => onUpdateText(selectedText.id, { align: "right" })}
                className={`flex items-center justify-center rounded border py-1 ${
                  selectedText.align === "right"
                    ? "border-amber-400 bg-amber-500/20 text-white"
                    : "border-white/10 text-gray-400"
                }`}
              >
                <AlignRight className="h-3 w-3" />
              </button>
            </div>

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
                <label className="text-[10px] text-gray-400">
                  Stroke: {selectedText.strokeWidth || 0}px
                </label>
                <input
                  type="range"
                  min={0}
                  max={6}
                  value={selectedText.strokeWidth || 0}
                  onChange={(e) =>
                    onUpdateText(selectedText.id, {
                      strokeWidth: Number(e.target.value),
                      strokeColor: selectedText.strokeColor || "#000000",
                    })
                  }
                  className="w-full accent-amber-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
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
              <div>
                <label className="text-[10px] text-gray-400">
                  Opacity: {Math.round(selectedText.opacity * 100)}%
                </label>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={selectedText.opacity}
                  onChange={(e) =>
                    onUpdateText(selectedText.id, { opacity: Number(e.target.value) })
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

        {/* Sticker Inspector */}
        {selectedSticker && selectedTarget?.type === "sticker" && (
          <div className="space-y-3 rounded-xl border border-cyan-400/20 bg-cyan-500/5 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-cyan-300">
                Sticker ({selectedSticker.content})
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => onDuplicateTarget("sticker", selectedSticker.id)}
                  className="text-gray-400 hover:text-white"
                  title="Duplicate sticker"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => onDeleteTarget("sticker", selectedSticker.id)}
                  className="text-rose-400 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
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
            <div className="flex items-center gap-2">
              <button
                onClick={() =>
                  onUpdateSticker(selectedSticker.id, { flipX: !selectedSticker.flipX })
                }
                className={`flex flex-1 items-center justify-center gap-1 rounded-lg border py-1.5 text-[10px] font-semibold ${
                  selectedSticker.flipX
                    ? "border-cyan-400 bg-cyan-500/20 text-white"
                    : "border-white/10 text-gray-300"
                }`}
              >
                <FlipHorizontal className="h-3 w-3" /> Flip H
              </button>
              <div className="flex-1">
                <label className="text-[10px] text-gray-400">
                  Opacity: {Math.round(selectedSticker.opacity * 100)}%
                </label>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={selectedSticker.opacity}
                  onChange={(e) =>
                    onUpdateSticker(selectedSticker.id, { opacity: Number(e.target.value) })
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

        {/* Audio Inspector */}
        {selectedAudio && selectedTarget?.type === "audio" && (
          <div className="space-y-3 rounded-xl border border-emerald-400/20 bg-emerald-500/5 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-300">Audio Track</span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => onDuplicateTarget("audio", selectedAudio.id)}
                  className="text-gray-400 hover:text-white"
                  title="Duplicate audio"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => onDeleteTarget("audio", selectedAudio.id)}
                  className="text-rose-400 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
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
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => onUpdateAudio(selectedAudio.id, { fadeIn: !selectedAudio.fadeIn })}
                className={`rounded-lg border py-1.5 text-[10px] font-semibold ${
                  selectedAudio.fadeIn
                    ? "border-emerald-400 bg-emerald-500/20 text-white"
                    : "border-white/10 text-gray-400"
                }`}
              >
                Fade In (1s)
              </button>
              <button
                onClick={() => onUpdateAudio(selectedAudio.id, { fadeOut: !selectedAudio.fadeOut })}
                className={`rounded-lg border py-1.5 text-[10px] font-semibold ${
                  selectedAudio.fadeOut
                    ? "border-emerald-400 bg-emerald-500/20 text-white"
                    : "border-white/10 text-gray-400"
                }`}
              >
                Fade Out (1s)
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-gray-400">Start (s)</label>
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
              <div>
                <label className="text-[10px] text-gray-400">Speed</label>
                <select
                  value={selectedAudio.speed || 1}
                  onChange={(e) =>
                    onUpdateAudio(selectedAudio.id, { speed: Number(e.target.value) })
                  }
                  className="mt-1 w-full rounded border border-white/10 bg-[#171b29] px-2 py-1 text-xs"
                >
                  <option value={0.5}>0.5x</option>
                  <option value={1}>1x</option>
                  <option value={1.5}>1.5x</option>
                  <option value={2}>2x</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {!selectedTarget && (
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3 text-xs leading-5 text-gray-400">
            Click any clip, text, sticker, or audio track on the stage or timeline to edit its properties. Drag text & stickers directly on the preview!
          </div>
        )}
      </div>

      {/* Export Settings & Action */}
      <div className="mt-5 space-y-2.5 border-t border-white/10 pt-4">
        <div className="grid grid-cols-3 gap-1.5">
          <select
            value={exportResolution}
            onChange={(e) => onExportResolutionChange(e.target.value as ExportResolution)}
            className="rounded-lg border border-white/10 bg-[#171b29] px-1.5 py-1.5 text-[10px] outline-none"
          >
            <option value="720p">720p HD</option>
            <option value="1080p">1080p</option>
            <option value="4k">4K UHD</option>
          </select>
          <select
            value={exportFps}
            onChange={(e) => onExportFpsChange(Number(e.target.value) as ExportFps)}
            className="rounded-lg border border-white/10 bg-[#171b29] px-1.5 py-1.5 text-[10px] outline-none"
          >
            <option value={24}>24 fps</option>
            <option value={30}>30 fps</option>
            <option value={60}>60 fps</option>
          </select>
          <select
            value={exportFormat}
            onChange={(e) => onExportFormatChange(e.target.value as ExportFormat)}
            className="rounded-lg border border-white/10 bg-[#171b29] px-1.5 py-1.5 text-[10px] outline-none"
          >
            <option value="auto">Auto MP4</option>
            <option value="mp4">MP4</option>
            <option value="webm">WebM</option>
          </select>
        </div>

        <button
          onClick={onSnapshotPng}
          disabled={!canExport}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 py-2 text-xs font-medium text-gray-200 hover:bg-white/10 disabled:opacity-40"
        >
          <Camera className="h-3.5 w-3.5" /> Save Frame Snapshot (PNG)
        </button>

        <button
          onClick={onExport}
          disabled={isExporting || !canExport}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-3 text-sm font-semibold text-white shadow-lg transition hover:from-violet-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Download className="h-4 w-4" />
          {isExporting ? `Exporting ${exportProgress}%...` : "Export Video"}
        </button>

        {isExporting && (
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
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
