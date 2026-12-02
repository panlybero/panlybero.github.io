import React from "react";
import { pillars } from "../lib/data";

const ResearchFocusSection: React.FC = () => {
  return (
    <section className="section" id="research">
      <div className="section-row section-head">
        <div className="gutter-label">01 / Focus</div>
        <div>
          <h2 className="section-title">Research Focus</h2>
          <p className="section-note">
            Two connected threads across frontier agent systems and doctoral foundations.
          </p>
        </div>
      </div>

      {pillars.map((pillar) => (
        <div key={pillar.label} className="section-row">
          <div className="gutter-label">{pillar.label}</div>
          <div>
            <h3 className="entry-title">{pillar.title}</h3>
            <p className="entry-prose">{pillar.description}</p>
            <div className="topic-line">
              {pillar.topics.map((topic) => (
                <span key={topic} className="topic-item">
                  {topic}
                </span>
              ))}
            </div>
          </div>
        </div>
      ))}
    </section>
  );
};

export default ResearchFocusSection;
