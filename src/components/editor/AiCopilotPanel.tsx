"use client";

import { useState } from "react";
import { AspectRatio } from "@/types/editor";
import {
  AiCommandAction,
  AiGeneratedProject,
  generateVideoWithAI,
  parseAiEditCommand,
} from "@/utils/aiEngine";
import { Bot, Captions, KeyRound, Send, Sparkles, Wand2 } from "lucide-react";

interface AiCopilotPanelProps {
  aspectRatio: AspectRatio;
  onApplyAiProject: (proj: AiGeneratedProject) => void;
  onExecuteAiCommand: (action: AiCommandAction) => void;
  onGenerateCaptions: (script: string) => void;
}

export default function AiCopilotPanel({
  aspectRatio,
  onApplyAiProject,
  onExecuteAiCommand,
  onGenerateCaptions,
}: AiCopilotPanelProps) {
  const [mode, setMode] = useState<"generate" | "copilot" | "captions">("generate");

  // Prompt-to-Video state
  const [prompt, setPrompt] = useState("");
  const [tone, setTone] = useState<"energetic" | "cinematic" | "promo" | "educational">("energetic");
  const [genRatio, setGenRatio] = useState<AspectRatio>(aspectRatio);
  const [generating, setGenerating] = useState(false);

  // Optional free Gemini key (stored locally)
  const [showKeyBox, setShowKeyBox] = useState(false);
  const [geminiKey, setGeminiKey] = useState(() =>
    typeof window !== "undefined" ? localStorage.getItem("editx_gemini_key") || "" : ""
  );

  // Chat-to-Edit Copilot state
  const [cmdInput, setCmdInput] = useState("");
  const [chatLog, setChatLog] = useState<{ role: "user" | "ai"; text: string }[]>([
    {
      role: "ai",
      text: 'Namaste! Main aapka free AI Editor hoon. Command likhein jaise: "9:16 kar do", "cyberpunk filter", "add text Hello", ya "add fire sticker".',
    },
  ]);

  // Auto-Captions state
  const [captionScript, setCaptionScript] = useState("");

  async function handleGenerateVideo() {
    if (!prompt.trim()) return;
    setGenerating(true);
    try {
      const result = await generateVideoWithAI(prompt, genRatio, tone, geminiKey);
      onApplyAiProject(result);
    } finally {
      setGenerating(false);
    }
  }

  function handleSendCommand() {
    const text = cmdInput.trim();
    if (!text) return;
    const action = parseAiEditCommand(text);
    onExecuteAiCommand(action);
    setChatLog((prev) => [
      ...prev,
      { role: "user", text },
      { role: "ai", text: action.reply },
    ]);
    setCmdInput("");
  }

  return (
    <div className="space-y-3">
      {/* Mode Switcher */}
      <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-[#090b12] p-1">
        <button
          onClick={() => setMode("generate")}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-medium ${
            mode === "generate" ? "bg-violet-600 text-white" : "text-gray-400 hover:text-white"
          }`}
        >
          <Sparkles className="h-3 w-3" /> Video
        </button>
        <button
          onClick={() => setMode("copilot")}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-medium ${
            mode === "copilot" ? "bg-violet-600 text-white" : "text-gray-400 hover:text-white"
          }`}
        >
          <Bot className="h-3 w-3" /> Copilot
        </button>
        <button
          onClick={() => setMode("captions")}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-medium ${
            mode === "captions" ? "bg-violet-600 text-white" : "text-gray-400 hover:text-white"
          }`}
        >
          <Captions className="h-3 w-3" /> Captions
        </button>
      </div>

      {mode === "generate" && (
        <div className="space-y-3">
          <p className="text-[11px] text-gray-400">
            InVideo-style 100% Free AI: Topic likhein aur multi-scene video banayein.
          </p>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={3}
            placeholder="e.g. Top 3 gaming tips for Free Fire players in Nepal"
            className="w-full rounded-xl border border-white/10 bg-[#171b29] p-2.5 text-xs outline-none focus:border-violet-500"
          />

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-[10px] text-gray-400">Style / Tone</label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value as typeof tone)}
                className="w-full rounded-lg border border-white/10 bg-[#171b29] p-1.5 text-xs outline-none"
              >
                <option value="energetic">Energetic</option>
                <option value="cinematic">Cinematic</option>
                <option value="promo">Ad / Promo</option>
                <option value="educational">Educational</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[10px] text-gray-400">Format</label>
              <select
                value={genRatio}
                onChange={(e) => setGenRatio(e.target.value as AspectRatio)}
                className="w-full rounded-lg border border-white/10 bg-[#171b29] p-1.5 text-xs outline-none"
              >
                <option value="9:16">9:16 Reels</option>
                <option value="16:9">16:9 YouTube</option>
                <option value="1:1">1:1 Square</option>
              </select>
            </div>
          </div>

          <button
            onClick={handleGenerateVideo}
            disabled={generating || !prompt.trim()}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 py-2.5 text-xs font-semibold text-white hover:from-violet-500 hover:to-fuchsia-500 disabled:opacity-40"
          >
            <Wand2 className="h-3.5 w-3.5" />
            {generating ? "Generating Scenes..." : "Generate Video (Free)"}
          </button>

          <button
            onClick={() => setShowKeyBox((v) => !v)}
            className="flex w-full items-center justify-center gap-1 text-[10px] text-gray-500 hover:text-gray-300"
          >
            <KeyRound className="h-3 w-3" />
            {showKeyBox ? "Hide Optional Gemini Key" : "Optional: Connect Free Gemini Key"}
          </button>

          {showKeyBox && (
            <div className="rounded-lg border border-white/10 bg-[#090b12] p-2">
              <input
                type="password"
                value={geminiKey}
                onChange={(e) => {
                  setGeminiKey(e.target.value);
                  localStorage.setItem("editx_gemini_key", e.target.value);
                }}
                placeholder="AIza... (Optional free Google AI Studio key)"
                className="w-full rounded border border-white/10 bg-[#171b29] px-2 py-1 text-[11px] outline-none"
              />
            </div>
          )}
        </div>
      )}

      {mode === "copilot" && (
        <div className="flex flex-col space-y-2.5">
          <div className="max-h-52 space-y-2 overflow-y-auto rounded-xl border border-white/10 bg-[#090b12] p-2.5">
            {chatLog.map((m, i) => (
              <div
                key={i}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] leading-relaxed ${
                  m.role === "user"
                    ? "ml-4 bg-violet-600/30 text-violet-100"
                    : "mr-4 bg-white/5 text-gray-300"
                }`}
              >
                {m.text}
              </div>
            ))}
          </div>

          <div className="flex gap-1.5">
            <input
              value={cmdInput}
              onChange={(e) => setCmdInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSendCommand();
              }}
              placeholder="Command likhein..."
              className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#171b29] px-2.5 py-2 text-xs outline-none focus:border-violet-500"
            />
            <button
              onClick={handleSendCommand}
              className="rounded-lg bg-violet-600 px-3 text-white hover:bg-violet-500"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {mode === "captions" && (
        <div className="space-y-3">
          <p className="text-[11px] text-gray-400">
            Apni script paste karein — AI automatically timed CapCut-style captions bana dega.
          </p>
          <textarea
            value={captionScript}
            onChange={(e) => setCaptionScript(e.target.value)}
            rows={4}
            placeholder="Line 1. Line 2. Line 3..."
            className="w-full rounded-xl border border-white/10 bg-[#171b29] p-2.5 text-xs outline-none focus:border-violet-500"
          />
          <button
            onClick={() => {
              if (!captionScript.trim()) return;
              onGenerateCaptions(captionScript);
              setCaptionScript("");
            }}
            disabled={!captionScript.trim()}
            className="w-full rounded-xl bg-violet-600 py-2.5 text-xs font-semibold hover:bg-violet-500 disabled:opacity-40"
          >
            + Generate Timed Captions
          </button>
        </div>
      )}
    </div>
  );
}
