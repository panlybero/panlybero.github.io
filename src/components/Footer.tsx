import React from "react";
import { profile } from "../lib/data";

const Footer: React.FC = () => {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <span>{profile.name} &middot; {profile.location}</span>
        <div className="footer-links">
          <a href={`mailto:${profile.email}`}>Email</a>
          <a href={profile.github} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
          <a href={profile.linkedin} target="_blank" rel="noopener noreferrer">
            LinkedIn
          </a>
          <a href={profile.cvUrl} target="_blank" rel="noopener noreferrer">
            CV (PDF)
          </a>
          <a href="/publications">Publications</a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
