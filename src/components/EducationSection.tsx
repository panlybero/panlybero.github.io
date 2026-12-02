import React from "react";
import { education } from "../lib/data";

const EducationSection: React.FC = () => {
  return (
    <section className="section" id="education">
      <div className="section-row section-head">
        <div className="gutter-label">04 / Training</div>
        <div>
          <h2 className="section-title">Education</h2>
        </div>
      </div>

      {education.map((edu) => (
        <div key={`${edu.institution}-${edu.period}`} className="section-row">
          <div className="gutter-meta">
            <span className="gutter-year">{edu.period}</span>
            <span className="gutter-venue">{edu.location}</span>
          </div>
          <div>
            <h3 className="role-title">
              {edu.degree}{" "}
              <span className="role-org">&middot; {edu.institution}</span>
            </h3>
            <p className="role-summary">{edu.note}</p>
          </div>
        </div>
      ))}
    </section>
  );
};

export default EducationSection;
