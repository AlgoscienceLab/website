import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  FaTachometerAlt,
  FaBookOpen,
  FaUserGraduate,
  FaChalkboardTeacher,
  FaLayerGroup,
  FaUserCheck,
  FaVideo,
  FaTasks,
  FaClipboardList,
  FaMoneyBillWave,
  FaCertificate,
  FaBullhorn,
  FaHeadset,
  FaStar,
  FaFolderOpen,
  FaHistory,
  FaCog,
  FaShieldAlt,
  FaBars,
  FaTimes,
  FaSignOutAlt,
} from 'react-icons/fa';
import { useLMS } from '../context/LMSContext';
import AdminOverview from './AdminOverview';
import AdminCourses from './AdminCourses';
import { AdminStudents, AdminInstructors, AdminBatches, AdminEnrollments } from './AdminPeople';
import { AdminLiveClasses, AdminAssignments, AdminQuizzes, AdminResources } from './AdminLearning';
import {
  AdminFinance,
  AdminCertificates,
  AdminAnnouncements,
  AdminSupport,
  AdminReviews,
  AdminAuditLogs,
  AdminSettings,
} from './AdminOperations';

const AdminLayout = () => {
  const { currentUser, data, logout } = useLMS();
  const navigate = useNavigate();
  const [section, setSection] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Protect Admin route
  if (!currentUser || currentUser.role !== 'admin') {
    return <Navigate to="/auth?mode=admin-login" replace />;
  }

  const pendingOrders = data.orders.filter((o) => o.status === 'pending').length;
  const openTickets = data.tickets.filter((t) => t.status !== 'resolved').length;

  const navGroups = [
    {
      label: 'Core',
      items: [
        { id: 'overview', label: 'Dashboard Overview', icon: <FaTachometerAlt /> },
        { id: 'courses', label: 'Courses & Syllabus', icon: <FaBookOpen />, badge: data.courses.length },
        { id: 'batches', label: 'Batches & Cohorts', icon: <FaLayerGroup />, badge: data.batches.length },
        { id: 'enrollments', label: 'Enrollments', icon: <FaUserCheck />, badge: data.enrollments.length },
      ],
    },
    {
      label: 'People',
      items: [
        { id: 'students', label: 'Students', icon: <FaUserGraduate />, badge: data.students.length },
        { id: 'instructors', label: 'Instructors', icon: <FaChalkboardTeacher />, badge: data.instructors.length },
      ],
    },
    {
      label: 'Learning & Labs',
      items: [
        { id: 'live-classes', label: 'Live Classes', icon: <FaVideo />, badge: data.liveClasses.length },
        { id: 'assignments', label: 'Assignments', icon: <FaTasks />, badge: data.assignments.length },
        { id: 'quizzes', label: 'Quizzes & MCQs', icon: <FaClipboardList />, badge: data.quizzes.length },
        { id: 'resources', label: 'VLSI Resources', icon: <FaFolderOpen />, badge: data.resources.length },
      ],
    },
    {
      label: 'Commerce & Trust',
      items: [
        { id: 'finance', label: 'Orders & Coupons', icon: <FaMoneyBillWave />, badge: pendingOrders || null, alert: pendingOrders > 0 },
        { id: 'certificates', label: 'Certificates', icon: <FaCertificate />, badge: data.certificates.length },
        { id: 'reviews', label: 'Reviews', icon: <FaStar />, badge: data.reviews.length },
      ],
    },
    {
      label: 'Operations',
      items: [
        { id: 'announcements', label: 'Announcements', icon: <FaBullhorn /> },
        { id: 'support', label: 'Support Tickets', icon: <FaHeadset />, badge: openTickets || null, alert: openTickets > 0 },
        { id: 'audit-logs', label: 'Audit Logs', icon: <FaHistory /> },
        { id: 'settings', label: 'LMS Settings', icon: <FaCog /> },
      ],
    },
  ];

  const allItems = navGroups.flatMap((g) => g.items);
  const currentTitle = allItems.find((i) => i.id === section)?.label || 'Super Admin LMS';

  const selectSection = (id) => {
    setSection(id);
    setSidebarOpen(false);
  };

  const renderContent = () => {
    switch (section) {
      case 'overview': return <AdminOverview onNavigate={selectSection} />;
      case 'courses': return <AdminCourses />;
      case 'batches': return <AdminBatches />;
      case 'enrollments': return <AdminEnrollments />;
      case 'students': return <AdminStudents />;
      case 'instructors': return <AdminInstructors />;
      case 'live-classes': return <AdminLiveClasses />;
      case 'assignments': return <AdminAssignments />;
      case 'quizzes': return <AdminQuizzes />;
      case 'resources': return <AdminResources />;
      case 'finance': return <AdminFinance />;
      case 'certificates': return <AdminCertificates />;
      case 'reviews': return <AdminReviews />;
      case 'announcements': return <AdminAnnouncements />;
      case 'support': return <AdminSupport />;
      case 'audit-logs': return <AdminAuditLogs />;
      case 'settings': return <AdminSettings />;
      default: return <AdminOverview onNavigate={selectSection} />;
    }
  };

  return (
    <div className="lms-shell">
      <aside className={`lms-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="lms-sidebar-brand">
          <div className="lms-brand-icon"><FaShieldAlt /></div>
          <div className="lms-brand-meta">
            <h3>Super Admin</h3>
            <span>{data.settings.academyName}</span>
          </div>
        </div>

        <nav className="lms-sidebar-nav">
          {navGroups.map((group) => (
            <div key={group.label}>
              <div className="lms-nav-group-label">{group.label}</div>
              {group.items.map((item) => (
                <button
                  key={item.id}
                  className={`lms-side-link ${section === item.id ? 'active' : ''}`}
                  onClick={() => selectSection(item.id)}
                >
                  <span className="lms-side-link-inner">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge !== null && item.badge > 0 && (
                    <span className={`lms-side-badge ${item.alert ? 'alert' : ''}`}>
                      {item.badge}
                    </span>
                  )}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="lms-sidebar-footer">
          <div>Signed in as <strong style={{ color: 'var(--gold-300)' }}>{currentUser.name}</strong></div>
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
              <div className="lms-topbar-sub">VLSI Course Management & Operations Control Center</div>
            </div>
          </div>

          <div className="lms-topbar-right">
            <button className="lms-btn lms-btn-sm" onClick={() => navigate('/')}>
              ← Website
            </button>
            <button className="lms-btn lms-btn-outline lms-btn-sm" onClick={() => navigate('/courses')}>
              View Public Catalog
            </button>
          </div>
        </header>

        <main className="lms-content">{renderContent()}</main>
      </div>
    </div>
  );
};

export default AdminLayout;
