import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FaBars, FaTimes, FaSignInAlt, FaUserGraduate, FaShieldAlt } from 'react-icons/fa';
import PyramidLogo from './PyramidLogo';
import { useLMS } from '../lms/context/LMSContext';
import './Navbar.css';

const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const { currentUser } = useLMS();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navItems = [
    { name: 'Home', path: '/' },
    { name: 'About', path: '/about' },
    { name: 'Courses', path: '/courses' },
    { name: 'Gallery', path: '/gallery' },
    { name: 'Software', path: '/software' },
    { name: 'Contact', path: '/contact' }
  ];

  const portalPath = currentUser?.role === 'admin' ? '/admin' : '/student';

  return (
    <>
      {/* Mobile Menu Backdrop */}
      <div 
        className={`menu-backdrop ${menuOpen ? 'active' : ''}`}
        onClick={() => setMenuOpen(false)}
      />
      
      <nav className={`navbar glass ${scrolled ? 'scrolled' : ''}`}>
        <div className="container">
          <div className="navbar-content">
            <Link to="/" className="logo">
              <PyramidLogo />
              <span className="logo-text">
                <span className="rainbow-text">Algo</span> Science Lab
              </span>
            </Link>

            <div className={`nav-links ${menuOpen ? 'active' : ''}`}>
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
                  onClick={() => setMenuOpen(false)}
                >
                  {item.name}
                </Link>
              ))}

              {currentUser ? (
                <Link
                  to={portalPath}
                  className="nav-auth-btn"
                  onClick={() => setMenuOpen(false)}
                >
                  {currentUser.role === 'admin' ? <FaShieldAlt /> : <FaUserGraduate />}
                  <span>{currentUser.role === 'admin' ? 'Admin Panel' : 'Student Panel'}</span>
                </Link>
              ) : (
                <Link
                  to="/auth"
                  className="nav-auth-btn"
                  onClick={() => setMenuOpen(false)}
                >
                  <FaSignInAlt />
                  <span>Login / Sign Up</span>
                </Link>
              )}
            </div>

            <button 
              className="menu-toggle"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Toggle menu"
            >
              {menuOpen ? <FaTimes /> : <FaBars />}
            </button>
          </div>
        </div>
      </nav>
    </>
  );
};

export default Navbar;
