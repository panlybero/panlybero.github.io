import React from "react";
import { teaching } from "../lib/data";

const TeachingSection: React.FC = () => {
  return (
    <section className="section" id="teaching">
      <div className="section-row section-head">
        <div className="gutter-label">05 / Service</div>
        <div>
          <h2 className="section-title">Teaching &amp; Mentorship</h2>
        </div>
      </div>

      {teaching.map((item) => (
        <div key={`${item.course}-${item.term}`} className="section-row">
          <div className="gutter-meta">
            <span className="gutter-year">{item.term}</span>
            <span className="gutter-venue">{item.institution}</span>
          </div>
          <div>
            <h3 className="role-title">
              {item.course}{" "}
              <span className="role-org">&middot; {item.role}</span>
            </h3>
            <p className="role-summary">{item.topics}</p>
          </div>
        </div>
      ))}
    </section>
  );
};

export default TeachingSection;
