"use client";

import { useState } from "react";
import { AiConnectionConfig, AiProviderId, AspectRatio } from "@/types/editor";
import {
  AI_PROVIDERS,
  AiEditPlan,
  buildBridgePrompt,
  callConnectedAI,
  extractJsonEditPlan,
  TimelineSummary,
} from "@/utils/aiEngine";
import {
  Bot,
  Captions,
  Check,
  Copy,
  Link2,
  PlugZap,
  Send,
  Sparkles,
  Unplug,
} from "lucide-react";

const STORAGE_AI_KEY = "editx_ai_connection_v1";

interface AiCopilotPanelProps {
  aspectRatio: AspectRatio;
  timelineSummary: TimelineSummary;
  onApplyAiPlan: (plan: AiEditPlan) => void;
  onGenerateCaptions: (script: string) => void;
}

function loadSavedAiConfig(): AiConnectionConfig {
  if (typeof window === "undefined") {
    return { provider: "openai", apiKey: "", model: "gpt-4o-mini" };
  }
  try {
    const raw = localStorage.getItem(STORAGE_AI_KEY);
    if (raw) return JSON.parse(raw) as AiConnectionConfig;
  } catch {
    // ignore
  }
  return { provider: "openai", apiKey: "", model: "gpt-4o-mini" };
}

export default function AiCopilotPanel({
  timelineSummary,
  onApplyAiPlan,
  onGenerateCaptions,
}: AiCopilotPanelProps) {
  const [mode, setMode] = useState<"connect" | "bridge" | "captions">("connect");
  const [config, setConfig] = useState<AiConnectionConfig>(loadSavedAiConfig);
  const [savedNotice, setSavedNotice] = useState("");

  // Connected AI chat state
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [chatLog, setChatLog] = useState<{ role: "user" | "ai"; text: string }[]>([]);

  // Zero-Key Bridge state (ChatGPT web, Claude web, Antigravity, Grok web)
  const [bridgeRequest, setBridgeRequest] = useState("");
  const [bridgeJsonInput, setBridgeJsonInput] = useState("");
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  // Auto-Captions state
  const [captionScript, setCaptionScript] = useState("");

  const isConnected = Boolean(config.apiKey.trim());
  const providerMeta = AI_PROVIDERS.find((p) => p.id === config.provider) || AI_PROVIDERS[0];

  function saveConfig(next: AiConnectionConfig) {
    setConfig(next);
    try {
      localStorage.setItem(STORAGE_AI_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    setSavedNotice(next.apiKey.trim() ? "AI Connected!" : "AI Disconnected");
    setTimeout(() => setSavedNotice(""), 2000);
  }

  function handleProviderChange(provider: AiProviderId) {
    const meta = AI_PROVIDERS.find((p) => p.id === provider) || AI_PROVIDERS[0];
    setConfig((prev) => ({
      ...prev,
      provider,
      model: meta.defaultModel,
      baseUrl: meta.defaultBaseUrl || "",
    }));
  }

  async function handleRunConnectedAI() {
    const text = prompt.trim();
    if (!text) return;
    setErrorMsg("");
    setLoading(true);
    try {
      const plan = await callConnectedAI(config, text, timelineSummary);
      onApplyAiPlan(plan);
      setChatLog((prev) => [
        ...prev,
        { role: "user", text },
        { role: "ai", text: plan.reply || "Edits applied to your timeline!" },
      ]);
      setPrompt("");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "AI call failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCopyBridgePrompt() {
    const req = bridgeRequest.trim() || "Create a 3-scene viral 9:16 reel with animated titles and emojis";
    const fullPrompt = buildBridgePrompt(req, timelineSummary);
    try {
      await navigator.clipboard.writeText(fullPrompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      setErrorMsg("Clipboard copy blocked — please copy manually.");
    }
  }

  function handleApplyBridgeJson() {
    setErrorMsg("");
    try {
      const plan = extractJsonEditPlan(bridgeJsonInput);
      onApplyAiPlan(plan);
      setBridgeJsonInput("");
      setSavedNotice("AI JSON Edits Applied!");
      setTimeout(() => setSavedNotice(""), 2500);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Invalid JSON from AI.");
    }
  }

  return (
    <div className="space-y-3">
      {/* Mode Switcher */}
      <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-[#090b12] p-1">
        <button
          onClick={() => {
            setMode("connect");
            setErrorMsg("");
          }}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[10px] font-semibold ${
            mode === "connect" ? "bg-violet-600 text-white" : "text-gray-400 hover:text-white"
          }`}
        >
          <PlugZap className="h-3 w-3" /> API AI
        </button>
        <button
          onClick={() => {
            setMode("bridge");
            setErrorMsg("");
          }}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[10px] font-semibold ${
            mode === "bridge" ? "bg-violet-600 text-white" : "text-gray-400 hover:text-white"
          }`}
        >
          <Link2 className="h-3 w-3" /> Web AI
        </button>
        <button
          onClick={() => {
            setMode("captions");
            setErrorMsg("");
          }}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[10px] font-semibold ${
            mode === "captions" ? "bg-violet-600 text-white" : "text-gray-400 hover:text-white"
          }`}
        >
          <Captions className="h-3 w-3" /> Captions
        </button>
      </div>

      {/* Status Badge */}
      <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[10px]">
        <span className="flex items-center gap-1.5 text-gray-300">
          <span
            className={`h-2 w-2 rounded-full ${
              isConnected ? "bg-emerald-400" : "bg-amber-400"
            }`}
          />
          {isConnected ? `Connected: ${providerMeta.label}` : "No API Key Connected"}
        </span>
        {savedNotice && <span className="text-emerald-300 font-semibold">{savedNotice}</span>}
      </div>

      {mode === "connect" && (
        <div className="space-y-2.5">
          <div className="space-y-2 rounded-xl border border-white/10 bg-[#090b12] p-2.5">
            <div>
              <label className="mb-1 block text-[10px] text-gray-400">Choose Your AI</label>
              <select
                value={config.provider}
                onChange={(e) => handleProviderChange(e.target.value as AiProviderId)}
                className="w-full rounded-lg border border-white/10 bg-[#171b29] p-1.5 text-[11px] outline-none"
              >
                {AI_PROVIDERS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[10px] text-gray-400">Model</label>
              <input
                value={config.model}
                onChange={(e) => setConfig({ ...config, model: e.target.value })}
                placeholder={providerMeta.defaultModel}
                className="w-full rounded-lg border border-white/10 bg-[#171b29] px-2 py-1.5 text-[11px] outline-none"
              />
            </div>

            {config.provider === "custom" && (
              <div>
                <label className="mb-1 block text-[10px] text-gray-400">Base URL</label>
                <input
                  value={config.baseUrl || ""}
                  onChange={(e) => setConfig({ ...config, baseUrl: e.target.value })}
                  placeholder="http://localhost:11434/v1"
                  className="w-full rounded-lg border border-white/10 bg-[#171b29] px-2 py-1.5 text-[11px] outline-none"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-[10px] text-gray-400">
                API Key (stored only in your browser)
              </label>
              <input
                type="password"
                value={config.apiKey}
                onChange={(e) => setConfig({ ...config, apiKey: e.target.value })}
                placeholder={providerMeta.keyHint}
                className="w-full rounded-lg border border-white/10 bg-[#171b29] px-2 py-1.5 text-[11px] outline-none"
              />
            </div>

            <div className="flex gap-1.5">
              <button
                onClick={() => saveConfig(config)}
                className="flex-1 rounded-lg bg-emerald-600 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-500"
              >
                {isConnected ? "Update Key" : "Connect AI"}
              </button>
              {isConnected && (
                <button
                  onClick={() => saveConfig({ ...config, apiKey: "" })}
                  title="Disconnect"
                  className="rounded-lg border border-white/10 bg-white/5 px-2.5 text-gray-400 hover:text-rose-400"
                >
                  <Unplug className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Chat with connected AI */}
          {chatLog.length > 0 && (
            <div className="max-h-36 space-y-1.5 overflow-y-auto rounded-xl border border-white/10 bg-[#090b12] p-2">
              {chatLog.map((m, i) => (
                <div
                  key={i}
                  className={`rounded-lg px-2 py-1 text-[11px] leading-relaxed ${
                    m.role === "user"
                      ? "ml-4 bg-violet-600/30 text-violet-100"
                      : "mr-4 bg-white/5 text-gray-300"
                  }`}
                >
                  {m.text}
                </div>
              ))}
            </div>
          )}

          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={2}
            placeholder="AI ko editing command dein (e.g. Make a 3-scene 9:16 gaming reel with cyberpunk filter)"
            className="w-full rounded-xl border border-white/10 bg-[#171b29] p-2 text-xs outline-none focus:border-violet-500"
          />

          <button
            onClick={handleRunConnectedAI}
            disabled={loading || !prompt.trim()}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 py-2 text-xs font-semibold text-white hover:from-violet-500 hover:to-fuchsia-500 disabled:opacity-40"
          >
            {loading ? <Bot className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            {loading ? "AI Editing..." : "Send to Connected AI"}
          </button>
        </div>
      )}

      {mode === "bridge" && (
        <div className="space-y-2.5">
          <p className="text-[11px] leading-4 text-gray-400">
            API Key nahi hai? <strong>ChatGPT, Claude, Gemini, Grok, ya Antigravity</strong> ke web chat se free editing karein:
          </p>

          <textarea
            value={bridgeRequest}
            onChange={(e) => setBridgeRequest(e.target.value)}
            rows={2}
            placeholder="1. Apna editing request likhein..."
            className="w-full rounded-xl border border-white/10 bg-[#171b29] p-2 text-xs outline-none focus:border-violet-500"
          />

          <button
            onClick={handleCopyBridgePrompt}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-violet-400/40 bg-violet-500/15 py-2 text-xs font-semibold text-violet-200 hover:bg-violet-500/25"
          >
            {copiedPrompt ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedPrompt ? "Prompt Copied!" : "2. Copy Prompt for Any AI"}
          </button>

          <textarea
            value={bridgeJsonInput}
            onChange={(e) => setBridgeJsonInput(e.target.value)}
            rows={3}
            placeholder="3. AI ka JSON reply yahan paste karein..."
            className="w-full rounded-xl border border-white/10 bg-[#090b12] p-2 font-mono text-[10px] outline-none focus:border-emerald-500"
          />

          <button
            onClick={handleApplyBridgeJson}
            disabled={!bridgeJsonInput.trim()}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-40"
          >
            <Sparkles className="h-3.5 w-3.5" /> 4. Apply AI JSON Edits
          </button>
        </div>
      )}

      {mode === "captions" && (
        <div className="space-y-2.5">
          <p className="text-[11px] text-gray-400">
            Apni script paste karein — timed CapCut-style subtitle layers ban jayenge.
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
            className="w-full rounded-xl bg-violet-600 py-2 text-xs font-semibold hover:bg-violet-500 disabled:opacity-40"
          >
            + Generate Timed Captions
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2 text-[11px] text-rose-300">
          {errorMsg}
        </div>
      )}
    </div>
  );
}
