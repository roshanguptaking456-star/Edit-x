import { NextRequest, NextResponse } from "next/server";
import { TimelineSummary } from "@/utils/aiEngine";
import { dequeueMcpActions, updateMcpSessionSummary } from "@/utils/mcpStore";

export async function GET(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get("session") || "default";
  const actions = dequeueMcpActions(sessionId);
  return NextResponse.json({ sessionId, actions });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      sessionId?: string;
      summary?: TimelineSummary;
    };
    const sessionId = body.sessionId || "default";
    if (body.summary) {
      updateMcpSessionSummary(sessionId, body.summary);
    }
    return NextResponse.json({ ok: true, sessionId });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sync failed" },
      { status: 400 }
    );
  }
}
