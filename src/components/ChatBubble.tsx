import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, Square, GripVertical, Trash2, Loader2, Check, BookOpen } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { useChatMessages, type ActivityStep } from '../lib/useChatMessages';
import { useTooltipManager, type ComponentType } from '../lib/useTooltipManager';
import { chatApiService } from '../lib/chatApi';

const createComponentHoverHandler = (showContextualTooltip: (type: ComponentType) => void) => {
  return (event: MouseEvent) => {
    const target = event.target as HTMLElement | null;
    if (!target) return;

    const componentTypes: ComponentType[] = ['project', 'experience', 'skill', 'education', 'research'];
    for (const type of componentTypes) {
      if (target.closest(`[data-component="${type}"]`)) {
        showContextualTooltip(type);
        break;
      }
    }
  };
};

const ChatBubble: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [chatSize, setChatSize] = useState({ width: 340, height: 420 });
  const [isResizing, setIsResizing] = useState(false);
  const [resizeDirection, setResizeDirection] = useState<'horizontal' | 'vertical' | 'corner' | null>(null);
  const [resizeStart, setResizeStart] = useState({ x: 0, y: 0, width: 0, height: 0 });

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const activeBotIdRef = useRef<string | null>(null);

  const {
    sessionId,
    messages,
    addUserMessage,
    startBotMessage,
    pushBotStep,
    completeBotTool,
    appendBotToken,
    finalizeBotMessage,
    clearMessages,
    getConversationHistory,
  } = useChatMessages();

  const { showTooltip, currentTooltip, showContextualTooltip, hideTooltip } = useTooltipManager();

  // Keep latest sessionId + history in refs for stable page-exit transcript listeners.
  const latestTranscriptRef = useRef({ sessionId, getConversationHistory });
  latestTranscriptRef.current = { sessionId, getConversationHistory };

  const handleSendMessage = async () => {
    const currentInput = inputText.trim();
    if (!currentInput || isLoading) return;

    // Capture prior turns BEFORE appending the new user turn so currentMessage isn't duplicated.
    const priorHistory = getConversationHistory();
    addUserMessage(currentInput);
    setInputText('');
    setIsLoading(true);

    const botMessage = startBotMessage();
    activeBotIdRef.current = botMessage.id;
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const result = await chatApiService.streamMessage(
        {
          sessionId,
          messages: priorHistory,
          currentMessage: currentInput,
        },
        {
          onStatus: (label) => pushBotStep(botMessage.id, label, 'status'),
          onToolStart: (ev) =>
            pushBotStep(botMessage.id, ev.label, 'tool', ev.paperId),
          onToolEnd: (ev) =>
            completeBotTool(botMessage.id, ev.label, ev.paperId),
          onToken: (chunk) => appendBotToken(botMessage.id, chunk),
        },
        controller.signal,
      );

      if (result.success) {
        finalizeBotMessage(
          botMessage.id,
          result.message || "Thanks for your message! I'll get back to you soon.",
        );
      } else {
        finalizeBotMessage(
          botMessage.id,
          result.error || "Sorry, I'm having trouble connecting right now. Please try again later.",
        );
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        finalizeBotMessage(botMessage.id, 'Stopped.');
        return;
      }
      console.error('Error sending message:', error);
      finalizeBotMessage(
        botMessage.id,
        "Sorry, I'm having trouble connecting right now. Please try again later.",
      );
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      if (activeBotIdRef.current === botMessage.id) {
        activeBotIdRef.current = null;
      }
      setIsLoading(false);
    }
  };

  const handleStopGeneration = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    if (activeBotIdRef.current) {
      finalizeBotMessage(activeBotIdRef.current, 'Stopped.');
      activeBotIdRef.current = null;
    }
    setIsLoading(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSendMessage();
    }
  };

  const handleClearChat = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    activeBotIdRef.current = null;
    setIsLoading(false);
    clearMessages();
  };

  useEffect(() => {
    if (!isLoading) {
      setElapsedSeconds(0);
      return;
    }
    setElapsedSeconds(0);
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [isLoading]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  useEffect(() => {
    const handleComponentHover = createComponentHoverHandler(showContextualTooltip);
    document.addEventListener('mouseover', handleComponentHover);
    return () => {
      document.removeEventListener('mouseover', handleComponentHover);
    };
  }, [showContextualTooltip]);

  useEffect(() => {
    const handleOpenChat = () => {
      hideTooltip();
      setIsOpen(true);
    };

    window.addEventListener('open-chat', handleOpenChat);
    return () => {
      window.removeEventListener('open-chat', handleOpenChat);
    };
  }, [hideTooltip]);

  useEffect(() => {
    if (isOpen) {
      void chatApiService.warmUp();
    }
  }, [isOpen]);

  useEffect(() => {
    const submitIfNeeded = () => {
      const { sessionId: currentSessionId, getConversationHistory: readHistory } =
        latestTranscriptRef.current;
      const history = readHistory();
      if (history.some((m) => m.role === 'user')) {
        chatApiService.submitTranscript(currentSessionId, history);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        submitIfNeeded();
      }
    };

    const handlePageHide = () => {
      submitIfNeeded();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
      abortControllerRef.current?.abort();
    };
  }, []);

  const handleResizeStart = (e: React.MouseEvent, direction: 'horizontal' | 'vertical' | 'corner') => {
    e.preventDefault();
    setIsResizing(true);
    setResizeDirection(direction);
    setResizeStart({
      x: e.clientX,
      y: e.clientY,
      width: chatSize.width,
      height: chatSize.height,
    });
  };

  useEffect(() => {
    if (!isResizing || !resizeDirection) return;

    const handleResizeMove = (e: MouseEvent) => {
      const deltaX = e.clientX - resizeStart.x;
      const deltaY = e.clientY - resizeStart.y;

      let newWidth = resizeStart.width;
      let newHeight = resizeStart.height;

      if (resizeDirection === 'horizontal' || resizeDirection === 'corner') {
        newWidth = Math.max(300, Math.min(640, resizeStart.width - deltaX));
      }
      if (resizeDirection === 'vertical' || resizeDirection === 'corner') {
        newHeight = Math.max(320, Math.min(640, resizeStart.height - deltaY));
      }

      setChatSize({ width: newWidth, height: newHeight });
    };

    const handleResizeEnd = () => {
      setIsResizing(false);
      setResizeDirection(null);
    };

    document.addEventListener('mousemove', handleResizeMove);
    document.addEventListener('mouseup', handleResizeEnd);

    return () => {
      document.removeEventListener('mousemove', handleResizeMove);
      document.removeEventListener('mouseup', handleResizeEnd);
    };
  }, [isResizing, resizeStart, resizeDirection]);

  return (
    <>
      {/* Floating Chat Button */}
      <div className="fixed bottom-6 right-6 z-50">
        <AnimatePresence>
          {showTooltip && !isOpen && (
            <motion.div
              className="absolute bottom-20 right-0 bg-white/95 backdrop-blur-md rounded-2xl px-4 py-2 shadow-lg border border-gray-200/50 min-w-[200px] max-w-[280px]"
              initial={{ opacity: 0, y: 10, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.8 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            >
              <p className="text-sm text-gray-800 font-medium">{currentTooltip}</p>
              <div className="absolute top-full right-4 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-white/95" />
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          onClick={() => {
            hideTooltip();
            setIsOpen((prev) => !prev);
          }}
          aria-label="Toggle AI Chat Portfolio"
          className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center text-white"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <img src="/chat-blue.png" alt="Chat" className="w-16 h-16" />
        </motion.button>
      </div>

      {/* Chat Interface */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            className="fixed bottom-24 right-6 bg-white/90 backdrop-blur-md rounded-2xl shadow-2xl border border-gray-200/50 z-50 flex flex-col max-w-[calc(100vw-2rem)] max-h-[calc(100vh-8rem)]"
            style={{
              width: `${chatSize.width}px`,
              height: `${chatSize.height}px`,
            }}
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200/50">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                  <img src="/chat-blue.png" alt="Chat" className="w-8 h-8" />
                </div>
                <h3 className="font-semibold text-gray-800">AI Chat Portfolio</h3>
              </div>
              <div className="flex items-center space-x-1">
                <button
                  onClick={handleClearChat}
                  className="p-1 hover:bg-gray-100 rounded-full transition-colors"
                  title="Clear chat history"
                  aria-label="Clear chat history"
                >
                  <Trash2 size={18} className="text-gray-600" />
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1 hover:bg-gray-100 rounded-full transition-colors"
                  aria-label="Close chat"
                >
                  <X size={18} className="text-gray-600" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((message) => {
                const steps = message.steps ?? [];
                const sourcePills: ActivityStep[] = [];
                const seenSources = new Set<string>();
                for (const step of steps) {
                  if (step.kind === 'tool' && step.state === 'done' && !seenSources.has(step.label)) {
                    seenSources.add(step.label);
                    sourcePills.push(step);
                  }
                }

                return (
                  <motion.div
                    key={message.id}
                    className={`flex ${message.isUser ? 'justify-end' : 'justify-start'}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 }}
                  >
                    <div
                      className={`px-3 py-2 rounded-2xl ${
                        message.isUser
                          ? 'max-w-xs bg-gradient-to-r from-blue-500 to-purple-600 text-white'
                          : 'max-w-md bg-gray-100 text-gray-800'
                      }`}
                    >
                      {message.isStreaming && !message.text ? (
                        <div className="space-y-1.5 py-0.5 min-w-[200px]">
                          {steps.length > 0 ? (
                            steps.map((step) => {
                              const displayLabel =
                                step.state === 'active' &&
                                step.label === 'Connecting...' &&
                                elapsedSeconds >= 4
                                  ? 'Waking up server...'
                                  : step.label;
                              return (
                                <div
                                  key={step.id}
                                  className="flex items-start justify-between gap-2 text-xs"
                                >
                                  <div className="flex items-start gap-1.5 min-w-0">
                                    {step.state === 'done' ? (
                                      <Check
                                        size={13}
                                        className="text-emerald-600 mt-0.5 shrink-0"
                                      />
                                    ) : (
                                      <Loader2
                                        size={13}
                                        className="text-blue-600 animate-spin mt-0.5 shrink-0"
                                      />
                                    )}
                                    <span
                                      className={
                                        step.state === 'done'
                                          ? 'text-gray-500 leading-snug'
                                          : 'text-gray-700 font-medium leading-snug'
                                      }
                                    >
                                      {displayLabel}
                                    </span>
                                  </div>
                                  {step.state === 'active' && elapsedSeconds >= 2 && (
                                    <span className="text-[11px] tabular-nums text-gray-400 shrink-0">
                                      {elapsedSeconds}s
                                    </span>
                                  )}
                                </div>
                              );
                            })
                          ) : (
                            <div className="flex items-center space-x-2 py-1">
                              <Loader2 size={13} className="text-blue-600 animate-spin" />
                              <span className="text-xs text-gray-600">Working...</span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <>
                          {sourcePills.length > 0 && (
                            <div className="flex flex-wrap gap-1 mb-1.5">
                              {sourcePills.map((pill) => (
                                <span
                                  key={pill.id}
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200/70 text-[11px] font-medium"
                                >
                                  <BookOpen size={11} className="shrink-0" />
                                  <span>{pill.label}</span>
                                </span>
                              ))}
                            </div>
                          )}
                          <div className={`chat-markdown ${message.isUser ? 'user-message' : ''}`}>
                            <ReactMarkdown
                              remarkPlugins={[remarkMath]}
                              rehypePlugins={[rehypeKatex]}
                              components={{
                                a: ({ ...props }) => (
                                  <a
                                    {...props}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                  />
                                ),
                              }}
                            >
                              {message.text}
                            </ReactMarkdown>
                          </div>
                          <p
                            className={`text-xs mt-1 ${
                              message.isUser ? 'text-blue-100' : 'text-gray-500'
                            }`}
                          >
                            {message.timestamp.toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </>
                      )}
                    </div>
                  </motion.div>
                );
              })}

              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-4 border-t border-gray-200/50">
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type your message..."
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white/80 backdrop-blur-sm text-gray-800 placeholder-gray-500"
                />
                {isLoading ? (
                  <button
                    onClick={handleStopGeneration}
                    title="Stop generating"
                    aria-label="Stop generating"
                    className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg transition-all duration-200 flex items-center justify-center"
                  >
                    <Square size={15} className="fill-current" />
                  </button>
                ) : (
                  <button
                    onClick={() => void handleSendMessage()}
                    disabled={!inputText.trim()}
                    aria-label="Send message"
                    className="px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center"
                  >
                    <Send size={16} />
                  </button>
                )}
              </div>
            </div>

            {/* Resize handles */}
            <div
              className={`absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize transition-colors group ${
                isResizing && resizeDirection === 'horizontal'
                  ? 'bg-blue-500/50'
                  : 'hover:bg-blue-500/30'
              }`}
              onMouseDown={(e) => handleResizeStart(e, 'horizontal')}
            >
              <div
                className={`absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-blue-400/50 rounded-full transition-opacity ${
                  isResizing && resizeDirection === 'horizontal'
                    ? 'opacity-100'
                    : 'opacity-0 group-hover:opacity-100'
                }`}
              />
            </div>

            <div
              className={`absolute top-0 left-0 right-0 h-2 cursor-ns-resize transition-colors group ${
                isResizing && resizeDirection === 'vertical'
                  ? 'bg-blue-500/50'
                  : 'hover:bg-blue-500/30'
              }`}
              onMouseDown={(e) => handleResizeStart(e, 'vertical')}
            >
              <div
                className={`absolute top-0 left-1/2 -translate-x-1/2 h-1 w-8 bg-blue-400/50 rounded-full transition-opacity ${
                  isResizing && resizeDirection === 'vertical'
                    ? 'opacity-100'
                    : 'opacity-0 group-hover:opacity-100'
                }`}
              />
            </div>

            <div
              className={`absolute top-0 left-0 w-6 h-6 cursor-se-resize transition-colors rounded-tr group ${
                isResizing && resizeDirection === 'corner'
                  ? 'bg-blue-500/50'
                  : 'hover:bg-blue-500/30'
              }`}
              onMouseDown={(e) => handleResizeStart(e, 'corner')}
            >
              <div
                className={`absolute top-1 left-1 w-4 h-4 bg-blue-400/50 rounded transition-opacity flex items-center justify-center ${
                  isResizing && resizeDirection === 'corner'
                    ? 'opacity-100'
                    : 'opacity-0 group-hover:opacity-100'
                }`}
              >
                <GripVertical size={16} className="text-white rotate-90" />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default ChatBubble;
