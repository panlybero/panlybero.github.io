import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { A2uiSurface, MarkdownComponentContext } from "@a2ui/react";
import { MessageProcessor, type ActionPayload } from "@a2ui/web_core";
import { profile } from "../../lib/data";
import { chatApiService, type ChatMessage } from "../../lib/chatApi";
import { a2uiApiService } from "../../lib/a2ui/a2uiApi";
import {
  findPrebakedByQuery,
  STARTER_EXPLORATIONS,
  type StarterExploration,
} from "../../lib/a2ui/prebakedSurfaces";
import {
  buildMonographRuntimeCatalog,
  MonographMarkdown,
} from "./monographCatalog";
import SiteInfoPopover from "./SiteInfoPopover";

interface ComposeStep {
  id: string;
  label: string;
  kind: "status" | "tool";
  state: "active" | "done";
}

interface GeneratedPageRecord {
  id: string;
  surfaceId: string;
  query: string;
  shortTitle: string;
  summaryText: string;
  createdAt: Date;
}

interface ThreadMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  steps?: ComposeStep[];
  isStreaming?: boolean;
  linkedSurfaceId?: string;
  linkedPageTitle?: string;
  isError?: boolean;
}

const SMOOTH_EASE = [0.22, 1, 0.36, 1] as const;

const A2uiMarkdownAdapter: React.FC<{ markdown: string }> = ({ markdown }) => (
  <MonographMarkdown markdown={markdown} />
);

function shortenTitle(raw: string, maxLen: number = 32): string {
  const cleaned = raw.replace(/[?]+$/, "").trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1).trimEnd()}…`;
}

function createSessionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export interface LivingMonographProps {
  children?: React.ReactNode;
}

const LivingMonograph: React.FC<LivingMonographProps> = ({ children }) => {
  const [viewMode, setViewMode] = useState<"interactive" | "classic">(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("view") === "classic") return "classic";
    }
    return "interactive";
  });

  const [screen, setScreen] = useState<"home" | "workspace">("home");
  const [inputQuery, setInputQuery] = useState("");
  const [pages, setPages] = useState<GeneratedPageRecord[]>([]);
  const [activeSurfaceId, setActiveSurfaceId] = useState<string | null>(null);
  const [thread, setThread] = useState<ThreadMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isComposingPage, setIsComposingPage] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [backendStatus, setBackendStatus] = useState<"warming" | "ready" | "offline">("warming");
  const [mobileTab, setMobileTab] = useState<"page" | "chat">("page");
  const [, setSurfaceTick] = useState(0);

  const sessionIdRef = useRef<string>(createSessionId());
  const surfaceCounterRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const chatInputRef = useRef<HTMLInputElement>(null);

  const pagesRef = useRef<GeneratedPageRecord[]>([]);
  pagesRef.current = pages;
  const activeSurfaceIdRef = useRef<string | null>(null);
  activeSurfaceIdRef.current = activeSurfaceId;
  const threadRef = useRef<ThreadMessage[]>([]);
  threadRef.current = thread;

  const hasSession = thread.length > 0 || pages.length > 0;
  const inWorkspace = screen === "workspace" && hasSession;

  // Align header, workspace, and footer to the same wide grid when workspace is active
  useEffect(() => {
    if (viewMode === "interactive" && inWorkspace) {
      document.body.classList.add("workspace-wide");
    } else {
      document.body.classList.remove("workspace-wide");
    }
    return () => {
      document.body.classList.remove("workspace-wide");
    };
  }, [viewMode, inWorkspace]);

  const runQueryRef = useRef<
    (query: string, opts?: { starter?: StarterExploration }) => void
  >(() => {});

  const processor = useMemo(() => {
    const catalog = buildMonographRuntimeCatalog();
    return new MessageProcessor(
      [catalog],
      (action: ActionPayload) => {
        if (action.name === "ask_query") {
          const ctx = action.context as Record<string, unknown> | undefined;
          const nextQuery = typeof ctx?.query === "string" ? ctx.query : "";
          if (nextQuery.trim()) {
            runQueryRef.current(nextQuery);
          }
        }
      },
      {
        version: "1.0",
        reportErrorsOnly: true,
        errorHandler: (err) => {
          console.warn("[Monograph Renderer Error]", err);
        },
      },
    );
  }, []);

  useEffect(() => {
    const bump = () => setSurfaceTick((v) => v + 1);
    const s1 = processor.onSurfaceCreated(bump);
    const s2 = processor.onSurfaceDeleted(bump);
    return () => {
      s1.unsubscribe();
      s2.unsubscribe();
    };
  }, [processor]);

  const triggerWarmUp = useCallback(() => {
    void a2uiApiService.warmUp().then((ok) => {
      setBackendStatus(ok ? "ready" : "offline");
    });
  }, []);

  useEffect(() => {
    triggerWarmUp();
    const onFirstPointer = () => {
      triggerWarmUp();
      window.removeEventListener("pointermove", onFirstPointer);
    };
    window.addEventListener("pointermove", onFirstPointer, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onFirstPointer);
    };
  }, [triggerWarmUp]);

  useEffect(() => {
    const onToggleClassic = () => {
      setViewMode((prev) => (prev === "interactive" ? "classic" : "interactive"));
    };
    const onGoHome = () => {
      setViewMode("interactive");
      setScreen("home");
    };
    window.addEventListener("toggle-classic-view", onToggleClassic);
    window.addEventListener("go-home-view", onGoHome);
    return () => {
      window.removeEventListener("toggle-classic-view", onToggleClassic);
      window.removeEventListener("go-home-view", onGoHome);
    };
  }, []);

  useEffect(() => {
    if (!isStreaming) {
      setElapsedSeconds(0);
      return;
    }
    setElapsedSeconds(0);
    const timer = window.setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [isStreaming]);

  // Scroll ONLY the internal chat container — never hijack the outer page viewport
  useEffect(() => {
    const el = chatScrollRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: isStreaming ? "auto" : "smooth",
    });
  }, [thread, isStreaming, mobileTab]);

  const updateAssistantMsg = useCallback(
    (msgId: string, updater: (msg: ThreadMessage) => ThreadMessage) => {
      setThread((prev) => prev.map((m) => (m.id === msgId ? updater(m) : m)));
    },
    [],
  );

  const pushMsgStep = useCallback(
    (msgId: string, label: string, kind: "status" | "tool") => {
      updateAssistantMsg(msgId, (msg) => {
        const existing = (msg.steps ?? []).map((s) =>
          s.kind === "status" && s.state === "active"
            ? { ...s, state: "done" as const }
            : s,
        );
        return {
          ...msg,
          steps: [
            ...existing,
            {
              id: `st_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              label,
              kind,
              state: "active",
            },
          ],
        };
      });
    },
    [updateAssistantMsg],
  );

  const finishMsgTool = useCallback(
    (msgId: string, label?: string) => {
      updateAssistantMsg(msgId, (msg) => {
        const steps = msg.steps ?? [];
        const revIdx = [...steps]
          .reverse()
          .findIndex((s) => s.kind === "tool" && s.state === "active");
        if (revIdx === -1) return msg;
        const idx = steps.length - 1 - revIdx;
        return {
          ...msg,
          steps: steps.map((s, i) =>
            i === idx ? { ...s, state: "done" as const, label: label || s.label } : s,
          ),
        };
      });
    },
    [updateAssistantMsg],
  );

  const buildChatHistory = useCallback((): ChatMessage[] => {
    const out: ChatMessage[] = [];
    for (const msg of threadRef.current.slice(-14)) {
      if (msg.isStreaming || msg.isError) continue;
      if (msg.role === "user") {
        out.push({ role: "user", content: msg.text });
      } else {
        const extra = msg.linkedPageTitle
          ? ` [Opened page: ${msg.linkedPageTitle}]`
          : "";
        if (msg.text || extra) {
          out.push({ role: "assistant", content: `${msg.text}${extra}`.trim() });
        }
      }
    }
    return out;
  }, []);

  // Submit conversation transcript non-blockingly when visitor hides/leaves the page,
  // clears the chat, or stays idle for 90s after a completed turn.
  const submitCurrentTranscript = useCallback(() => {
    const history = buildChatHistory();
    if (history.some((m) => m.role === "user")) {
      chatApiService.submitTranscript(sessionIdRef.current, history);
    }
  }, [buildChatHistory]);

  const latestTranscriptRef = useRef({ submitCurrentTranscript });
  latestTranscriptRef.current = { submitCurrentTranscript };

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        latestTranscriptRef.current.submitCurrentTranscript();
      }
    };
    const onPageHide = () => {
      latestTranscriptRef.current.submitCurrentTranscript();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, []);

  // Idle flush: if a visitor finishes chatting and leaves the tab open (or kills mobile browser
  // without firing pagehide), submit the transcript cleanly after 90s of inactivity.
  useEffect(() => {
    if (isStreaming) return;
    const hasCompletedUserTurn = thread.some((m) => m.role === "user") &&
      thread.some((m) => m.role === "assistant" && !m.isStreaming);
    if (!hasCompletedUserTurn) return;

    const timer = window.setTimeout(() => {
      latestTranscriptRef.current.submitCurrentTranscript();
    }, 90 * 1000);
    return () => window.clearTimeout(timer);
  }, [thread, isStreaming]);

  const focusPageSmoothly = useCallback((surfaceId: string) => {
    setActiveSurfaceId(surfaceId);
    setMobileTab("page");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      window.setTimeout(() => {
        if (window.scrollY > 12) {
          window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
        }
      }, 280);
    }
  }, []);

  const runPrebaked = useCallback(
    async (starter: StarterExploration, signal: AbortSignal) => {
      if (!starter.buildMessages) return;

      const userMsgId = `u_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const botMsgId = `b_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

      setThread((prev) => [
        ...prev,
        { id: userMsgId, role: "user", text: starter.query },
        { id: botMsgId, role: "assistant", text: "", steps: [], isStreaming: true },
      ]);

      const existing = pagesRef.current.find((p) => p.query === starter.query);
      if (existing) {
        focusPageSmoothly(existing.surfaceId);
        updateAssistantMsg(botMsgId, (m) => ({
          ...m,
          isStreaming: false,
          text: `Switched back to **${existing.shortTitle}**. Ask any follow-up about it here.`,
          linkedSurfaceId: existing.surfaceId,
          linkedPageTitle: existing.shortTitle,
        }));
        return;
      }

      setIsStreaming(true);
      setIsComposingPage(true);
      setMobileTab("chat");

      const surfaceId = `surface_${++surfaceCounterRef.current}`;
      const messages = starter.buildMessages(surfaceId);

      for (const step of starter.simulatedSteps ?? []) {
        if (signal.aborted) {
          setIsStreaming(false);
          setIsComposingPage(false);
          return;
        }
        pushMsgStep(botMsgId, step.label, step.kind);
        await new Promise<void>((resolve) => {
          const t = window.setTimeout(resolve, step.delayMs);
          signal.addEventListener(
            "abort",
            () => {
              window.clearTimeout(t);
              resolve();
            },
            { once: true },
          );
        });
        if (step.kind === "tool") {
          finishMsgTool(botMsgId, step.label);
        }
      }

      if (signal.aborted) {
        setIsStreaming(false);
        setIsComposingPage(false);
        return;
      }

      processor.processMessages(messages as never);
      setPages((prev) => [
        ...prev,
        {
          id: surfaceId,
          surfaceId,
          query: starter.query,
          shortTitle: starter.shortTabTitle,
          summaryText: starter.summaryText || starter.shortTabTitle,
          createdAt: new Date(),
        },
      ]);
      setSurfaceTick((v) => v + 1);
      focusPageSmoothly(surfaceId);

      updateAssistantMsg(botMsgId, (m) => ({
        ...m,
        isStreaming: false,
        steps: (m.steps ?? []).map((s) => ({ ...s, state: "done" as const })),
        text: `Opened **${starter.shortTabTitle}**. Feel free to ask follow-up questions about anything on this page.`,
        linkedSurfaceId: surfaceId,
        linkedPageTitle: starter.shortTabTitle,
      }));
      setIsStreaming(false);
      setIsComposingPage(false);
    },
    [finishMsgTool, focusPageSmoothly, processor, pushMsgStep, updateAssistantMsg],
  );

  const runQuery = useCallback(
    async (rawQuery: string, opts?: { starter?: StarterExploration }) => {
      const trimmed = rawQuery.trim();
      if (!trimmed) return;

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setViewMode("interactive");
      setScreen("workspace");
      setInputQuery("");

      const prebaked =
        opts?.starter && opts.starter.mode === "prebaked"
          ? opts.starter
          : findPrebakedByQuery(trimmed);

      if (prebaked && prebaked.buildMessages) {
        await runPrebaked(prebaked, controller.signal);
        return;
      }

      const priorHistory = buildChatHistory();
      const currentActivePage = pagesRef.current.find(
        (p) => p.surfaceId === activeSurfaceIdRef.current,
      );

      const userMsgId = `u_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const botMsgId = `b_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

      setThread((prev) => [
        ...prev,
        { id: userMsgId, role: "user", text: trimmed },
        {
          id: botMsgId,
          role: "assistant",
          text: "",
          steps: [
            {
              id: "init",
              label: "Connecting to Research Assistant...",
              kind: "status",
              state: "active",
            },
          ],
          isStreaming: true,
        },
      ]);

      setIsStreaming(true);
      setIsComposingPage(false);
      setMobileTab("chat");

      const candidateSurfaceId = `surface_${++surfaceCounterRef.current}`;
      let createdSurfaceId: string | undefined;
      let createdPageTitle: string | undefined;

      try {
        const result = await a2uiApiService.streamSurface(
          {
            sessionId: sessionIdRef.current,
            surfaceId: candidateSurfaceId,
            messages: priorHistory,
            currentMessage: trimmed,
            activePageTitle: currentActivePage?.shortTitle,
            activePageSummary: currentActivePage?.summaryText,
          },
          {
            onStatus: (label) => {
              if (label.toLowerCase().includes("composing")) {
                setIsComposingPage(true);
              }
              pushMsgStep(botMsgId, label, "status");
            },
            onToolStart: (ev) => pushMsgStep(botMsgId, ev.label, "tool"),
            onToolEnd: (ev) => finishMsgTool(botMsgId, ev.label),
            onToken: (chunk) => {
              updateAssistantMsg(botMsgId, (m) => ({
                ...m,
                text: m.text + chunk,
                // Mark earlier pre-text status steps done once text begins, so only
                // subsequent statuses (like "Composing new page...") show below the text
                steps: (m.steps ?? []).map((s) =>
                  s.kind === "status" && s.state === "active"
                    ? { ...s, state: "done" as const }
                    : s,
                ),
              }));
            },
            onA2uiMessages: (sid, msgs, pageTitle) => {
              createdSurfaceId = sid;
              createdPageTitle = pageTitle;
              processor.processMessages(msgs as never);
              setSurfaceTick((v) => v + 1);
              setIsComposingPage(false);
            },
          },
          controller.signal,
        );

        if (controller.signal.aborted) return;

        if (result.success) {
          setBackendStatus("ready");
          const finalTitle = shortenTitle(
            result.pageTitle || createdPageTitle || trimmed,
            34,
          );

          if (result.hasSurface && (result.surfaceId || createdSurfaceId)) {
            const finalSid = result.surfaceId || createdSurfaceId!;
            setPages((prev) => {
              if (prev.some((p) => p.surfaceId === finalSid)) return prev;
              return [
                ...prev,
                {
                  id: finalSid,
                  surfaceId: finalSid,
                  query: trimmed,
                  shortTitle: finalTitle,
                  summaryText: result.summaryText || finalTitle,
                  createdAt: new Date(),
                },
              ];
            });
            focusPageSmoothly(finalSid);

            updateAssistantMsg(botMsgId, (m) => ({
              ...m,
              isStreaming: false,
              steps: (m.steps ?? []).map((s) => ({ ...s, state: "done" as const })),
              text: m.text || result.chatText || `Opened **${finalTitle}**.`,
              linkedSurfaceId: finalSid,
              linkedPageTitle: finalTitle,
            }));
          } else {
            updateAssistantMsg(botMsgId, (m) => ({
              ...m,
              isStreaming: false,
              steps: (m.steps ?? []).map((s) => ({ ...s, state: "done" as const })),
              text: m.text || result.chatText || "Done.",
            }));
          }
        } else {
          updateAssistantMsg(botMsgId, (m) => ({
            ...m,
            isStreaming: false,
            isError: true,
            steps: (m.steps ?? []).map((s) => ({ ...s, state: "done" as const })),
            text:
              result.error ||
              "Could not reach the Research Assistant right now. Please try again in a moment.",
          }));
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          updateAssistantMsg(botMsgId, (m) => ({
            ...m,
            isStreaming: false,
            text: m.text || "Stopped.",
          }));
          return;
        }
        updateAssistantMsg(botMsgId, (m) => ({
          ...m,
          isStreaming: false,
          isError: true,
          text:
            err instanceof Error
              ? err.message
              : "Unexpected error generating a response.",
        }));
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
        setIsStreaming(false);
        setIsComposingPage(false);
        // Only auto-focus chat input on fine-pointer desktop devices (never pop mobile keyboard unexpectedly)
        if (
          typeof window !== "undefined" &&
          window.matchMedia("(pointer: fine)").matches
        ) {
          window.setTimeout(() => chatInputRef.current?.focus({ preventScroll: true }), 80);
        }
      }
    },
    [
      buildChatHistory,
      finishMsgTool,
      focusPageSmoothly,
      processor,
      pushMsgStep,
      runPrebaked,
      updateAssistantMsg,
    ],
  );

  runQueryRef.current = (q, opts) => {
    void runQuery(q, opts);
  };

  const handleStop = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsStreaming(false);
    setIsComposingPage(false);
  };

  const handleGoHome = () => {
    setScreen("home");
    if (typeof window !== "undefined" && window.scrollY > 40) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleClearChat = () => {
    submitCurrentTranscript();
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setThread([]);
    setIsStreaming(false);
    setIsComposingPage(false);
    sessionIdRef.current = createSessionId();
    if (pagesRef.current.length === 0) {
      setScreen("home");
    }
  };

  const handleClearAll = () => {
    submitCurrentTranscript();
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    for (const p of pages) {
      try {
        processor.processMessages([
          { version: "1.0", deleteSurface: { surfaceId: p.surfaceId } } as never,
        ]);
      } catch {
        // ignore
      }
    }
    setPages([]);
    setActiveSurfaceId(null);
    setThread([]);
    setIsStreaming(false);
    setIsComposingPage(false);
    setMobileTab("page");
    setScreen("home");
    sessionIdRef.current = createSessionId();
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void runQuery(inputQuery);
  };

  if (viewMode === "classic") {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.25, ease: SMOOTH_EASE }}
      >
        <div className="workshop-banner">
          <span className="workshop-banner-label">Classic static view</span>
          <button
            type="button"
            className="workshop-pill active"
            onClick={() => setViewMode("interactive")}
          >
            ← Back to Interactive View
          </button>
        </div>
        {children}
      </motion.div>
    );
  }

  const activePage =
    pages.find((p) => p.surfaceId === activeSurfaceId) ??
    pages[pages.length - 1] ??
    null;
  const activeSurfaceModel = activePage
    ? processor.model.surfacesMap.get(activePage.surfaceId)
    : undefined;

  return (
    <AnimatePresence mode="wait">
      {!inWorkspace ? (
        <motion.div
          key="landing"
          className="living-monograph lm-landing"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.24, ease: SMOOTH_EASE }}
        >
          <section className="lm-masthead">
            <div className="lm-bio-row">
              <div className="lm-portrait-col">
                <div className="portrait-wrap lm-portrait">
                  <img
                    src={profile.photoUrl}
                    alt={profile.name}
                    width={640}
                    height={640}
                  />
                </div>
              </div>

              <div className="lm-bio-head">
                <div className="lm-kicker-row">
                  <span className="marginalia-kicker">{profile.orgKicker}</span>
                  <span className="lm-dot" aria-hidden="true">·</span>
                  <span className="lm-loc">{profile.location}</span>
                  <span className={`lm-agent-dot ${backendStatus}`}>
                    <span className="lm-dot-circle" />
                    {backendStatus === "ready"
                      ? "Assistant ready"
                      : backendStatus === "warming"
                        ? "Warming up…"
                        : "Assistant offline"}
                  </span>
                </div>

                <h1 className="lm-name">{profile.name}</h1>
              </div>

              <div className="lm-bio-details">
                <p className="lm-lead">
                  Software Engineer &amp; AI Researcher at <strong>Google NYC</strong>{" "}
                  working on <em>agent evals</em> and <em>continual learning</em>.
                  Tufts CS PhD focused on neurosymbolic AI, symbol grounding, and
                  world models.
                </p>

                <div className="hero-links lm-links">
                  <a href={`mailto:${profile.email}`}>{profile.email}</a>
                  <a href={profile.github} target="_blank" rel="noopener noreferrer">
                    GitHub
                  </a>
                  <a href={profile.linkedin} target="_blank" rel="noopener noreferrer">
                    LinkedIn
                  </a>
                  <a
                    href={profile.cvUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cv-link"
                  >
                    CV (PDF)
                  </a>
                  <a href="/publications">All 16 Papers</a>
                </div>
              </div>
            </div>

            <div
              className="lm-inquiry-box"
              onMouseEnter={() => triggerWarmUp()}
            >
              <form className="inquiry-form lm-form" onSubmit={handleSubmit}>
                <input
                  type="text"
                  value={inputQuery}
                  onChange={(e) => setInputQuery(e.target.value)}
                  onFocus={() => triggerWarmUp()}
                  placeholder="Ask anything about my research, papers, or background..."
                  autoComplete="off"
                  aria-label="Ask the Research Assistant"
                />
                <button
                  type="submit"
                  className="inquiry-submit"
                  disabled={!inputQuery.trim()}
                >
                  Ask Assistant
                </button>
              </form>

              <div className="lm-starters" role="group" aria-label="Suggested topics">
                <span className="inquiry-examples-label">Explore</span>
                {STARTER_EXPLORATIONS.map((starter) => (
                  <button
                    key={starter.id}
                    type="button"
                    className="lm-starter-chip"
                    onMouseEnter={() => triggerWarmUp()}
                    onClick={() => void runQuery(starter.query, { starter })}
                  >
                    {starter.label}
                  </button>
                ))}
              </div>
            </div>

            {hasSession ? (
              <div className="lm-collapsed-session" role="region" aria-label="Saved session">
                <div className="lm-collapsed-info">
                  <span className="lm-collapsed-dot" aria-hidden="true" />
                  <span className="lm-collapsed-text">
                    {pages.length > 0
                      ? `${pages.length} ${pages.length === 1 ? "page" : "pages"}`
                      : null}
                    {pages.length > 0 && thread.length > 0 ? " · " : null}
                    {thread.length > 0
                      ? `${Math.ceil(thread.length / 2)} ${
                          Math.ceil(thread.length / 2) === 1 ? "turn" : "turns"
                        }`
                      : null}
                  </span>
                </div>
                <div className="lm-collapsed-actions">
                  <button
                    type="button"
                    className="lm-clear-link"
                    onClick={handleClearAll}
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    className="lm-resume-btn"
                    onClick={() => setScreen("workspace")}
                  >
                    Resume →
                  </button>
                </div>
              </div>
            ) : null}
          </section>

          <div className="lm-landing-footnote">
            <SiteInfoPopover
              align="center"
              onOpenClassic={() => setViewMode("classic")}
            />
            <span className="lm-footnote-sep" aria-hidden="true">·</span>
            <button
              type="button"
              className="lm-inline-link"
              onClick={() => setViewMode("classic")}
            >
              Classic View →
            </button>
          </div>
        </motion.div>
      ) : (
        <motion.div
          key="workspace"
          className={`lm-workspace mobile-view-${mobileTab}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.26, ease: SMOOTH_EASE }}
        >
          {/* Compact Top Bio Strip */}
          <div className="lm-compact-bio">
            <div className="lm-compact-id">
              <img
                src={profile.photoUrl}
                alt={profile.name}
                className="lm-compact-avatar"
                width={40}
                height={40}
              />
              <div className="lm-compact-text">
                <div className="lm-compact-name">{profile.name}</div>
                <div className="lm-compact-role">
                  {profile.role} · {profile.location}
                </div>
              </div>
            </div>

            <div className="lm-compact-actions">
              <a
                href={profile.cvUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="lm-desktop-only-link"
              >
                CV
              </a>
              <a href="/publications" className="lm-desktop-only-link">
                Papers
              </a>
              <button
                type="button"
                className="lm-reset-btn"
                onClick={handleGoHome}
              >
                ← Home
              </button>
            </div>
          </div>

          {/* Mobile Segmented Switcher (Page | Chat) — hidden on desktop */}
          <div className="lm-mobile-switcher" role="tablist" aria-label="Workspace view">
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === "page"}
              className={`lm-mobile-seg${mobileTab === "page" ? " active" : ""}`}
              onClick={() => setMobileTab("page")}
            >
              <span>
                {activePage ? shortenTitle(activePage.shortTitle, 20) : "Page"}
              </span>
              {pages.length > 0 ? (
                <span className="lm-seg-badge">{pages.length}</span>
              ) : null}
              {isComposingPage ? (
                <span className="lm-step-spinner" aria-hidden="true" />
              ) : null}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === "chat"}
              className={`lm-mobile-seg${mobileTab === "chat" ? " active" : ""}`}
              onClick={() => setMobileTab("chat")}
            >
              <span>Chat</span>
              {thread.length > 0 ? (
                <span className="lm-seg-badge">{Math.ceil(thread.length / 2)}</span>
              ) : null}
              {isStreaming && !isComposingPage ? (
                <span className="lm-step-spinner" aria-hidden="true" />
              ) : null}
            </button>
          </div>

          {/* Two-Column Adaptive Layout */}
          <div className="lm-split-grid">
            {/* Left: Focused Monograph Page */}
            <section
              className={`lm-page-pane${mobileTab === "page" ? " mobile-active" : ""}`}
              aria-label="Focused page"
            >
              {pages.length > 1 || isComposingPage ? (
                <div className="lm-page-tabs-bar">
                  <nav className="lm-history-tabs compact" aria-label="Opened pages">
                    {pages.map((page, index) => (
                      <button
                        key={page.id}
                        type="button"
                        className={`lm-tab${page.surfaceId === activePage?.surfaceId ? " active" : ""}`}
                        onClick={() => setActiveSurfaceId(page.surfaceId)}
                      >
                        <span className="lm-tab-idx">{index + 1}.</span>
                        <span>{page.shortTitle}</span>
                      </button>
                    ))}
                  </nav>
                  {isComposingPage ? (
                    <span className="lm-composing-pill">
                      <span className="lm-step-spinner" aria-hidden="true" />
                      Composing page…
                    </span>
                  ) : null}
                </div>
              ) : null}

              <AnimatePresence mode="wait">
                {activePage && activeSurfaceModel ? (
                  <motion.article
                    key={activePage.surfaceId}
                    className="a2ui-monograph-sheet"
                    aria-label={activePage.shortTitle}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.24, ease: SMOOTH_EASE }}
                  >
                    <div className="a2ui-surface-host">
                      <MarkdownComponentContext.Provider value={A2uiMarkdownAdapter}>
                        <A2uiSurface surface={activeSurfaceModel as never} />
                      </MarkdownComponentContext.Provider>
                    </div>
                  </motion.article>
                ) : (
                  <motion.div
                    key="placeholder"
                    className="lm-page-placeholder"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2, ease: SMOOTH_EASE }}
                  >
                    {isComposingPage ? (
                      <div className="lm-placeholder-loading">
                        <span className="lm-step-spinner" aria-hidden="true" />
                        <span>Composing page…</span>
                      </div>
                    ) : (
                      <>
                        <div className="a2ui-kicker">INTERACTIVE VIEW</div>
                        <h2 className="lm-placeholder-title">
                          Open a visual page anytime
                        </h2>
                        <p className="lm-placeholder-sub">
                          Quick questions stay in chat. Ask for a paper
                          walkthrough, comparison, or pick a topic below to
                          compose a full page here.
                        </p>
                        <div className="lm-placeholder-chips">
                          {STARTER_EXPLORATIONS.map((starter) => (
                            <button
                              key={starter.id}
                              type="button"
                              className="lm-starter-chip"
                              disabled={isStreaming}
                              onClick={() => void runQuery(starter.query, { starter })}
                            >
                              {starter.label}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Mobile quick-ask bar anchored below Page tab so user can always ask without switching tabs */}
              <div className="lm-mobile-page-dock">
                <form className="lm-chat-form" onSubmit={handleSubmit}>
                  <input
                    type="text"
                    value={inputQuery}
                    onChange={(e) => setInputQuery(e.target.value)}
                    onFocus={() => triggerWarmUp()}
                    placeholder={
                      activePage
                        ? `Ask about ${shortenTitle(activePage.shortTitle, 18)}…`
                        : "Ask a question…"
                    }
                    autoComplete="off"
                    aria-label="Ask about this page"
                  />
                  {isStreaming ? (
                    <button
                      type="button"
                      className="assistant-stop-btn"
                      onClick={handleStop}
                    >
                      Stop
                    </button>
                  ) : (
                    <button
                      type="submit"
                      className="lm-chat-send"
                      disabled={!inputQuery.trim()}
                    >
                      Ask
                    </button>
                  )}
                </form>
              </div>
            </section>

            {/* Right: Sticky Conversational Agent Chat Rail */}
            <aside
              className={`lm-chat-rail${mobileTab === "chat" ? " mobile-active" : ""}`}
              aria-label="Research Assistant conversation"
            >
              <div className="lm-chat-header">
                <div className="lm-chat-header-top">
                  <div className="lm-chat-title-group">
                    <span className="lm-chat-title">Research Assistant</span>
                    <SiteInfoPopover
                      compact
                      align="left"
                      onOpenClassic={() => setViewMode("classic")}
                    />
                    <span className={`lm-agent-dot mini ${backendStatus}`}>
                      <span className="lm-dot-circle" />
                      {backendStatus === "ready"
                        ? "Ready"
                        : backendStatus === "warming"
                          ? "Warming…"
                          : "Offline"}
                    </span>
                  </div>
                  {thread.length > 0 ? (
                    <button
                      type="button"
                      className="lm-chat-clear-btn"
                      onClick={handleClearChat}
                      title="Delete chat history (keeps opened pages)"
                    >
                      Clear chat
                    </button>
                  ) : null}
                </div>
                {activePage ? (
                  <div className="lm-chat-context-bar" title={`Context: ${activePage.shortTitle}`}>
                    <span className="lm-context-label">Viewing</span>
                    <span className="lm-context-name">{activePage.shortTitle}</span>
                  </div>
                ) : null}
              </div>

              <div className="lm-chat-messages" ref={chatScrollRef}>
                {thread.length === 0 ? (
                  <div className="lm-chat-empty">
                    Chat cleared. Ask a question about{" "}
                    {activePage ? <strong>{activePage.shortTitle}</strong> : "my work"} or
                    request a new page below.
                  </div>
                ) : null}
                {thread.map((msg) => {
                  if (msg.role === "user") {
                    return (
                      <div key={msg.id} className="lm-chat-user">
                        {msg.text}
                      </div>
                    );
                  }

                  const steps = msg.steps ?? [];
                  const completedTools = steps.filter(
                    (s) => s.kind === "tool" && s.state === "done",
                  );
                  const activeSteps = msg.isStreaming
                    ? steps.filter((s) => s.state === "active")
                    : [];

                  return (
                    <div
                      key={msg.id}
                      className={`lm-chat-assistant${msg.isError ? " is-error" : ""}${
                        msg.isStreaming ? " is-streaming" : ""
                      }`}
                    >
                      {msg.isStreaming && !msg.text.trim() ? (
                        <div className="msg-steps" aria-live="polite">
                          {steps.map((step) => {
                            const displayLabel =
                              step.state === "active" &&
                              step.label === "Connecting to Research Assistant..." &&
                              elapsedSeconds >= 4
                                ? "Waking up server…"
                                : step.label;
                            return (
                              <div
                                key={step.id}
                                className={`msg-step${step.state === "active" ? " active" : ""}`}
                              >
                                <span className="msg-step-main">
                                  {step.state === "done" ? (
                                    <span className="lm-step-check" aria-hidden="true">✓</span>
                                  ) : (
                                    <span className="lm-step-spinner" aria-hidden="true" />
                                  )}
                                  <span>{displayLabel}</span>
                                </span>
                                {step.state === "active" && elapsedSeconds >= 2 ? (
                                  <span className="msg-step-time">{elapsedSeconds}s</span>
                                ) : null}
                              </div>
                            );
                          })}
                          {activeSteps.length === 0 ? (
                            <div className="msg-step active">
                              <span className="msg-step-main">
                                <span className="lm-step-spinner" aria-hidden="true" />
                                <span>Thinking…</span>
                              </span>
                              {elapsedSeconds >= 2 ? (
                                <span className="msg-step-time">{elapsedSeconds}s</span>
                              ) : null}
                            </div>
                          ) : null}
                        </div>
                      ) : (
                        <>
                          {completedTools.length > 0 ? (
                            <div className="lm-chat-sources">
                              {completedTools.map((t) => (
                                <span key={t.id} className="source-pill">
                                  {t.label}
                                </span>
                              ))}
                            </div>
                          ) : null}

                          {msg.text.trim() ? (
                            <div className="lm-chat-markdown">
                              <MonographMarkdown markdown={msg.text} />
                            </div>
                          ) : null}

                          {msg.isStreaming && !msg.linkedSurfaceId ? (
                            <div className="lm-chat-pending-steps" aria-live="polite">
                              {activeSteps.length > 0 ? (
                                activeSteps.map((step) => (
                                  <div key={step.id} className="msg-step active">
                                    <span className="msg-step-main">
                                      <span className="lm-step-spinner" aria-hidden="true" />
                                      <span>{step.label}</span>
                                    </span>
                                    {elapsedSeconds >= 2 ? (
                                      <span className="msg-step-time">{elapsedSeconds}s</span>
                                    ) : null}
                                  </div>
                                ))
                              ) : (
                                <div className="msg-step active">
                                  <span className="msg-step-main">
                                    <span className="lm-step-spinner" aria-hidden="true" />
                                    <span>
                                      {isComposingPage ? "Composing new page…" : "Working…"}
                                    </span>
                                  </span>
                                  {elapsedSeconds >= 2 ? (
                                    <span className="msg-step-time">{elapsedSeconds}s</span>
                                  ) : null}
                                </div>
                              )}
                            </div>
                          ) : null}

                          {msg.linkedSurfaceId && msg.linkedPageTitle ? (
                            <button
                              type="button"
                              className={`lm-page-link-card${
                                msg.linkedSurfaceId === activePage?.surfaceId ? " active" : ""
                              }`}
                              onClick={() => focusPageSmoothly(msg.linkedSurfaceId!)}
                            >
                              <span className="lm-page-link-kicker">
                                {msg.linkedSurfaceId === activePage?.surfaceId
                                  ? "Viewing page"
                                  : "Open page"}
                              </span>
                              <span className="lm-page-link-title">
                                {msg.linkedPageTitle} ↗
                              </span>
                            </button>
                          ) : null}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="lm-chat-composer">
                <form className="lm-chat-form" onSubmit={handleSubmit}>
                  <input
                    ref={chatInputRef}
                    type="text"
                    value={inputQuery}
                    onChange={(e) => setInputQuery(e.target.value)}
                    onFocus={() => triggerWarmUp()}
                    placeholder={
                      activePage
                        ? "Ask about this page, or request a new topic…"
                        : "Ask a follow-up or request a new page…"
                    }
                    autoComplete="off"
                    aria-label="Message the Research Assistant"
                  />
                  {isStreaming ? (
                    <button
                      type="button"
                      className="assistant-stop-btn"
                      onClick={handleStop}
                    >
                      Stop
                    </button>
                  ) : (
                    <button
                      type="submit"
                      className="lm-chat-send"
                      disabled={!inputQuery.trim()}
                    >
                      Send
                    </button>
                  )}
                </form>
                <p className="lm-chat-hint">
                  Follow-ups answer here · deep dives &amp; comparisons open a page.
                </p>
              </div>
            </aside>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default LivingMonograph;
