import { NextRequest, NextResponse } from "next/server";

interface ProxyRequestBody {
  provider: "openai" | "anthropic" | "gemini" | "xai" | "openrouter" | "groq" | "custom";
  apiKey: string;
  model: string;
  baseUrl?: string;
  systemPrompt: string;
  userPrompt: string;
}

function getEndpointAndHeaders(body: ProxyRequestBody): {
  url: string;
  headers: Record<string, string>;
  payload: unknown;
  extractText: (data: Record<string, unknown>) => string;
} {
  const { provider, apiKey, model, baseUrl, systemPrompt, userPrompt } = body;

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

  // OpenAI-compatible providers: openai, xai (Grok), openrouter, groq, custom
  const defaultBases: Record<string, string> = {
    openai: "https://api.openai.com/v1",
    xai: "https://api.x.ai/v1",
    openrouter: "https://openrouter.ai/api/v1",
    groq: "https://api.groq.com/openai/v1",
    custom: baseUrl || "https://api.openai.com/v1",
  };

  const base = (provider === "custom" ? baseUrl || "" : defaultBases[provider]).replace(
    /\/+$/,
    ""
  );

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
    if (!body?.apiKey?.trim()) {
      return NextResponse.json(
        { error: "API key required. Connect your own AI provider key first." },
        { status: 400 }
      );
    }
    if (body.provider === "custom" && !body.baseUrl?.trim()) {
      return NextResponse.json(
        { error: "Custom provider requires a Base URL." },
        { status: 400 }
      );
    }

    const { url, headers, payload, extractText } = getEndpointAndHeaders(body);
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
      { error: err instanceof Error ? err.message : "AI proxy request failed." },
      { status: 500 }
    );
  }
}
