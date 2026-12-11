export interface ChatApiResponse {
  message: string;
  tools_used?: string[];
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatApiRequest {
  sessionId?: string;
  messages: ChatMessage[];
  currentMessage: string;
}

export interface ChatApiResult {
  success: boolean;
  message?: string;
  error?: string;
  rateLimited?: boolean;
}

export interface StreamEvent {
  type: 'status' | 'tool_start' | 'tool_end' | 'token' | 'done' | 'error';
  text?: string;
  tool?: string;
  label?: string;
  paper_id?: string;
  tools_used?: string[];
  error?: string;
}

export interface ToolActivityPayload {
  tool?: string;
  label: string;
  paperId?: string;
}

export interface StreamHandlers {
  onStatus?: (label: string) => void;
  onToolStart?: (event: ToolActivityPayload) => void;
  onToolEnd?: (event: ToolActivityPayload) => void;
  onToken?: (chunk: string) => void;
}

const DEFAULT_API_BASE_URL =
  import.meta.env.PUBLIC_CHAT_API_URL ||
  'https://portfolio-chat-backend-1064111493675.us-central1.run.app';

class ChatApiService {
  private baseUrl: string;
  private lastSubmittedKey: string | null = null;
  private lastWarmUpAt = 0;

  constructor(baseUrl: string = DEFAULT_API_BASE_URL) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  async warmUp(cooldownMs: number = 5 * 60 * 1000): Promise<void> {
    const now = Date.now();
    if (now - this.lastWarmUpAt < cooldownMs) return;
    this.lastWarmUpAt = now;

    try {
      const response = await fetch(`${this.baseUrl}/health`, { method: 'GET' });
      if (!response.ok) {
        this.lastWarmUpAt = 0;
      }
    } catch {
      this.lastWarmUpAt = 0;
    }
  }

  async sendMessage(
    request: ChatApiRequest,
    signal?: AbortSignal,
  ): Promise<ChatApiResult> {
    try {
      const response = await fetch(`${this.baseUrl}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
        signal,
      });

      if (response.ok) {
        const data: ChatApiResponse = await response.json();
        return { success: true, message: data.message };
      }

      if (response.status === 429) {
        return {
          success: false,
          rateLimited: true,
          error: 'Too many requests right now. Please wait a moment and try again.',
        };
      }

      return {
        success: false,
        error: `API request failed with status: ${response.status}`,
      };
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw error;
      }
      console.error('Error sending message:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to send message',
      };
    }
  }

  async sendMessageWithRetry(
    request: ChatApiRequest,
    maxRetries: number = 3,
    signal?: AbortSignal,
  ): Promise<ChatApiResult> {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      const result = await this.sendMessage(request, signal);

      if (result.success || result.rateLimited || attempt === maxRetries) {
        return result;
      }

      await new Promise((resolve) => setTimeout(resolve, Math.pow(2, attempt) * 500));
    }

    return { success: false, error: 'Max retries exceeded' };
  }

  async streamMessage(
    request: ChatApiRequest,
    handlers: StreamHandlers,
    signal?: AbortSignal,
  ): Promise<ChatApiResult> {
    let receivedTokens = false;
    let accumulated = '';

    try {
      const response = await fetch(`${this.baseUrl}/api/chat/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
        signal,
      });

      if (response.status === 429) {
        return {
          success: false,
          rateLimited: true,
          error: 'Too many requests right now. Please wait a moment and try again.',
        };
      }

      if (!response.ok || !response.body) {
        return await this.sendMessageWithRetry(request, 2, signal);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      const processBlock = (block: string) => {
        const dataLines: string[] = [];
        for (const line of block.split('\n')) {
          if (line.startsWith(':')) continue;
          if (line.startsWith('data:')) {
            dataLines.push(line.slice(5).trimStart());
          }
        }
        if (dataLines.length === 0) return;

        let event: StreamEvent;
        try {
          event = JSON.parse(dataLines.join('\n')) as StreamEvent;
        } catch {
          return;
        }

        switch (event.type) {
          case 'status':
            if (event.label) {
              handlers.onStatus?.(event.label);
            }
            break;
          case 'tool_start':
            handlers.onToolStart?.({
              tool: event.tool,
              label: event.label || 'Running tool...',
              paperId: event.paper_id,
            });
            break;
          case 'tool_end':
            handlers.onToolEnd?.({
              tool: event.tool,
              label: event.label || 'Completed tool',
              paperId: event.paper_id,
            });
            break;
          case 'token':
            if (event.text) {
              receivedTokens = true;
              accumulated += event.text;
              handlers.onToken?.(event.text);
            }
            break;
          case 'done':
            if (!receivedTokens && event.text) {
              accumulated = event.text;
              receivedTokens = true;
              handlers.onToken?.(event.text);
            } else if (event.text) {
              accumulated = event.text;
            }
            break;
          case 'error':
            throw new Error(event.error || 'Stream error');
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
        let boundary = buffer.indexOf('\n\n');
        while (boundary !== -1) {
          const block = buffer.slice(0, boundary).trim();
          buffer = buffer.slice(boundary + 2);
          if (block) {
            processBlock(block);
          }
          boundary = buffer.indexOf('\n\n');
        }
      }

      const trailing = buffer.trim();
      if (trailing) {
        processBlock(trailing);
      }

      if (!accumulated) {
        return await this.sendMessageWithRetry(request, 2, signal);
      }

      return { success: true, message: accumulated };
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw error;
      }
      if (!receivedTokens) {
        return await this.sendMessageWithRetry(request, 2, signal);
      }
      console.error('Error streaming message:', error);
      return {
        success: false,
        message: accumulated || undefined,
        error: error instanceof Error ? error.message : 'Stream failed',
      };
    }
  }

  submitTranscript(sessionId: string, messages: ChatMessage[]): boolean {
    if (messages.length === 0) return false;

    const dedupKey = `${sessionId}:${messages.length}`;
    if (this.lastSubmittedKey === dedupKey) {
      return false;
    }
    this.lastSubmittedKey = dedupKey;

    const payload = JSON.stringify({
      sessionId,
      messages,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      url: window.location.href,
    });

    const targetUrl = `${this.baseUrl}/api/submit-transcript`;

    try {
      // Use text/plain (CORS-safelisted) so sendBeacon never triggers an OPTIONS
      // preflight that fails due to sendBeacon's implicit credentials:'include'.
      if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        const blob = new Blob([payload], { type: 'text/plain;charset=UTF-8' });
        if (navigator.sendBeacon(targetUrl, blob)) {
          return true;
        }
      }

      void fetch(targetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: payload,
        keepalive: true,
      }).catch((err) => {
        console.warn('Transcript keepalive fetch failed:', err);
      });
      return true;
    } catch (error) {
      console.warn('Error submitting transcript:', error);
      return false;
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/health`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      return response.ok;
    } catch (error) {
      console.error('Backend connection test error:', error);
      return false;
    }
  }
}

export const chatApiService = new ChatApiService();

export { ChatApiService };
