
"use client";

import { useEffect, useRef, useState } from "react";

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds)) return "00:00";

  const minutes = Math.floor(seconds / 60);
  const remaining = Math.floor(seconds % 60);

  return `${String(minutes).padStart(2, "0")}:${String(
    remaining
  ).padStart(2, "0")}`;
}

export default function EditorPage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState("");
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [audioFiles, setAudioFiles] = useState<File[]>([]);
const [audioUrl, setAudioUrl] = useState("");
const [audioPlaying, setAudioPlaying] = useState(false);
const audioRef = useRef<HTMLAudioElement>(null);
const audioContextRef = useRef<AudioContext | null>(null);
const audioSourceRef = useRef<MediaElementAudioSourceNode | null>(null);
const audioDestinationRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const [imageUrl, setImageUrl] = useState("");
  const [overlayText, setOverlayText] = useState("");
const [textColor, setTextColor] = useState("#ffffff");
const [textSize, setTextSize] = useState(32);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [activePanel, setActivePanel] = useState("Media");
  const [aspectRatio, setAspectRatio] = useState("16:9");
  const [selectedEffect, setSelectedEffect] = useState("none");
  const [selectedTransition, setSelectedTransition] = useState("none");
const [selectedSticker, setSelectedSticker] = useState("");
const [isExporting, setIsExporting] = useState(false);
const [exportProgress, setExportProgress] = useState(0);

  useEffect(() => {
    if (!videoFile) {
      setVideoUrl("");
      return;
    }

    const url = URL.createObjectURL(videoFile);
    setVideoUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [videoFile]);

  useEffect(() => {
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, [videoFile]);

  async function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      try {
        await video.play();
      } catch {
        setPlaying(false);
      }
    } else {
      video.pause();
    }
  }
async function exportVideo() {
  const video = videoRef.current;

  if (!video || !video.videoWidth || !video.videoHeight) {
    alert("Please import a video before exporting.");
    return;
  }

  if (!("MediaRecorder" in window)) {
    alert("Video export is not supported in this browser.");
    return;
  }

  setIsExporting(true);
  setExportProgress(0);

  try {
    const canvas = canvasRef.current;
    if (!canvas) throw new Error("Export canvas not found.");

    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is not supported.");

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const stream = canvas.captureStream(30);
    const audioElement = audioRef.current;

if (audioUrl && audioElement) {
  if (!audioContextRef.current) {
    audioContextRef.current = new AudioContext();
  }

  const audioContext = audioContextRef.current;

  if (!audioSourceRef.current) {
    audioSourceRef.current =
      audioContext.createMediaElementSource(audioElement);

    audioSourceRef.current.connect(audioContext.destination);
  }

  if (!audioDestinationRef.current) {
    audioDestinationRef.current =
      audioContext.createMediaStreamDestination();

    audioSourceRef.current.connect(audioDestinationRef.current);
  }

  await audioContext.resume();

  audioDestinationRef.current.stream
    .getAudioTracks()
    .forEach((track) => stream.addTrack(track));
}
    const chunks: BlobPart[] = [];

    const recorder = new MediaRecorder(stream, {
      mimeType: "video/webm",
    });

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };

    recorder.onstop = () => {
      if (audioRef.current) {
  audioRef.current.pause();
  audioRef.current.currentTime = 0;
}
      const blob = new Blob(chunks, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = "edited-video.webm";
      link.click();

      URL.revokeObjectURL(url);
      stream.getTracks().forEach((track) => track.stop());
      setIsExporting(false);
      setExportProgress(100);
    };

    recorder.start();

    const drawFrame = () => {
      if (video.ended || video.paused) {
        if (recorder.state === "recording") recorder.stop();
        return;
      }

      context.filter = getComputedStyle(video).filter || "none";
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      if (overlayText.trim()) {
  context.font = `bold ${textSize}px Arial`;
  context.fillStyle = textColor;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.shadowColor = "rgba(0,0,0,0.8)";
  context.shadowBlur = 6;
  context.fillText(
    overlayText,
    canvas.width / 2,
    canvas.height / 2,
    canvas.width * 0.9
  );
  context.shadowBlur = 0;
}

if (selectedSticker) {
  context.font = `${Math.min(canvas.width * 0.15, 100)}px Arial`;
  context.textAlign = "center";
  context.fillText(
    selectedSticker,
    canvas.width / 2,
    canvas.height * 0.25
  );
}
      context.filter = "none";

      requestAnimationFrame(drawFrame);
    };

    video.currentTime = 0;

if (audioUrl && audioElement) {
  audioElement.currentTime = 0;
  await audioElement.play();
}

await video.play();
drawFrame();

    const updateProgress = () => {
      if (video.duration > 0) {
        setExportProgress(
          Math.min(99, Math.round((video.currentTime / video.duration) * 100))
        );
      }

      if (!video.ended && !video.paused) {
        requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
  } catch (error) {
    console.error(error);
    alert("Export failed. Please try again.");
    setIsExporting(false);
  }
}
  function handleSeek(value: string) {
    const time = Number(value);
    setCurrentTime(time);

    if (videoRef.current) {
      videoRef.current.currentTime = time;
    }
  }

  function handleUpload(file?: File) {
    if (!file) return;

    if (!file.type.startsWith("video/")) {
      alert("Please select a valid video file.");
      return;
    }

    setVideoFile(file);
  }

function handleMultipleUpload(files: FileList | null) {
  if (!files) return;

  const selectedFiles = Array.from(files).filter(
    (file) =>
      file.type.startsWith("video/") ||
      file.type.startsWith("image/")
  );

  if (selectedFiles.length === 0) {
    alert("Please select video or image files.");
    return;
  }

  setMediaFiles((previous) => {
    const newFiles = selectedFiles.filter(
      (file) =>
        !previous.some(
          (existing) =>
            existing.name === file.name &&
            existing.size === file.size &&
            existing.lastModified === file.lastModified
        )
    );

    return [...previous, ...newFiles];
  });
}

function handleAudioUpload(files: FileList | null) {
  if (!files) return;

  const selectedFiles = Array.from(files).filter((file) =>
    file.type.startsWith("audio/")
  );

  if (selectedFiles.length === 0) {
    alert("Please select audio files.");
    return;
  }

  setAudioFiles((previous) => {
    const newFiles = selectedFiles.filter(
      (file) =>
        !previous.some(
          (existing) =>
            existing.name === file.name &&
            existing.size === file.size &&
            existing.lastModified === file.lastModified
        )
    );

    return [...previous, ...newFiles];
  });
}

function selectAudio(file: File) {
  setAudioUrl(URL.createObjectURL(file));
  setAudioPlaying(false);
}

function removeMedia(index: number) {
  setMediaFiles((previous) =>
    previous.filter((_, i) => i !== index)
  );
}

function selectMedia(file: File) {
  if (file.type.startsWith("video/")) {
    setImageUrl("");
    setVideoFile(file);
  } else if (file.type.startsWith("image/")) {
    setImageUrl(URL.createObjectURL(file));
    setVideoFile(null);
  }
}


  return (
    <main className="flex min-h-screen flex-col bg-[#090b12] text-white">
      {/* Top Navigation */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#10131e] px-4 py-3">
        <div className="flex items-center gap-3">
          <a
            href="/"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 font-bold"
          >
            V
          </a>
          <div>
            <h1 className="text-sm font-bold tracking-wide">VIDEO STUDIO</h1>
            <p className="text-xs text-gray-500">Video Editor</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden text-xs text-gray-500 sm:block">
            {videoFile ? videoFile.name : "Untitled Project"}
          </span>
          <button
            onClick={() => (window.location.href = "/")}
            className="rounded-lg border border-white/10 px-4 py-2 text-sm hover:bg-white/5"
          >
            Exit Editor
          </button>
        </div>
      </header>

      {/* Editor Workspace */}
      <div className="grid flex-1 grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)_250px]">
       

{/* Left Toolbar */}
<aside className="border-b border-white/10 bg-[#10131e] p-3 lg:border-b-0 lg:border-r">
  <div className="grid grid-cols-3 gap-2 lg:grid-cols-1">
    {[
      { name: "Media", icon: "▣" },
      { name: "Audio", icon: "♫" },
      { name: "Text", icon: "T" },
      { name: "Effects", icon: "✧" },
      { name: "Transitions", icon: "◈" },
      { name: "Stickers", icon: "☆" },
    ].map((item) => (
      <button
        key={item.name}
        onClick={() => setActivePanel(item.name)}
        className={`flex items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${
          activePanel === item.name
            ? "bg-violet-600/20 text-violet-300"
            : "text-gray-400 hover:bg-white/5 hover:text-white"
        }`}
      >
        <span className="text-xl">{item.icon}</span>
        {item.name}
      </button>
    ))}
  </div>

  <div className="mt-5 hidden lg:block">
    <div className="mb-3 text-sm font-semibold">{activePanel}</div>

    {activePanel === "Media" ? (
      <>
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-violet-400/40 bg-violet-500/5 p-5 text-center transition hover:bg-violet-500/10">
          <span className="mb-2 text-3xl text-violet-300">↑</span>
          <span className="text-sm font-medium">Import Media</span>
          <span className="mt-1 text-xs text-gray-500">
            Select videos and images from your device
          </span>
          <input
            type="file"
            accept="video/*,image/*"
            multiple
            className="hidden"
            onChange={(event) => {
              handleMultipleUpload(event.target.files);
              event.target.value = "";
            }}
          />
        </label>

        <div className="mt-5 space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold text-gray-400">
              Imported Media
            </h4>
            <span className="text-xs text-gray-500">
              {mediaFiles.length} files
            </span>
          </div>

          {mediaFiles.map((file, index) => (
            <div
              key={`${file.name}-${file.lastModified}-${index}`}
              className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] p-2"
            >
              <button
                onClick={() => selectMedia(file)}
                className="min-w-0 flex-1 text-left"
              >
                <div className="truncate text-xs font-medium">{file.name}</div>
                <div className="mt-1 text-[10px] text-gray-500">
                  {file.type.startsWith("video/") ? "Video" : "Image"}
                  {" · "}
                  {(file.size / (1024 * 1024)).toFixed(1)} MB
                </div>
              </button>
              <button
                onClick={() => removeMedia(index)}
                className="rounded-md px-2 py-1 text-xs text-red-400 hover:bg-red-500/10"
                aria-label={`Remove ${file.name}`}
              >
                ✕
              </button>
            </div>
          ))}

          {mediaFiles.length === 0 && (
            <p className="text-xs text-gray-600">No media imported yet.</p>
          )}
        </div>
      </>

) : activePanel === "Audio" ? (
  <div className="space-y-4 rounded-xl border border-white/10 bg-white/[0.03] p-3">
    <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-emerald-400/40 bg-emerald-500/5 p-5 text-center hover:bg-emerald-500/10">
      <span className="mb-2 text-3xl text-emerald-300">♫</span>
      <span className="text-sm font-medium">Import Audio</span>
      <span className="mt-1 text-xs text-gray-500">
        Select MP3, WAV or other audio files
      </span>
      <input
        type="file"
        accept="audio/*"
        multiple
        className="hidden"
        onChange={(event) => {
          handleAudioUpload(event.target.files);
          event.target.value = "";
        }}
      />
    </label>

    <div className="space-y-2">
      <div className="flex justify-between">
        <h4 className="text-xs font-semibold text-gray-400">
          Imported Audio
        </h4>
        <span className="text-xs text-gray-500">
          {audioFiles.length} files
        </span>
      </div>

      {audioFiles.map((file, index) => (
        <button
          key={`${file.name}-${index}`}
          onClick={() => selectAudio(file)}
          className="w-full truncate rounded-lg border border-emerald-400/20 bg-emerald-500/5 p-3 text-left text-xs text-emerald-200 hover:bg-emerald-500/10"
        >
          ♫ {file.name}
        </button>
      ))}

      {audioFiles.length === 0 && (
        <p className="text-xs text-gray-600">
          No audio imported yet.
        </p>
      )}
    </div>
  </div>

    ) : activePanel === "Effects" ? (
  <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
    <p className="text-xs text-gray-400">Choose Video Effect</p>

    {[
      { name: "None", value: "none" },
      { name: "Warm", value: "warm" },
      { name: "Vintage", value: "vintage" },
      { name: "Black & White", value: "grayscale" },
      { name: "Bright", value: "bright" },
      { name: "Cool", value: "cool" },
    ].map((effect) => (
      <button
        key={effect.value}
        onClick={() => setSelectedEffect(effect.value)}
        className={`w-full rounded-lg border p-3 text-left text-sm ${
          selectedEffect === effect.value
            ? "border-violet-400 bg-violet-500/20 text-violet-200"
            : "border-white/10 bg-white/[0.03] text-gray-300 hover:bg-white/10"
        }`}
      >
        {effect.name}
        {selectedEffect === effect.value && " ✓"}
      </button>
    ))}
  </div>
) : activePanel === "Transitions" ? (
  <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
    <p className="text-xs text-gray-400">Choose Transition</p>

    {[
      { name: "None", value: "none" },
      { name: "Fade In", value: "fade" },
      { name: "Zoom In", value: "zoom" },
      { name: "Slide Left", value: "slide" },
    ].map((transition) => (
      <button
        key={transition.value}
        onClick={() => setSelectedTransition(transition.value)}
        className={`w-full rounded-lg border p-3 text-left text-sm transition ${
  selectedTransition === transition.value
    ? "border-violet-400 bg-violet-500/20 text-white"
    : "border-white/10 bg-white/[0.03] text-gray-300 hover:bg-white/10"
}`}
      >
        {transition.name}
      </button>
    ))}
  </div>
) : activePanel === "Stickers" ? (
  <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
    <p className="text-xs text-gray-400">Choose a Sticker</p>

    <div className="grid grid-cols-4 gap-2">
      {["⭐", "🔥", "❤️", "⚡", "🎮", "🚀", "👑", "💎", "🎯", "✨", "🏆", "🌈"].map(
        (sticker) => (
          <button
            key={sticker}
            onClick={() => setSelectedSticker(sticker)}
            className={`rounded-lg border p-3 text-2xl ${
              selectedSticker === sticker
                ? "border-violet-400 bg-violet-500/20"
                : "border-white/10 bg-white/[0.03] hover:bg-white/10"
            }`}
          >
            {sticker}
          </button>
        )
      )}
    </div>

    <button
      onClick={() => setSelectedSticker("")}
      className="w-full rounded-lg border border-white/10 py-2 text-xs text-gray-300 hover:bg-white/10"
    >
      Remove Sticker
    </button>
  </div>
  ) : activePanel === "Text" ? (
      <div className="space-y-4 rounded-xl border border-white/10 bg-white/[0.03] p-3">
        <div>
          <label className="mb-2 block text-xs text-gray-400">
            Text Content
          </label>
          <textarea
            value={overlayText}
            onChange={(event) => setOverlayText(event.target.value)}
            placeholder="Enter your text..."
            rows={3}
            className="w-full rounded-lg border border-white/10 bg-[#191d2b] p-3 text-sm outline-none"
          />
        </div>

        <div>
          <label className="mb-2 block text-xs text-gray-400">
            Text Color
          </label>
          <input
            type="color"
            value={textColor}
            onChange={(event) => setTextColor(event.target.value)}
            className="h-10 w-full cursor-pointer rounded-lg bg-transparent"
          />
        </div>

        <div>
          <label className="mb-2 block text-xs text-gray-400">
            Text Size: {textSize}px
          </label>
          <input
            type="range"
            min="12"
            max="72"
            value={textSize}
            onChange={(event) => setTextSize(Number(event.target.value))}
            className="w-full accent-violet-500"
          />
        </div>

        <button
          onClick={() => {
            if (!overlayText.trim()) {
              alert("Please enter some text first.");
              return;
            }
            setActivePanel("Media");
          }}
          className="w-full rounded-lg bg-violet-600 py-3 text-sm font-semibold hover:bg-violet-500"
        >
          Add Text
        </button>
      </div>
    ) : (
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-center">
        <div className="text-2xl text-violet-300">✧</div>
        <p className="mt-2 text-sm">{activePanel}</p>
        <p className="mt-2 text-xs leading-5 text-gray-500">
          This feature will be available in a future update.
        </p>
      </div>
    )}
  </div>
</aside>


        {/* Center Preview and Timeline */}
        <section className="flex min-w-0 flex-col bg-[#090b12]">
          {/* Preview Header */}
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <span className="text-sm font-semibold">Preview</span>

            <select
              value={aspectRatio}
              onChange={(event) => setAspectRatio(event.target.value)}
              className="rounded-lg border border-white/10 bg-[#171b29] px-3 py-2 text-xs outline-none"
            >
              <option value="16:9">16:9 Landscape</option>
              <option value="9:16">9:16 Portrait</option>
              <option value="1:1">1:1 Square</option>
            </select>
          </div>
<canvas
  ref={canvasRef}
  className="hidden"
/>
          {/* Video Stage */}
          <div className="flex min-h-[320px] flex-1 items-center justify-center p-4 sm:p-8">
            <div
              className="relative flex max-h-[480px] w-full items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-black"
              style={{
                aspectRatio: aspectRatio.replace(":", "/"),
                maxWidth: aspectRatio === "9:16" ? "280px" : "850px",
              }}
            >
              {imageUrl ? (
  <img
  src={imageUrl}
  alt="Selected media preview"
  className="h-full w-full object-contain"
  style={{
    filter:
      selectedEffect === "warm"
        ? "sepia(0.35) saturate(1.4)"
        : selectedEffect === "vintage"
        ? "sepia(0.6) contrast(1.15)"
        : selectedEffect === "grayscale"
        ? "grayscale(1)"
        : selectedEffect === "bright"
        ? "brightness(1.3) contrast(1.05)"
        : selectedEffect === "cool"
        ? "saturate(0.9) hue-rotate(15deg)"
        : "none",
  }}
/>
               
              ) : videoUrl ? (
  <video
    ref={videoRef}
    src={videoUrl}
    className="h-full w-full object-contain"
    style={{
      filter:
        selectedEffect === "warm"
          ? "sepia(0.35) saturate(1.4)"
          : selectedEffect === "vintage"
          ? "sepia(0.6) contrast(1.15)"
          : selectedEffect === "grayscale"
          ? "grayscale(1)"
          : selectedEffect === "bright"
          ? "brightness(1.3) contrast(1.05)"
          : selectedEffect === "cool"
          ? "saturate(0.9) hue-rotate(15deg)"
          : "none",
      opacity:
        selectedTransition === "fade" && currentTime < 2
          ? currentTime / 2
          : 1,
      transform:
        selectedTransition === "zoom" && currentTime < 2
          ? `scale(${1 + (1 - currentTime / 2) * 0.3})`
          : selectedTransition === "slide" && currentTime < 2
          ? `translateX(${(currentTime / 2 - 1) * 100}%)`
          : "none",
    }}
    playsInline
    onLoadedMetadata={(event) =>
      setDuration(event.currentTarget.duration)
    }
    onTimeUpdate={(event) =>
      setCurrentTime(event.currentTarget.currentTime)
    }
    onPlay={() => setPlaying(true)}
    onPause={() => setPlaying(false)}
    onEnded={() => setPlaying(false)}
  />
) : (
                <label className="flex h-full w-full cursor-pointer flex-col items-center justify-center p-6 text-center">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/15 text-3xl text-violet-300">
                    ↑
                  </div>
                  <h2 className="text-lg font-semibold">
                    Import Your Video
                  </h2>
                  <p className="mt-2 max-w-xs text-sm text-gray-500">
                    Upload a video from your computer or mobile device to
                    start editing.
                  </p>
                  <span className="mt-5 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold">
                    Choose Video
                  </span>
                  <input
                    type="file"
                    accept="video/*"
                    className="hidden"
                    onChange={(event) =>
                      handleUpload(event.target.files?.[0])
                    }
                  />
                </label>



              )}

{overlayText.trim() && (
  <div
    className="pointer-events-none absolute left-1/2 top-1/2 z-10 w-[90%] -translate-x-1/2 -translate-y-1/2 text-center font-bold"
    style={{
      color: textColor,
      fontSize: `${textSize}px`,
      textShadow: "2px 2px 6px rgba(0,0,0,0.8)",
      overflowWrap: "anywhere",
    }}
  >
    {overlayText}
  </div>
)}
{selectedSticker && (
  <div
    className="pointer-events-none absolute left-1/2 top-[25%] z-20 -translate-x-1/2 text-6xl"
    style={{
      filter: "drop-shadow(2px 2px 5px rgba(0,0,0,0.7))",
    }}
  >
    {selectedSticker}
  </div>
)}


            </div>
          </div>

          {/* Playback Controls */}

{audioUrl && (
  <div className="border-t border-white/10 bg-[#10131e] p-4">
    <div className="mb-2 flex items-center justify-between">
      <span className="text-xs font-semibold text-emerald-300">
        Audio Preview
      </span>
      <button
        onClick={() => {
          if (audioRef.current) {
            if (audioPlaying) {
              audioRef.current.pause();
            } else {
              audioRef.current.play();
            }
          }
        }}
        className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold"
      >
        {audioPlaying ? "Pause Audio" : "Play Audio"}
      </button>
    </div>

    <audio
      ref={audioRef}
      src={audioUrl}
      controls
      className="w-full"
      onPlay={() => setAudioPlaying(true)}
      onPause={() => setAudioPlaying(false)}
      onEnded={() => setAudioPlaying(false)}
    />
  </div>
)}

          <div className="border-t border-white/10 bg-[#10131e] p-4">
            <div className="mb-3 flex items-center justify-center gap-5">
              <span className="font-mono text-xs text-gray-400">
                {formatTime(currentTime)}
              </span>

              <button
                onClick={togglePlayback}
                disabled={!videoUrl}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-violet-600 text-lg transition hover:bg-violet-500 disabled:opacity-30"
                aria-label={playing ? "Pause video" : "Play video"}
              >
                {playing ? "Ⅱ" : "▶"}
              </button>

              <span className="font-mono text-xs text-gray-400">
                {formatTime(duration)}
              </span>
            </div>

            <input
              type="range"
              min="0"
              max={duration || 0}
              step="0.1"
              value={currentTime}
              disabled={!videoUrl || duration === 0}
              onChange={(event) => handleSeek(event.target.value)}
              className="w-full cursor-pointer accent-violet-500 disabled:opacity-30"
              aria-label="Video playback position"
            />
          </div>

          
{/* Timeline */}
<div className="border-t border-white/10 bg-[#10131e] p-4">
  <div className="mb-4 flex items-center justify-between">
    <h3 className="text-sm font-semibold">Timeline</h3>
    <span className="text-xs text-gray-500">
      {mediaFiles.length} Media Files
    </span>
  </div>

  <div className="space-y-3 overflow-x-auto rounded-xl border border-white/10 bg-[#090c14] p-3">
    {/* Time Ruler */}
    <div className="flex min-w-[500px] justify-between font-mono text-[10px] text-gray-500">
      <span>00:00</span>
      <span>00:05</span>
      <span>00:10</span>
      <span>00:15</span>
      <span>{formatTime(duration)}</span>
    </div>

    {/* Video Track */}
    <div className="min-w-[500px]">
      <p className="mb-2 text-xs text-violet-300">Video Track</p>
      <div className="flex min-h-14 items-center gap-2 rounded-lg border border-white/10 bg-[#181d2a] p-2">
        {mediaFiles.filter((file) => file.type.startsWith("video/")).length === 0 ? (
          <span className="text-xs text-gray-600">No video clips</span>
        ) : (
          mediaFiles
            .filter((file) => file.type.startsWith("video/"))
            .map((file, index) => (
              <button
                key={`${file.name}-${index}`}
                onClick={() => selectMedia(file)}
                className="max-w-40 truncate rounded-md border border-violet-400/40 bg-violet-600/20 px-3 py-3 text-xs text-violet-200"
                title={file.name}
              >
                {file.name}
              </button>
            ))
        )}
      </div>
    </div>

    {/* Image Track */}
    <div className="min-w-[500px]">
      <p className="mb-2 text-xs text-sky-300">Image Track</p>
      <div className="flex min-h-14 items-center gap-2 rounded-lg border border-white/10 bg-[#181d2a] p-2">
        {mediaFiles.filter((file) => file.type.startsWith("image/")).length === 0 ? (
          <span className="text-xs text-gray-600">No image clips</span>
        ) : (
          mediaFiles
            .filter((file) => file.type.startsWith("image/"))
            .map((file, index) => (
              <div
                key={`${file.name}-${index}`}
                className="max-w-40 truncate rounded-md border border-sky-400/40 bg-sky-600/20 px-3 py-3 text-xs text-sky-200"
                title={file.name}
              >
                {file.name}
              </div>
            ))
        )}
      </div>
    </div>

    {/* Audio Track */}
    <div className="min-w-[500px]">
      <p className="mb-2 text-xs text-emerald-300">Audio Track</p>
      
<div className="flex min-h-14 items-center gap-2 overflow-x-auto rounded-lg border border-white/10 bg-[#181d2a] p-2">
  {audioFiles.length === 0 ? (
    <span className="text-xs text-gray-600">
      No audio clips
    </span>
  ) : (
    audioFiles.map((file, index) => (
      <button
        key={`${file.name}-${index}`}
        onClick={() => selectAudio(file)}
        className="max-w-40 truncate rounded-md border border-emerald-400/40 bg-emerald-600/20 px-3 py-3 text-xs text-emerald-200"
        title={file.name}
      >
        ♫ {file.name}
      </button>
    ))
  )}
</div>

    </div>
  </div>
</div>

        </section>

        {/* Right Properties Panel */}
        <aside className="border-t border-white/10 bg-[#10131e] p-4 lg:border-l lg:border-t-0">
          <h3 className="mb-5 text-sm font-semibold">Project Settings</h3>

          <div className="space-y-5">
            <div>
              <label className="mb-2 block text-xs text-gray-400">
                Canvas Ratio
              </label>
              <select
                value={aspectRatio}
                onChange={(event) => setAspectRatio(event.target.value)}
                className="w-full rounded-lg border border-white/10 bg-[#191d2b] p-3 text-sm outline-none"
              >
                <option value="16:9">16:9 Landscape</option>
                <option value="9:16">9:16 Portrait</option>
                <option value="1:1">1:1 Square</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-xs text-gray-400">
                Video Information
              </label>
              <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <div className="flex justify-between gap-2 text-xs">
                  <span className="text-gray-500">File</span>
                  <span className="max-w-32 truncate text-right">
                    {videoFile?.name || "No video"}
                  </span>
                </div>

                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Duration</span>
                  <span>{formatTime(duration)}</span>
                </div>

                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">File Size</span>
                  <span>
                    {videoFile
                      ? `${(videoFile.size / (1024 * 1024)).toFixed(1)} MB`
                      : "—"}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-violet-400/20 bg-violet-500/5 p-4">
              <h4 className="text-sm font-semibold text-violet-200">
                Editor Tools
              </h4>
              <p className="mt-2 text-xs leading-5 text-gray-400">
                Timeline editing, text, audio, effects and export tools are
                being developed step by step.
              </p>
            </div>

            
            <button
  onClick={exportVideo}
  disabled={isExporting || !videoFile}
  className="w-full rounded-xl bg-violet-600 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:bg-violet-600/40 disabled:text-white/50"
>
  {isExporting
    ? `Exporting... ${exportProgress}%`
    : "Export Video"}
</button>

{isExporting && (
  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
    <div
      className="h-full rounded-full bg-violet-500 transition-all"
      style={{ width: `${exportProgress}%` }}
    />
  </div>
)}
          </div>
        </aside>
      </div>
    </main>
  );
}
