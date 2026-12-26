import React from 'react';
import { Link } from 'react-router-dom';
import './Footer.css';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <div className="fb-footer-outer">
      <footer className="fb-footer-card">
        {/* Top Row: Official Logo + Current Status Indicator */}
        <div className="fb-footer-top">
          <Link to="/" className="fb-footer-brand">
            <img
              src="/favicon.svg"
              alt="Algo Science Lab"
              className="fb-footer-logo-img"
            />
            <span className="fb-footer-brand-text">Algo Science Lab</span>
          </Link>

          <Link to="/courses" className="fb-footer-status">
            <span>CURRENT STATUS</span>
            <span className="fb-status-dot" aria-hidden="true" />
          </Link>
        </div>

        {/* Middle Row: 4-Column Clean Link Grid */}
        <div className="fb-footer-grid">
          <div className="fb-footer-col">
            <h3>Learn</h3>
            <Link to="/courses">VLSI Courses</Link>
            <Link to="/courses">RTL to GDSII</Link>
            <Link to="/courses">Physical Design</Link>
            <Link to="/courses">Package Design</Link>
            <Link to="/software">Software Tools</Link>
          </div>

          <div className="fb-footer-col">
            <h3>Stay connected</h3>
            <Link to="/about">About Us</Link>
            <Link to="/gallery">Project Gallery</Link>
            <a
              href="https://www.linkedin.com/company/algosciencelab"
              target="_blank"
              rel="noopener noreferrer"
            >
              Find us on LinkedIn
            </a>
            <a
              href="https://github.com/AlgoscienceLab"
              target="_blank"
              rel="noopener noreferrer"
            >
              Explore GitHub
            </a>
            <a
              href="https://youtube.com/@algoscienceacademy?si=OuDzNeIgsz0sV2KP"
              target="_blank"
              rel="noopener noreferrer"
            >
              Subscribe on YouTube
            </a>
          </div>

          <div className="fb-footer-col">
            <h3>Support</h3>
            <Link to="/contact">Contact support</Link>
            <Link to="/student">Student Portal</Link>
            <Link to="/admin">Admin Portal</Link>
            <Link to="/auth">Login / Sign Up</Link>
            <a href="mailto:algoscienceacademy@gmail.com">
              algoscienceacademy@gmail.com
            </a>
          </div>

          <div className="fb-footer-col">
            <h3>Location &amp; Contact</h3>
            <span className="fb-footer-meta">Chittagong 4217, Bangladesh</span>
            <a href="tel:+8801859492439">+880 1859 492439</a>
            <Link to="/software">Cadence Virtuoso</Link>
            <Link to="/software">AnalogStudio</Link>
            <Link to="/software">AWaveViewer Pro</Link>
          </div>
        </div>

        {/* Bottom Hairline Divider & Legal Bar */}
        <div className="fb-footer-bottom">
          <div className="fb-footer-subbrand">
            <strong>Algo Science Lab</strong> <span>for Engineers</span>
          </div>

          <div className="fb-footer-legal">
            <Link to="/contact">Terms</Link>
            <Link to="/contact">Privacy</Link>
            <span className="fb-footer-copy">&copy; {currentYear} Algo Science Lab</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Footer;
