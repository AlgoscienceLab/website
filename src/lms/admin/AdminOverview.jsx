import React from 'react';
import {
  FaBookOpen,
  FaUserGraduate,
  FaMoneyBillWave,
  FaCertificate,
  FaClipboardList,
  FaVideo,
  FaHeadset,
  FaPlus,
  FaLayerGroup,
  FaHistory,
} from 'react-icons/fa';
import { useLMS, VLSI_TRACKS } from '../context/LMSContext';
import EmptyState from '../components/EmptyState';

const AdminOverview = ({ onNavigate }) => {
  const { data, formatMoney } = useLMS();

  const totalRevenue = data.orders
    .filter((o) => o.status === 'approved')
    .reduce((sum, o) => sum + (Number(o.amount) || 0), 0);

  const pendingOrders = data.orders.filter((o) => o.status === 'pending').length;
  const publishedCourses = data.courses.filter((c) => c.status === 'published').length;
  const openTickets = data.tickets.filter((t) => t.status !== 'resolved').length;
  const totalLessons = data.courses.reduce(
    (sum, c) =>
      sum + (c.modules || []).reduce((mSum, m) => mSum + (m.lessons?.length || 0), 0),
    0
  );

  // Track distribution across real courses
  const trackCounts = VLSI_TRACKS.map((track) => ({
    label: track.split(' ')[0],
    full: track,
    count: data.courses.filter((c) => c.track === track).length,
  })).filter((t) => t.count > 0);

  const maxTrackCount = Math.max(1, ...trackCounts.map((t) => t.count));

  return (
    <div>
      <div className="lms-kpi-grid">
        <div className="lms-kpi-card">
          <div className="lms-kpi-top">
            <span className="lms-kpi-label">Total Courses</span>
            <span className="lms-kpi-icon"><FaBookOpen /></span>
          </div>
          <div className="lms-kpi-value">{data.courses.length}</div>
          <div className="lms-kpi-foot">{publishedCourses} published · {totalLessons} lessons</div>
        </div>

        <div className="lms-kpi-card">
          <div className="lms-kpi-top">
            <span className="lms-kpi-label">Registered Students</span>
            <span className="lms-kpi-icon"><FaUserGraduate /></span>
          </div>
          <div className="lms-kpi-value">{data.students.length}</div>
          <div className="lms-kpi-foot">{data.enrollments.length} active enrollments</div>
        </div>

        <div className="lms-kpi-card">
          <div className="lms-kpi-top">
            <span className="lms-kpi-label">Approved Revenue</span>
            <span className="lms-kpi-icon"><FaMoneyBillWave /></span>
          </div>
          <div className="lms-kpi-value">{formatMoney(totalRevenue)}</div>
          <div className="lms-kpi-foot">{pendingOrders} pending payment approvals</div>
        </div>

        <div className="lms-kpi-card">
          <div className="lms-kpi-top">
            <span className="lms-kpi-label">Certificates Issued</span>
            <span className="lms-kpi-icon"><FaCertificate /></span>
          </div>
          <div className="lms-kpi-value">{data.certificates.length}</div>
          <div className="lms-kpi-foot">{data.quizzes.length} quizzes · {data.assignments.length} assignments</div>
        </div>
      </div>

      <div className="lms-panel">
        <div className="lms-panel-header">
          <h3>Quick Actions</h3>
          <span className="lms-badge gold">Fresh Workspace · Zero Demo Data</span>
        </div>
        <div className="lms-grid-4">
          <button className="lms-btn lms-btn-primary" onClick={() => onNavigate('courses')}>
            <FaPlus /> Add VLSI Course
          </button>
          <button className="lms-btn lms-btn-outline" onClick={() => onNavigate('batches')}>
            <FaLayerGroup /> Create Batch
          </button>
          <button className="lms-btn lms-btn-outline" onClick={() => onNavigate('live-classes')}>
            <FaVideo /> Schedule Live Class
          </button>
          <button className="lms-btn lms-btn-outline" onClick={() => onNavigate('quizzes')}>
            <FaClipboardList /> Build Quiz
          </button>
        </div>
      </div>

      <div className="lms-grid-2">
        <div className="lms-panel">
          <div className="lms-panel-header">
            <h3>VLSI Track Distribution</h3>
            <span className="lms-badge gray">{trackCounts.length} active tracks</span>
          </div>
          {trackCounts.length === 0 ? (
            <EmptyState
              icon={<FaBookOpen />}
              title="No course analytics yet"
              description="Once you add real VLSI courses, track distribution charts will render automatically here."
              actionLabel="Create Course"
              onAction={() => onNavigate('courses')}
            />
          ) : (
            <div className="lms-bar-chart">
              {trackCounts.map((t) => (
                <div key={t.full} className="lms-bar-col" title={`${t.full}: ${t.count}`}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--gold-300)' }}>{t.count}</span>
                  <div
                    className="lms-bar"
                    style={{ height: `${Math.max(12, (t.count / maxTrackCount) * 115)}px` }}
                  />
                  <span className="lms-bar-label">{t.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lms-panel">
          <div className="lms-panel-header">
            <h3>Pending Operations</h3>
            <span className="lms-badge amber">{pendingOrders + openTickets} items</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', background: 'rgba(255,255,255,0.03)', borderRadius: 10 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <FaMoneyBillWave color="#fbbf24" /> Pending Payment Approvals
              </span>
              <button className="lms-btn lms-btn-sm" onClick={() => onNavigate('finance')}>
                {pendingOrders} View
              </button>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', background: 'rgba(255,255,255,0.03)', borderRadius: 10 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <FaHeadset color="#60a5fa" /> Open Support Tickets
              </span>
              <button className="lms-btn lms-btn-sm" onClick={() => onNavigate('support')}>
                {openTickets} View
              </button>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', background: 'rgba(255,255,255,0.03)', borderRadius: 10 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <FaVideo color="#4ade80" /> Scheduled Live Classes
              </span>
              <button className="lms-btn lms-btn-sm" onClick={() => onNavigate('live-classes')}>
                {data.liveClasses.filter((l) => l.status === 'scheduled').length} View
              </button>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', background: 'rgba(255,255,255,0.03)', borderRadius: 10 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <FaClipboardList color="#c084fc" /> Pending Submissions
              </span>
              <button className="lms-btn lms-btn-sm" onClick={() => onNavigate('assignments')}>
                {data.submissions.filter((s) => s.status === 'submitted').length} View
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="lms-panel">
        <div className="lms-panel-header">
          <h3><FaHistory style={{ marginRight: 8 }} /> Recent Activity Log</h3>
          <button className="lms-btn lms-btn-sm" onClick={() => onNavigate('audit-logs')}>
            View All Logs
          </button>
        </div>
        {data.auditLogs.length === 0 ? (
          <EmptyState
            icon={<FaHistory />}
            title="No activity recorded yet"
            description="Every admin action — creating courses, enrolling students, approving orders — will appear here."
          />
        ) : (
          <div className="lms-table-wrap">
            <table className="lms-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Actor</th>
                  <th>Action</th>
                  <th>Entity</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {data.auditLogs.slice(0, 6).map((log) => (
                  <tr key={log.id}>
                    <td>{new Date(log.timestamp).toLocaleString()}</td>
                    <td><strong>{log.actor}</strong></td>
                    <td><span className="lms-badge gold">{log.action}</span></td>
                    <td>{log.entity}</td>
                    <td>{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminOverview;
