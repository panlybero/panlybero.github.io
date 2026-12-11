import type { ChatMessage, ToolActivityPayload } from "../chatApi";

export interface A2uiActionPayload {
  name: string;
  context?: Record<string, unknown>;
}

export interface A2uiRequest {
  sessionId?: string;
  surfaceId?: string;
  messages: ChatMessage[];
  currentMessage: string;
  action?: A2uiActionPayload;
  activePageTitle?: string;
  activePageSummary?: string;
}

export interface A2uiStreamEvent {
  type: "status" | "tool_start" | "tool_end" | "a2ui" | "token" | "done" | "error";
  text?: string;
  tool?: string;
  label?: string;
  paper_id?: string;
  surface_id?: string;
  page_title?: string;
  has_surface?: boolean;
  messages?: Record<string, unknown>[];
  tools_used?: string[];
  error?: string;
}

export interface A2uiStreamHandlers {
  onStatus?: (label: string) => void;
  onToolStart?: (event: ToolActivityPayload) => void;
  onToolEnd?: (event: ToolActivityPayload) => void;
  onToken?: (chunk: string) => void;
  onA2uiMessages?: (
    surfaceId: string,
    messages: Record<string, unknown>[],
    pageTitle?: string,
  ) => void;
}

export interface A2uiStreamResult {
  success: boolean;
  surfaceId?: string;
  pageTitle?: string;
  hasSurface: boolean;
  chatText: string;
  summaryText?: string;
  toolsUsed?: string[];
  error?: string;
  rateLimited?: boolean;
  messagesReceived: Record<string, unknown>[];
}

function resolveDefaultApiBaseUrl(): string {
  const configured = import.meta.env.PUBLIC_CHAT_API_URL;
  if (configured && typeof configured === "string" && configured.trim()) {
    return configured.trim().replace(/\/+$/, "");
  }
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    const isLocalOrLan =
      host === "localhost" ||
      host === "127.0.0.1" ||
      host.endsWith(".ts.net") ||
      host.endsWith(".local") ||
      /^192\.168\.\d+\.\d+$/.test(host) ||
      /^10\.\d+\.\d+\.\d+$/.test(host) ||
      /^100\.\d+\.\d+\.\d+$/.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\.\d+\.\d+$/.test(host);
    if (isLocalOrLan) {
      return `${window.location.protocol}//${host}:8080`;
    }
  }
  return "https://portfolio-chat-backend-1064111493675.us-central1.run.app";
}

class A2uiApiService {
  private lastWarmUpAt = 0;

  getBaseUrl(): string {
    return resolveDefaultApiBaseUrl();
  }

  async warmUp(cooldownMs: number = 4 * 60 * 1000): Promise<boolean> {
    const now = Date.now();
    if (now - this.lastWarmUpAt < cooldownMs) return true;
    this.lastWarmUpAt = now;

    try {
      const response = await fetch(`${this.getBaseUrl()}/health`, {
        method: "GET",
      });
      if (!response.ok) {
        this.lastWarmUpAt = 0;
        return false;
      }
      return true;
    } catch {
      this.lastWarmUpAt = 0;
      return false;
    }
  }

  async streamSurface(
    request: A2uiRequest,
    handlers: A2uiStreamHandlers,
    signal?: AbortSignal,
  ): Promise<A2uiStreamResult> {
    const allMessages: Record<string, unknown>[] = [];
    let resolvedSurfaceId: string | undefined = undefined;
    let resolvedPageTitle: string | undefined = undefined;
    let hasSurface = false;
    let chatText = "";
    let summaryText = "";
    let toolsUsed: string[] = [];

    try {
      const response = await fetch(`${this.getBaseUrl()}/api/a2ui/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
        signal,
      });

      if (response.status === 429) {
        return {
          success: false,
          hasSurface: false,
          chatText,
          rateLimited: true,
          error: "Too many requests right now. Please wait a moment and try again.",
          messagesReceived: allMessages,
        };
      }

      if (!response.ok || !response.body) {
        return {
          success: false,
          hasSurface: false,
          chatText,
          error: `The Research Assistant returned an error (HTTP ${response.status}).`,
          messagesReceived: allMessages,
        };
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      const processBlock = (block: string) => {
        const dataLines: string[] = [];
        for (const line of block.split("\n")) {
          if (line.startsWith(":")) continue;
          if (line.startsWith("data:")) {
            dataLines.push(line.slice(5).trimStart());
          }
        }
        if (dataLines.length === 0) return;

        let event: A2uiStreamEvent;
        try {
          event = JSON.parse(dataLines.join("\n")) as A2uiStreamEvent;
        } catch {
          return;
        }

        switch (event.type) {
          case "status":
            if (event.label) handlers.onStatus?.(event.label);
            break;
          case "tool_start":
            handlers.onToolStart?.({
              tool: event.tool,
              label: event.label || "Running tool...",
              paperId: event.paper_id,
            });
            break;
          case "tool_end":
            handlers.onToolEnd?.({
              tool: event.tool,
              label: event.label || "Completed tool",
              paperId: event.paper_id,
            });
            break;
          case "token":
            if (event.text) {
              chatText += event.text;
              handlers.onToken?.(event.text);
            }
            break;
          case "a2ui":
            if (Array.isArray(event.messages) && event.messages.length > 0) {
              const sid = event.surface_id || request.surfaceId || "main";
              resolvedSurfaceId = sid;
              if (event.page_title) resolvedPageTitle = event.page_title;
              hasSurface = true;
              allMessages.push(...event.messages);
              handlers.onA2uiMessages?.(sid, event.messages, event.page_title);
            }
            break;
          case "done":
            if (event.surface_id) resolvedSurfaceId = event.surface_id;
            if (event.page_title) resolvedPageTitle = event.page_title;
            if (typeof event.has_surface === "boolean") hasSurface = event.has_surface;
            if (event.text) summaryText = event.text;
            if (event.tools_used) toolsUsed = event.tools_used;
            break;
          case "error":
            throw new Error(event.error || "Stream failed");
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");
        let boundary = buffer.indexOf("\n\n");
        while (boundary !== -1) {
          const block = buffer.slice(0, boundary).trim();
          buffer = buffer.slice(boundary + 2);
          if (block) processBlock(block);
          boundary = buffer.indexOf("\n\n");
        }
      }

      const trailing = buffer.trim();
      if (trailing) processBlock(trailing);

      if (!chatText && allMessages.length === 0) {
        return {
          success: false,
          hasSurface: false,
          chatText,
          error: "The Research Assistant finished without returning a response.",
          messagesReceived: allMessages,
        };
      }

      return {
        success: true,
        surfaceId: resolvedSurfaceId,
        pageTitle: resolvedPageTitle,
        hasSurface,
        chatText: chatText.trim(),
        summaryText: summaryText || chatText.trim(),
        toolsUsed,
        messagesReceived: allMessages,
      };
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        throw error;
      }
      return {
        success: false,
        hasSurface,
        chatText,
        error:
          error instanceof Error
            ? error.message
            : "Could not reach the Research Assistant.",
        messagesReceived: allMessages,
      };
    }
  }
}

export const a2uiApiService = new A2uiApiService();
