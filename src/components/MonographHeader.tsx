import React from "react";
import { profile } from "../lib/data";
import { openResearchAssistant, toggleTheme } from "../lib/assistantEvents";

export interface MonographHeaderProps {
  currentPage?: "home" | "publications";
}

const NAV_ITEMS = [
  { label: "Research", homeHref: "#research", pageHref: "/#research", id: "research" },
  { label: "Publications", homeHref: "#publications", pageHref: "/publications", id: "publications" },
  { label: "Experience", homeHref: "#experience", pageHref: "/#experience", id: "experience" },
  { label: "Education", homeHref: "#education", pageHref: "/#education", id: "education" },
  { label: "Teaching", homeHref: "#teaching", pageHref: "/#teaching", id: "teaching" },
] as const;

const MonographHeader: React.FC<MonographHeaderProps> = ({ currentPage = "home" }) => {
  const isHome = currentPage === "home";

  return (
    <header className="site-header">
      <div className="container header-inner">
        <a
          href={isHome ? "#top" : "/"}
          className="brand"
          onClick={(e) => {
            if (isHome) {
              e.preventDefault();
              window.dispatchEvent(new CustomEvent("go-home-view"));
            }
          }}
        >
          <span className="monogram" aria-hidden="true">
            &#960;<sup>&#955;</sup>
          </span>
          <span className="brand-name">{profile.name}</span>
        </a>

        <div className="header-right">
          <nav className="nav-links" aria-label="Primary navigation">
            {isHome ? (
              <>
                <a href="/publications">Publications</a>
                <a href={profile.cvUrl} target="_blank" rel="noopener noreferrer">
                  CV
                </a>
                <button
                  type="button"
                  className="nav-classic-btn"
                  onClick={() => window.dispatchEvent(new CustomEvent("toggle-classic-view"))}
                >
                  Classic View
                </button>
              </>
            ) : (
              NAV_ITEMS.map((item) => {
                const isActive = !isHome && item.id === "publications";
                return (
                  <a
                    key={item.id}
                    href={item.pageHref}
                    className={isActive ? "active" : undefined}
                    aria-current={isActive ? "page" : undefined}
                  >
                    {item.label}
                  </a>
                );
              })
            )}
          </nav>

          <div className="header-actions">
            {isHome ? (
              <button
                type="button"
                className="mobile-classic-btn"
                onClick={() => window.dispatchEvent(new CustomEvent("toggle-classic-view"))}
              >
                Classic
              </button>
            ) : null}
            <button
              type="button"
              className="icon-btn"
              id="themeToggle"
              aria-label="Toggle color theme"
              title="Toggle Daylight Paper / Evening Study"
              onClick={() => toggleTheme()}
            >
              <svg
                className="theme-icon-sun"
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
              <svg
                className="theme-icon-moon"
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
              </svg>
            </button>

            {!isHome ? (
              <button
                type="button"
                className="assistant-trigger"
                id="headerAssistantBtn"
                onClick={() => openResearchAssistant()}
              >
                <span>Research Assistant</span>
                <span className="kbd-hint">&#8984;K</span>
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
};

export default MonographHeader;
