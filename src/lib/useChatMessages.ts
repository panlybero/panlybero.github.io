import { useState, useCallback } from 'react';
import type { ChatMessage } from './chatApi';

export interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
  isWelcome?: boolean;
  status?: string;
  isStreaming?: boolean;
}

export interface ChatHistory {
  sessionId: string;
  messages: Message[];
  addUserMessage: (text: string) => Message;
  addBotMessage: (text: string) => Message;
  startBotMessage: () => Message;
  appendBotToken: (id: string, chunk: string) => void;
  setBotStatus: (id: string, status: string | undefined) => void;
  finalizeBotMessage: (id: string, finalText?: string) => void;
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
    };
    setMessages((prev) => [...prev, botMessage]);
    return botMessage;
  }, []);

  const appendBotToken = useCallback((id: string, chunk: string) => {
    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === id
          ? { ...msg, text: msg.text + chunk, status: undefined }
          : msg,
      ),
    );
  }, []);

  const setBotStatus = useCallback((id: string, status: string | undefined) => {
    setMessages((prev) =>
      prev.map((msg) => (msg.id === id ? { ...msg, status } : msg)),
    );
  }, []);

  const finalizeBotMessage = useCallback((id: string, finalText?: string) => {
    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === id
          ? {
              ...msg,
              text: finalText !== undefined && !msg.text ? finalText : msg.text,
              status: undefined,
              isStreaming: false,
            }
          : msg,
      ),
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
    appendBotToken,
    setBotStatus,
    finalizeBotMessage,
    clearMessages,
    getConversationHistory,
  };
};
