import { AiEditPlan, TimelineSummary } from "@/utils/aiEngine";

export interface QueuedMcpAction {
  id: string;
  toolName: string;
  plan: AiEditPlan;
  createdAt: string;
}

interface McpSessionData {
  queue: QueuedMcpAction[];
  summary: TimelineSummary | null;
  lastSeen: number;
}

const globalForMcp = globalThis as unknown as {
  __editxMcpSessions?: Map<string, McpSessionData>;
};

function getStore(): Map<string, McpSessionData> {
  if (!globalForMcp.__editxMcpSessions) {
    globalForMcp.__editxMcpSessions = new Map<string, McpSessionData>();
  }
  return globalForMcp.__editxMcpSessions;
}

function ensureSession(sessionId: string): McpSessionData {
  const store = getStore();
  const key = (sessionId || "default").trim();
  let data = store.get(key);
  if (!data) {
    data = { queue: [], summary: null, lastSeen: Date.now() };
    store.set(key, data);
  }
  data.lastSeen = Date.now();
  return data;
}

export function enqueueMcpAction(
  sessionId: string,
  toolName: string,
  plan: AiEditPlan
): QueuedMcpAction {
  const session = ensureSession(sessionId);
  const item: QueuedMcpAction = {
    id: `mcp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    toolName,
    plan,
    createdAt: new Date().toISOString(),
  };
  session.queue.push(item);
  if (session.queue.length > 50) {
    session.queue = session.queue.slice(-50);
  }
  return item;
}

export function dequeueMcpActions(sessionId: string): QueuedMcpAction[] {
  const session = ensureSession(sessionId);
  const items = [...session.queue];
  session.queue = [];
  return items;
}

export function updateMcpSessionSummary(
  sessionId: string,
  summary: TimelineSummary
): void {
  const session = ensureSession(sessionId);
  session.summary = summary;
}

export function getMcpSessionSummary(sessionId: string): TimelineSummary | null {
  return ensureSession(sessionId).summary;
}
