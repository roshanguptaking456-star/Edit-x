import { NextRequest, NextResponse } from "next/server";

type ProviderId = "openai" | "anthropic" | "gemini" | "xai" | "openrouter" | "groq" | "custom";

interface ProxyRequestBody {
  mode?: "verify" | "chat";
  provider: ProviderId;
  apiKey: string;
  model?: string;
  baseUrl?: string;
  systemPrompt?: string;
  userPrompt?: string;
}

function validateKeyFormat(provider: ProviderId, rawKey: string, baseUrl?: string): string | null {
  const key = rawKey.trim();
  if (!key) return "API key khali hai. Pehle apni asli API key daalein.";

  if (provider === "custom") {
    if (!baseUrl?.trim() || !/^https?:\/\//i.test(baseUrl.trim())) {
      return "Custom / Ollama ke liye valid Base URL daalein (e.g. http://localhost:11434/v1).";
    }
    return null;
  }

  if (key.length < 16) {
    return "Ye valid API key nahi lag rahi (bahut chhoti hai). Asli provider API key daalein.";
  }

  const rules: Partial<Record<ProviderId, { prefix: RegExp; hint: string }>> = {
    openai: { prefix: /^sk-/, hint: "OpenAI (ChatGPT) API key 'sk-' se shuru honi chahiye." },
    anthropic: { prefix: /^sk-ant-/, hint: "Claude (Anthropic) API key 'sk-ant-' se shuru honi chahiye." },
    gemini: { prefix: /^AIza/, hint: "Gemini API key 'AIza' se shuru honi chahiye." },
    xai: { prefix: /^xai-/, hint: "Grok (xAI) API key 'xai-' se shuru honi chahiye." },
    openrouter: { prefix: /^sk-or-/, hint: "OpenRouter API key 'sk-or-' se shuru honi chahiye." },
    groq: { prefix: /^gsk_/, hint: "Groq API key 'gsk_' se shuru honi chahiye." },
  };

  const rule = rules[provider];
  if (rule && !rule.prefix.test(key)) {
    return rule.hint;
  }

  return null;
}

function getDefaultBase(provider: ProviderId, baseUrl?: string): string {
  const defaultBases: Record<string, string> = {
    openai: "https://api.openai.com/v1",
    xai: "https://api.x.ai/v1",
    openrouter: "https://openrouter.ai/api/v1",
    groq: "https://api.groq.com/openai/v1",
    custom: baseUrl || "http://localhost:11434/v1",
  };
  return (provider === "custom" ? baseUrl || "" : defaultBases[provider]).replace(/\/+$/, "");
}

async function verifyProviderKey(
  provider: ProviderId,
  apiKey: string,
  baseUrl?: string
): Promise<{ ok: boolean; error?: string; message?: string }> {
  if (provider === "gemini") {
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(
      apiKey
    )}`;
    const res = await fetch(url, { method: "GET" });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      return {
        ok: false,
        error: data.error?.message || `Gemini ne key reject kar di (HTTP ${res.status}).`,
      };
    }
    return { ok: true, message: "Gemini API key verified!" };
  }

  if (provider === "anthropic") {
    const res = await fetch("https://api.anthropic.com/v1/models", {
      method: "GET",
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      return {
        ok: false,
        error: data.error?.message || `Claude ne key reject kar di (HTTP ${res.status}).`,
      };
    }
    return { ok: true, message: "Claude API key verified!" };
  }

  // OpenAI-compatible verification via GET /models
  const base = getDefaultBase(provider, baseUrl);
  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
  };
  if (provider === "openrouter") {
    headers["HTTP-Referer"] = "https://edit-x.vercel.app";
    headers["X-Title"] = "Edit-X Video Studio";
  }

  const res = await fetch(`${base}/models`, {
    method: "GET",
    headers,
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: { message?: string } | string };
    const errMsg =
      typeof data.error === "string"
        ? data.error
        : data.error?.message || `Provider ne key reject kar di (HTTP ${res.status}).`;
    return { ok: false, error: errMsg };
  }
  return { ok: true, message: `${provider.toUpperCase()} API key verified!` };
}

function getChatEndpointAndHeaders(body: ProxyRequestBody): {
  url: string;
  headers: Record<string, string>;
  payload: unknown;
  extractText: (data: Record<string, unknown>) => string;
} {
  const { provider, apiKey, model, baseUrl, systemPrompt = "", userPrompt = "" } = body;

  if (provider === "anthropic") {
    return {
      url: "https://api.anthropic.com/v1/messages",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      payload: {
        model: model || "claude-3-5-sonnet-latest",
        max_tokens: 1800,
        system: systemPrompt,
        messages: [{ role: "user", content: userPrompt }],
      },
      extractText: (data) => {
        const content = data.content as { text?: string }[] | undefined;
        return content?.[0]?.text || "";
      },
    };
  }

  if (provider === "gemini") {
    const safeModel = encodeURIComponent(model || "gemini-2.0-flash");
    return {
      url: `https://generativelanguage.googleapis.com/v1beta/models/${safeModel}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      headers: { "Content-Type": "application/json" },
      payload: {
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ parts: [{ text: userPrompt }] }],
        generationConfig: { temperature: 0.4 },
      },
      extractText: (data) => {
        const candidates = data.candidates as
          | { content?: { parts?: { text?: string }[] } }[]
          | undefined;
        return candidates?.[0]?.content?.parts?.[0]?.text || "";
      },
    };
  }

  const base = getDefaultBase(provider, baseUrl);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${apiKey}`,
  };
  if (provider === "openrouter") {
    headers["HTTP-Referer"] = "https://edit-x.vercel.app";
    headers["X-Title"] = "Edit-X Video Studio";
  }

  return {
    url: `${base}/chat/completions`,
    headers,
    payload: {
      model:
        model ||
        (provider === "xai"
          ? "grok-2-latest"
          : provider === "groq"
          ? "llama-3.3-70b-versatile"
          : provider === "openrouter"
          ? "openai/gpt-4o-mini"
          : "gpt-4o-mini"),
      temperature: 0.4,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    },
    extractText: (data) => {
      const choices = data.choices as { message?: { content?: string } }[] | undefined;
      return choices?.[0]?.message?.content || "";
    },
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ProxyRequestBody;
    const formatError = validateKeyFormat(body.provider, body.apiKey || "", body.baseUrl);
    if (formatError) {
      return NextResponse.json({ error: formatError, verified: false }, { status: 400 });
    }

    if (body.mode === "verify") {
      const result = await verifyProviderKey(body.provider, body.apiKey.trim(), body.baseUrl);
      if (!result.ok) {
        return NextResponse.json(
          { error: result.error || "API key verification failed.", verified: false },
          { status: 401 }
        );
      }
      return NextResponse.json({ verified: true, message: result.message });
    }

    const { url, headers, payload, extractText } = getChatEndpointAndHeaders(body);
    const upstream = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });

    const data = (await upstream.json().catch(() => ({}))) as Record<string, unknown>;
    if (!upstream.ok) {
      const errObj = data.error as { message?: string } | string | undefined;
      const errMsg =
        typeof errObj === "string"
          ? errObj
          : errObj?.message || `Provider returned HTTP ${upstream.status}`;
      return NextResponse.json({ error: errMsg }, { status: upstream.status });
    }

    return NextResponse.json({ text: extractText(data) });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "AI proxy request failed.", verified: false },
      { status: 500 }
    );
  }
}
