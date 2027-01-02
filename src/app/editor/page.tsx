"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import LeftSidebar, { EditorTab } from "@/components/editor/LeftSidebar";
import PreviewStage from "@/components/editor/PreviewStage";
import RightInspector from "@/components/editor/RightInspector";
import Timeline from "@/components/editor/Timeline";
import { DEFAULT_ADJUSTMENTS, EDITOR_TEMPLATES } from "@/data/presets";
import {
  AspectRatio,
  AudioTrackItem,
  EditorTemplate,
  ExportFormat,
  ExportFps,
  ExportResolution,
  LayerAnimation,
  MediaClip,
  StickerLayer,
  TextLayer,
} from "@/types/editor";
import { exportProjectVideo } from "@/utils/exportVideo";
import {
  AiEditPlan,
  generateTimedCaptions,
  planToMaterializedEdits,
  TimelineSummary,
} from "@/utils/aiEngine";
import { loadProjectFromDB, saveProjectToDB } from "@/utils/projectStorage";
import { ArrowLeft, Check, FileDown, FileUp, Pause, Play, Redo2, Save, SkipBack, Undo2 } from "lucide-react";

type EditorSnapshot = {
  clips: MediaClip[];
  texts: TextLayer[];
  stickers: StickerLayer[];
  audioTracks: AudioTrackItem[];
  aspectRatio: AspectRatio;
};

function formatTime(sec: number) {
  if (!Number.isFinite(sec) || sec < 0) return "00:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function getInitialTemplateState(templateId: string | null, ratioParam: string | null) {
  const tpl = templateId ? EDITOR_TEMPLATES.find((t) => t.id === templateId) : null;
  const aspectRatio: AspectRatio =
    ratioParam === "9:16" || ratioParam === "1:1" || ratioParam === "4:5" || ratioParam === "16:9"
      ? ratioParam
      : tpl?.aspectRatio || "16:9";

  if (!tpl) {
    return {
      aspectRatio,
      clips: [] as MediaClip[],
      texts: [] as TextLayer[],
      stickers: [] as StickerLayer[],
    };
  }

  return {
    aspectRatio,
    clips: [
      {
        id: `clip-tpl-${tpl.id}`,
        name: `${tpl.name} BG`,
        type: "color" as const,
        url: "",
        bgGradient: tpl.gradient,
        duration: tpl.duration,
        trimStart: 0,
        trimEnd: tpl.duration,
        volume: 1,
        muted: false,
        speed: 1,
        filter: tpl.filter,
        adjustments: { ...DEFAULT_ADJUSTMENTS },
        transition: tpl.transition,
      },
    ],
    texts: tpl.texts.map((t, i) => ({ ...t, id: `txt-tpl-${i}-${Date.now()}` })),
    stickers: tpl.stickers.map((s, i) => ({ ...s, id: `stk-tpl-${i}-${Date.now()}` })),
  };
}

function EditorWorkspace() {
  const searchParams = useSearchParams();
  const [projectId] = useState(
    () => searchParams.get("id") || `proj-${Date.now()}`
  );
  const [projectName, setProjectName] = useState(
    () => searchParams.get("name") || "Untitled Project"
  );
  const initialState = useMemo(
    () => getInitialTemplateState(searchParams.get("template"), searchParams.get("ratio")),
    [searchParams]
  );

  const [aspectRatio, setAspectRatio] = useState<AspectRatio>(initialState.aspectRatio);
  const [clips, setClips] = useState<MediaClip[]>(initialState.clips);
  const [texts, setTexts] = useState<TextLayer[]>(initialState.texts);
  const [stickers, setStickers] = useState<StickerLayer[]>(initialState.stickers);
  const [audioTracks, setAudioTracks] = useState<AudioTrackItem[]>([]);

  const [undoStack, setUndoStack] = useState<EditorSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<EditorSnapshot[]>([]);

  const [activeTab, setActiveTab] = useState<EditorTab>(() =>
    searchParams.get("tab") === "ai" ? "AI Studio" : "Media"
  );
  const [selectedTarget, setSelectedTarget] = useState<{
    type: "clip" | "text" | "sticker" | "audio";
    id: string;
  } | null>(null);

  const [currentTime, setCurrentTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportResolution, setExportResolution] = useState<ExportResolution>("720p");
  const [exportFps, setExportFps] = useState<ExportFps>(30);
  const [exportFormat, setExportFormat] = useState<ExportFormat>("auto");
  const [statusMsg, setStatusMsg] = useState("");
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "idle">("idle");
  const hasLoadedRef = useRef(false);

  // Load saved project from IndexedDB if ?id=... is present
  useEffect(() => {
    const idParam = searchParams.get("id");
    if (!idParam) {
      hasLoadedRef.current = true;
      return;
    }
    let cancelled = false;
    loadProjectFromDB(idParam).then((saved) => {
      if (cancelled) return;
      if (saved) {
        setProjectName(saved.name);
        setAspectRatio(saved.aspectRatio);
        setClips(saved.clips);
        setTexts(saved.texts);
        setStickers(saved.stickers);
        setAudioTracks(saved.audioTracks);
        setSaveStatus("saved");
      }
      hasLoadedRef.current = true;
    });
    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  // Auto-save project to IndexedDB whenever edits happen
  useEffect(() => {
    if (!hasLoadedRef.current) return;
    if (clips.length === 0 && texts.length === 0 && stickers.length === 0 && audioTracks.length === 0) {
      return;
    }
    const timer = window.setTimeout(() => {
      setSaveStatus("saving");
      saveProjectToDB({
        id: projectId,
        name: projectName,
        aspectRatio,
        updatedAt: new Date().toLocaleString(),
        gradient: "from-violet-600 to-indigo-900",
        clips,
        texts,
        stickers,
        audioTracks,
      })
        .then(() => setSaveStatus("saved"))
        .catch(() => setSaveStatus("idle"));
    }, 900);
    return () => window.clearTimeout(timer);
  }, [projectId, projectName, aspectRatio, clips, texts, stickers, audioTracks]);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioElsRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const rafRef = useRef<number | null>(null);
  const lastFramePerfRef = useRef<number>(0);

  const pushHistory = useCallback(() => {
    setUndoStack((prev) => [
      ...prev.slice(-19),
      { clips, texts, stickers, audioTracks, aspectRatio },
    ]);
    setRedoStack([]);
  }, [clips, texts, stickers, audioTracks, aspectRatio]);

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, { clips, texts, stickers, audioTracks, aspectRatio }]);
    setUndoStack((u) => u.slice(0, -1));
    setClips(prev.clips);
    setTexts(prev.texts);
    setStickers(prev.stickers);
    setAudioTracks(prev.audioTracks);
    setAspectRatio(prev.aspectRatio);
  }, [undoStack, clips, texts, stickers, audioTracks, aspectRatio]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, { clips, texts, stickers, audioTracks, aspectRatio }]);
    setRedoStack((r) => r.slice(0, -1));
    setClips(next.clips);
    setTexts(next.texts);
    setStickers(next.stickers);
    setAudioTracks(next.audioTracks);
    setAspectRatio(next.aspectRatio);
  }, [redoStack, clips, texts, stickers, audioTracks, aspectRatio]);

  // Compute total duration and active clip at currentTime
  const { totalDuration, activeClip, clipLocalTime } = useMemo(() => {
    let cursor = 0;
    let foundClip: MediaClip | null = null;
    let localT = 0;

    for (const c of clips) {
      const dur = Math.max(0.2, (c.trimEnd - c.trimStart) / (c.speed || 1));
      if (currentTime >= cursor && currentTime < cursor + dur && !foundClip) {
        foundClip = c;
        localT = currentTime - cursor;
      }
      cursor += dur;
    }

    if (!foundClip && clips.length > 0) {
      foundClip = clips[clips.length - 1];
      localT = Math.max(0, (foundClip.trimEnd - foundClip.trimStart) / (foundClip.speed || 1));
    }

    return {
      totalDuration: Number(cursor.toFixed(2)),
      activeClip: foundClip,
      clipLocalTime: localT,
    };
  }, [clips, currentTime]);

  // Sync HTMLAudioElement map with audioTracks
  useEffect(() => {
    const map = audioElsRef.current;
    const currentIds = new Set(audioTracks.map((a) => a.id));
    for (const [id, el] of map.entries()) {
      if (!currentIds.has(id)) {
        el.pause();
        map.delete(id);
      }
    }
    for (const track of audioTracks) {
      let el = map.get(track.id);
      if (!el) {
        el = new Audio(track.url);
        map.set(track.id, el);
      }
      el.volume = track.muted ? 0 : track.volume;
    }
  }, [audioTracks]);

  // Master playback loop
  useEffect(() => {
    if (!playing) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (videoRef.current && !videoRef.current.paused) videoRef.current.pause();
      audioElsRef.current.forEach((el) => {
        if (!el.paused) el.pause();
      });
      return;
    }

    if (totalDuration <= 0) return;

    lastFramePerfRef.current = performance.now();

    const tick = (now: number) => {
      const dt = (now - lastFramePerfRef.current) / 1000;
      lastFramePerfRef.current = now;

      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= totalDuration) {
          setPlaying(false);
          return 0;
        }
        return next;
      });

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [playing, totalDuration]);

  // Sync <video> and <audio> elements with currentTime while playing
  useEffect(() => {
    const vid = videoRef.current;
    if (vid && activeClip?.type === "video") {
      vid.playbackRate = activeClip.speed || 1;
      vid.volume = activeClip.muted ? 0 : activeClip.volume;
      const targetVidTime = activeClip.trimStart + clipLocalTime * (activeClip.speed || 1);
      if (Math.abs(vid.currentTime - targetVidTime) > 0.35) {
        vid.currentTime = targetVidTime;
      }
      if (playing && vid.paused) {
        vid.play().catch(() => {});
      } else if (!playing && !vid.paused) {
        vid.pause();
      }
    }

    audioTracks.forEach((track) => {
      const el = audioElsRef.current.get(track.id);
      if (!el) return;
      const inRange =
        currentTime >= track.startTime &&
        currentTime <= track.startTime + track.duration;
      if (playing && inRange && !track.muted) {
        const targetT = currentTime - track.startTime;
        if (Math.abs(el.currentTime - targetT) > 0.4) {
          el.currentTime = targetT;
        }
        if (el.paused) el.play().catch(() => {});
      } else if (!el.paused) {
        el.pause();
      }
    });
  }, [playing, currentTime, activeClip, clipLocalTime, audioTracks]);

  // Spacebar play/pause shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        if (totalDuration > 0) setPlaying((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [totalDuration]);

  function handleUploadMedia(files: FileList | null) {
    if (!files || files.length === 0) return;
    pushHistory();

    Array.from(files).forEach((file) => {
      const url = URL.createObjectURL(file);
      if (file.type.startsWith("video/")) {
        const probe = document.createElement("video");
        probe.src = url;
        probe.onloadedmetadata = () => {
          const dur = Number.isFinite(probe.duration) && probe.duration > 0 ? probe.duration : 5;
          const newClip: MediaClip = {
            id: `clip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: file.name,
            type: "video",
            url,
            duration: dur,
            trimStart: 0,
            trimEnd: dur,
            volume: 1,
            muted: false,
            speed: 1,
            filter: "none",
            adjustments: { ...DEFAULT_ADJUSTMENTS },
            transition: "none",
          };
          setClips((prev) => [...prev, newClip]);
          setSelectedTarget({ type: "clip", id: newClip.id });
        };
      } else if (file.type.startsWith("image/")) {
        const newClip: MediaClip = {
          id: `clip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          type: "image",
          url,
          duration: 5,
          trimStart: 0,
          trimEnd: 5,
          volume: 1,
          muted: false,
          speed: 1,
          filter: "none",
          adjustments: { ...DEFAULT_ADJUSTMENTS },
          transition: "fade",
        };
        setClips((prev) => [...prev, newClip]);
        setSelectedTarget({ type: "clip", id: newClip.id });
      }
    });
  }

  function handleAddColorSlide() {
    pushHistory();
    const gradients = [
      "linear-gradient(135deg, #4f46e5, #9333ea)",
      "linear-gradient(135deg, #0ea5e9, #2563eb)",
      "linear-gradient(135deg, #e11d48, #ea580c)",
    ];
    const newClip: MediaClip = {
      id: `clip-slide-${Date.now()}`,
      name: `Slide ${clips.length + 1}`,
      type: "color",
      url: "",
      bgGradient: gradients[clips.length % gradients.length],
      duration: 5,
      trimStart: 0,
      trimEnd: 5,
      volume: 1,
      muted: false,
      speed: 1,
      filter: "none",
      adjustments: { ...DEFAULT_ADJUSTMENTS },
      transition: "fade",
    };
    setClips((prev) => [...prev, newClip]);
    setSelectedTarget({ type: "clip", id: newClip.id });
  }

  function handleApplyTemplate(tpl: EditorTemplate) {
    pushHistory();
    setAspectRatio(tpl.aspectRatio);
    setClips((prev) =>
      prev.length > 0
        ? prev.map((c, idx) =>
            idx === 0 ? { ...c, filter: tpl.filter, transition: tpl.transition } : c
          )
        : [
            {
              id: `clip-tpl-${Date.now()}`,
              name: `${tpl.name} BG`,
              type: "color",
              url: "",
              bgGradient: tpl.gradient,
              duration: tpl.duration,
              trimStart: 0,
              trimEnd: tpl.duration,
              volume: 1,
              muted: false,
              speed: 1,
              filter: tpl.filter,
              adjustments: { ...DEFAULT_ADJUSTMENTS },
              transition: tpl.transition,
            },
          ]
    );
    setTexts(tpl.texts.map((t, i) => ({ ...t, id: `txt-${Date.now()}-${i}` })));
    setStickers(tpl.stickers.map((s, i) => ({ ...s, id: `stk-${Date.now()}-${i}` })));
    setCurrentTime(0);
    setStatusMsg(`Template "${tpl.name}" applied!`);
  }

  function handleAddText(
    text: string,
    fontFamily: "sans" | "serif" | "mono" | "impact",
    color: string,
    bgColor: string,
    animation: LayerAnimation
  ) {
    pushHistory();
    const dur = Math.max(5, totalDuration || 5);
    const layer: TextLayer = {
      id: `txt-${Date.now()}`,
      text,
      x: 50,
      y: 50,
      fontSize: 34,
      color,
      bgColor,
      fontFamily,
      bold: true,
      animation,
      startTime: Math.min(currentTime, dur - 0.5),
      endTime: dur,
      rotation: 0,
      opacity: 1,
    };
    setTexts((prev) => [...prev, layer]);
    setSelectedTarget({ type: "text", id: layer.id });
  }

  function handleAddSticker(
    content: string,
    kind: "emoji" | "badge",
    bgColor?: string,
    textColor?: string
  ) {
    pushHistory();
    const dur = Math.max(5, totalDuration || 5);
    const layer: StickerLayer = {
      id: `stk-${Date.now()}`,
      content,
      kind,
      x: 50,
      y: 28,
      size: kind === "badge" ? 18 : 48,
      rotation: 0,
      opacity: 1,
      bgColor,
      textColor,
      animation: "pop",
      startTime: Math.min(currentTime, dur - 0.5),
      endTime: dur,
    };
    setStickers((prev) => [...prev, layer]);
    setSelectedTarget({ type: "sticker", id: layer.id });
  }

  function handleUploadAudio(files: FileList | null) {
    if (!files) return;
    pushHistory();
    Array.from(files).forEach((file) => {
      if (!file.type.startsWith("audio/")) return;
      const url = URL.createObjectURL(file);
      const probe = new Audio(url);
      probe.onloadedmetadata = () => {
        const dur = Number.isFinite(probe.duration) && probe.duration > 0 ? probe.duration : 10;
        const item: AudioTrackItem = {
          id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          url,
          source: "upload",
          volume: 0.85,
          muted: false,
          startTime: 0,
          duration: dur,
        };
        setAudioTracks((prev) => [...prev, item]);
        setSelectedTarget({ type: "audio", id: item.id });
      };
    });
  }

  function handleAddAudioFromBlob(
    name: string,
    url: string,
    duration: number,
    source: "voiceover" | "sfx"
  ) {
    pushHistory();
    const item: AudioTrackItem = {
      id: `aud-${Date.now()}`,
      name,
      url,
      source,
      volume: 0.9,
      muted: false,
      startTime: source === "sfx" ? currentTime : 0,
      duration,
    };
    setAudioTracks((prev) => [...prev, item]);
    setSelectedTarget({ type: "audio", id: item.id });
  }

  function handleMoveClip(id: string, dir: -1 | 1) {
    const idx = clips.findIndex((c) => c.id === id);
    if (idx < 0) return;
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= clips.length) return;
    pushHistory();
    const copy = [...clips];
    const [removed] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, removed);
    setClips(copy);
  }

  function handleSplitClip(id: string) {
    const idx = clips.findIndex((c) => c.id === id);
    if (idx < 0) return;
    const target = clips[idx];
    const dur = target.trimEnd - target.trimStart;
    if (dur < 1.2) return;
    pushHistory();
    const mid = Number((target.trimStart + dur / 2).toFixed(2));
    const first: MediaClip = { ...target, trimEnd: mid };
    const second: MediaClip = {
      ...target,
      id: `clip-split-${Date.now()}`,
      name: `${target.name} (2)`,
      trimStart: mid,
    };
    const copy = [...clips];
    copy.splice(idx, 1, first, second);
    setClips(copy);
  }

  function handleDeleteTarget(type: "clip" | "text" | "sticker" | "audio", id: string) {
    pushHistory();
    if (type === "clip") setClips((p) => p.filter((c) => c.id !== id));
    if (type === "text") setTexts((p) => p.filter((t) => t.id !== id));
    if (type === "sticker") setStickers((p) => p.filter((s) => s.id !== id));
    if (type === "audio") setAudioTracks((p) => p.filter((a) => a.id !== id));
    setSelectedTarget(null);
  }

  async function handleExport() {
    setPlaying(false);
    setIsExporting(true);
    setExportProgress(0);
    setStatusMsg("");
    try {
      const res = await exportProjectVideo({
        aspectRatio,
        resolution: exportResolution,
        fps: exportFps,
        format: exportFormat,
        clips,
        texts,
        stickers,
        audioTracks,
        totalDuration,
        onProgress: setExportProgress,
      });
      setStatusMsg(`Exported ${exportResolution} ${exportFps}fps ${res.format.toUpperCase()}!`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Export failed.");
    } finally {
      setIsExporting(false);
    }
  }

  function handleDuplicateTarget(
    type: "clip" | "text" | "sticker" | "audio",
    id: string
  ) {
    pushHistory();
    const stamp = Date.now();
    if (type === "clip") {
      const idx = clips.findIndex((c) => c.id === id);
      if (idx < 0) return;
      const copy: MediaClip = {
        ...clips[idx],
        id: `clip-dup-${stamp}`,
        name: `${clips[idx].name} (copy)`,
      };
      const next = [...clips];
      next.splice(idx + 1, 0, copy);
      setClips(next);
      setSelectedTarget({ type: "clip", id: copy.id });
    } else if (type === "text") {
      const item = texts.find((t) => t.id === id);
      if (!item) return;
      const copy: TextLayer = {
        ...item,
        id: `txt-dup-${stamp}`,
        y: Math.min(92, item.y + 8),
      };
      setTexts((p) => [...p, copy]);
      setSelectedTarget({ type: "text", id: copy.id });
    } else if (type === "sticker") {
      const item = stickers.find((s) => s.id === id);
      if (!item) return;
      const copy: StickerLayer = {
        ...item,
        id: `stk-dup-${stamp}`,
        x: Math.min(92, item.x + 8),
      };
      setStickers((p) => [...p, copy]);
      setSelectedTarget({ type: "sticker", id: copy.id });
    } else if (type === "audio") {
      const item = audioTracks.find((a) => a.id === id);
      if (!item) return;
      const copy: AudioTrackItem = {
        ...item,
        id: `aud-dup-${stamp}`,
        name: `${item.name} (copy)`,
        startTime: Number((item.startTime + 1).toFixed(1)),
      };
      setAudioTracks((p) => [...p, copy]);
      setSelectedTarget({ type: "audio", id: copy.id });
    }
    setStatusMsg("Duplicated!");
  }

  function handleFreezeFrame() {
    const vid = videoRef.current;
    if (!vid || !vid.videoWidth || !vid.videoHeight) {
      setStatusMsg("Play/pause a video frame first to freeze it.");
      return;
    }
    const c = document.createElement("canvas");
    c.width = vid.videoWidth;
    c.height = vid.videoHeight;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(vid, 0, 0, c.width, c.height);
    const dataUrl = c.toDataURL("image/png");
    pushHistory();
    const freezeClip: MediaClip = {
      id: `clip-freeze-${Date.now()}`,
      name: `Freeze Frame`,
      type: "image",
      url: dataUrl,
      duration: 3,
      trimStart: 0,
      trimEnd: 3,
      volume: 0,
      muted: true,
      speed: 1,
      filter: activeClip?.filter || "none",
      adjustments: { ...(activeClip?.adjustments || DEFAULT_ADJUSTMENTS) },
      transition: "none",
    };
    setClips((prev) => [...prev, freezeClip]);
    setSelectedTarget({ type: "clip", id: freezeClip.id });
    setStatusMsg("Freeze frame added to timeline!");
  }

  function handleSnapshotPng() {
    const vid = videoRef.current;
    if (vid && vid.videoWidth && vid.videoHeight) {
      const c = document.createElement("canvas");
      c.width = vid.videoWidth;
      c.height = vid.videoHeight;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(vid, 0, 0, c.width, c.height);
      const a = document.createElement("a");
      a.href = c.toDataURL("image/png");
      a.download = `edit-x-snapshot-${Date.now()}.png`;
      a.click();
      setStatusMsg("PNG snapshot saved!");
      return;
    }
    if (activeClip?.type === "image" && activeClip.url) {
      const a = document.createElement("a");
      a.href = activeClip.url;
      a.download = `edit-x-snapshot-${Date.now()}.png`;
      a.click();
      setStatusMsg("PNG snapshot saved!");
      return;
    }
    setStatusMsg("Import a video or image frame to capture a PNG snapshot.");
  }

  function handleApplyAiPlan(plan: AiEditPlan) {
    pushHistory();
    const edits = planToMaterializedEdits(plan, totalDuration || 6);
    if (edits.aspectRatio) setAspectRatio(edits.aspectRatio);
    if (edits.clips && edits.clips.length > 0) {
      setClips(edits.clips);
      setCurrentTime(0);
    }
    if (edits.texts && edits.texts.length > 0) {
      if (edits.clips && edits.clips.length > 0) {
        setTexts(edits.texts);
      } else {
        setTexts((prev) => [...prev, ...edits.texts!]);
      }
    }
    if (edits.stickers && edits.stickers.length > 0) {
      if (edits.clips && edits.clips.length > 0) {
        setStickers(edits.stickers);
      } else {
        setStickers((prev) => [...prev, ...edits.stickers!]);
      }
    }
    if (edits.setFilter && !edits.clips) {
      setClips((prev) =>
        prev.map((c) => (c.id === (selectedClip?.id || activeClip?.id) ? { ...c, filter: edits.setFilter! } : c))
      );
    }
    if (edits.setTransition && !edits.clips) {
      setClips((prev) =>
        prev.map((c) => (c.id === (selectedClip?.id || activeClip?.id) ? { ...c, transition: edits.setTransition! } : c))
      );
    }
    if (edits.setSpeed && !edits.clips) {
      setClips((prev) =>
        prev.map((c) => (c.id === (selectedClip?.id || activeClip?.id) ? { ...c, speed: edits.setSpeed! } : c))
      );
    }
    setStatusMsg(edits.reply);
  }

  const timelineSummary: TimelineSummary = useMemo(
    () => ({
      aspectRatio,
      totalDuration,
      clips: clips.map((c) => ({
        name: c.name,
        type: c.type,
        duration: Number((c.trimEnd - c.trimStart).toFixed(1)),
        filter: c.filter,
        transition: c.transition,
        speed: c.speed,
      })),
      texts: texts.map((t) => ({
        text: t.text,
        startTime: t.startTime,
        endTime: t.endTime,
        animation: t.animation,
      })),
      stickers: stickers.map((s) => ({
        content: s.content,
        kind: s.kind,
        startTime: s.startTime,
        endTime: s.endTime,
      })),
    }),
    [aspectRatio, totalDuration, clips, texts, stickers]
  );

  function handleGenerateCaptions(script: string) {
    pushHistory();
    const caps = generateTimedCaptions(script, totalDuration || 6);
    setTexts((prev) => [...prev, ...caps]);
    setStatusMsg(`${caps.length} timed captions added!`);
  }

  async function handleManualSave() {
    setSaveStatus("saving");
    await saveProjectToDB({
      id: projectId,
      name: projectName,
      aspectRatio,
      updatedAt: new Date().toLocaleString(),
      gradient: "from-violet-600 to-indigo-900",
      clips,
      texts,
      stickers,
      audioTracks,
    });
    setSaveStatus("saved");
    setStatusMsg("Project saved to browser storage!");
  }

  function handleExportProjectJson() {
    const payload = {
      version: 1,
      name: projectName,
      aspectRatio,
      clips,
      texts,
      stickers,
      audioTracks,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${projectName.toLowerCase().replace(/\s+/g, "-") || "edit-x"}.editx.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatusMsg("Project backup (.editx.json) downloaded!");
  }

  function handleImportProjectJson(file?: File) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result || "{}")) as {
          name?: string;
          aspectRatio?: AspectRatio;
          clips?: MediaClip[];
          texts?: TextLayer[];
          stickers?: StickerLayer[];
          audioTracks?: AudioTrackItem[];
        };
        pushHistory();
        if (data.name) setProjectName(data.name);
        if (data.aspectRatio) setAspectRatio(data.aspectRatio);
        if (Array.isArray(data.clips)) setClips(data.clips);
        if (Array.isArray(data.texts)) setTexts(data.texts);
        if (Array.isArray(data.stickers)) setStickers(data.stickers);
        if (Array.isArray(data.audioTracks)) setAudioTracks(data.audioTracks);
        setStatusMsg("Project backup imported!");
      } catch {
        setStatusMsg("Invalid .editx.json backup file.");
      }
    };
    reader.readAsText(file);
  }

  const selectedClip =
    selectedTarget?.type === "clip"
      ? clips.find((c) => c.id === selectedTarget.id) || activeClip
      : activeClip;
  const selectedText =
    selectedTarget?.type === "text"
      ? texts.find((t) => t.id === selectedTarget.id) || null
      : null;
  const selectedSticker =
    selectedTarget?.type === "sticker"
      ? stickers.find((s) => s.id === selectedTarget.id) || null
      : null;
  const selectedAudio =
    selectedTarget?.type === "audio"
      ? audioTracks.find((a) => a.id === selectedTarget.id) || null
      : null;

  return (
    <main className="flex min-h-screen flex-col bg-[#090b12] text-white">
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#10131e] px-4 py-2.5">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 font-black"
          >
            X
          </Link>
          <div>
            <h1 className="text-sm font-bold tracking-wide">EDIT-X STUDIO</h1>
            <p className="text-xs text-gray-400">{projectName}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {saveStatus === "saved" && (
            <span className="hidden items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-300 sm:inline-flex">
              <Check className="h-3 w-3" /> Saved
            </span>
          )}
          {saveStatus === "saving" && (
            <span className="hidden rounded-lg bg-white/5 px-2.5 py-1 text-[11px] text-gray-400 sm:inline-block">
              Saving...
            </span>
          )}
          <button
            onClick={handleManualSave}
            title="Save project"
            className="flex items-center gap-1 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-2 text-xs font-medium text-emerald-200 hover:bg-emerald-500/20"
          >
            <Save className="h-3.5 w-3.5" /> Save
          </button>
          <button
            onClick={handleExportProjectJson}
            title="Download project backup (.editx.json)"
            className="rounded-lg border border-white/10 bg-white/5 p-2 text-gray-300 hover:bg-white/10"
          >
            <FileDown className="h-4 w-4" />
          </button>
          <label
            title="Import project backup (.editx.json)"
            className="cursor-pointer rounded-lg border border-white/10 bg-white/5 p-2 text-gray-300 hover:bg-white/10"
          >
            <FileUp className="h-4 w-4" />
            <input
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                handleImportProjectJson(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          <button
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            title="Undo"
            className="rounded-lg border border-white/10 bg-white/5 p-2 text-gray-300 hover:bg-white/10 disabled:opacity-30"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            title="Redo"
            className="rounded-lg border border-white/10 bg-white/5 p-2 text-gray-300 hover:bg-white/10 disabled:opacity-30"
          >
            <Redo2 className="h-4 w-4" />
          </button>
          <Link
            href="/"
            className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium hover:bg-white/5"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Dashboard
          </Link>
        </div>
      </header>

      {/* Main 3-Column Editor */}
      <div className="flex flex-1 flex-col lg:flex-row">
        <LeftSidebar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          aspectRatio={aspectRatio}
          timelineSummary={timelineSummary}
          clips={clips}
          activeClip={selectedClip}
          onUploadMedia={handleUploadMedia}
          onAddColorSlide={handleAddColorSlide}
          onApplyTemplate={handleApplyTemplate}
          onApplyAiPlan={handleApplyAiPlan}
          onGenerateCaptions={handleGenerateCaptions}
          onAddText={handleAddText}
          onAddSticker={handleAddSticker}
          onUpdateClip={(id, patch) =>
            setClips((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)))
          }
          onUploadAudio={handleUploadAudio}
          onAddAudioFromBlob={handleAddAudioFromBlob}
        />

        {/* Center Stage + Playback + Timeline */}
        <section className="flex min-w-0 flex-1 flex-col">
          <PreviewStage
            aspectRatio={aspectRatio}
            activeClip={activeClip}
            clipLocalTime={clipLocalTime}
            currentTime={currentTime}
            playing={playing}
            texts={texts}
            stickers={stickers}
            selectedTarget={selectedTarget}
            onSelectTarget={setSelectedTarget}
            onUpdateText={(id, patch) =>
              setTexts((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)))
            }
            onUpdateSticker={(id, patch) =>
              setStickers((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)))
            }
            onQuickUpload={handleUploadMedia}
            videoRef={videoRef}
          />

          {/* Playback Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 bg-[#10131e] px-4 py-2.5">
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setPlaying(false);
                  setCurrentTime(0);
                }}
                disabled={totalDuration === 0}
                className="rounded-lg border border-white/10 p-2 text-gray-300 hover:bg-white/10 disabled:opacity-30"
                title="Back to start"
              >
                <SkipBack className="h-4 w-4" />
              </button>
              <button
                onClick={() => setPlaying((p) => !p)}
                disabled={totalDuration === 0}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-600 text-white hover:bg-violet-500 disabled:opacity-30"
                title="Play / Pause (Space)"
              >
                {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-white" />}
              </button>
              <span className="ml-2 font-mono text-xs text-gray-400">
                {formatTime(currentTime)} / {formatTime(totalDuration)}
              </span>
            </div>

            {statusMsg && (
              <span className="text-xs font-medium text-violet-300">{statusMsg}</span>
            )}
          </div>

          <Timeline
            clips={clips}
            texts={texts}
            stickers={stickers}
            audioTracks={audioTracks}
            currentTime={currentTime}
            totalDuration={totalDuration}
            selectedTarget={selectedTarget}
            onSelectTarget={setSelectedTarget}
            onSeek={(t) => {
              setPlaying(false);
              setCurrentTime(t);
            }}
            onMoveClip={handleMoveClip}
            onSplitClip={handleSplitClip}
            onDeleteTarget={handleDeleteTarget}
            onToggleAudioMute={(id) =>
              setAudioTracks((prev) =>
                prev.map((a) => (a.id === id ? { ...a, muted: !a.muted } : a))
              )
            }
          />
        </section>

        <RightInspector
          aspectRatio={aspectRatio}
          onAspectRatioChange={setAspectRatio}
          exportResolution={exportResolution}
          onExportResolutionChange={setExportResolution}
          exportFps={exportFps}
          onExportFpsChange={setExportFps}
          exportFormat={exportFormat}
          onExportFormatChange={setExportFormat}
          totalDuration={totalDuration}
          selectedTarget={selectedTarget}
          selectedClip={selectedClip}
          selectedText={selectedText}
          selectedSticker={selectedSticker}
          selectedAudio={selectedAudio}
          onUpdateClip={(id, patch) =>
            setClips((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)))
          }
          onUpdateText={(id, patch) =>
            setTexts((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)))
          }
          onUpdateSticker={(id, patch) =>
            setStickers((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)))
          }
          onUpdateAudio={(id, patch) =>
            setAudioTracks((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)))
          }
          onDuplicateTarget={handleDuplicateTarget}
          onFreezeFrame={handleFreezeFrame}
          onSnapshotPng={handleSnapshotPng}
          onDeleteTarget={handleDeleteTarget}
          onExport={handleExport}
          isExporting={isExporting}
          exportProgress={exportProgress}
          canExport={clips.length > 0}
        />
      </div>
    </main>
  );
}

export default function EditorPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#090b12] text-sm text-gray-400">
          Loading Edit-X Studio...
        </div>
      }
    >
      <EditorWorkspace />
    </Suspense>
  );
}
