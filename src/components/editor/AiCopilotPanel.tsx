"use client";

import { useEffect, useRef, useState } from "react";
import { AiConnectionConfig, AiProviderId, AspectRatio } from "@/types/editor";
import {
  AI_PROVIDERS,
  AiEditPlan,
  buildBridgePrompt,
  callConnectedAI,
  extractJsonEditPlan,
  TimelineSummary,
  verifyAiConnection,
} from "@/utils/aiEngine";
import {
  Bot,
  Captions,
  Check,
  Copy,
  Link2,
  Loader2,
  Mic,
  PlugZap,
  Radio,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Unplug,
} from "lucide-react";

const STORAGE_AI_KEY = "editx_ai_connection_v2";
const STORAGE_MCP_SESSION_KEY = "editx_mcp_session_v1";

interface AiCopilotPanelProps {
  aspectRatio: AspectRatio;
  timelineSummary: TimelineSummary;
  onApplyAiPlan: (plan: AiEditPlan) => void;
  onGenerateCaptions: (script: string) => void;
}

function loadSavedAiConfig(): AiConnectionConfig {
  if (typeof window === "undefined") {
    return { provider: "openai", apiKey: "", model: "gpt-4o-mini", verified: false };
  }
  try {
    const raw = localStorage.getItem(STORAGE_AI_KEY);
    if (raw) return JSON.parse(raw) as AiConnectionConfig;
  } catch {
    // ignore
  }
  return { provider: "openai", apiKey: "", model: "gpt-4o-mini", verified: false };
}

function loadOrCreateMcpSession(): string {
  if (typeof window === "undefined") return "editx-session";
  try {
    const existing = localStorage.getItem(STORAGE_MCP_SESSION_KEY);
    if (existing) return existing;
    const created = `editx-${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(STORAGE_MCP_SESSION_KEY, created);
    return created;
  } catch {
    return "editx-default";
  }
}

export default function AiCopilotPanel({
  timelineSummary,
  onApplyAiPlan,
  onGenerateCaptions,
}: AiCopilotPanelProps) {
  const [mode, setMode] = useState<"connect" | "mcp" | "bridge" | "captions">("connect");
  const [config, setConfig] = useState<AiConnectionConfig>(loadSavedAiConfig);
  const [verifying, setVerifying] = useState(false);
  const [savedNotice, setSavedNotice] = useState("");

  // Connected AI chat state
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [chatLog, setChatLog] = useState<{ role: "user" | "ai"; text: string }[]>([]);

  // MCP Live Sync state
  const [mcpSessionId] = useState<string>(loadOrCreateMcpSession);
  const [mcpSyncActive, setMcpSyncActive] = useState(false);
  const [mcpCopied, setMcpCopied] = useState(false);
  const [mcpLogs, setMcpLogs] = useState<string[]>([]);
  const summaryRef = useRef(timelineSummary);
  const applyRef = useRef(onApplyAiPlan);
  useEffect(() => {
    summaryRef.current = timelineSummary;
  }, [timelineSummary]);
  useEffect(() => {
    applyRef.current = onApplyAiPlan;
  }, [onApplyAiPlan]);

  // Zero-Key Bridge state
  const [bridgeRequest, setBridgeRequest] = useState("");
  const [bridgeJsonInput, setBridgeJsonInput] = useState("");
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  // Auto-Captions & Live Speech-to-Text state
  const [captionScript, setCaptionScript] = useState("");
  const [speechLang, setSpeechLang] = useState<"en-US" | "hi-IN" | "ne-NP">("hi-IN");
  const [isListening, setIsListening] = useState(false);
  const speechRecRef = useRef<{ stop: () => void } | null>(null);

  const isVerified = Boolean(config.verified && config.apiKey.trim());
  const providerMeta = AI_PROVIDERS.find((p) => p.id === config.provider) || AI_PROVIDERS[0];

  // MCP Live Sync polling loop
  useEffect(() => {
    if (!mcpSyncActive) return;
    let stopped = false;

    const syncAndPoll = async () => {
      if (stopped) return;
      try {
        await fetch("/api/mcp/poll", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId: mcpSessionId, summary: summaryRef.current }),
        });

        const res = await fetch(
          `/api/mcp/poll?session=${encodeURIComponent(mcpSessionId)}`
        );
        if (!res.ok) return;
        const data = (await res.json()) as {
          actions?: { id: string; toolName: string; plan: AiEditPlan }[];
        };
        if (Array.isArray(data.actions) && data.actions.length > 0) {
          for (const item of data.actions) {
            applyRef.current(item.plan);
            setMcpLogs((prev) => [
              `${new Date().toLocaleTimeString()} · ${item.toolName}`,
              ...prev.slice(0, 9),
            ]);
          }
        }
      } catch {
        // Ignore transient network errors during poll
      }
    };

    syncAndPoll();
    const timer = window.setInterval(syncAndPoll, 2500);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [mcpSyncActive, mcpSessionId]);

  function persistConfig(next: AiConnectionConfig) {
    setConfig(next);
    try {
      localStorage.setItem(STORAGE_AI_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  function handleProviderChange(provider: AiProviderId) {
    const meta = AI_PROVIDERS.find((p) => p.id === provider) || AI_PROVIDERS[0];
    setErrorMsg("");
    persistConfig({
      ...config,
      provider,
      model: meta.defaultModel,
      baseUrl: meta.defaultBaseUrl || "",
      verified: false,
    });
  }

  async function handleVerifyAndConnect() {
    setErrorMsg("");
    setSavedNotice("");
    setVerifying(true);
    try {
      const res = await verifyAiConnection(config);
      persistConfig({
        ...config,
        apiKey: config.apiKey.trim(),
        verified: true,
        verifiedAt: new Date().toLocaleTimeString(),
      });
      setSavedNotice(res.message);
      setTimeout(() => setSavedNotice(""), 3000);
    } catch (err) {
      persistConfig({ ...config, verified: false });
      setErrorMsg(
        err instanceof Error ? err.message : "Invalid API key! Connection rejected."
      );
    } finally {
      setVerifying(false);
    }
  }

  function handleDisconnect() {
    setErrorMsg("");
    persistConfig({ ...config, apiKey: "", verified: false, verifiedAt: undefined });
    setSavedNotice("Disconnected");
    setTimeout(() => setSavedNotice(""), 2000);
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

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://edit-x.vercel.app";
  const mcpUrl = `${origin}/api/mcp?session=${mcpSessionId}`;
  const mcpConfigJson = JSON.stringify(
    {
      mcpServers: {
        "edit-x-video-studio": {
          url: mcpUrl,
          transport: "http",
        },
      },
    },
    null,
    2
  );

  async function handleCopyMcpConfig() {
    try {
      await navigator.clipboard.writeText(mcpConfigJson);
      setMcpCopied(true);
      setTimeout(() => setMcpCopied(false), 2000);
    } catch {
      setErrorMsg("Clipboard copy blocked — please copy JSON manually.");
    }
  }

  async function handleCopyBridgePrompt() {
    const req =
      bridgeRequest.trim() || "Create a 3-scene viral 9:16 reel with animated titles and emojis";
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
      {/* 4-Mode Switcher */}
      <div className="grid grid-cols-4 gap-1 rounded-xl border border-white/10 bg-[#090b12] p-1">
        <button
          onClick={() => {
            setMode("connect");
            setErrorMsg("");
          }}
          className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[9px] font-semibold ${
            mode === "connect" ? "bg-violet-600 text-white" : "text-gray-400 hover:text-white"
          }`}
        >
          <PlugZap className="h-3 w-3" /> API AI
        </button>
        <button
          onClick={() => {
            setMode("mcp");
            setErrorMsg("");
          }}
          className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[9px] font-semibold ${
            mode === "mcp" ? "bg-violet-600 text-white" : "text-gray-400 hover:text-white"
          }`}
        >
          <Radio className="h-3 w-3" /> MCP
        </button>
        <button
          onClick={() => {
            setMode("bridge");
            setErrorMsg("");
          }}
          className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[9px] font-semibold ${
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
          className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[9px] font-semibold ${
            mode === "captions" ? "bg-violet-600 text-white" : "text-gray-400 hover:text-white"
          }`}
        >
          <Captions className="h-3 w-3" /> Captions
        </button>
      </div>

      {/* Real Verification Status Badge */}
      <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[10px]">
        <span className="flex items-center gap-1.5 text-gray-300">
          <span
            className={`h-2 w-2 rounded-full ${
              isVerified
                ? "bg-emerald-400"
                : mcpSyncActive
                ? "animate-pulse bg-cyan-400"
                : "bg-rose-400"
            }`}
          />
          {isVerified
            ? `Verified: ${providerMeta.label}`
            : mcpSyncActive
            ? "MCP Live Sync ON"
            : "Not Verified"}
        </span>
        {savedNotice && <span className="font-semibold text-emerald-300">{savedNotice}</span>}
      </div>

      {/* API AI MODE */}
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
                onChange={(e) =>
                  persistConfig({ ...config, model: e.target.value, verified: false })
                }
                placeholder={providerMeta.defaultModel}
                className="w-full rounded-lg border border-white/10 bg-[#171b29] px-2 py-1.5 text-[11px] outline-none"
              />
            </div>

            {config.provider === "custom" && (
              <div>
                <label className="mb-1 block text-[10px] text-gray-400">Base URL</label>
                <input
                  value={config.baseUrl || ""}
                  onChange={(e) =>
                    persistConfig({ ...config, baseUrl: e.target.value, verified: false })
                  }
                  placeholder="http://localhost:11434/v1"
                  className="w-full rounded-lg border border-white/10 bg-[#171b29] px-2 py-1.5 text-[11px] outline-none"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-[10px] text-gray-400">
                API Key (real check via provider)
              </label>
              <input
                type="password"
                value={config.apiKey}
                onChange={(e) =>
                  persistConfig({ ...config, apiKey: e.target.value, verified: false })
                }
                placeholder={providerMeta.keyHint}
                className="w-full rounded-lg border border-white/10 bg-[#171b29] px-2 py-1.5 text-[11px] outline-none"
              />
            </div>

            <div className="flex gap-1.5">
              <button
                onClick={handleVerifyAndConnect}
                disabled={verifying || !config.apiKey.trim()}
                className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-600 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-500 disabled:opacity-40"
              >
                {verifying ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ShieldCheck className="h-3.5 w-3.5" />
                )}
                {verifying
                  ? "Verifying..."
                  : isVerified
                  ? "Re-Verify Key"
                  : "Verify & Connect"}
              </button>
              {config.apiKey && (
                <button
                  onClick={handleDisconnect}
                  title="Disconnect"
                  className="rounded-lg border border-white/10 bg-white/5 px-2.5 text-gray-400 hover:text-rose-400"
                >
                  <Unplug className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {chatLog.length > 0 && (
            <div className="max-h-32 space-y-1.5 overflow-y-auto rounded-xl border border-white/10 bg-[#090b12] p-2">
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
            disabled={!isVerified}
            placeholder={
              isVerified
                ? "AI ko editing command dein..."
                : "Pehle valid API key verify karein..."
            }
            className="w-full rounded-xl border border-white/10 bg-[#171b29] p-2 text-xs outline-none focus:border-violet-500 disabled:opacity-50"
          />

          <button
            onClick={handleRunConnectedAI}
            disabled={loading || !prompt.trim() || !isVerified}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 py-2 text-xs font-semibold text-white hover:from-violet-500 hover:to-fuchsia-500 disabled:opacity-40"
          >
            {loading ? <Bot className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            {loading ? "AI Editing..." : "Send to Connected AI"}
          </button>
        </div>
      )}

      {/* MCP MODE */}
      {mode === "mcp" && (
        <div className="space-y-2.5">
          <p className="text-[11px] leading-4 text-gray-400">
            <strong>Claude Desktop, Cursor, Antigravity, Windsurf</strong> ko live MCP se connect karein:
          </p>

          <div className="space-y-2 rounded-xl border border-cyan-500/20 bg-[#090b12] p-2.5">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-gray-400">Session ID</span>
              <span className="font-mono font-semibold text-cyan-300">{mcpSessionId}</span>
            </div>

            <button
              onClick={() => setMcpSyncActive((v) => !v)}
              className={`flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                mcpSyncActive
                  ? "bg-rose-600 text-white hover:bg-rose-500"
                  : "bg-cyan-600 text-white hover:bg-cyan-500"
              }`}
            >
              <Radio className={`h-3.5 w-3.5 ${mcpSyncActive ? "animate-pulse" : ""}`} />
              {mcpSyncActive ? "Stop Live MCP Sync" : "Start Live MCP Sync"}
            </button>
          </div>

          <div>
            <label className="mb-1 block text-[10px] text-gray-400">
              MCP Client Config (`mcp.json`)
            </label>
            <pre className="max-h-28 overflow-auto rounded-lg border border-white/10 bg-[#090b12] p-2 font-mono text-[9px] text-cyan-200">
              {mcpConfigJson}
            </pre>
          </div>

          <button
            onClick={handleCopyMcpConfig}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/15 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
          >
            {mcpCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {mcpCopied ? "MCP Config Copied!" : "Copy mcp.json Config"}
          </button>

          {mcpLogs.length > 0 && (
            <div className="space-y-1 rounded-xl border border-white/10 bg-[#090b12] p-2">
              <div className="text-[10px] font-semibold text-gray-400">Live Tool Calls</div>
              {mcpLogs.map((log, i) => (
                <div key={i} className="font-mono text-[10px] text-emerald-300">
                  {log}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* WEB AI BRIDGE MODE */}
      {mode === "bridge" && (
        <div className="space-y-2.5">
          <p className="text-[11px] leading-4 text-gray-400">
            Bina API Key ke <strong>ChatGPT, Claude, Gemini, Grok, ya Antigravity</strong> web chat se editing karein:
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

      {/* AUTO CAPTIONS & FREE SPEECH-TO-TEXT MODE */}
      {mode === "captions" && (
        <div className="space-y-2.5">
          <p className="text-[11px] text-gray-400">
            <strong>Free Whisper Alternative:</strong> Mic se bolkar live captions banayein (English / Hindi / Nepali) ya script paste karein.
          </p>

          <div className="flex gap-1.5">
            <select
              value={speechLang}
              onChange={(e) => setSpeechLang(e.target.value as typeof speechLang)}
              className="rounded-lg border border-white/10 bg-[#171b29] px-2 py-1.5 text-[11px] outline-none"
            >
              <option value="hi-IN">Hindi</option>
              <option value="ne-NP">Nepali</option>
              <option value="en-US">English</option>
            </select>
            <button
              onClick={() => {
                setErrorMsg("");
                if (isListening && speechRecRef.current) {
                  speechRecRef.current.stop();
                  setIsListening(false);
                  return;
                }
                const win = window as unknown as {
                  SpeechRecognition?: new () => {
                    lang: string;
                    continuous: boolean;
                    interimResults: boolean;
                    onresult: (ev: {
                      resultIndex: number;
                      results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
                    }) => void;
                    onerror: () => void;
                    onend: () => void;
                    start: () => void;
                    stop: () => void;
                  };
                  webkitSpeechRecognition?: new () => {
                    lang: string;
                    continuous: boolean;
                    interimResults: boolean;
                    onresult: (ev: {
                      resultIndex: number;
                      results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
                    }) => void;
                    onerror: () => void;
                    onend: () => void;
                    start: () => void;
                    stop: () => void;
                  };
                };
                const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
                if (!SpeechRec) {
                  setErrorMsg(
                    "Is browser me Web Speech API supported nahi hai. Chrome ya Edge use karein."
                  );
                  return;
                }
                const rec = new SpeechRec();
                rec.lang = speechLang;
                rec.continuous = true;
                rec.interimResults = false;
                rec.onresult = (ev) => {
                  let chunk = "";
                  for (let i = ev.resultIndex; i < ev.results.length; i++) {
                    if (ev.results[i].isFinal) {
                      chunk += ev.results[i][0].transcript + ". ";
                    }
                  }
                  if (chunk) {
                    setCaptionScript((prev) => `${prev}${prev ? " " : ""}${chunk}`.trim());
                  }
                };
                rec.onerror = () => setIsListening(false);
                rec.onend = () => setIsListening(false);
                speechRecRef.current = rec;
                rec.start();
                setIsListening(true);
              }}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-semibold text-white ${
                isListening
                  ? "animate-pulse bg-rose-600 hover:bg-rose-500"
                  : "bg-emerald-600 hover:bg-emerald-500"
              }`}
            >
              {isListening ? (
                <>
                  <Square className="h-3 w-3" /> Stop Mic
                </>
              ) : (
                <>
                  <Mic className="h-3 w-3" /> Live Voice-to-Text
                </>
              )}
            </button>
          </div>

          <textarea
            value={captionScript}
            onChange={(e) => setCaptionScript(e.target.value)}
            rows={4}
            placeholder="Boli hui text ya apni script yahan dikhegi..."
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
            + Add Timed Captions to Timeline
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
