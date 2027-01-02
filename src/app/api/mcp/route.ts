import { NextRequest, NextResponse } from "next/server";
import { AiEditPlan } from "@/utils/aiEngine";
import { enqueueMcpAction, getMcpSessionSummary } from "@/utils/mcpStore";

const MCP_TOOLS = [
  {
    name: "get_project_state",
    description: "Get the current Edit-X timeline state (aspect ratio, duration, clips, texts, stickers).",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "set_aspect_ratio",
    description: "Change the Edit-X video canvas aspect ratio.",
    inputSchema: {
      type: "object",
      properties: {
        aspectRatio: { type: "string", enum: ["16:9", "9:16", "1:1", "4:5"] },
      },
      required: ["aspectRatio"],
    },
  },
  {
    name: "apply_filter",
    description: "Apply a color filter preset to the active video clip.",
    inputSchema: {
      type: "object",
      properties: {
        filter: {
          type: "string",
          enum: ["none", "warm", "vintage", "grayscale", "bright", "cool", "cyberpunk", "cinematic", "dramatic"],
        },
      },
      required: ["filter"],
    },
  },
  {
    name: "apply_transition",
    description: "Apply a transition effect to the active clip.",
    inputSchema: {
      type: "object",
      properties: {
        transition: {
          type: "string",
          enum: ["none", "fade", "zoom", "slide-left", "slide-right", "flash"],
        },
      },
      required: ["transition"],
    },
  },
  {
    name: "set_playback_speed",
    description: "Change the active clip playback speed (0.5x to 2x).",
    inputSchema: {
      type: "object",
      properties: {
        speed: { type: "number", minimum: 0.5, maximum: 2 },
      },
      required: ["speed"],
    },
  },
  {
    name: "add_text_layer",
    description: "Add an animated text overlay layer to the timeline.",
    inputSchema: {
      type: "object",
      properties: {
        text: { type: "string" },
        x: { type: "number" },
        y: { type: "number" },
        color: { type: "string" },
        bgColor: { type: "string" },
        fontSize: { type: "number" },
        fontFamily: { type: "string", enum: ["sans", "serif", "mono", "impact"] },
        animation: {
          type: "string",
          enum: ["none", "fade-in", "pop", "slide-up", "slide-left", "pulse", "bounce", "spin", "float", "typewriter"],
        },
        startTime: { type: "number" },
        endTime: { type: "number" },
      },
      required: ["text"],
    },
  },
  {
    name: "add_sticker_layer",
    description: "Add an emoji or graphic badge sticker to the video timeline.",
    inputSchema: {
      type: "object",
      properties: {
        content: { type: "string" },
        kind: { type: "string", enum: ["emoji", "badge"] },
        x: { type: "number" },
        y: { type: "number" },
        size: { type: "number" },
        bgColor: { type: "string" },
        textColor: { type: "string" },
        animation: { type: "string" },
        startTime: { type: "number" },
        endTime: { type: "number" },
      },
      required: ["content"],
    },
  },
  {
    name: "generate_storyboard_scenes",
    description: "Replace the timeline with a multi-scene storyboard (title, subtitle, emoji, duration, filter, transition).",
    inputSchema: {
      type: "object",
      properties: {
        aspectRatio: { type: "string", enum: ["16:9", "9:16", "1:1", "4:5"] },
        scenes: {
          type: "array",
          items: {
            type: "object",
            properties: {
              title: { type: "string" },
              subtitle: { type: "string" },
              emoji: { type: "string" },
              duration: { type: "number" },
              filter: { type: "string" },
              transition: { type: "string" },
            },
            required: ["title"],
          },
        },
      },
      required: ["scenes"],
    },
  },
];

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

function rpcOk(id: string | number | null | undefined, result: unknown) {
  return NextResponse.json({ jsonrpc: "2.0", id: id ?? null, result });
}

function rpcError(id: string | number | null | undefined, code: number, message: string) {
  return NextResponse.json({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });
}

export async function GET(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get("session") || "default";
  return NextResponse.json({
    server: "edit-x-mcp",
    version: "1.0.0",
    protocol: "MCP JSON-RPC 2.0 over HTTP",
    sessionId,
    tools: MCP_TOOLS.map((t) => t.name),
    endpoint: `/api/mcp?session=${sessionId}`,
  });
}

export async function POST(req: NextRequest) {
  try {
    const sessionId =
      req.nextUrl.searchParams.get("session") ||
      req.headers.get("x-editx-session") ||
      "default";
    const body = (await req.json()) as JsonRpcRequest;
    const { id, method, params = {} } = body;

    if (method === "initialize") {
      return rpcOk(id, {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "edit-x-mcp", version: "1.0.0" },
      });
    }

    if (method === "notifications/initialized" || method === "ping") {
      return rpcOk(id, {});
    }

    if (method === "resources/list") {
      return rpcOk(id, { resources: [] });
    }

    if (method === "tools/list") {
      return rpcOk(id, { tools: MCP_TOOLS });
    }

    if (method === "tools/call") {
      const toolName = String(params.name || "");
      const args = (params.arguments || {}) as Record<string, unknown>;

      if (toolName === "get_project_state") {
        const summary = getMcpSessionSummary(sessionId);
        return rpcOk(id, {
          content: [
            {
              type: "text",
              text: summary
                ? JSON.stringify(summary, null, 2)
                : "No live browser editor session synced yet. Open Edit-X editor with MCP Live Sync enabled.",
            },
          ],
        });
      }

      let plan: AiEditPlan | null = null;
      if (toolName === "set_aspect_ratio") {
        plan = {
          aspectRatio: args.aspectRatio as AiEditPlan["aspectRatio"],
          reply: `MCP: Aspect ratio set to ${String(args.aspectRatio)}`,
        };
      } else if (toolName === "apply_filter") {
        plan = {
          setFilter: args.filter as AiEditPlan["setFilter"],
          reply: `MCP: Filter applied (${String(args.filter)})`,
        };
      } else if (toolName === "apply_transition") {
        plan = {
          setTransition: args.transition as AiEditPlan["setTransition"],
          reply: `MCP: Transition applied (${String(args.transition)})`,
        };
      } else if (toolName === "set_playback_speed") {
        plan = {
          setSpeed: Number(args.speed) || 1,
          reply: `MCP: Speed set to ${String(args.speed)}x`,
        };
      } else if (toolName === "add_text_layer") {
        plan = {
          addTexts: [args as NonNullable<AiEditPlan["addTexts"]>[number]],
          reply: `MCP: Text added ("${String(args.text || "")}")`,
        };
      } else if (toolName === "add_sticker_layer") {
        plan = {
          addStickers: [args as NonNullable<AiEditPlan["addStickers"]>[number]],
          reply: `MCP: Sticker added (${String(args.content || "")})`,
        };
      } else if (toolName === "generate_storyboard_scenes") {
        plan = {
          aspectRatio: args.aspectRatio as AiEditPlan["aspectRatio"],
          replaceScenes: args.scenes as AiEditPlan["replaceScenes"],
          reply: `MCP: Generated ${Array.isArray(args.scenes) ? args.scenes.length : 0} scenes`,
        };
      } else {
        return rpcError(id, -32601, `Unknown MCP tool: ${toolName}`);
      }

      const queued = enqueueMcpAction(sessionId, toolName, plan);
      return rpcOk(id, {
        content: [
          {
            type: "text",
            text: JSON.stringify({ ok: true, queuedId: queued.id, applied: plan }, null, 2),
          },
        ],
      });
    }

    return rpcError(id, -32601, `Unsupported MCP method: ${String(method)}`);
  } catch (err) {
    return rpcError(
      null,
      -32700,
      err instanceof Error ? err.message : "Invalid JSON-RPC request"
    );
  }
}
