import React, { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { demoPrompts } from "../lib/data";
import { chatApiService } from "../lib/chatApi";
import { useChatMessages, type ActivityStep } from "../lib/useChatMessages";
import {
  ASSISTANT_OPEN_EVENT,
  ASSISTANT_WARMUP_EVENT,
  type OpenAssistantDetail,
} from "../lib/assistantEvents";

export interface ResearchAssistantProps {
  alwaysShowPill?: boolean;
}

const ResearchAssistant: React.FC<ResearchAssistantProps> = ({
  alwaysShowPill = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [pillVisible, setPillVisible] = useState(alwaysShowPill);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const drawerInputRef = useRef<HTMLInputElement>(null);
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

  const latestTranscriptRef = useRef({ sessionId, getConversationHistory });
  latestTranscriptRef.current = { sessionId, getConversationHistory };

  const sendQuery = useCallback(
    async (rawQuery: string) => {
      const currentInput = rawQuery.trim();
      if (!currentInput || isLoading) return;

      const priorHistory = getConversationHistory();
      addUserMessage(currentInput);
      setInputText("");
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
            onStatus: (label) => pushBotStep(botMessage.id, label, "status"),
            onToolStart: (ev) =>
              pushBotStep(botMessage.id, ev.label, "tool", ev.paperId),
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
            result.error ||
              "Sorry, I'm having trouble connecting right now. Please try again later.",
          );
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          finalizeBotMessage(botMessage.id, "Stopped.");
          return;
        }
        console.error("Error sending message:", error);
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
    },
    [
      isLoading,
      getConversationHistory,
      addUserMessage,
      startBotMessage,
      sessionId,
      pushBotStep,
      completeBotTool,
      appendBotToken,
      finalizeBotMessage,
    ],
  );

  const sendQueryRef = useRef(sendQuery);
  sendQueryRef.current = sendQuery;

  const handleStopGeneration = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    if (activeBotIdRef.current) {
      finalizeBotMessage(activeBotIdRef.current, "Stopped.");
      activeBotIdRef.current = null;
    }
    setIsLoading(false);
  };

  const handleClearChat = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    activeBotIdRef.current = null;
    setIsLoading(false);
    clearMessages();
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void sendQuery(inputText);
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
    if (isOpen) {
      void chatApiService.warmUp();
      const t = setTimeout(() => {
        drawerInputRef.current?.focus();
      }, 80);
      return () => clearTimeout(t);
    }
  }, [isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  useEffect(() => {
    const handleOpen = (ev: Event) => {
      const detail = (ev as CustomEvent<OpenAssistantDetail>).detail;
      setIsOpen(true);
      if (detail?.query && detail.query.trim()) {
        void sendQueryRef.current(detail.query);
      }
    };

    const handleWarmup = () => {
      void chatApiService.warmUp();
    };

    const handleLegacyOpen = () => {
      setIsOpen(true);
    };

    window.addEventListener(ASSISTANT_OPEN_EVENT, handleOpen);
    window.addEventListener(ASSISTANT_WARMUP_EVENT, handleWarmup);
    window.addEventListener("open-chat", handleLegacyOpen);

    return () => {
      window.removeEventListener(ASSISTANT_OPEN_EVENT, handleOpen);
      window.removeEventListener(ASSISTANT_WARMUP_EVENT, handleWarmup);
      window.removeEventListener("open-chat", handleLegacyOpen);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setIsOpen((prev) => (prev ? false : prev));
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (alwaysShowPill) {
      setPillVisible(true);
      return;
    }

    const inlineInquiry = document.getElementById("inlineInquiry");
    if (!inlineInquiry || !("IntersectionObserver" in window)) {
      const onScroll = () => setPillVisible(window.scrollY > 260);
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
      return () => window.removeEventListener("scroll", onScroll);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          setPillVisible(!entry.isIntersecting && window.scrollY > 120);
        });
      },
      { threshold: 0.05 },
    );
    observer.observe(inlineInquiry);
    return () => observer.disconnect();
  }, [alwaysShowPill]);

  useEffect(() => {
    const submitIfNeeded = () => {
      const { sessionId: currentSessionId, getConversationHistory: readHistory } =
        latestTranscriptRef.current;
      const history = readHistory();
      if (history.some((m) => m.role === "user")) {
        chatApiService.submitTranscript(currentSessionId, history);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        submitIfNeeded();
      }
    };

    const handlePageHide = () => {
      submitIfNeeded();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
      abortControllerRef.current?.abort();
    };
  }, []);

  const conversationTurns = messages.filter((m) => !m.isWelcome);
  const welcomeMessage = messages.find((m) => m.isWelcome);

  return (
    <>
      <button
        type="button"
        className={`floating-pill${pillVisible ? " visible" : ""}`}
        id="floatingPill"
        aria-label="Open Research Assistant"
        onClick={() => setIsOpen(true)}
      >
        <span className="monogram" aria-hidden="true">
          &#960;<sup>&#955;</sup>
        </span>
        <span>Research Assistant</span>
      </button>

      <div
        className={`drawer-backdrop${isOpen ? " open" : ""}`}
        id="drawerBackdrop"
        onClick={() => setIsOpen(false)}
      />

      <aside
        className={`assistant-drawer${isOpen ? " open" : ""}`}
        id="assistantDrawer"
        aria-label="Research Assistant drawer"
        aria-hidden={!isOpen}
      >
        <div className="drawer-header">
          <div className="drawer-title-group">
            <h2 className="drawer-title">Research Assistant</h2>
            <span className="drawer-shortcut">&#8984;K &middot; Esc</span>
          </div>
          <div className="drawer-header-actions">
            <button
              type="button"
              className="drawer-btn-sm"
              id="drawerClearBtn"
              onClick={handleClearChat}
            >
              Clear
            </button>
            <button
              type="button"
              className="drawer-btn-sm"
              id="drawerCloseBtn"
              aria-label="Close Research Assistant"
              onClick={() => setIsOpen(false)}
            >
              Close
            </button>
          </div>
        </div>

        <div className="drawer-messages" id="drawerMessages">
          {conversationTurns.length === 0 ? (
            <div className="drawer-empty">
              <p>
                {welcomeMessage?.text ||
                  "Ask the Research Assistant about Panagiotis's work at Google NYC, doctoral research at Tufts, or specific papers."}
              </p>
              <div className="drawer-suggestions">
                {demoPrompts.map((promptText) => (
                  <button
                    key={promptText}
                    type="button"
                    className="drawer-suggestion"
                    onClick={() => void sendQuery(promptText)}
                  >
                    {promptText}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            conversationTurns.map((message) => {
              if (message.isUser) {
                return (
                  <div key={message.id} className="msg-user">
                    {message.text}
                  </div>
                );
              }

              const steps = message.steps ?? [];
              const sourcePills: ActivityStep[] = [];
              const seenSources = new Set<string>();
              for (const step of steps) {
                if (
                  step.kind === "tool" &&
                  step.state === "done" &&
                  !seenSources.has(step.label)
                ) {
                  seenSources.add(step.label);
                  sourcePills.push(step);
                }
              }

              return (
                <div key={message.id} className="msg-assistant">
                  {message.isStreaming && !message.text ? (
                    <div className="msg-steps">
                      {steps.length > 0 ? (
                        steps.map((step) => {
                          const displayLabel =
                            step.state === "active" &&
                            step.label === "Connecting..." &&
                            elapsedSeconds >= 4
                              ? "Waking up server..."
                              : step.label;

                          return (
                            <div
                              key={step.id}
                              className={`msg-step${step.state === "active" ? " active" : ""}`}
                            >
                              <span className="msg-step-main">
                                {step.state === "done" ? (
                                  <svg
                                    width="12"
                                    height="12"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                  >
                                    <path d="M20 6 9 17l-5-5" />
                                  </svg>
                                ) : (
                                  <svg
                                    className="spin-svg"
                                    width="12"
                                    height="12"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    aria-hidden="true"
                                  >
                                    <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                                  </svg>
                                )}
                                <span>{displayLabel}</span>
                              </span>

                              {step.state === "active" && elapsedSeconds >= 2 && (
                                <span className="msg-step-time">
                                  {elapsedSeconds}s
                                </span>
                              )}
                            </div>
                          );
                        })
                      ) : (
                        <div className="msg-step active">
                          <span className="msg-step-main">
                            <svg
                              className="spin-svg"
                              width="12"
                              height="12"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              aria-hidden="true"
                            >
                              <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                            </svg>
                            <span>Working...</span>
                          </span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <>
                      {sourcePills.length > 0 && (
                        <div className="msg-sources">
                          {sourcePills.map((pill) => (
                            <span key={pill.id} className="source-pill">
                              <svg
                                width="11"
                                height="11"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.9"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                                <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                              </svg>
                              <span>{pill.label}</span>
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="chat-markdown">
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

                      {!message.isStreaming && (
                        <div className="msg-meta">
                          {message.timestamp.toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="drawer-composer">
          <form className="drawer-form" id="drawerForm" onSubmit={handleFormSubmit}>
            <input
              ref={drawerInputRef}
              type="text"
              id="drawerInput"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Ask about a paper, method, or collaboration..."
              autoComplete="off"
            />
            {isLoading ? (
              <button
                type="button"
                className="assistant-stop-btn"
                onClick={handleStopGeneration}
                aria-label="Stop generating"
              >
                Stop
              </button>
            ) : (
              <button type="submit" disabled={!inputText.trim()}>
                Send
              </button>
            )}
          </form>
          <p className="drawer-note">
            Answers grounded in full paper texts and biography.
          </p>
        </div>
      </aside>
    </>
  );
};

export default ResearchAssistant;
