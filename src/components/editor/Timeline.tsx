"use client";

import { useState } from "react";
import {
  AudioTrackItem,
  MediaClip,
  StickerLayer,
  TextLayer,
} from "@/types/editor";
import {
  ChevronLeft,
  ChevronRight,
  Scissors,
  Trash2,
  ZoomIn,
  ZoomOut,
  Volume2,
  VolumeX,
} from "lucide-react";

interface TimelineProps {
  clips: MediaClip[];
  texts: TextLayer[];
  stickers: StickerLayer[];
  audioTracks: AudioTrackItem[];
  currentTime: number;
  totalDuration: number;
  selectedTarget: { type: "clip" | "text" | "sticker" | "audio"; id: string } | null;
  onSelectTarget: (target: { type: "clip" | "text" | "sticker" | "audio"; id: string }) => void;
  onSeek: (time: number) => void;
  onMoveClip: (id: string, dir: -1 | 1) => void;
  onSplitClip: (id: string) => void;
  onDeleteTarget: (type: "clip" | "text" | "sticker" | "audio", id: string) => void;
  onToggleAudioMute: (id: string) => void;
}

function fmt(sec: number) {
  if (!Number.isFinite(sec) || sec < 0) return "00:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function Timeline({
  clips,
  texts,
  stickers,
  audioTracks,
  currentTime,
  totalDuration,
  selectedTarget,
  onSelectTarget,
  onSeek,
  onMoveClip,
  onSplitClip,
  onDeleteTarget,
  onToggleAudioMute,
}: TimelineProps) {
  const [pxPerSec, setPxPerSec] = useState(48);
  const effectiveDuration = Math.max(8, totalDuration);
  const trackWidth = Math.max(600, effectiveDuration * pxPerSec);

  const rulerTicks: number[] = [];
  const step = pxPerSec >= 60 ? 1 : pxPerSec >= 35 ? 2 : 5;
  for (let t = 0; t <= effectiveDuration; t += step) {
    rulerTicks.push(t);
  }

  const handleRulerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    onSeek(Number((ratio * effectiveDuration).toFixed(2)));
  };

  return (
    <div className="border-t border-white/10 bg-[#0d1019] p-3 sm:p-4">
      {/* Timeline Toolbar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-300">
            Timeline
          </h3>
          <span className="rounded-md bg-white/5 px-2 py-0.5 font-mono text-[11px] text-gray-400">
            {fmt(currentTime)} / {fmt(totalDuration)}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {selectedTarget?.type === "clip" && (
            <>
              <button
                onClick={() => onMoveClip(selectedTarget.id, -1)}
                title="Move clip left"
                className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-xs text-gray-300 hover:bg-white/10"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => onMoveClip(selectedTarget.id, 1)}
                title="Move clip right"
                className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-xs text-gray-300 hover:bg-white/10"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => onSplitClip(selectedTarget.id)}
                title="Split clip at playhead"
                className="flex items-center gap-1 rounded-lg border border-violet-400/30 bg-violet-500/15 px-2.5 py-1 text-xs text-violet-200 hover:bg-violet-500/25"
              >
                <Scissors className="h-3.5 w-3.5" />
                Split
              </button>
            </>
          )}

          {selectedTarget && (
            <button
              onClick={() => onDeleteTarget(selectedTarget.type, selectedTarget.id)}
              title="Delete selected item"
              className="flex items-center gap-1 rounded-lg border border-red-400/30 bg-red-500/10 px-2.5 py-1 text-xs text-red-300 hover:bg-red-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          )}

          <div className="ml-2 flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-1.5 py-0.5">
            <button
              onClick={() => setPxPerSec((p) => Math.max(20, p - 12))}
              className="p-1 text-gray-400 hover:text-white"
              title="Zoom out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setPxPerSec((p) => Math.min(120, p + 12))}
              className="p-1 text-gray-400 hover:text-white"
              title="Zoom in"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Tracks Container */}
      <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#080a10] p-3">
        <div className="relative space-y-2.5" style={{ width: `${trackWidth}px` }}>
          {/* Playhead line */}
          <div
            className="pointer-events-none absolute bottom-0 top-0 z-30 w-0.5 bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]"
            style={{
              left: `${Math.min(100, (currentTime / effectiveDuration) * 100)}%`,
            }}
          >
            <div className="-ml-1.5 -mt-1 h-3 w-3 rounded-full bg-rose-500" />
          </div>

          {/* Clickable Time Ruler */}
          <div
            onClick={handleRulerClick}
            className="relative h-6 cursor-pointer border-b border-white/10 font-mono text-[10px] text-gray-500"
          >
            {rulerTicks.map((t, idx) => (
              <span
                key={t}
                className={`absolute top-0 select-none ${
                  idx === rulerTicks.length - 1
                    ? "-translate-x-full"
                    : idx === 0
                    ? "translate-x-0"
                    : "-translate-x-1/2"
                }`}
                style={{ left: `${(t / effectiveDuration) * 100}%` }}
              >
                {fmt(t)}
              </span>
            ))}
          </div>

          {/* Video / Visual Track */}
          <div>
            <div className="mb-1 text-[11px] font-medium text-violet-300">
              Visual Track (Video / Image / Slides)
            </div>
            <div className="flex min-h-12 items-center gap-1 rounded-lg border border-white/10 bg-[#121622] p-1">
              {clips.length === 0 ? (
                <span className="px-3 text-xs text-gray-600">
                  No clips yet — import media or apply a template
                </span>
              ) : (
                clips.map((clip) => {
                  const dur = Math.max(0.5, clip.trimEnd - clip.trimStart);
                  const wPx = Math.max(56, dur * pxPerSec);
                  const isSelected =
                    selectedTarget?.type === "clip" && selectedTarget.id === clip.id;

                  return (
                    <button
                      key={clip.id}
                      onClick={() => onSelectTarget({ type: "clip", id: clip.id })}
                      style={{ width: `${wPx}px` }}
                      className={`flex h-10 shrink-0 flex-col justify-center overflow-hidden rounded-md border px-2 text-left transition ${
                        isSelected
                          ? "border-violet-400 bg-violet-600/35 ring-1 ring-violet-400"
                          : clip.type === "video"
                          ? "border-violet-500/30 bg-violet-600/20 hover:bg-violet-600/30"
                          : clip.type === "image"
                          ? "border-sky-500/30 bg-sky-600/20 hover:bg-sky-600/30"
                          : "border-fuchsia-500/30 bg-fuchsia-600/20 hover:bg-fuchsia-600/30"
                      }`}
                    >
                      <span className="truncate text-[11px] font-medium text-white">
                        {clip.name}
                      </span>
                      <span className="text-[9px] text-gray-300">
                        {dur.toFixed(1)}s · {clip.speed}x
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Text Track */}
          <div>
            <div className="mb-1 text-[11px] font-medium text-amber-300">
              Text & Captions Track
            </div>
            <div className="min-h-9 space-y-1 rounded-lg border border-white/10 bg-[#121622] p-1">
              {texts.length === 0 ? (
                <span className="flex h-7 items-center px-2 text-xs text-gray-600">
                  No text layers
                </span>
              ) : (
                texts.map((t) => {
                  const leftPct = (t.startTime / effectiveDuration) * 100;
                  const widthPct = Math.max(
                    8,
                    ((t.endTime - t.startTime) / effectiveDuration) * 100
                  );
                  const isSelected =
                    selectedTarget?.type === "text" && selectedTarget.id === t.id;
                  return (
                    <div key={t.id} className="relative h-7">
                      <button
                        onClick={() => onSelectTarget({ type: "text", id: t.id })}
                        style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                        className={`absolute inset-y-0 truncate rounded-md border px-2 text-left text-[11px] font-medium ${
                          isSelected
                            ? "border-amber-300 bg-amber-500/40 text-white"
                            : "border-amber-500/30 bg-amber-500/20 text-amber-100 hover:bg-amber-500/30"
                        }`}
                      >
                        T: {t.text}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Stickers & Emojis Track */}
          <div>
            <div className="mb-1 text-[11px] font-medium text-cyan-300">
              Stickers & Emojis Track
            </div>
            <div className="min-h-9 space-y-1 rounded-lg border border-white/10 bg-[#121622] p-1">
              {stickers.length === 0 ? (
                <span className="flex h-7 items-center px-2 text-xs text-gray-600">
                  No stickers or emojis
                </span>
              ) : (
                stickers.map((s) => {
                  const leftPct = (s.startTime / effectiveDuration) * 100;
                  const widthPct = Math.max(
                    8,
                    ((s.endTime - s.startTime) / effectiveDuration) * 100
                  );
                  const isSelected =
                    selectedTarget?.type === "sticker" && selectedTarget.id === s.id;
                  return (
                    <div key={s.id} className="relative h-7">
                      <button
                        onClick={() => onSelectTarget({ type: "sticker", id: s.id })}
                        style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                        className={`absolute inset-y-0 truncate rounded-md border px-2 text-left text-[11px] font-medium ${
                          isSelected
                            ? "border-cyan-300 bg-cyan-500/40 text-white"
                            : "border-cyan-500/30 bg-cyan-500/20 text-cyan-100 hover:bg-cyan-500/30"
                        }`}
                      >
                        {s.content}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Audio & Voice Track */}
          <div>
            <div className="mb-1 text-[11px] font-medium text-emerald-300">
              Audio & Voice Track
            </div>
            <div className="relative h-9 rounded-lg border border-white/10 bg-[#121622]">
              {audioTracks.length === 0 ? (
                <span className="flex h-full items-center px-3 text-xs text-gray-600">
                  No audio / voiceover tracks
                </span>
              ) : (
                audioTracks.map((a) => {
                  const leftPct = (a.startTime / effectiveDuration) * 100;
                  const widthPct = Math.max(
                    6,
                    (Math.min(a.duration, effectiveDuration) / effectiveDuration) * 100
                  );
                  const isSelected =
                    selectedTarget?.type === "audio" && selectedTarget.id === a.id;
                  return (
                    <div
                      key={a.id}
                      onClick={() => onSelectTarget({ type: "audio", id: a.id })}
                      style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                      className={`absolute top-1 bottom-1 flex cursor-pointer items-center justify-between gap-1 rounded-md border px-2 text-[11px] ${
                        isSelected
                          ? "border-emerald-300 bg-emerald-500/40 text-white"
                          : "border-emerald-500/30 bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/30"
                      }`}
                    >
                      <span className="truncate">♫ {a.name}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleAudioMute(a.id);
                        }}
                        className="shrink-0 text-emerald-200 hover:text-white"
                        title={a.muted ? "Unmute" : "Mute"}
                      >
                        {a.muted ? (
                          <VolumeX className="h-3 w-3" />
                        ) : (
                          <Volume2 className="h-3 w-3" />
                        )}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
