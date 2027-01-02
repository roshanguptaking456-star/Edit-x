import { buildFilterString, DEFAULT_TRANSFORM } from "@/data/presets";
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

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return [0, 255, 0];
  return [
    parseInt(clean.slice(0, 2), 16) || 0,
    parseInt(clean.slice(2, 4), 16) || 255,
    parseInt(clean.slice(4, 6), 16) || 0,
  ];
}

function applyChromaKeyToCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  keyColor: string,
  similarity: number
) {
  const imgData = ctx.getImageData(0, 0, width, height);
  const d = imgData.data;
  const [kr, kg, kb] = hexToRgb(keyColor);
  const thresh = Math.max(10, similarity);
  for (let i = 0; i < d.length; i += 4) {
    const dr = d[i] - kr;
    const dg = d[i + 1] - kg;
    const db = d[i + 2] - kb;
    const dist = Math.sqrt(dr * dr + dg * dg + db * db);
    if (dist < thresh) {
      d[i + 3] = 0;
    } else if (dist < thresh + 25) {
      d[i + 3] = Math.round(((dist - thresh) / 25) * d[i + 3]);
    }
  }
  ctx.putImageData(imgData, 0, 0);
}

function pickSupportedMime(format: ExportFormat = "auto"): {
  mimeType: string;
  ext: "mp4" | "webm";
} {
  const mp4Candidates = [
    "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
    "video/mp4;codecs=avc1",
    "video/mp4",
  ];
  const webmCandidates = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp9",
    "video/webm",
  ];

  if (format === "mp4" || format === "auto") {
    for (const mime of mp4Candidates) {
      if (MediaRecorder.isTypeSupported(mime)) return { mimeType: mime, ext: "mp4" };
    }
  }
  for (const mime of webmCandidates) {
    if (MediaRecorder.isTypeSupported(mime)) return { mimeType: mime, ext: "webm" };
  }
  return { mimeType: "video/webm", ext: "webm" };
}

function getCanvasSize(
  aspectRatio: AspectRatio,
  resolution: ExportResolution = "720p"
): { width: number; height: number } {
  const mult = resolution === "4k" ? 3 : resolution === "1080p" ? 1.5 : 1;
  switch (aspectRatio) {
    case "9:16":
      return { width: Math.round(720 * mult), height: Math.round(1280 * mult) };
    case "1:1":
      return { width: Math.round(720 * mult), height: Math.round(720 * mult) };
    case "4:5":
      return { width: Math.round(720 * mult), height: Math.round(900 * mult) };
    case "16:9":
    default:
      return { width: Math.round(1280 * mult), height: Math.round(720 * mult) };
  }
}

function getFontString(
  fontFamily: TextLayer["fontFamily"],
  size: number,
  bold: boolean,
  italic?: boolean
): string {
  const style = italic ? "italic " : "";
  const weight = bold ? "bold " : "";
  switch (fontFamily) {
    case "serif":
      return `${style}${weight}${size}px Georgia, serif`;
    case "mono":
      return `${style}${weight}${size}px monospace`;
    case "impact":
      return `${style}900 ${size}px Impact, "Arial Black", sans-serif`;
    case "sans":
    default:
      return `${style}${weight}${size}px Arial, Helvetica, sans-serif`;
  }
}

function computeLayerAnimTransform(
  anim: LayerAnimation,
  localTime: number,
  duration: number
): { opacity: number; scale: number; offsetX: number; offsetY: number; rotOffset: number; textSliceRatio: number } {
  const enterDur = Math.min(0.6, duration * 0.5);
  const p = enterDur > 0 ? Math.min(1, Math.max(0, localTime / enterDur)) : 1;
  const easeOut = 1 - Math.pow(1 - p, 3);

  switch (anim) {
    case "fade-in":
      return { opacity: easeOut, scale: 1, offsetX: 0, offsetY: 0, rotOffset: 0, textSliceRatio: 1 };
    case "pop": {
      const s = p < 0.7 ? (p / 0.7) * 1.15 : 1.15 - ((p - 0.7) / 0.3) * 0.15;
      return { opacity: Math.min(1, p * 2), scale: Math.max(0.1, s), offsetX: 0, offsetY: 0, rotOffset: 0, textSliceRatio: 1 };
    }
    case "slide-up":
      return { opacity: easeOut, scale: 1, offsetX: 0, offsetY: (1 - easeOut) * 60, rotOffset: 0, textSliceRatio: 1 };
    case "slide-left":
      return { opacity: easeOut, scale: 1, offsetX: (1 - easeOut) * 120, offsetY: 0, rotOffset: 0, textSliceRatio: 1 };
    case "pulse":
      return { opacity: 1, scale: 1 + Math.sin(localTime * 5) * 0.08, offsetX: 0, offsetY: 0, rotOffset: 0, textSliceRatio: 1 };
    case "bounce":
      return { opacity: 1, scale: 1, offsetX: 0, offsetY: -Math.abs(Math.sin(localTime * 4)) * 18, rotOffset: 0, textSliceRatio: 1 };
    case "spin":
      return { opacity: 1, scale: 1, offsetX: 0, offsetY: 0, rotOffset: (localTime * 90) % 360, textSliceRatio: 1 };
    case "float":
      return { opacity: 1, scale: 1, offsetX: 0, offsetY: Math.sin(localTime * 2.5) * 12, rotOffset: Math.sin(localTime * 1.5) * 4, textSliceRatio: 1 };
    case "typewriter":
      return { opacity: 1, scale: 1, offsetX: 0, offsetY: 0, rotOffset: 0, textSliceRatio: Math.min(1, Math.max(0.05, localTime / Math.max(0.8, duration * 0.55))) };
    case "none":
    default:
      return { opacity: 1, scale: 1, offsetX: 0, offsetY: 0, rotOffset: 0, textSliceRatio: 1 };
  }
}

function drawFittedImage(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  destW: number,
  destH: number,
  fitMode: "contain" | "cover"
) {
  if (!srcW || !srcH) return;
  const scale =
    fitMode === "cover"
      ? Math.max(destW / srcW, destH / srcH)
      : Math.min(destW / srcW, destH / srcH);
  const w = srcW * scale;
  const h = srcH * scale;
  ctx.drawImage(source, -w / 2, -h / 2, w, h);
}

export interface ExportOptions {
  aspectRatio: AspectRatio;
  resolution?: ExportResolution;
  fps?: ExportFps;
  format?: ExportFormat;
  clips: MediaClip[];
  texts: TextLayer[];
  stickers: StickerLayer[];
  audioTracks: AudioTrackItem[];
  totalDuration: number;
  onProgress: (pct: number) => void;
}

export async function exportProjectVideo(opts: ExportOptions): Promise<{ format: "mp4" | "webm" }> {
  const {
    aspectRatio,
    resolution = "720p",
    fps = 30,
    format = "auto",
    clips,
    texts,
    stickers,
    audioTracks,
    totalDuration,
    onProgress,
  } = opts;

  if (typeof window === "undefined" || !("MediaRecorder" in window)) {
    throw new Error("Video export (MediaRecorder) is not supported in this browser.");
  }
  if (clips.length === 0 || totalDuration <= 0) {
    throw new Error("Add at least one clip or template before exporting.");
  }

  const { width, height } = getCanvasSize(aspectRatio, resolution);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable.");

  const loadedElements = await Promise.all(
    clips.map(async (clip) => {
      if (clip.type === "video") {
        const video = document.createElement("video");
        video.src = clip.url;
        video.crossOrigin = "anonymous";
        video.playsInline = true;
        video.muted = clip.muted;
        video.volume = clip.muted ? 0 : clip.volume;
        video.playbackRate = clip.speed || 1;
        await new Promise<void>((res, rej) => {
          video.onloadeddata = () => res();
          video.onerror = () => rej(new Error(`Failed to load video: ${clip.name}`));
        });
        return { kind: "video" as const, el: video };
      }
      if (clip.type === "image") {
        const img = new Image();
        img.src = clip.url;
        img.crossOrigin = "anonymous";
        await new Promise<void>((res, rej) => {
          img.onload = () => res();
          img.onerror = () => rej(new Error(`Failed to load image: ${clip.name}`));
        });
        return { kind: "image" as const, el: img };
      }
      return { kind: "color" as const, el: null };
    })
  );

  const stream = canvas.captureStream(fps);
  const audioCtx = new AudioContext();
  const dest = audioCtx.createMediaStreamDestination();
  const activeAudioNodes: {
    audioEl: HTMLAudioElement;
    track: AudioTrackItem;
    started: boolean;
  }[] = [];

  for (const track of audioTracks) {
    if (track.muted || !track.url) continue;
    const audioEl = new Audio(track.url);
    audioEl.crossOrigin = "anonymous";
    audioEl.volume = track.volume;
    audioEl.playbackRate = track.speed || 1;
    const src = audioCtx.createMediaElementSource(audioEl);
    src.connect(dest);
    activeAudioNodes.push({ audioEl, track, started: false });
  }

  if (activeAudioNodes.length > 0) {
    await audioCtx.resume();
    dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
  }

  const picked = pickSupportedMime(format);

  const recorder = new MediaRecorder(stream, {
    mimeType: picked.mimeType,
    videoBitsPerSecond:
      resolution === "4k" ? 14_000_000 : resolution === "1080p" ? 6_000_000 : 3_000_000,
  });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const clipRanges: { start: number; end: number; clip: MediaClip; mediaIndex: number }[] = [];
  let cursor = 0;
  clips.forEach((clip, idx) => {
    const dur = Math.max(0.2, (clip.trimEnd - clip.trimStart) / (clip.speed || 1));
    clipRanges.push({ start: cursor, end: cursor + dur, clip, mediaIndex: idx });
    cursor += dur;
  });

  const exportPromise = new Promise<{ format: "mp4" | "webm" }>((resolve, reject) => {
    recorder.onstop = () => {
      activeAudioNodes.forEach((n) => n.audioEl.pause());
      loadedElements.forEach((m) => {
        if (m.kind === "video") m.el.pause();
      });
      audioCtx.close().catch(() => {});
      stream.getTracks().forEach((t) => t.stop());

      const blob = new Blob(chunks, {
        type: picked.ext === "mp4" ? "video/mp4" : "video/webm",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `edit-x-${resolution}-${fps}fps-${Date.now()}.${picked.ext}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      onProgress(100);
      resolve({ format: picked.ext });
    };
    recorder.onerror = () => reject(new Error("MediaRecorder encountered an error."));
  });

  recorder.start(100);
  const startPerf = performance.now();
  let lastActiveClipIndex = -1;

  const renderFrame = () => {
    const elapsed = (performance.now() - startPerf) / 1000;
    if (elapsed >= totalDuration) {
      if (recorder.state === "recording") recorder.stop();
      return;
    }

    onProgress(Math.min(99, Math.round((elapsed / totalDuration) * 100)));

    for (const node of activeAudioNodes) {
      const { audioEl, track } = node;
      if (!node.started && elapsed >= track.startTime) {
        node.started = true;
        audioEl.currentTime = 0;
        audioEl.play().catch(() => {});
      }
      if (node.started) {
        const local = elapsed - track.startTime;
        let vol = track.volume;
        if (track.fadeIn && local < 1) vol *= Math.max(0, local);
        if (track.fadeOut && track.duration - local < 1) {
          vol *= Math.max(0, track.duration - local);
        }
        audioEl.volume = Math.min(1, Math.max(0, vol));
      }
    }

    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, width, height);

    const range =
      clipRanges.find((r) => elapsed >= r.start && elapsed < r.end) ||
      clipRanges[clipRanges.length - 1];
    if (range) {
      const { clip, mediaIndex, start } = range;
      const localTime = elapsed - start;
      const media = loadedElements[mediaIndex];
      const tr = clip.transform || DEFAULT_TRANSFORM;

      if (mediaIndex !== lastActiveClipIndex) {
        if (
          lastActiveClipIndex >= 0 &&
          loadedElements[lastActiveClipIndex]?.kind === "video"
        ) {
          (loadedElements[lastActiveClipIndex].el as HTMLVideoElement).pause();
        }
        lastActiveClipIndex = mediaIndex;
        if (media.kind === "video") {
          media.el.currentTime = clip.trimStart;
          media.el.play().catch(() => {});
        }
      }

      ctx.save();
      ctx.filter = buildFilterString(clip.filter, clip.adjustments);
      ctx.globalAlpha = tr.opacity;

      ctx.translate(width / 2, height / 2);

      const transDur = 0.8;
      if (localTime < transDur && clip.transition !== "none") {
        const tp = localTime / transDur;
        if (clip.transition === "fade") ctx.globalAlpha *= tp;
        else if (clip.transition === "zoom") {
          const s = 1 + (1 - tp) * 0.25;
          ctx.scale(s, s);
        } else if (clip.transition === "slide-left") {
          ctx.translate((1 - tp) * width, 0);
        } else if (clip.transition === "slide-right") {
          ctx.translate(-(1 - tp) * width, 0);
        }
      }

      ctx.rotate((tr.rotation * Math.PI) / 180);
      ctx.scale(tr.flipX ? -tr.scale : tr.scale, tr.flipY ? -tr.scale : tr.scale);

      if (media.kind === "video") {
        drawFittedImage(
          ctx,
          media.el,
          media.el.videoWidth,
          media.el.videoHeight,
          width,
          height,
          tr.fitMode
        );
        if (clip.chromaKey?.enabled) {
          applyChromaKeyToCanvas(
            ctx,
            width,
            height,
            clip.chromaKey.color,
            clip.chromaKey.similarity
          );
        }
      } else if (media.kind === "image") {
        drawFittedImage(
          ctx,
          media.el,
          media.el.naturalWidth,
          media.el.naturalHeight,
          width,
          height,
          tr.fitMode
        );
        if (clip.chromaKey?.enabled) {
          applyChromaKeyToCanvas(
            ctx,
            width,
            height,
            clip.chromaKey.color,
            clip.chromaKey.similarity
          );
        }
      } else {
        const grad = ctx.createLinearGradient(-width / 2, -height / 2, width / 2, height / 2);
        grad.addColorStop(0, "#312e81");
        grad.addColorStop(0.5, "#6d28d9");
        grad.addColorStop(1, "#be185d");
        ctx.fillStyle = grad;
        ctx.fillRect(-width / 2, -height / 2, width, height);
      }

      ctx.restore();

      if (clip.transition === "flash" && localTime < 0.4) {
        ctx.save();
        ctx.fillStyle = `rgba(255,255,255,${1 - localTime / 0.4})`;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }

      if (clip.adjustments.vignette > 0) {
        const vigAlpha = (clip.adjustments.vignette / 100) * 0.75;
        const radGrad = ctx.createRadialGradient(
          width / 2,
          height / 2,
          width * 0.25,
          width / 2,
          height / 2,
          width * 0.75
        );
        radGrad.addColorStop(0, "rgba(0,0,0,0)");
        radGrad.addColorStop(1, `rgba(0,0,0,${vigAlpha})`);
        ctx.fillStyle = radGrad;
        ctx.fillRect(0, 0, width, height);
      }
    }

    const scaleFactor = width / 480;
    for (const layer of texts) {
      if (elapsed < layer.startTime || elapsed > layer.endTime || !layer.text.trim()) continue;
      const localT = elapsed - layer.startTime;
      const dur = layer.endTime - layer.startTime;
      const anim = computeLayerAnimTransform(layer.animation, localT, dur);

      ctx.save();
      const px = (layer.x / 100) * width + anim.offsetX;
      const py = (layer.y / 100) * height + anim.offsetY;
      ctx.translate(px, py);
      ctx.rotate(((layer.rotation + anim.rotOffset) * Math.PI) / 180);
      ctx.scale(anim.scale, anim.scale);
      ctx.globalAlpha = layer.opacity * anim.opacity;

      const scaledFont = Math.round(layer.fontSize * scaleFactor * 0.65);
      ctx.font = getFontString(layer.fontFamily, scaledFont, layer.bold, layer.italic);
      ctx.textAlign = layer.align || "center";
      ctx.textBaseline = "middle";

      const displayStr =
        anim.textSliceRatio < 1
          ? layer.text.slice(0, Math.max(1, Math.floor(layer.text.length * anim.textSliceRatio)))
          : layer.text;

      if (layer.bgColor && layer.bgColor !== "transparent") {
        const metrics = ctx.measureText(displayStr);
        const padX = 16 * scaleFactor;
        const padY = 10 * scaleFactor;
        ctx.fillStyle = layer.bgColor;
        ctx.beginPath();
        ctx.roundRect(
          -metrics.width / 2 - padX,
          -scaledFont / 2 - padY / 2,
          metrics.width + padX * 2,
          scaledFont + padY,
          10 * scaleFactor
        );
        ctx.fill();
      }

      if (layer.strokeWidth && layer.strokeWidth > 0 && layer.strokeColor !== "transparent") {
        ctx.lineWidth = layer.strokeWidth * scaleFactor * 0.8;
        ctx.strokeStyle = layer.strokeColor || "#000000";
        ctx.strokeText(displayStr, 0, 0, width * 0.9);
      }

      ctx.shadowColor = "rgba(0,0,0,0.75)";
      ctx.shadowBlur = 8;
      ctx.fillStyle = layer.color;
      ctx.fillText(displayStr, 0, 0, width * 0.9);
      ctx.restore();
    }

    for (const st of stickers) {
      if (elapsed < st.startTime || elapsed > st.endTime) continue;
      const localT = elapsed - st.startTime;
      const dur = st.endTime - st.startTime;
      const anim = computeLayerAnimTransform(st.animation, localT, dur);

      ctx.save();
      const px = (st.x / 100) * width + anim.offsetX;
      const py = (st.y / 100) * height + anim.offsetY;
      ctx.translate(px, py);
      ctx.rotate(((st.rotation + anim.rotOffset) * Math.PI) / 180);
      ctx.scale(st.flipX ? -anim.scale : anim.scale, anim.scale);
      ctx.globalAlpha = st.opacity * anim.opacity;

      if (st.kind === "badge") {
        const fontSize = Math.round(st.size * scaleFactor * 0.85);
        ctx.font = `900 ${fontSize}px Arial, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const metrics = ctx.measureText(st.content);
        const padX = 18 * scaleFactor;
        const padY = 10 * scaleFactor;
        ctx.fillStyle = st.bgColor || "#7c3aed";
        ctx.beginPath();
        ctx.roundRect(
          -metrics.width / 2 - padX,
          -fontSize / 2 - padY / 2,
          metrics.width + padX * 2,
          fontSize + padY,
          12 * scaleFactor
        );
        ctx.fill();
        ctx.fillStyle = st.textColor || "#ffffff";
        ctx.fillText(st.content, 0, 0);
      } else {
        const emojiSize = Math.round(st.size * scaleFactor * 0.85);
        ctx.font = `${emojiSize}px Arial, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.shadowColor = "rgba(0,0,0,0.5)";
        ctx.shadowBlur = 8;
        ctx.fillText(st.content, 0, 0);
      }
      ctx.restore();
    }

    requestAnimationFrame(renderFrame);
  };

  requestAnimationFrame(renderFrame);
  return exportPromise;
}
