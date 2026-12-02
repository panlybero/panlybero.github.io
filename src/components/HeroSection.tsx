import React, { useState } from "react";
import { profile, demoPrompts } from "../lib/data";
import { openResearchAssistant, warmUpResearchAssistant } from "../lib/assistantEvents";

const HeroSection: React.FC = () => {
  const [query, setQuery] = useState("");

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      openResearchAssistant();
      return;
    }
    setQuery("");
    openResearchAssistant(trimmed);
  };

  return (
    <section className="hero">
      <div className="hero-grid">
        <div className="hero-marginalia">
          <div>
            <div className="marginalia-kicker">{profile.orgKicker}</div>
            <div className="marginalia-sub">{profile.location}</div>
          </div>
          <div className="portrait-wrap">
            <img
              id="heroPhoto"
              src={profile.photoUrl}
              alt={profile.name}
              width={640}
              height={640}
            />
          </div>
        </div>

        <div className="hero-body">
          <h1 id="heroName">{profile.name}</h1>
          <p className="hero-subtitle">{profile.role}</p>
          <p className="hero-lead">
            I am a Software Engineer and AI Researcher at Google in New York
            City, working on <em>agent evals</em> and{" "}
            <em>continual learning for agents</em>. I received my PhD in
            Computer Science from Tufts University, where my research focused on
            neurosymbolic AI, symbol grounding, and open-world planning. Across
            earlier industry and academic projects, I have also worked on world
            models for planning agents, uncertainty quantification for
            tool-using LLMs, and graph-based machine learning.
          </p>

          <div className="hero-links">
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
              Curriculum Vitae (PDF)
            </a>
          </div>

          <div className="inquiry-wrap" id="inlineInquiry">
            <form className="inquiry-form" onSubmit={handleSubmit}>
              <input
                type="text"
                id="inlineInquiryInput"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => warmUpResearchAssistant()}
                placeholder="Ask the Research Assistant about papers, methods, or background..."
                autoComplete="off"
              />
              <button type="submit" className="inquiry-submit">
                Ask Research Assistant
              </button>
            </form>

            <div className="inquiry-examples">
              <span className="inquiry-examples-label">Suggested</span>
              {demoPrompts.map((promptText) => (
                <button
                  key={promptText}
                  type="button"
                  className="example-link"
                  onClick={() => openResearchAssistant(promptText)}
                >
                  {promptText}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
