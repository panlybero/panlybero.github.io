import React, { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { createComponentImplementation, useA2uiSurface } from "@a2ui/react";
import { basicCatalog } from "@a2ui/web_core/catalogs/basic/v1";
import { publications, type Publication } from "../../lib/data";
import figuresManifestData from "../../lib/a2ui/figuresManifest.json";
import {
  ComparisonTableApi,
  DiagramApi,
  EditorialProseApi,
  FigurePlateApi,
  FollowUpBarApi,
  MetricStripApi,
  MONOGRAPH_BASIC_COMPONENTS,
  MONOGRAPH_CATALOG_ID,
  MONOGRAPH_CATALOG_INSTRUCTIONS,
  PaperCardApi,
  PaperCollectionApi,
  SectionHeaderApi,
  TimelineApi,
} from "../../lib/a2ui/catalogSchema";
import { DiagramPlate } from "./DiagramPlate";
import type { DiagramSpec } from "../../lib/a2ui/diagramCompiler";

export interface FigureEntry {
  id: string;
  paperId: string;
  paperTitle: string;
  figureNumber: string;
  page: number;
  caption: string;
  imageUrl: string;
  width: number;
  height: number;
}

const PUBLICATIONS_BY_ID = new Map<string, Publication>(
  publications.map((pub) => [pub.id, pub]),
);

const FIGURES_LIST: FigureEntry[] = (figuresManifestData.figures ?? []) as FigureEntry[];
const FIGURES_BY_ID = new Map<string, FigureEntry>(
  FIGURES_LIST.map((fig) => [fig.id, fig]),
);
const FIGURES_BY_PAPER = new Map<string, FigureEntry[]>();
for (const fig of FIGURES_LIST) {
  const arr = FIGURES_BY_PAPER.get(fig.paperId) ?? [];
  arr.push(fig);
  FIGURES_BY_PAPER.set(fig.paperId, arr);
}

export const MonographMarkdown: React.FC<{ markdown: string; inline?: boolean }> = ({
  markdown,
  inline = false,
}) => (
  <div className={inline ? "a2ui-md-inline" : "a2ui-md"}>
    <ReactMarkdown
      remarkPlugins={[remarkMath]}
      rehypePlugins={[rehypeKatex]}
      components={{
        a: ({ ...props }) => (
          <a {...props} target="_blank" rel="noopener noreferrer" />
        ),
      }}
    >
      {markdown}
    </ReactMarkdown>
  </div>
);

function dispatchAskQuery(
  surface: ReturnType<typeof useA2uiSurface>,
  sourceComponentId: string,
  query: string,
) {
  if (!surface || !query.trim()) return;
  void surface.dispatchAction(
    {
      event: {
        name: "ask_query",
        context: { query: query.trim() },
      },
    },
    sourceComponentId,
  );
}

const SectionHeaderComponent = createComponentImplementation(
  SectionHeaderApi,
  ({ props }) => (
    <header className="a2ui-section-header">
      {props.kicker ? <div className="a2ui-kicker">{props.kicker}</div> : null}
      <h2 className="a2ui-title">{props.title}</h2>
      {props.subtitle ? <p className="a2ui-subtitle">{props.subtitle}</p> : null}
    </header>
  ),
);

const EditorialProseComponent = createComponentImplementation(
  EditorialProseApi,
  ({ props }) => (
    <div className={`a2ui-prose-row${props.marginalia ? " has-marginalia" : ""}`}>
      {props.marginalia ? (
        <aside className="a2ui-marginalia">{props.marginalia}</aside>
      ) : null}
      <div className="a2ui-prose-body">
        <MonographMarkdown markdown={props.markdown ?? ""} />
      </div>
    </div>
  ),
);

const MetricStripComponent = createComponentImplementation(
  MetricStripApi,
  ({ props }) => {
    const items = props.items ?? [];
    return (
      <div
        className="a2ui-metric-strip"
        style={{
          gridTemplateColumns: `repeat(${Math.min(Math.max(items.length, 1), 4)}, minmax(0, 1fr))`,
        }}
      >
        {items.map((item, idx) => (
          <div key={idx} className="a2ui-metric-card">
            <div className="a2ui-metric-value">{item.value}</div>
            <div className="a2ui-metric-label">{item.label}</div>
            {item.note ? <div className="a2ui-metric-note">{item.note}</div> : null}
          </div>
        ))}
      </div>
    );
  },
);

const PaperCardView: React.FC<{
  paperId: string;
  highlightNote?: string;
  showAbstract?: boolean;
  compact?: boolean;
  sourceComponentId: string;
}> = ({ paperId, highlightNote, showAbstract = false, compact = false, sourceComponentId }) => {
  const surface = useA2uiSurface();
  const [abstractOpen, setAbstractOpen] = useState(Boolean(showAbstract));
  const [bibtexOpen, setBibtexOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const pub = PUBLICATIONS_BY_ID.get(paperId);
  if (!pub) {
    return (
      <div className="a2ui-missing-ref">
        Referenced publication <code>{paperId}</code> was not found in the local catalog.
      </div>
    );
  }

  const paperFigures = FIGURES_BY_PAPER.get(pub.id) ?? [];

  const handleCopyBibtex = async () => {
    try {
      await navigator.clipboard.writeText(pub.bibtex);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setBibtexOpen(true);
    }
  };

  return (
    <article className={`a2ui-paper-card${compact ? " compact" : ""}`}>
      <div className="a2ui-paper-meta-col">
        <span className="a2ui-paper-venue">{pub.venueShort}</span>
        <span className="a2ui-paper-cat">{pub.category}</span>
      </div>

      <div className="a2ui-paper-main">
        <h3 className="a2ui-paper-title">
          <a href={pub.url} target="_blank" rel="noopener noreferrer">
            {pub.title}
          </a>
        </h3>
        <div className="a2ui-paper-authors">{pub.authors}</div>

        {highlightNote ? (
          <p className="a2ui-paper-highlight">{highlightNote}</p>
        ) : null}

        {abstractOpen ? (
          <p className="a2ui-paper-abstract">{pub.abstract}</p>
        ) : null}

        {bibtexOpen ? (
          <pre className="a2ui-bibtex-box">
            <code>{pub.bibtex}</code>
          </pre>
        ) : null}

        <div className="a2ui-paper-actions">
          <button
            type="button"
            className="a2ui-action-chip primary"
            onClick={() =>
              dispatchAskQuery(
                surface,
                sourceComponentId,
                `Give me a technical deep dive into "${pub.title}" (${pub.id}), including key figures and results`,
              )
            }
          >
            Deep dive
          </button>

          {paperFigures.length > 0 ? (
            <button
              type="button"
              className="a2ui-action-chip"
              onClick={() =>
                dispatchAskQuery(
                  surface,
                  sourceComponentId,
                  `Show and explain the key figures from "${pub.title}" (${pub.id})`,
                )
              }
            >
              Show figures ({paperFigures.length})
            </button>
          ) : null}

          <a
            href={pub.url}
            target="_blank"
            rel="noopener noreferrer"
            className="a2ui-action-link"
          >
            Paper ↗
          </a>

          {pub.codeUrl ? (
            <a
              href={pub.codeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="a2ui-action-link"
            >
              Code ↗
            </a>
          ) : null}

          <button
            type="button"
            className="a2ui-action-link"
            onClick={() => setAbstractOpen((prev) => !prev)}
          >
            {abstractOpen ? "Hide abstract" : "Abstract"}
          </button>

          <button
            type="button"
            className="a2ui-action-link"
            onClick={() => {
              setBibtexOpen((prev) => !prev);
              void handleCopyBibtex();
            }}
          >
            {copied ? "Copied BibTeX" : "BibTeX"}
          </button>
        </div>
      </div>
    </article>
  );
};

const PaperCardComponent = createComponentImplementation(
  PaperCardApi,
  ({ props, context }) => (
    <PaperCardView
      paperId={props.paperId ?? ""}
      highlightNote={props.highlightNote}
      showAbstract={props.showAbstract}
      compact={props.compact}
      sourceComponentId={context.componentModel.id}
    />
  ),
);

const PaperCollectionComponent = createComponentImplementation(
  PaperCollectionApi,
  ({ props, context }) => {
    const ids = (props.paperIds ?? []).filter((id) => PUBLICATIONS_BY_ID.has(id));
    if (ids.length === 0) return null;

    return (
      <section className="a2ui-paper-collection">
        {props.heading ? (
          <h3 className="a2ui-subhead">{props.heading}</h3>
        ) : null}
        <div className="a2ui-paper-list">
          {ids.map((pid) => (
            <PaperCardView
              key={pid}
              paperId={pid}
              compact={props.compact ?? true}
              sourceComponentId={context.componentModel.id}
            />
          ))}
        </div>
      </section>
    );
  },
);

const FigurePlateComponent = createComponentImplementation(
  FigurePlateApi,
  ({ props, context }) => {
    const surface = useA2uiSurface();
    const [zoomed, setZoomed] = useState(false);

    useEffect(() => {
      if (!zoomed) return;
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") setZoomed(false);
      };
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }, [zoomed]);

    const fig = FIGURES_BY_ID.get(props.figureId ?? "");
    if (!fig) {
      return (
        <div className="a2ui-missing-ref">
          Figure <code>{props.figureId}</code> was not found in the extracted figure manifest.
        </div>
      );
    }

    const pub = PUBLICATIONS_BY_ID.get(fig.paperId);
    const showOriginal = props.showOriginalCaption ?? true;

    return (
      <>
        <figure className="a2ui-figure-plate">
          <div className="a2ui-figure-topbar">
            <span className="a2ui-figure-badge">
              {fig.figureNumber} · {pub?.venueShort ?? fig.paperId}
            </span>
            <span className="a2ui-figure-source" title={fig.paperTitle}>
              {pub?.title ?? fig.paperTitle}
            </span>
          </div>

          <button
            type="button"
            className="a2ui-figure-mat"
            onClick={() => setZoomed(true)}
            aria-label={`Zoom ${fig.figureNumber} from ${fig.paperTitle}`}
          >
            <img
              src={fig.imageUrl}
              alt={fig.caption}
              width={fig.width || undefined}
              height={fig.height || undefined}
              loading="lazy"
            />
            <span className="a2ui-figure-zoom-hint">Click to zoom</span>
          </button>

          <figcaption className="a2ui-figure-caption">
            {props.commentary ? (
              <div className="a2ui-figure-commentary">
                <MonographMarkdown markdown={props.commentary} />
              </div>
            ) : null}

            {showOriginal ? (
              <p className="a2ui-figure-original">{fig.caption}</p>
            ) : null}

            <div className="a2ui-figure-actions">
              <button
                type="button"
                className="a2ui-action-chip"
                onClick={() =>
                  dispatchAskQuery(
                    surface,
                    context.componentModel.id,
                    `Explain ${fig.figureNumber} (${fig.id}) from "${fig.paperTitle}" step by step`,
                  )
                }
              >
                Explain this figure
              </button>
              {pub ? (
                <a
                  href={pub.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="a2ui-action-link"
                >
                  Open paper (p. {fig.page}) ↗
                </a>
              ) : null}
            </div>
          </figcaption>
        </figure>

        {zoomed ? (
          <div
            className="a2ui-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={`${fig.figureNumber} enlarged view`}
            onClick={() => setZoomed(false)}
          >
            <div className="a2ui-lightbox-card" onClick={(e) => e.stopPropagation()}>
              <div className="a2ui-lightbox-header">
                <span>
                  {fig.figureNumber} — {pub?.title ?? fig.paperTitle}
                </span>
                <button
                  type="button"
                  className="a2ui-lightbox-close"
                  onClick={() => setZoomed(false)}
                >
                  Close (Esc)
                </button>
              </div>
              <div className="a2ui-lightbox-mat">
                <img src={fig.imageUrl} alt={fig.caption} />
              </div>
              <p className="a2ui-lightbox-cap">{fig.caption}</p>
            </div>
          </div>
        ) : null}
      </>
    );
  },
);

const ComparisonTableComponent = createComponentImplementation(
  ComparisonTableApi,
  ({ props }) => {
    const columns = props.columns ?? [];
    const rows = props.rows ?? [];
    return (
      <div className="a2ui-table-block">
        {props.title ? <h3 className="a2ui-subhead">{props.title}</h3> : null}
        <div className="a2ui-table-scroll">
          <table className="a2ui-table">
            <thead>
              <tr>
                {columns.map((col, idx) => (
                  <th key={idx}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {row.map((cell, cIdx) => (
                    <td key={cIdx}>
                      <MonographMarkdown markdown={cell ?? ""} inline />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {props.caption ? <p className="a2ui-table-caption">{props.caption}</p> : null}
      </div>
    );
  },
);

const TimelineComponent = createComponentImplementation(
  TimelineApi,
  ({ props }) => {
    const items = props.items ?? [];
    return (
      <section className="a2ui-timeline-section">
        {props.heading ? <h3 className="a2ui-subhead">{props.heading}</h3> : null}
        <div className="a2ui-timeline-list">
          {items.map((item, idx) => (
            <div key={idx} className="a2ui-timeline-row">
              <div className="a2ui-timeline-period">
                <span>{item.period}</span>
                {item.location ? (
                  <span className="a2ui-timeline-loc">{item.location}</span>
                ) : null}
              </div>
              <div className="a2ui-timeline-body">
                <div className="a2ui-timeline-head">
                  <strong>{item.title}</strong>
                  {item.subtitle ? (
                    <span className="a2ui-timeline-org"> · {item.subtitle}</span>
                  ) : null}
                </div>
                {item.summary ? (
                  <p className="a2ui-timeline-summary">{item.summary}</p>
                ) : null}
                {item.bullets && item.bullets.length > 0 ? (
                  <ul className="a2ui-timeline-bullets">
                    {item.bullets.map((b, bIdx) => (
                      <li key={bIdx}>{b}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  },
);

const FollowUpBarComponent = createComponentImplementation(
  FollowUpBarApi,
  ({ props, context }) => {
    const surface = useA2uiSurface();
    const suggestions = props.suggestions ?? [];
    if (suggestions.length === 0) return null;

    return (
      <div className="a2ui-followup-bar">
        <span className="a2ui-followup-label">
          {props.promptLabel || "Continue exploring"}
        </span>
        <div className="a2ui-followup-chips">
          {suggestions.map((item, idx) => (
            <button
              key={idx}
              type="button"
              className="a2ui-followup-chip"
              onClick={() =>
                dispatchAskQuery(surface, context.componentModel.id, item.query ?? item.label ?? "")
              }
            >
              <span>{item.label}</span>
              <span className="a2ui-chip-arrow" aria-hidden="true">
                →
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  },
);

const DiagramComponent = createComponentImplementation(
  DiagramApi,
  ({ props, context }) => {
    const surface = useA2uiSurface();
    const spec: DiagramSpec = {
      kind: props.kind,
      title: props.title,
      caption: props.caption,
      direction: props.direction,
      groups: props.groups,
      nodes: props.nodes,
      edges: props.edges,
      actors: props.actors,
      steps: props.steps,
      states: props.states,
      transitions: props.transitions,
    };

    return (
      <DiagramPlate
        spec={spec}
        onAskAbout={(query) =>
          dispatchAskQuery(surface, context.componentModel.id, query)
        }
      />
    );
  },
);

export function buildMonographRuntimeCatalog() {
  return basicCatalog.derive({
    catalogId: MONOGRAPH_CATALOG_ID,
    components: [
      ...MONOGRAPH_BASIC_COMPONENTS,
      SectionHeaderComponent,
      EditorialProseComponent,
      MetricStripComponent,
      PaperCardComponent,
      PaperCollectionComponent,
      FigurePlateComponent,
      DiagramComponent,
      ComparisonTableComponent,
      TimelineComponent,
      FollowUpBarComponent,
    ],
    functions: ["formatString"],
    instructions: MONOGRAPH_CATALOG_INSTRUCTIONS,
  });
}
