import React, { useMemo, useState } from "react";
import { publications, type Publication, type PublicationCategory } from "../lib/data";
import { openResearchAssistant } from "../lib/assistantEvents";

export interface PublicationsSectionProps {
  defaultCategory?: "Selected" | "All";
  standalone?: boolean;
}

type CategoryFilter = "Selected" | "All" | PublicationCategory;
type DrawerMode = "abstract" | "bibtex" | null;

function renderHighlightedAuthors(authors: string): React.ReactNode {
  const parts = authors.split(/(P\.\s*Lymperopoulos|Panagiotis\s+Lymperopoulos)/g);
  return parts.map((part, idx) =>
    /^(P\.\s*Lymperopoulos|Panagiotis\s+Lymperopoulos)$/.test(part) ? (
      <strong key={idx}>{part}</strong>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    ),
  );
}

const PublicationsSection: React.FC<PublicationsSectionProps> = ({
  defaultCategory = "Selected",
  standalone = false,
}) => {
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>(defaultCategory);
  const [searchQuery, setSearchQuery] = useState("");
  const [openDrawers, setOpenDrawers] = useState<Record<string, DrawerMode>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const selectedCount = useMemo(
    () => publications.filter((p) => p.highlight).length,
    [],
  );

  const categories: { id: CategoryFilter; label: string }[] = [
    { id: "Selected", label: `Selected (${selectedCount})` },
    { id: "All", label: `All (${publications.length})` },
    { id: "Neurosymbolic AI", label: "Neurosymbolic AI" },
    { id: "ML & Agents", label: "ML & Agents" },
    { id: "ML for Science", label: "ML for Science" },
  ];

  const filteredPublications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publications.filter((pub) => {
      if (activeCategory === "Selected" && !pub.highlight) return false;
      if (
        activeCategory !== "Selected" &&
        activeCategory !== "All" &&
        pub.category !== activeCategory
      ) {
        return false;
      }
      if (!q) return true;
      const haystack = `${pub.title} ${pub.authors} ${pub.venue} ${pub.venueShort} ${pub.year} ${pub.category}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [activeCategory, searchQuery]);

  const toggleDrawer = (id: string, mode: "abstract" | "bibtex") => {
    setOpenDrawers((prev) => ({
      ...prev,
      [id]: prev[id] === mode ? null : mode,
    }));
  };

  const handleCopyBibtex = (pub: Publication) => {
    if (typeof navigator === "undefined" || !navigator.clipboard) return;
    void navigator.clipboard.writeText(pub.bibtex).then(() => {
      setCopiedId(pub.id);
      setTimeout(() => {
        setCopiedId((curr) => (curr === pub.id ? null : curr));
      }, 1400);
    });
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (value.trim() && activeCategory === "Selected") {
      setActiveCategory("All");
    }
  };

  return (
    <section className="section" id="publications">
      <div className="section-row section-head">
        <div className="gutter-label">
          {standalone ? (
            <>
              <a href="/" className="back-link">
                &larr; Home
              </a>
              <div>Index</div>
            </>
          ) : (
            "02 / Index"
          )}
        </div>
        <div>
          <div className="section-head-bar">
            {standalone ? (
              <h1 className="page-title">Publications</h1>
            ) : (
              <h2 className="section-title">Publications</h2>
            )}
            {!standalone && (
              <a href="/publications" className="pub-page-link">
                Full page &#8599;
              </a>
            )}
          </div>
          <p className="section-note">
            Selected highlights and full bibliography across peer-reviewed venues and preprints.
          </p>
        </div>
      </div>

      <div className="section-row pub-controls-row">
        <div className="gutter-meta" id="pubCountMeta">
          Showing {filteredPublications.length} of {publications.length}
        </div>
        <div className="pub-toolbar">
          <div
            className="filter-tabs"
            id="pubFilterTabs"
            role="tablist"
            aria-label="Publication categories"
          >
            {categories.map((cat) => {
              const isActive = cat.id === activeCategory;
              return (
                <button
                  key={cat.id}
                  type="button"
                  className={isActive ? "filter-tab active" : "filter-tab"}
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCategory(cat.id)}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
          <input
            type="search"
            className="pub-search"
            id="pubSearchInput"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Filter..."
            aria-label="Filter publications"
          />
        </div>
      </div>

      <div className="pub-list" id="pubList">
        {filteredPublications.length === 0 ? (
          <div className="empty-state">
            No publications match the current filter.
          </div>
        ) : (
          filteredPublications.map((pub) => {
            const state = openDrawers[pub.id] ?? null;
            const hasFigure =
              Boolean(pub.image && !pub.image.endsWith("default.svg")) &&
              !brokenImages[pub.id];

            return (
              <article key={pub.id} className="pub-item">
                <div className="section-row">
                  <div className="gutter-meta">
                    <span className="gutter-year">{pub.year}</span>
                    <span className="gutter-venue">{pub.venueShort}</span>
                    {pub.highlight && (
                      <span className="gutter-tag">Selected</span>
                    )}
                  </div>

                  <div>
                    <h3 className="pub-title">
                      {pub.url ? (
                        <a
                          href={pub.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {pub.title}
                        </a>
                      ) : (
                        pub.title
                      )}
                    </h3>
                    <p className="pub-authors">
                      {renderHighlightedAuthors(pub.authors)}
                    </p>
                    <p className="pub-venue">{pub.venue}</p>

                    <div className="pub-actions">
                      <button
                        type="button"
                        className={`pub-action${state === "abstract" ? " active" : ""}`}
                        data-toggle="abstract"
                        onClick={() => toggleDrawer(pub.id, "abstract")}
                      >
                        Abstract
                      </button>
                      <button
                        type="button"
                        className={`pub-action${state === "bibtex" ? " active" : ""}`}
                        data-toggle="bibtex"
                        onClick={() => toggleDrawer(pub.id, "bibtex")}
                      >
                        BibTeX
                      </button>
                      <button
                        type="button"
                        className="pub-action"
                        onClick={() =>
                          openResearchAssistant(
                            `Summarize "${pub.title}" (${pub.year})`,
                          )
                        }
                      >
                        Research Assistant
                      </button>
                      {pub.url && (
                        <a
                          className="pub-action"
                          href={pub.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Paper &#8599;
                        </a>
                      )}
                      {pub.codeUrl && (
                        <a
                          className="pub-action"
                          href={pub.codeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Code &#8599;
                        </a>
                      )}
                    </div>

                    {state === "abstract" && (
                      <div className="pub-drawer">
                        <div
                          className={`pub-abstract-grid${hasFigure ? " has-figure" : ""}`}
                        >
                          {hasFigure && (
                            <div className="pub-figure">
                              <img
                                src={pub.image}
                                alt={`Figure from ${pub.title}`}
                                loading="lazy"
                                onError={() =>
                                  setBrokenImages((prev) => ({
                                    ...prev,
                                    [pub.id]: true,
                                  }))
                                }
                              />
                            </div>
                          )}
                          <p className="pub-abstract-text">{pub.abstract}</p>
                        </div>
                      </div>
                    )}

                    {state === "bibtex" && (
                      <div className="pub-drawer">
                        <div className="bibtex-head">
                          <span>BibTeX citation</span>
                          <button
                            type="button"
                            className="bibtex-copy"
                            onClick={() => handleCopyBibtex(pub)}
                          >
                            {copiedId === pub.id ? "Copied" : "Copy"}
                          </button>
                        </div>
                        <pre className="bibtex-pre">{pub.bibtex}</pre>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
};

export default PublicationsSection;
