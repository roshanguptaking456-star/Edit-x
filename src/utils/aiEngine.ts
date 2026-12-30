import { DEFAULT_ADJUSTMENTS } from "@/data/presets";
import {
  AspectRatio,
  FilterPreset,
  MediaClip,
  StickerLayer,
  TextLayer,
  TransitionType,
} from "@/types/editor";

export interface AiGeneratedProject {
  clips: MediaClip[];
  texts: TextLayer[];
  stickers: StickerLayer[];
  aspectRatio: AspectRatio;
  narrationScript: string;
}

const SCENE_GRADIENTS = [
  "linear-gradient(135deg, #1e1b4b 0%, #6d28d9 50%, #db2777 100%)",
  "linear-gradient(135deg, #0f172a 0%, #0284c7 55%, #22d3ee 100%)",
  "linear-gradient(135deg, #4c0519 0%, #e11d48 55%, #f97316 100%)",
  "linear-gradient(135deg, #064e3b 0%, #059669 55%, #10b981 100%)",
];

function buildSmartScenesOffline(
  prompt: string,
  aspectRatio: AspectRatio,
  tone: "energetic" | "cinematic" | "promo" | "educational"
): AiGeneratedProject {
  const clean = prompt.trim() || "Amazing Video Story";
  const words = clean.split(/\s+/);
  const hookTitle = words.slice(0, 5).join(" ").toUpperCase();

  const filterMap: Record<typeof tone, FilterPreset> = {
    energetic: "bright",
    cinematic: "cinematic",
    promo: "warm",
    educational: "cool",
  };

  const transMap: Record<typeof tone, TransitionType> = {
    energetic: "zoom",
    cinematic: "fade",
    promo: "flash",
    educational: "slide-left",
  };

  const scenes = [
    {
      title: hookTitle,
      subtitle: "Wait till the end!",
      emoji: tone === "promo" ? "🔥" : tone === "energetic" ? "⚡" : "✨",
      dur: 3.5,
    },
    {
      title: words.length > 5 ? words.slice(5, 11).join(" ") : `Why ${words[0] || "This"} Matters`,
      subtitle: "Key highlight & story",
      emoji: "✨",
      dur: 4.0,
    },
    {
      title: tone === "promo" ? "GET STARTED TODAY" : "FOLLOW FOR MORE!",
      subtitle: clean.slice(0, 48),
      emoji: "🚀",
      dur: 3.5,
    },
  ];

  const clips: MediaClip[] = [];
  const texts: TextLayer[] = [];
  const stickers: StickerLayer[] = [];
  let tCursor = 0;

  scenes.forEach((sc, idx) => {
    const start = tCursor;
    const end = Number((tCursor + sc.dur).toFixed(2));
    tCursor = end;

    clips.push({
      id: `ai-clip-${Date.now()}-${idx}`,
      name: `AI Scene ${idx + 1}`,
      type: "color",
      url: "",
      bgGradient: SCENE_GRADIENTS[idx % SCENE_GRADIENTS.length],
      duration: sc.dur,
      trimStart: 0,
      trimEnd: sc.dur,
      volume: 1,
      muted: false,
      speed: 1,
      filter: filterMap[tone],
      adjustments: { ...DEFAULT_ADJUSTMENTS },
      transition: transMap[tone],
    });

    texts.push({
      id: `ai-txt-main-${Date.now()}-${idx}`,
      text: sc.title,
      x: 50,
      y: 42,
      fontSize: 36,
      color: "#ffffff",
      bgColor: "transparent",
      fontFamily: tone === "cinematic" ? "serif" : "impact",
      bold: true,
      animation: idx === 0 ? "pop" : "slide-up",
      startTime: start,
      endTime: end,
      rotation: 0,
      opacity: 1,
    });

    texts.push({
      id: `ai-txt-sub-${Date.now()}-${idx}`,
      text: sc.subtitle,
      x: 50,
      y: 62,
      fontSize: 18,
      color: "#fde047",
      bgColor: "rgba(0,0,0,0.55)",
      fontFamily: "sans",
      bold: true,
      animation: "fade-in",
      startTime: Number((start + 0.3).toFixed(2)),
      endTime: end,
      rotation: 0,
      opacity: 1,
    });

    stickers.push({
      id: `ai-stk-${Date.now()}-${idx}`,
      content: sc.emoji,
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
  });

  if (tone === "promo") {
    stickers.push({
      id: `ai-badge-${Date.now()}`,
      content: "HOT 🔥",
      kind: "badge",
      x: 50,
      y: 18,
      size: 18,
      rotation: 0,
      opacity: 1,
      bgColor: "#dc2626",
      textColor: "#ffffff",
      animation: "pulse",
      startTime: 0,
      endTime: tCursor,
    });
  }

  return {
    clips,
    texts,
    stickers,
    aspectRatio,
    narrationScript: scenes.map((s) => `${s.title}. ${s.subtitle}`).join(" "),
  };
}

export async function generateVideoWithAI(
  prompt: string,
  aspectRatio: AspectRatio,
  tone: "energetic" | "cinematic" | "promo" | "educational",
  geminiApiKey?: string
): Promise<AiGeneratedProject> {
  // If user optionally provided a free Gemini API key, enhance the storyboard using Gemini
  if (geminiApiKey && geminiApiKey.trim()) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
          geminiApiKey.trim()
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `Create a 3-scene short video storyboard for: "${prompt}". Tone: ${tone}. Return ONLY valid JSON array of 3 objects with keys: "title" (max 5 words), "subtitle" (max 8 words), "emoji" (1 emoji), "dur" (number 3-5).`,
                  },
                ],
              },
            ],
          }),
        }
      );
      if (res.ok) {
        const json = await res.json();
        const raw = json?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        const match = raw.match(/\[[\s\S]*\]/);
        if (match) {
          const parsed = JSON.parse(match[0]) as {
            title: string;
            subtitle: string;
            emoji: string;
            dur: number;
          }[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            const clips: MediaClip[] = [];
            const texts: TextLayer[] = [];
            const stickers: StickerLayer[] = [];
            let tCursor = 0;

            parsed.slice(0, 5).forEach((sc, idx) => {
              const dur = Math.min(8, Math.max(2.5, Number(sc.dur) || 3.5));
              const start = tCursor;
              const end = Number((tCursor + dur).toFixed(2));
              tCursor = end;

              clips.push({
                id: `ai-clip-${Date.now()}-${idx}`,
                name: `AI Scene ${idx + 1}`,
                type: "color",
                url: "",
                bgGradient: SCENE_GRADIENTS[idx % SCENE_GRADIENTS.length],
                duration: dur,
                trimStart: 0,
                trimEnd: dur,
                volume: 1,
                muted: false,
                speed: 1,
                filter: tone === "cinematic" ? "cinematic" : "bright",
                adjustments: { ...DEFAULT_ADJUSTMENTS },
                transition: "zoom",
              });

              texts.push({
                id: `ai-txt-main-${Date.now()}-${idx}`,
                text: String(sc.title || "").toUpperCase(),
                x: 50,
                y: 42,
                fontSize: 34,
                color: "#ffffff",
                bgColor: "transparent",
                fontFamily: "impact",
                bold: true,
                animation: "pop",
                startTime: start,
                endTime: end,
                rotation: 0,
                opacity: 1,
              });

              texts.push({
                id: `ai-txt-sub-${Date.now()}-${idx}`,
                text: String(sc.subtitle || ""),
                x: 50,
                y: 62,
                fontSize: 18,
                color: "#fef08a",
                bgColor: "rgba(0,0,0,0.55)",
                fontFamily: "sans",
                bold: true,
                animation: "slide-up",
                startTime: Number((start + 0.3).toFixed(2)),
                endTime: end,
                rotation: 0,
                opacity: 1,
              });

              stickers.push({
                id: `ai-stk-${Date.now()}-${idx}`,
                content: sc.emoji || "✨",
                kind: "emoji",
                x: 78,
                y: 22,
                size: 46,
                rotation: 6,
                opacity: 1,
                animation: "bounce",
                startTime: start,
                endTime: end,
              });
            });

            return {
              clips,
              texts,
              stickers,
              aspectRatio,
              narrationScript: parsed.map((p) => `${p.title}. ${p.subtitle}`).join(" "),
            };
          }
        }
      }
    } catch {
      // Fallback to built-in free AI engine
    }
  }

  return buildSmartScenesOffline(prompt, aspectRatio, tone);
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

export interface AiCommandAction {
  reply: string;
  setRatio?: AspectRatio;
  setFilter?: FilterPreset;
  setTransition?: TransitionType;
  setSpeed?: number;
  addText?: string;
  addSticker?: string;
}

export function parseAiEditCommand(input: string): AiCommandAction {
  const lower = input.toLowerCase();

  if (lower.includes("9:16") || lower.includes("reel") || lower.includes("short") || lower.includes("vertical")) {
    return { reply: "Canvas ratio ko 9:16 (Reels/Shorts) par set kar diya hai!", setRatio: "9:16" };
  }
  if (lower.includes("16:9") || lower.includes("youtube") || lower.includes("landscape")) {
    return { reply: "Canvas ratio ko 16:9 (YouTube) par set kar diya hai!", setRatio: "16:9" };
  }
  if (lower.includes("1:1") || lower.includes("square")) {
    return { reply: "Canvas ratio ko 1:1 (Square) par set kar diya hai!", setRatio: "1:1" };
  }

  if (lower.includes("cyberpunk")) return { reply: "Cyberpunk filter apply kar diya!", setFilter: "cyberpunk" };
  if (lower.includes("vintage")) return { reply: "Vintage Film filter apply kar diya!", setFilter: "vintage" };
  if (lower.includes("black") || lower.includes("b&w") || lower.includes("noir") || lower.includes("grayscale")) {
    return { reply: "Black & White Noir filter apply kar diya!", setFilter: "grayscale" };
  }
  if (lower.includes("warm")) return { reply: "Warm Sunset filter apply kar diya!", setFilter: "warm" };
  if (lower.includes("cinematic")) return { reply: "Cinematic filter apply kar diya!", setFilter: "cinematic" };

  if (lower.includes("fade")) return { reply: "Fade In transition lagaya gaya!", setTransition: "fade" };
  if (lower.includes("zoom")) return { reply: "Zoom In transition lagaya gaya!", setTransition: "zoom" };
  if (lower.includes("flash")) return { reply: "Flash transition lagaya gaya!", setTransition: "flash" };

  if (lower.includes("2x") || lower.includes("fast")) return { reply: "Playback speed 2x kar di hai!", setSpeed: 2 };
  if (lower.includes("1.5x")) return { reply: "Playback speed 1.5x kar di hai!", setSpeed: 1.5 };
  if (lower.includes("slow") || lower.includes("0.5x")) return { reply: "Slow motion 0.5x kar diya hai!", setSpeed: 0.5 };

  if (lower.includes("fire") || lower.includes("aag")) return { reply: "🔥 sticker add kar diya!", addSticker: "🔥" };
  if (lower.includes("heart") || lower.includes("dil")) return { reply: "❤️ sticker add kar diya!", addSticker: "❤️" };
  if (lower.includes("subscribe")) return { reply: "SUBSCRIBE badge add kar diya!", addSticker: "SUBSCRIBE" };
  if (lower.includes("rocket")) return { reply: "🚀 sticker add kar diya!", addSticker: "🚀" };

  const textMatch = input.match(/(?:add text|text|likho|write)\s+["']?([^"']+)["']?/i);
  if (textMatch && textMatch[1]) {
    return { reply: `"${textMatch[1]}" text layer add kar diya!`, addText: textMatch[1].trim() };
  }

  return {
    reply:
      'Command try karein jaise: "9:16 kar do", "cyberpunk filter", "add text Subscribe", "fade transition", "add fire sticker", ya "slow motion 0.5x".',
  };
}
