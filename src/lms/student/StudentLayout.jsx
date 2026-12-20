import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  FaTachometerAlt,
  FaBookOpen,
  FaCompass,
  FaVideo,
  FaTasks,
  FaClipboardList,
  FaCertificate,
  FaMoneyBillWave,
  FaBullhorn,
  FaHeadset,
  FaUser,
  FaUserGraduate,
  FaBars,
  FaTimes,
  FaSignOutAlt,
} from 'react-icons/fa';
import { useLMS } from '../context/LMSContext';
import {
  StudentDashboard,
  StudentMyCourses,
  StudentCatalog,
  StudentLiveClasses,
  StudentAssignments,
  StudentQuizzes,
  StudentCertificates,
  StudentPayments,
  StudentAnnouncements,
  StudentSupport,
  StudentProfile,
} from './StudentPages';

const StudentLayout = () => {
  const { currentUser, data, logout } = useLMS();
  const navigate = useNavigate();
  const [section, setSection] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!currentUser || currentUser.role !== 'student') {
    return <Navigate to="/auth?mode=student-login" replace />;
  }

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <FaTachometerAlt /> },
    { id: 'my-courses', label: 'My Courses', icon: <FaBookOpen /> },
    { id: 'catalog', label: 'Browse Courses', icon: <FaCompass /> },
    { id: 'live-classes', label: 'Live Classes', icon: <FaVideo /> },
    { id: 'assignments', label: 'Assignments', icon: <FaTasks /> },
    { id: 'quizzes', label: 'Quizzes', icon: <FaClipboardList /> },
    { id: 'certificates', label: 'Certificates', icon: <FaCertificate /> },
    { id: 'payments', label: 'My Orders', icon: <FaMoneyBillWave /> },
    { id: 'announcements', label: 'Notices', icon: <FaBullhorn /> },
    { id: 'support', label: 'Support', icon: <FaHeadset /> },
    { id: 'profile', label: 'Profile', icon: <FaUser /> },
  ];

  const currentTitle = navItems.find((i) => i.id === section)?.label || 'Student Portal';

  const selectSection = (id) => {
    setSection(id);
    setSidebarOpen(false);
  };

  const renderContent = () => {
    switch (section) {
      case 'dashboard': return <StudentDashboard onNavigate={selectSection} />;
      case 'my-courses': return <StudentMyCourses />;
      case 'catalog': return <StudentCatalog />;
      case 'live-classes': return <StudentLiveClasses />;
      case 'assignments': return <StudentAssignments />;
      case 'quizzes': return <StudentQuizzes />;
      case 'certificates': return <StudentCertificates />;
      case 'payments': return <StudentPayments />;
      case 'announcements': return <StudentAnnouncements />;
      case 'support': return <StudentSupport />;
      case 'profile': return <StudentProfile />;
      default: return <StudentDashboard onNavigate={selectSection} />;
    }
  };

  return (
    <div className="lms-shell">
      <aside className={`lms-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="lms-sidebar-brand">
          <div className="lms-brand-icon"><FaUserGraduate /></div>
          <div className="lms-brand-meta">
            <h3>Student Panel</h3>
            <span>{data.settings.academyName}</span>
          </div>
        </div>

        <nav className="lms-sidebar-nav">
          <div className="lms-nav-group-label">Learning Portal</div>
          {navItems.map((item) => (
            <button
              key={item.id}
              className={`lms-side-link ${section === item.id ? 'active' : ''}`}
              onClick={() => selectSection(item.id)}
            >
              <span className="lms-side-link-inner">
                {item.icon}
                <span>{item.label}</span>
              </span>
            </button>
          ))}
        </nav>

        <div className="lms-sidebar-footer">
          <div><strong style={{ color: 'var(--gold-300)' }}>{currentUser.name}</strong></div>
          <button
            className="lms-btn lms-btn-danger lms-btn-sm"
            onClick={() => {
              logout();
              navigate('/');
            }}
          >
            <FaSignOutAlt /> Sign Out
          </button>
        </div>
      </aside>

      <div className="lms-main">
        <header className="lms-topbar">
          <div className="lms-topbar-left">
            <button
              className="lms-mobile-menu-btn"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="Toggle sidebar"
            >
              {sidebarOpen ? <FaTimes /> : <FaBars />}
            </button>
            <div>
              <h1>{currentTitle}</h1>
              <div className="lms-topbar-sub">Algo Science Lab · VLSI Student Workspace</div>
            </div>
          </div>
          <div className="lms-topbar-right">
            <button className="lms-btn lms-btn-sm" onClick={() => navigate('/')}>
              ← Website
            </button>
            <button className="lms-btn lms-btn-outline lms-btn-sm" onClick={() => selectSection('catalog')}>
              Enroll in Course
            </button>
          </div>
        </header>
        <main className="lms-content">{renderContent()}</main>
      </div>
    </div>
  );
};

export default StudentLayout;
