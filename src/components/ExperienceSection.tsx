import React from "react";
import { experience } from "../lib/data";

const ExperienceSection: React.FC = () => {
  return (
    <section className="section" id="experience">
      <div className="section-row section-head">
        <div className="gutter-label">03 / Practice</div>
        <div>
          <h2 className="section-title">Experience</h2>
        </div>
      </div>

      {experience.map((exp) => (
        <div key={`${exp.company}-${exp.period}`} className="section-row">
          <div className="gutter-meta">
            <span className="gutter-year">{exp.period}</span>
            <span className="gutter-venue">{exp.location}</span>
          </div>
          <div>
            <h3 className="role-title">
              {exp.position}{" "}
              <span className="role-org">&middot; {exp.company}</span>
            </h3>
            <p className="role-summary">{exp.summary}</p>
            {exp.bullets.length > 0 && (
              <ul className="role-bullets">
                {exp.bullets.map((bullet, idx) => (
                  <li key={idx}>{bullet}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ))}
    </section>
  );
};

export default ExperienceSection;
