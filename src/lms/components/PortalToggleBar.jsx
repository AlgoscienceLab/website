import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  FaGlobe,
  FaBookOpen,
  FaUserGraduate,
  FaShieldAlt,
  FaSignInAlt,
  FaSignOutAlt,
} from 'react-icons/fa';
import { useLMS } from '../context/LMSContext';

const PortalToggleBar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser, logout } = useLMS();

  const path = location.pathname;
  const isAdmin = path.startsWith('/admin');
  const isStudent = path.startsWith('/student');
  const isCourses = path.startsWith('/courses');
  const isAuth = path.startsWith('/auth');
  const isWebsite = !isAdmin && !isStudent && !isCourses && !isAuth;

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="lms-portal-bar">
      <div className="lms-portal-bar-left">
        <span className="lms-portal-dot" />
        <span className="hide-sm">Algo Science Lab · VLSI LMS</span>
      </div>

      <div className="lms-portal-toggle" role="tablist" aria-label="Portal switcher">
        <Link to="/" className={`lms-portal-pill ${isWebsite ? 'active' : ''}`}>
          <FaGlobe /> Website
        </Link>
        <Link to="/courses" className={`lms-portal-pill ${isCourses ? 'active' : ''}`}>
          <FaBookOpen /> Courses
        </Link>
        <Link to="/student" className={`lms-portal-pill ${isStudent ? 'active' : ''}`}>
          <FaUserGraduate /> Student Panel
        </Link>
        <Link to="/admin" className={`lms-portal-pill ${isAdmin ? 'active' : ''}`}>
          <FaShieldAlt /> Admin Panel
        </Link>
      </div>

      <div className="lms-portal-bar-right">
        {currentUser ? (
          <>
            <span className="lms-user-chip">
              {currentUser.role === 'admin' ? <FaShieldAlt /> : <FaUserGraduate />}
              {currentUser.name}
            </span>
            <button onClick={handleLogout} className="lms-auth-mini-btn danger">
              <FaSignOutAlt /> Logout
            </button>
          </>
        ) : (
          <Link to="/auth" className="lms-auth-mini-btn">
            <FaSignInAlt /> Login / Sign Up
          </Link>
        )}
      </div>
    </div>
  );
};

export default PortalToggleBar;
