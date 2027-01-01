"use client";

import { useRef, useState } from "react";
import { buildFilterString, DEFAULT_TRANSFORM } from "@/data/presets";
import {
  AspectRatio,
  LayerAnimation,
  MediaClip,
  StickerLayer,
  TextLayer,
} from "@/types/editor";
import { Upload } from "lucide-react";

interface PreviewStageProps {
  aspectRatio: AspectRatio;
  activeClip: MediaClip | null;
  clipLocalTime: number;
  currentTime: number;
  playing: boolean;
  texts: TextLayer[];
  stickers: StickerLayer[];
  selectedTarget: { type: "clip" | "text" | "sticker" | "audio"; id: string } | null;
  onSelectTarget: (target: { type: "clip" | "text" | "sticker" | "audio"; id: string }) => void;
  onUpdateText: (id: string, patch: Partial<TextLayer>) => void;
  onUpdateSticker: (id: string, patch: Partial<StickerLayer>) => void;
  onQuickUpload: (files: FileList | null) => void;
  videoRef: React.RefObject<HTMLVideoElement | null>;
}

function getAnimStyle(anim: LayerAnimation, localTime: number, dur: number): React.CSSProperties {
  const enterDur = Math.min(0.6, dur * 0.5);
  const p = enterDur > 0 ? Math.min(1, Math.max(0, localTime / enterDur)) : 1;
  const ease = 1 - Math.pow(1 - p, 3);

  switch (anim) {
    case "fade-in":
      return { opacity: ease };
    case "pop": {
      const s = p < 0.7 ? (p / 0.7) * 1.15 : 1.15 - ((p - 0.7) / 0.3) * 0.15;
      return { opacity: Math.min(1, p * 2), transform: `scale(${Math.max(0.1, s)})` };
    }
    case "slide-up":
      return { opacity: ease, transform: `translateY(${(1 - ease) * 32}px)` };
    case "slide-left":
      return { opacity: ease, transform: `translateX(${(1 - ease) * 60}px)` };
    case "pulse":
      return { transform: `scale(${1 + Math.sin(localTime * 5) * 0.08})` };
    case "bounce":
      return { transform: `translateY(${-Math.abs(Math.sin(localTime * 4)) * 12}px)` };
    case "spin":
      return { transform: `rotate(${(localTime * 90) % 360}deg)` };
    case "float":
      return { transform: `translateY(${Math.sin(localTime * 2.5) * 8}px) rotate(${Math.sin(localTime * 1.5) * 4}deg)` };
    default:
      return {};
  }
}

export default function PreviewStage({
  aspectRatio,
  activeClip,
  clipLocalTime,
  currentTime,
  playing,
  texts,
  stickers,
  selectedTarget,
  onSelectTarget,
  onUpdateText,
  onUpdateSticker,
  onQuickUpload,
  videoRef,
}: PreviewStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState<{
    kind: "text" | "sticker";
    id: string;
  } | null>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const x = Math.min(95, Math.max(5, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(95, Math.max(5, ((e.clientY - rect.top) / rect.height) * 100));
    if (dragging.kind === "text") {
      onUpdateText(dragging.id, { x: Math.round(x), y: Math.round(y) });
    } else {
      onUpdateSticker(dragging.id, { x: Math.round(x), y: Math.round(y) });
    }
  };

  const stageWidthClass =
    aspectRatio === "9:16"
      ? "max-w-[270px]"
      : aspectRatio === "1:1"
      ? "max-w-[400px]"
      : aspectRatio === "4:5"
      ? "max-w-[340px]"
      : "max-w-[740px]";

  const clipFilter = activeClip
    ? buildFilterString(activeClip.filter, activeClip.adjustments)
    : "none";

  const tr = activeClip?.transform || DEFAULT_TRANSFORM;

  // Transition CSS for preview
  let transOpacity = tr.opacity;
  const transTransformParts: string[] = [];
  let flashAlpha = 0;
  if (activeClip && activeClip.transition !== "none" && clipLocalTime < 0.8) {
    const tp = Math.min(1, Math.max(0, clipLocalTime / 0.8));
    if (activeClip.transition === "fade") transOpacity *= tp;
    if (activeClip.transition === "zoom") transTransformParts.push(`scale(${1 + (1 - tp) * 0.25})`);
    if (activeClip.transition === "slide-left") transTransformParts.push(`translateX(${(1 - tp) * 100}%)`);
    if (activeClip.transition === "slide-right") transTransformParts.push(`translateX(${-(1 - tp) * 100}%)`);
    if (activeClip.transition === "flash" && clipLocalTime < 0.4) {
      flashAlpha = 1 - clipLocalTime / 0.4;
    }
  }
  const clipTransformStr = [
    ...transTransformParts,
    `rotate(${tr.rotation}deg)`,
    `scale(${tr.flipX ? -tr.scale : tr.scale}, ${tr.flipY ? -tr.scale : tr.scale})`,
  ].join(" ");
  const fitClass = tr.fitMode === "cover" ? "object-cover" : "object-contain";

  return (
    <div className="flex min-h-[240px] flex-1 items-center justify-center bg-[#07090f] p-3 sm:p-4">
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerUp={() => setDragging(null)}
        onPointerLeave={() => setDragging(null)}
        className={`relative flex max-h-[370px] w-full select-none items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-black shadow-2xl ${stageWidthClass}`}
        style={{ aspectRatio: aspectRatio.replace(":", "/") }}
      >
        {!activeClip ? (
          <label className="flex h-full w-full cursor-pointer flex-col items-center justify-center p-6 text-center transition hover:bg-white/[0.02]">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300">
              <Upload className="h-7 w-7" />
            </div>
            <h2 className="text-base font-semibold">Import Video or Image</h2>
            <p className="mt-1 max-w-xs text-xs text-gray-400">
              Upload media or pick a Template from the left panel to start editing.
            </p>
            <span className="mt-4 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold hover:bg-violet-500">
              Choose Media
            </span>
            <input
              type="file"
              accept="video/*,image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                onQuickUpload(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
        ) : (
          <>
            {activeClip.type === "video" && (
              <video
                ref={videoRef}
                src={activeClip.url}
                playsInline
                muted={activeClip.muted}
                className={`h-full w-full ${fitClass}`}
                style={{
                  filter: clipFilter,
                  opacity: transOpacity,
                  transform: clipTransformStr,
                }}
              />
            )}
            {activeClip.type === "image" && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activeClip.url}
                alt={activeClip.name}
                className={`h-full w-full ${fitClass}`}
                style={{
                  filter: clipFilter,
                  opacity: transOpacity,
                  transform: clipTransformStr,
                }}
              />
            )}
            {activeClip.type === "color" && (
              <div
                className="h-full w-full"
                style={{
                  background: activeClip.bgGradient || "linear-gradient(135deg,#4f46e5,#ec4899)",
                  filter: clipFilter,
                  opacity: transOpacity,
                  transform: clipTransformStr,
                }}
              />
            )}

            {/* Flash transition overlay */}
            {flashAlpha > 0 && (
              <div
                className="pointer-events-none absolute inset-0 bg-white"
                style={{ opacity: flashAlpha }}
              />
            )}

            {/* Vignette overlay */}
            {activeClip.adjustments.vignette > 0 && (
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background: `radial-gradient(circle, transparent 40%, rgba(0,0,0,${
                    (activeClip.adjustments.vignette / 100) * 0.8
                  }) 100%)`,
                }}
              />
            )}
          </>
        )}

        {/* Timed & Draggable Text Layers */}
        {texts.map((layer) => {
          if (currentTime < layer.startTime || currentTime > layer.endTime) return null;
          const localT = currentTime - layer.startTime;
          const dur = Math.max(0.1, layer.endTime - layer.startTime);
          const animCss = playing || currentTime > 0 ? getAnimStyle(layer.animation, localT, dur) : {};
          const isSelected = selectedTarget?.type === "text" && selectedTarget.id === layer.id;

          const displayText =
            layer.animation === "typewriter" && (playing || currentTime > 0)
              ? layer.text.slice(
                  0,
                  Math.max(1, Math.floor(layer.text.length * Math.min(1, localT / Math.max(0.8, dur * 0.55))))
                )
              : layer.text;

          const fontClass =
            layer.fontFamily === "serif"
              ? "font-serif"
              : layer.fontFamily === "mono"
              ? "font-mono"
              : "font-sans";

          return (
            <div
              key={layer.id}
              onPointerDown={(e) => {
                e.stopPropagation();
                onSelectTarget({ type: "text", id: layer.id });
                setDragging({ kind: "text", id: layer.id });
              }}
              className={`absolute z-20 cursor-move whitespace-pre-wrap rounded-lg px-2.5 py-1 leading-tight transition-shadow ${fontClass} ${
                layer.bold ? "font-extrabold" : "font-normal"
              } ${layer.italic ? "italic" : ""} ${
                isSelected ? "ring-2 ring-violet-400 ring-offset-1 ring-offset-black/40" : ""
              }`}
              style={{
                left: `${layer.x}%`,
                top: `${layer.y}%`,
                textAlign: layer.align || "center",
                transform: `translate(-50%, -50%) rotate(${layer.rotation}deg)`,
                color: layer.color,
                backgroundColor: layer.bgColor,
                fontSize: `${Math.max(12, Math.round(layer.fontSize * 0.6))}px`,
                opacity: layer.opacity * Number(animCss.opacity ?? 1),
                WebkitTextStroke:
                  layer.strokeWidth && layer.strokeWidth > 0 && layer.strokeColor !== "transparent"
                    ? `${layer.strokeWidth * 0.5}px ${layer.strokeColor || "#000000"}`
                    : undefined,
                textShadow: "1px 2px 6px rgba(0,0,0,0.8)",
                maxWidth: "90%",
                ...animCss,
                ...(animCss.transform
                  ? {
                      transform: `translate(-50%, -50%) rotate(${layer.rotation}deg) ${animCss.transform}`,
                    }
                  : {}),
              }}
            >
              {displayText || "Text"}
            </div>
          );
        })}

        {/* Timed & Draggable Sticker / Emoji Layers */}
        {stickers.map((st) => {
          if (currentTime < st.startTime || currentTime > st.endTime) return null;
          const localT = currentTime - st.startTime;
          const dur = Math.max(0.1, st.endTime - st.startTime);
          const animCss = playing || currentTime > 0 ? getAnimStyle(st.animation, localT, dur) : {};
          const isSelected = selectedTarget?.type === "sticker" && selectedTarget.id === st.id;

          return (
            <div
              key={st.id}
              onPointerDown={(e) => {
                e.stopPropagation();
                onSelectTarget({ type: "sticker", id: st.id });
                setDragging({ kind: "sticker", id: st.id });
              }}
              className={`absolute z-30 cursor-move select-none ${
                isSelected ? "rounded-lg ring-2 ring-cyan-400 ring-offset-1 ring-offset-black/40" : ""
              }`}
              style={{
                left: `${st.x}%`,
                top: `${st.y}%`,
                opacity: st.opacity * Number(animCss.opacity ?? 1),
                transform: `translate(-50%, -50%) rotate(${st.rotation}deg) ${
                  st.flipX ? "scaleX(-1) " : ""
                }${animCss.transform || ""}`,
              }}
            >
              {st.kind === "badge" ? (
                <span
                  className="inline-block rounded-lg px-3 py-1 font-black tracking-wide shadow-lg"
                  style={{
                    backgroundColor: st.bgColor || "#7c3aed",
                    color: st.textColor || "#ffffff",
                    fontSize: `${Math.max(11, Math.round(st.size * 0.75))}px`,
                  }}
                >
                  {st.content}
                </span>
              ) : (
                <span
                  className="inline-block drop-shadow-lg"
                  style={{ fontSize: `${Math.max(20, Math.round(st.size * 0.85))}px` }}
                >
                  {st.content}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
