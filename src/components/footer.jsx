import React from 'react';
import { Link } from 'react-router-dom';
import portfolioData from '../data/portfolioData.json';

function Footer() {
  const currentYear = new Date().getFullYear();
  const { profile } = portfolioData;

  return (
    <footer className="main-footer">
      <div className="footer-container">
        <div className="footer-section-brand">
          <h3 className="footer-brand-name">{profile.brandName}</h3>
          <p className="footer-about-text">
            {profile.footerAbout}
          </p>
        </div>

        <div className="footer-section">
          <h4 className="footer-heading">Navigation</h4>
          <ul className="footer-nav-list">
            <li><Link to="/" className="footer-link"><i className="fas fa-chevron-right icon-sm icon-mr"></i> Home</Link></li>
            <li><Link to="/about" className="footer-link"><i className="fas fa-chevron-right icon-sm icon-mr"></i> About Me</Link></li>
            <li><Link to="/skills" className="footer-link"><i className="fas fa-chevron-right icon-sm icon-mr"></i> Skills</Link></li>
            <li><Link to="/portfolio" className="footer-link"><i className="fas fa-chevron-right icon-sm icon-mr"></i> Portfolio</Link></li>
            <li><Link to="/contact" className="footer-link"><i className="fas fa-chevron-right icon-sm icon-mr"></i> Contact</Link></li>
          </ul>
        </div>

        <div className="footer-section">
          <h4 className="footer-heading">Get In Touch</h4>
          <p className="footer-contact-text">Have an exciting project in mind or just want to chat? Reach out!</p>
          <ul className="footer-contact-list">
            <li>
              <i className="fas fa-envelope icon-primary icon-mr"></i>
              <a href={`mailto:${profile.email}`} className="footer-link">{profile.email}</a>
            </li>
            <li>
              <i className="fas fa-phone-alt icon-primary icon-mr"></i>
              <a href={`tel:${profile.phoneHref}`} className="footer-link">{profile.phone}</a>
            </li>
            <li>
              <i className="fas fa-map-marker-alt icon-primary icon-mr"></i>
              <span className="footer-text">{profile.location}</span>
            </li>
          </ul>

          <div className="footer-social-links">
            <a href={profile.linkedinUrl} target="_blank" rel="noopener noreferrer" className="social-icon-link">
              <i className="fab fa-linkedin icon-lg"></i>
            </a>
            <a href={profile.githubUrl} target="_blank" rel="noopener noreferrer" className="social-icon-link">
              <i className="fab fa-github icon-lg"></i>
            </a>
          </div>
        </div>
      </div>

      <div className="footer-bottom-text">
        <p>&copy; {currentYear} {profile.brandName}. All rights reserved.</p>
      </div>
    </footer>
  );
}

export default Footer;
