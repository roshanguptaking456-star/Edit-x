import { DEFAULT_ADJUSTMENTS, DEFAULT_TRANSFORM } from "@/data/presets";
import {
  AiConnectionConfig,
  AiProviderId,
  AspectRatio,
  FilterPreset,
  LayerAnimation,
  MediaClip,
  StickerLayer,
  TextLayer,
  TransitionType,
} from "@/types/editor";

export const AI_PROVIDERS: {
  id: AiProviderId;
  label: string;
  defaultModel: string;
  keyHint: string;
  defaultBaseUrl?: string;
}[] = [
  { id: "openai", label: "ChatGPT (OpenAI)", defaultModel: "gpt-4o-mini", keyHint: "sk-..." },
  { id: "anthropic", label: "Claude (Anthropic)", defaultModel: "claude-3-5-sonnet-latest", keyHint: "sk-ant-..." },
  { id: "gemini", label: "Gemini (Google)", defaultModel: "gemini-2.0-flash", keyHint: "AIza..." },
  { id: "xai", label: "Grok (xAI)", defaultModel: "grok-2-latest", keyHint: "xai-..." },
  { id: "openrouter", label: "OpenRouter (Free/All)", defaultModel: "meta-llama/llama-3.3-70b-instruct:free", keyHint: "sk-or-..." },
  { id: "groq", label: "Groq (Ultra-Fast Free)", defaultModel: "llama-3.3-70b-versatile", keyHint: "gsk_..." },
  { id: "custom", label: "Custom / Ollama / Local", defaultModel: "llama3.2", keyHint: "ollama or key", defaultBaseUrl: "http://localhost:11434/v1" },
];

export interface AiEditPlan {
  reply?: string;
  aspectRatio?: AspectRatio;
  replaceScenes?: {
    title: string;
    subtitle?: string;
    emoji?: string;
    duration?: number;
    filter?: FilterPreset;
    transition?: TransitionType;
    gradient?: string;
  }[];
  setFilter?: FilterPreset;
  setTransition?: TransitionType;
  setSpeed?: number;
  addTexts?: {
    text: string;
    x?: number;
    y?: number;
    color?: string;
    bgColor?: string;
    fontSize?: number;
    fontFamily?: "sans" | "serif" | "mono" | "impact";
    animation?: LayerAnimation;
    startTime?: number;
    endTime?: number;
  }[];
  addStickers?: {
    content: string;
    kind?: "emoji" | "badge";
    x?: number;
    y?: number;
    size?: number;
    bgColor?: string;
    textColor?: string;
    animation?: LayerAnimation;
    startTime?: number;
    endTime?: number;
  }[];
}

export interface TimelineSummary {
  aspectRatio: AspectRatio;
  totalDuration: number;
  clips: { name: string; type: string; duration: number; filter: string; transition: string; speed: number }[];
  texts: { text: string; startTime: number; endTime: number; animation: string }[];
  stickers: { content: string; kind: string; startTime: number; endTime: number }[];
}

const SCENE_GRADIENTS = [
  "linear-gradient(135deg, #1e1b4b 0%, #6d28d9 50%, #db2777 100%)",
  "linear-gradient(135deg, #0f172a 0%, #0284c7 55%, #22d3ee 100%)",
  "linear-gradient(135deg, #4c0519 0%, #e11d48 55%, #f97316 100%)",
  "linear-gradient(135deg, #064e3b 0%, #059669 55%, #10b981 100%)",
];

const SYSTEM_SCHEMA_PROMPT = `You are Edit-X AI Video Editor Copilot.
Respond with ONLY a valid JSON object (no markdown commentary outside JSON) following this schema:
{
  "reply": "short helpful message explaining edits made",
  "aspectRatio": "16:9" | "9:16" | "1:1" | "4:5",
  "setFilter": "none"|"warm"|"vintage"|"grayscale"|"bright"|"cool"|"cyberpunk"|"cinematic"|"dramatic",
  "setTransition": "none"|"fade"|"zoom"|"slide-left"|"slide-right"|"flash",
  "setSpeed": number (0.5 to 2),
  "replaceScenes": [
    { "title": "MAX 5 WORDS", "subtitle": "max 8 words", "emoji": "1 emoji", "duration": 3.5, "filter": "bright", "transition": "zoom" }
  ],
  "addTexts": [
    { "text": "...", "x": 50, "y": 50, "color": "#ffffff", "bgColor": "rgba(0,0,0,0.6)", "fontSize": 32, "fontFamily": "impact"|"sans"|"serif"|"mono", "animation": "pop"|"fade-in"|"slide-up"|"slide-left"|"pulse"|"bounce"|"typewriter", "startTime": 0, "endTime": 5 }
  ],
  "addStickers": [
    { "content": "🔥" or "SUBSCRIBE", "kind": "emoji"|"badge", "x": 75, "y": 25, "size": 44, "bgColor": "#dc2626", "textColor": "#ffffff", "animation": "bounce"|"pop"|"pulse"|"float", "startTime": 0, "endTime": 5 }
  ]
}
Include only the keys needed to fulfill the user's request.`;

export function buildBridgePrompt(userRequest: string, summary: TimelineSummary): string {
  return `${SYSTEM_SCHEMA_PROMPT}

CURRENT EDIT-X PROJECT STATE:
${JSON.stringify(summary, null, 2)}

USER REQUEST:
"${userRequest}"

Return ONLY the JSON object:`;
}

export function extractJsonEditPlan(rawText: string): AiEditPlan {
  const cleaned = rawText
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("AI response did not contain a valid JSON edit plan.");
  }
  const parsed = JSON.parse(cleaned.slice(start, end + 1)) as AiEditPlan;
  if (!parsed || typeof parsed !== "object") {
    throw new Error("Parsed JSON is not a valid edit plan object.");
  }
  return parsed;
}

export async function verifyAiConnection(
  config: AiConnectionConfig
): Promise<{ verified: boolean; message: string }> {
  const res = await fetch("/api/ai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      mode: "verify",
      provider: config.provider,
      apiKey: config.apiKey.trim(),
      model: config.model.trim(),
      baseUrl: config.baseUrl?.trim(),
    }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    verified?: boolean;
    message?: string;
    error?: string;
  };
  if (!res.ok || !data.verified) {
    throw new Error(data.error || "API key verify nahi hui. Sahi key daalein.");
  }
  return { verified: true, message: data.message || "API key verified!" };
}

export async function callConnectedAI(
  config: AiConnectionConfig,
  userRequest: string,
  summary: TimelineSummary
): Promise<AiEditPlan> {
  if (!config.apiKey.trim() || !config.verified) {
    throw new Error(
      "Pehle apni asli API key daal kar 'Verify & Connect' par click karein, ya 'MCP' / 'Web AI' tab use karein."
    );
  }

  const res = await fetch("/api/ai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      mode: "chat",
      provider: config.provider,
      apiKey: config.apiKey.trim(),
      model: config.model.trim(),
      baseUrl: config.baseUrl?.trim(),
      systemPrompt: SYSTEM_SCHEMA_PROMPT,
      userPrompt: `CURRENT PROJECT STATE:\n${JSON.stringify(summary)}\n\nUSER REQUEST:\n${userRequest}`,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as { text?: string; error?: string };
  if (!res.ok) {
    throw new Error(data.error || `AI request failed (${res.status})`);
  }
  if (!data.text) {
    throw new Error("AI provider returned an empty response.");
  }
  return extractJsonEditPlan(data.text);
}

export function planToMaterializedEdits(
  plan: AiEditPlan,
  fallbackDuration: number
): {
  clips?: MediaClip[];
  texts?: TextLayer[];
  stickers?: StickerLayer[];
  aspectRatio?: AspectRatio;
  setFilter?: FilterPreset;
  setTransition?: TransitionType;
  setSpeed?: number;
  reply: string;
} {
  const now = Date.now();
  const baseDur = Math.max(5, fallbackDuration || 6);
  const result: ReturnType<typeof planToMaterializedEdits> = {
    reply: plan.reply || "AI edit plan applied!",
    aspectRatio: plan.aspectRatio,
    setFilter: plan.setFilter,
    setTransition: plan.setTransition,
    setSpeed: plan.setSpeed,
  };

  if (Array.isArray(plan.replaceScenes) && plan.replaceScenes.length > 0) {
    const clips: MediaClip[] = [];
    const texts: TextLayer[] = [];
    const stickers: StickerLayer[] = [];
    let cursor = 0;

    plan.replaceScenes.slice(0, 8).forEach((sc, idx) => {
      const dur = Math.min(12, Math.max(2, Number(sc.duration) || 3.5));
      const start = cursor;
      const end = Number((cursor + dur).toFixed(2));
      cursor = end;

      clips.push({
        id: `ai-clip-${now}-${idx}`,
        name: `AI Scene ${idx + 1}`,
        type: "color",
        url: "",
        bgGradient: sc.gradient || SCENE_GRADIENTS[idx % SCENE_GRADIENTS.length],
        duration: dur,
        trimStart: 0,
        trimEnd: dur,
        volume: 1,
        muted: false,
        speed: 1,
        filter: sc.filter || plan.setFilter || "bright",
        adjustments: { ...DEFAULT_ADJUSTMENTS },
        transition: sc.transition || plan.setTransition || "zoom",
        transform: { ...DEFAULT_TRANSFORM },
      });

      if (sc.title) {
        texts.push({
          id: `ai-txt-main-${now}-${idx}`,
          text: String(sc.title).toUpperCase(),
          x: 50,
          y: 42,
          fontSize: 36,
          color: "#ffffff",
          bgColor: "transparent",
          fontFamily: "impact",
          bold: true,
          animation: idx === 0 ? "pop" : "slide-up",
          startTime: start,
          endTime: end,
          rotation: 0,
          opacity: 1,
        });
      }

      if (sc.subtitle) {
        texts.push({
          id: `ai-txt-sub-${now}-${idx}`,
          text: String(sc.subtitle),
          x: 50,
          y: 62,
          fontSize: 18,
          color: "#fde047",
          bgColor: "rgba(0,0,0,0.6)",
          fontFamily: "sans",
          bold: true,
          animation: "fade-in",
          startTime: Number((start + 0.3).toFixed(2)),
          endTime: end,
          rotation: 0,
          opacity: 1,
        });
      }

      if (sc.emoji) {
        stickers.push({
          id: `ai-stk-${now}-${idx}`,
          content: String(sc.emoji),
          kind: "emoji",
          x: idx % 2 === 0 ? 78 : 22,
          y: 22,
          size: 46,
          rotation: idx % 2 === 0 ? 8 : -8,
          opacity: 1,
          animation: "bounce",
          startTime: start,
          endTime: end,
        });
      }
    });

    result.clips = clips;
    result.texts = texts;
    result.stickers = stickers;
  }

  if (Array.isArray(plan.addTexts) && plan.addTexts.length > 0) {
    result.texts = [
      ...(result.texts || []),
      ...plan.addTexts.map((t, i) => ({
        id: `ai-addtxt-${now}-${i}`,
        text: String(t.text || ""),
        x: typeof t.x === "number" ? t.x : 50,
        y: typeof t.y === "number" ? t.y : 50,
        fontSize: typeof t.fontSize === "number" ? t.fontSize : 32,
        color: t.color || "#ffffff",
        bgColor: t.bgColor || "transparent",
        fontFamily: t.fontFamily || "impact",
        bold: true,
        animation: t.animation || "pop",
        startTime: typeof t.startTime === "number" ? t.startTime : 0,
        endTime: typeof t.endTime === "number" ? t.endTime : baseDur,
        rotation: 0,
        opacity: 1,
      })),
    ];
  }

  if (Array.isArray(plan.addStickers) && plan.addStickers.length > 0) {
    result.stickers = [
      ...(result.stickers || []),
      ...plan.addStickers.map((s, i) => ({
        id: `ai-addstk-${now}-${i}`,
        content: String(s.content || "✨"),
        kind: s.kind || (String(s.content || "").length > 3 ? "badge" : "emoji"),
        x: typeof s.x === "number" ? s.x : 50,
        y: typeof s.y === "number" ? s.y : 26,
        size: typeof s.size === "number" ? s.size : s.kind === "badge" ? 18 : 46,
        rotation: 0,
        opacity: 1,
        bgColor: s.bgColor,
        textColor: s.textColor,
        animation: s.animation || "pop",
        startTime: typeof s.startTime === "number" ? s.startTime : 0,
        endTime: typeof s.endTime === "number" ? s.endTime : baseDur,
      })),
    ];
  }

  return result;
}

export function generateTimedCaptions(
  script: string,
  totalDuration: number
): TextLayer[] {
  const sentences = script
    .split(/[.!?\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (sentences.length === 0) return [];

  const dur = Math.max(sentences.length * 1.5, totalDuration || 6);
  const perLine = dur / sentences.length;

  return sentences.map((line, i) => ({
    id: `cap-${Date.now()}-${i}`,
    text: line,
    x: 50,
    y: 82,
    fontSize: 22,
    color: "#ffffff",
    bgColor: "rgba(0,0,0,0.72)",
    fontFamily: "sans",
    bold: true,
    animation: "pop",
    startTime: Number((i * perLine).toFixed(2)),
    endTime: Number(((i + 1) * perLine).toFixed(2)),
    rotation: 0,
    opacity: 1,
  }));
}
