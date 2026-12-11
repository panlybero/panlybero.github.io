import React, { useEffect, useId, useRef, useState } from "react";

export interface SiteInfoPopoverProps {
  /** Compact icon-only trigger (for tight headers) vs labelled discreet pill (for landing). */
  compact?: boolean;
  /** Prefer aligning popover to the left or right edge of the trigger. */
  align?: "left" | "right" | "center";
  onOpenClassic?: () => void;
}

const SiteInfoPopover: React.FC<SiteInfoPopoverProps> = ({
  compact = false,
  align = "center",
  onOpenClassic,
}) => {
  const [pinned, setPinned] = useState(false);
  const [hovered, setHovered] = useState(false);
  const open = pinned || hovered;
  const rootRef = useRef<HTMLSpanElement>(null);
  const tooltipId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setPinned(false);
        setHovered(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPinned(false);
        setHovered(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <span
      ref={rootRef}
      className={`lm-info-wrap align-${align}${open ? " is-open" : ""}`}
      onMouseEnter={() => {
        if (typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches) {
          setHovered(true);
        }
      }}
      onMouseLeave={() => {
        setHovered(false);
      }}
    >
      <button
        type="button"
        className={compact ? "lm-info-icon-btn" : "lm-info-pill-btn"}
        aria-label="How this site works"
        aria-expanded={open}
        aria-controls={tooltipId}
        onClick={() => setPinned((prev) => !prev)}
      >
        <svg
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <path d="M12 16v-4" />
          <path d="M12 8h.01" />
        </svg>
        {!compact ? <span>How this site works</span> : null}
      </button>

      {open ? (
        <div
          id={tooltipId}
          role="tooltip"
          className="lm-info-popover"
        >
          <div className="lm-info-title">An interactive portfolio</div>
          <p className="lm-info-body">
            Instead of one long static page, this site builds custom views around
            what you&apos;re curious about—grounded directly in my papers,
            figures, and background. Ask follow-ups in chat, or open deeper pages
            as you explore.
          </p>
          <p className="lm-info-foot">
            Prefer a traditional layout?{" "}
            {onOpenClassic ? (
              <button
                type="button"
                className="lm-inline-link"
                onClick={() => {
                  setPinned(false);
                  setHovered(false);
                  onOpenClassic();
                }}
              >
                Switch to Classic View
              </button>
            ) : (
              <span>Use Classic View anytime.</span>
            )}
          </p>
        </div>
      ) : null}
    </span>
  );
};

export default SiteInfoPopover;
