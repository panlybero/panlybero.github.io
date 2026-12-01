import { useState, useCallback } from 'react';
import type { ChatMessage } from './chatApi';

export interface ActivityStep {
  id: string;
  label: string;
  state: 'active' | 'done';
  kind: 'status' | 'tool';
  paperId?: string;
}

export interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
  isWelcome?: boolean;
  steps?: ActivityStep[];
  isStreaming?: boolean;
}

export interface ChatHistory {
  sessionId: string;
  messages: Message[];
  addUserMessage: (text: string) => Message;
  addBotMessage: (text: string) => Message;
  startBotMessage: () => Message;
  pushBotStep: (
    id: string,
    label: string,
    kind: 'status' | 'tool',
    paperId?: string,
  ) => void;
  completeBotTool: (
    id: string,
    completedLabel: string,
    paperId?: string,
  ) => void;
  appendBotToken: (id: string, chunk: string) => void;
  finalizeBotMessage: (id: string, fallbackText?: string) => void;
  clearMessages: () => void;
  getConversationHistory: () => ChatMessage[];
}

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function createWelcomeMessage(): Message {
  return {
    id: 'welcome',
    text: "Hi! How can I help? I know all about Panagiotis's research, work at Google, and education.",
    isUser: false,
    timestamp: new Date(),
    isWelcome: true,
  };
}

export const useChatMessages = (): ChatHistory => {
  const [sessionId, setSessionId] = useState<string>(() => createId());
  const [messages, setMessages] = useState<Message[]>(() => [createWelcomeMessage()]);

  const addUserMessage = useCallback((text: string): Message => {
    const userMessage: Message = {
      id: createId(),
      text,
      isUser: true,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMessage]);
    return userMessage;
  }, []);

  const addBotMessage = useCallback((text: string): Message => {
    const botMessage: Message = {
      id: createId(),
      text,
      isUser: false,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, botMessage]);
    return botMessage;
  }, []);

  const startBotMessage = useCallback((): Message => {
    const botMessage: Message = {
      id: createId(),
      text: '',
      isUser: false,
      timestamp: new Date(),
      isStreaming: true,
      steps: [
        {
          id: createId(),
          label: 'Connecting...',
          state: 'active',
          kind: 'status',
        },
      ],
    };
    setMessages((prev) => [...prev, botMessage]);
    return botMessage;
  }, []);

  const pushBotStep = useCallback(
    (id: string, label: string, kind: 'status' | 'tool', paperId?: string) => {
      setMessages((prev) =>
        prev.map((msg) => {
          if (msg.id !== id) return msg;
          const existing = msg.steps ?? [];

          // Replace initial placeholder status cleanly once real backend progress arrives.
          const isOnlyPlaceholder =
            existing.length === 1 &&
            existing[0].kind === 'status' &&
            existing[0].label === 'Connecting...';

          const baseSteps: ActivityStep[] = isOnlyPlaceholder
            ? []
            : existing.map((step) =>
                step.kind === 'status' && step.state === 'active'
                  ? { ...step, state: 'done' as const }
                  : step,
              );

          const nextSteps = [
            ...baseSteps,
            {
              id: createId(),
              label,
              state: 'active' as const,
              kind,
              paperId,
            },
          ].slice(-6);

          return { ...msg, steps: nextSteps };
        }),
      );
    },
    [],
  );

  const completeBotTool = useCallback(
    (id: string, completedLabel: string, paperId?: string) => {
      setMessages((prev) =>
        prev.map((msg) => {
          if (msg.id !== id) return msg;
          const steps = msg.steps ?? [];
          let targetIdx = -1;
          for (let i = steps.length - 1; i >= 0; i--) {
            const s = steps[i];
            if (s.kind === 'tool' && s.state === 'active') {
              if (!paperId || !s.paperId || s.paperId === paperId) {
                targetIdx = i;
                break;
              }
            }
          }

          if (targetIdx === -1) {
            return {
              ...msg,
              steps: [
                ...steps,
                {
                  id: createId(),
                  label: completedLabel,
                  state: 'done' as const,
                  kind: 'tool' as const,
                  paperId,
                },
              ].slice(-6),
            };
          }

          return {
            ...msg,
            steps: steps.map((s, idx) =>
              idx === targetIdx
                ? { ...s, state: 'done' as const, label: completedLabel }
                : s,
            ),
          };
        }),
      );
    },
    [],
  );

  const appendBotToken = useCallback((id: string, chunk: string) => {
    setMessages((prev) =>
      prev.map((msg) => {
        if (msg.id !== id) return msg;
        const steps = msg.steps?.map((s) =>
          s.state === 'active' ? { ...s, state: 'done' as const } : s,
        );
        return { ...msg, text: msg.text + chunk, steps };
      }),
    );
  }, []);

  const finalizeBotMessage = useCallback((id: string, fallbackText?: string) => {
    setMessages((prev) =>
      prev.map((msg) => {
        if (msg.id !== id) return msg;
        const steps = msg.steps?.map((s) =>
          s.state === 'active' ? { ...s, state: 'done' as const } : s,
        );
        return {
          ...msg,
          text: fallbackText !== undefined && !msg.text ? fallbackText : msg.text,
          steps,
          isStreaming: false,
        };
      }),
    );
  }, []);

  const clearMessages = useCallback(() => {
    setSessionId(createId());
    setMessages([createWelcomeMessage()]);
  }, []);

  const getConversationHistory = useCallback((): ChatMessage[] => {
    return messages
      .filter((msg) => !msg.isWelcome && msg.text.trim().length > 0)
      .map((msg) => ({
        role: msg.isUser ? 'user' : 'assistant',
        content: msg.text,
      }));
  }, [messages]);

  return {
    sessionId,
    messages,
    addUserMessage,
    addBotMessage,
    startBotMessage,
    pushBotStep,
    completeBotTool,
    appendBotToken,
    finalizeBotMessage,
    clearMessages,
    getConversationHistory,
  };
};
