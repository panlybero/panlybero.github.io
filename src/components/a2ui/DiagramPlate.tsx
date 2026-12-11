import React, { useEffect, useId, useMemo, useState } from "react";
import {
  compileDiagramToMermaid,
  getMermaidThemeVariables,
  type DiagramSpec,
} from "../../lib/a2ui/diagramCompiler";

let renderChain: Promise<void> = Promise.resolve();
let mermaidCounter = 0;

function detectDarkTheme(): boolean {
  if (typeof document === "undefined") return false;
  const el = document.documentElement;
  return el.getAttribute("data-theme") === "dark" || el.classList.contains("dark");
}

function enqueueMermaidRender(
  definition: string,
  isDark: boolean,
): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    renderChain = renderChain
      .catch(() => undefined)
      .then(async () => {
        const { default: mermaid } = await import("mermaid");
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          suppressErrorRendering: true,
          theme: "base",
          themeVariables: getMermaidThemeVariables(isDark),
          flowchart: {
            htmlLabels: true,
            curve: "basis",
            padding: 12,
            nodeSpacing: 28,
            rankSpacing: 38,
            useMaxWidth: true,
          },
          sequence: {
            diagramMarginX: 16,
            diagramMarginY: 14,
            actorMargin: 42,
            boxMargin: 10,
            messageMargin: 32,
            useMaxWidth: true,
            wrap: true,
          },
          state: {
            useMaxWidth: true,
          },
        });

        const uniqueId = `a2ui_mermaid_${++mermaidCounter}`;
        try {
          const { svg } = await mermaid.render(uniqueId, definition);
          resolve(svg);
        } catch (err) {
          // Clean up any temporary scratch element Mermaid may have attached
          const stray = document.getElementById(`d${uniqueId}`);
          if (stray) stray.remove();
          reject(err);
        }
      });
  });
}

export interface DiagramPlateProps {
  spec: DiagramSpec;
  onAskAbout?: (query: string) => void;
}

export const DiagramPlate: React.FC<DiagramPlateProps> = ({ spec, onAskAbout }) => {
  const reactId = useId();
  const [isDark, setIsDark] = useState<boolean>(() => detectDarkTheme());
  const [svgMarkup, setSvgMarkup] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [failed, setFailed] = useState<boolean>(false);
  const [zoomed, setZoomed] = useState<boolean>(false);

  // Track light/dark theme toggles live
  useEffect(() => {
    setIsDark(detectDarkTheme());
    const observer = new MutationObserver(() => {
      setIsDark(detectDarkTheme());
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "class"],
    });
    return () => observer.disconnect();
  }, []);

  // Close lightbox on Escape
  useEffect(() => {
    if (!zoomed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomed(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomed]);

  const specKey = useMemo(() => JSON.stringify(spec), [spec]);
  const compiled = useMemo(
    () => compileDiagramToMermaid(spec, isDark),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [specKey, isDark],
  );

  useEffect(() => {
    if (!compiled) {
      setLoading(false);
      setFailed(true);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setFailed(false);

    enqueueMermaidRender(compiled.definition, isDark)
      .then((svg) => {
        if (cancelled) return;
        setSvgMarkup(svg);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setSvgMarkup("");
        setLoading(false);
        setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [compiled, isDark, reactId]);

  if (!compiled || failed) return null;

  const title = spec.title?.trim() || "";
  const caption = spec.caption?.trim() || "";

  return (
    <>
      <figure className="a2ui-diagram-plate">
        <div className="a2ui-figure-topbar">
          <span className="a2ui-figure-badge">{compiled.kindLabel}</span>
          <div className="a2ui-diagram-topbar-right">
            {title ? (
              <span className="a2ui-figure-source" title={title}>
                {title}
              </span>
            ) : null}
            {svgMarkup ? (
              <button
                type="button"
                className="a2ui-diagram-zoom-btn"
                onClick={() => setZoomed(true)}
                aria-label={title ? `Zoom diagram: ${title}` : "Zoom diagram"}
              >
                Expand ↗
              </button>
            ) : null}
          </div>
        </div>

        <div
          className="a2ui-diagram-canvas"
          onClick={() => {
            if (svgMarkup) setZoomed(true);
          }}
        >
          {loading && !svgMarkup ? (
            <div className="a2ui-diagram-loading" role="status">
              Rendering diagram…
            </div>
          ) : (
            <div
              className="a2ui-diagram-svg"
              dangerouslySetInnerHTML={{ __html: svgMarkup }}
            />
          )}
        </div>

        {(caption || onAskAbout) ? (
          <figcaption className="a2ui-figure-caption">
            {caption ? <p className="a2ui-diagram-caption-text">{caption}</p> : null}
            {onAskAbout ? (
              <div className="a2ui-figure-actions">
                <button
                  type="button"
                  className="a2ui-action-chip"
                  onClick={() =>
                    onAskAbout(
                      title
                        ? `Walk me through the "${title}" diagram step by step`
                        : "Walk me through this diagram step by step",
                    )
                  }
                >
                  Explain this diagram
                </button>
              </div>
            ) : null}
          </figcaption>
        ) : null}
      </figure>

      {zoomed && svgMarkup ? (
        <div
          className="a2ui-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={title ? `${title} enlarged diagram` : "Enlarged diagram"}
          onClick={() => setZoomed(false)}
        >
          <div className="a2ui-lightbox-card" onClick={(e) => e.stopPropagation()}>
            <div className="a2ui-lightbox-header">
              <span>
                {compiled.kindLabel}
                {title ? ` — ${title}` : ""}
              </span>
              <button
                type="button"
                className="a2ui-lightbox-close"
                onClick={() => setZoomed(false)}
              >
                Close (Esc)
              </button>
            </div>
            <div className="a2ui-lightbox-diagram">
              <div
                className="a2ui-diagram-svg zoomed"
                dangerouslySetInnerHTML={{ __html: svgMarkup }}
              />
            </div>
            {caption ? <p className="a2ui-lightbox-cap">{caption}</p> : null}
          </div>
        </div>
      ) : null}
    </>
  );
};
