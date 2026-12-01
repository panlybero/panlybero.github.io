import { useState, useEffect, useCallback, useRef } from 'react';

export type ComponentType = 'project' | 'experience' | 'skill' | 'education' | 'research';

export interface TooltipConfig {
  showDelay: number;
  hideDelay: number;
  randomIntervalMin: number;
  randomIntervalMax: number;
}

const DEFAULT_CONFIG: TooltipConfig = {
  showDelay: 2000,
  hideDelay: 3000,
  randomIntervalMin: 15000,
  randomIntervalMax: 30000,
};

const TOOLTIP_MESSAGES = [
  "Hey there! 👋",
  "Have Questions? I'm here!",
  "Let's chat! 💬",
  "Questions? Ask me anything!",
  "What's on your mind? 🤔",
  "Let's talk! 💭",
];

const CONTEXTUAL_MESSAGES: Record<ComponentType, string[]> = {
  project: ["Questions about this project? I've read the paper! 🔬"],
  experience: ["Ask me about Panagiotis's experience! 📚"],
  skill: ["This skill has been really useful in his projects! ⚡"],
  education: ["Ask me anything about his education! 📚"],
  research: ["Questions about this project? I've read the paper! 🔬"],
};

export const useTooltipManager = (config: Partial<TooltipConfig> = {}) => {
  const [showTooltip, setShowTooltip] = useState(false);
  const [currentTooltip, setCurrentTooltip] = useState('');

  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const delayedRandomTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showDelay = config.showDelay ?? DEFAULT_CONFIG.showDelay;
  const hideDelay = config.hideDelay ?? DEFAULT_CONFIG.hideDelay;
  const randomIntervalMin = config.randomIntervalMin ?? DEFAULT_CONFIG.randomIntervalMin;
  const randomIntervalMax = config.randomIntervalMax ?? DEFAULT_CONFIG.randomIntervalMax;

  const scheduleHide = useCallback(
    (durationMs: number) => {
      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
      }
      hideTimerRef.current = setTimeout(() => {
        setShowTooltip(false);
        hideTimerRef.current = null;
      }, durationMs);
    },
    [],
  );

  const showRandomTooltip = useCallback(() => {
    const randomMessage =
      TOOLTIP_MESSAGES[Math.floor(Math.random() * TOOLTIP_MESSAGES.length)];
    setCurrentTooltip(randomMessage);
    setShowTooltip(true);
    scheduleHide(hideDelay);
  }, [hideDelay, scheduleHide]);

  const showContextualTooltip = useCallback(
    (componentType: ComponentType) => {
      const messages = CONTEXTUAL_MESSAGES[componentType];
      const randomMessage = messages[Math.floor(Math.random() * messages.length)];
      setCurrentTooltip(randomMessage);
      setShowTooltip(true);
      scheduleHide(hideDelay + 1000);
    },
    [hideDelay, scheduleHide],
  );

  const hideTooltip = useCallback(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    setShowTooltip(false);
  }, []);

  useEffect(() => {
    const initialTimer = setTimeout(showRandomTooltip, showDelay);

    const interval = setInterval(() => {
      const randomDelay =
        Math.random() * (randomIntervalMax - randomIntervalMin) + randomIntervalMin;
      if (delayedRandomTimerRef.current) {
        clearTimeout(delayedRandomTimerRef.current);
      }
      delayedRandomTimerRef.current = setTimeout(showRandomTooltip, randomDelay);
    }, randomIntervalMax);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      if (delayedRandomTimerRef.current) clearTimeout(delayedRandomTimerRef.current);
    };
  }, [showDelay, randomIntervalMin, randomIntervalMax, showRandomTooltip]);

  return {
    showTooltip,
    currentTooltip,
    showRandomTooltip,
    showContextualTooltip,
    hideTooltip,
  };
};
