import React, { useState } from 'react';
import {
  FaPlus,
  FaTrash,
  FaCheck,
  FaTimes,
  FaMoneyBillWave,
  FaTag,
  FaCertificate,
  FaPrint,
  FaBullhorn,
  FaHeadset,
  FaStar,
  FaHistory,
  FaDownload,
  FaUpload,
  FaShieldAlt,
} from 'react-icons/fa';
import { useLMS } from '../context/LMSContext';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import CertificateTemplate from '../components/CertificateTemplate';

export const AdminFinance = () => {
  const { data, formatMoney, updateOrderStatus, deleteOrder, addCoupon, toggleCoupon, deleteCoupon } = useLMS();
  const [tab, setTab] = useState('orders');
  const [cpnOpen, setCpnOpen] = useState(false);
  const [cpnForm, setCpnForm] = useState({ code: '', type: 'percent', value: 10, maxUses: 100, expiresAt: '' });

  const studentName = (id) => data.students.find((s) => s.id === id)?.name || 'Unknown';
  const courseName = (id) => data.courses.find((c) => c.id === id)?.title || 'Unknown';

  const handleAddCoupon = (e) => {
    e.preventDefault();
    if (!cpnForm.code.trim()) return;
    addCoupon(cpnForm);
    setCpnOpen(false);
    setCpnForm({ code: '', type: 'percent', value: 10, maxUses: 100, expiresAt: '' });
  };

  return (
    <div className="lms-panel">
      <div className="lms-panel-header">
        <div className="lms-tabs" style={{ marginBottom: 0 }}>
          <button className={`lms-tab ${tab === 'orders' ? 'active' : ''}`} onClick={() => setTab('orders')}>
            Orders & Payments ({data.orders.length})
          </button>
          <button className={`lms-tab ${tab === 'coupons' ? 'active' : ''}`} onClick={() => setTab('coupons')}>
            Coupons ({data.coupons.length})
          </button>
        </div>
        {tab === 'coupons' && (
          <button className="lms-btn lms-btn-primary" onClick={() => setCpnOpen(true)}>
            <FaPlus /> New Coupon
          </button>
        )}
      </div>

      {tab === 'orders' ? (
        data.orders.length === 0 ? (
          <EmptyState
            icon={<FaMoneyBillWave />}
            title="No bKash payment orders yet"
            description="When students send money via bKash and submit their mobile number + TrxID, they will appear here for approval."
          />
        ) : (
          <div className="lms-table-wrap">
            <table className="lms-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Course</th>
                  <th>Amount</th>
                  <th>bKash Number</th>
                  <th>TrxID / Note</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.orders.map((o) => (
                  <tr key={o.id}>
                    <td><strong>{studentName(o.studentId)}</strong></td>
                    <td>{courseName(o.courseId)}</td>
                    <td><strong>{formatMoney(o.amount)}</strong></td>
                    <td style={{ fontFamily: 'var(--font-mono)' }}>{o.senderNumber || '—'}</td>
                    <td>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.84rem', color: 'var(--gold-300)' }}>
                        {o.transactionId || '—'}
                      </div>
                      {o.note && (
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{o.note}</div>
                      )}
                    </td>
                    <td>
                      <span className={`lms-badge ${o.status === 'approved' ? 'green' : o.status === 'rejected' ? 'red' : 'amber'}`}>
                        {o.status}
                      </span>
                    </td>
                    <td>
                      <div className="lms-actions-cell">
                        {o.status !== 'approved' && (
                          <button className="lms-btn lms-btn-sm lms-btn-success" onClick={() => updateOrderStatus(o.id, 'approved')}>
                            <FaCheck /> Approve
                          </button>
                        )}
                        {o.status === 'pending' && (
                          <button className="lms-btn lms-btn-sm lms-btn-danger" onClick={() => updateOrderStatus(o.id, 'rejected')}>
                            <FaTimes />
                          </button>
                        )}
                        <button className="lms-icon-btn danger" onClick={() => deleteOrder(o.id)}>
                          <FaTrash />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : data.coupons.length === 0 ? (
        <EmptyState
          icon={<FaTag />}
          title="No coupon codes created"
          description="Create percentage or fixed discount codes for early-bird VLSI batch launches."
          actionLabel="Create Coupon"
          onAction={() => setCpnOpen(true)}
        />
      ) : (
        <div className="lms-table-wrap">
          <table className="lms-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Discount</th>
                <th>Usage</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.coupons.map((c) => (
                <tr key={c.id}>
                  <td><strong style={{ fontFamily: 'var(--font-mono)' }}>{c.code}</strong></td>
                  <td>{c.type === 'percent' ? `${c.value}%` : formatMoney(c.value)}</td>
                  <td>{c.usedCount} / {c.maxUses}</td>
                  <td><span className={`lms-badge ${c.active ? 'green' : 'gray'}`}>{c.active ? 'Active' : 'Disabled'}</span></td>
                  <td>
                    <div className="lms-actions-cell">
                      <button className="lms-btn lms-btn-sm" onClick={() => toggleCoupon(c.id)}>
                        {c.active ? 'Disable' : 'Enable'}
                      </button>
                      <button className="lms-icon-btn danger" onClick={() => deleteCoupon(c.id)}>
                        <FaTrash />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={cpnOpen}
        onClose={() => setCpnOpen(false)}
        title="Create Discount Coupon"
        footer={
          <>
            <button className="lms-btn" onClick={() => setCpnOpen(false)}>Cancel</button>
            <button className="lms-btn lms-btn-primary" onClick={handleAddCoupon}>Create Coupon</button>
          </>
        }
      >
        <form onSubmit={handleAddCoupon} className="lms-form-grid">
          <div className="lms-field">
            <label>Coupon Code *</label>
            <input className="lms-input" required placeholder="e.g. VLSI20" value={cpnForm.code} onChange={(e) => setCpnForm({ ...cpnForm, code: e.target.value })} />
          </div>
          <div className="lms-field">
            <label>Discount Type</label>
            <select className="lms-select" value={cpnForm.type} onChange={(e) => setCpnForm({ ...cpnForm, type: e.target.value })}>
              <option value="percent">Percentage (%)</option>
              <option value="fixed">Fixed Amount</option>
            </select>
          </div>
          <div className="lms-field">
            <label>Value *</label>
            <input className="lms-input" type="number" min="1" required value={cpnForm.value} onChange={(e) => setCpnForm({ ...cpnForm, value: e.target.value })} />
          </div>
          <div className="lms-field">
            <label>Max Uses</label>
            <input className="lms-input" type="number" min="1" value={cpnForm.maxUses} onChange={(e) => setCpnForm({ ...cpnForm, maxUses: e.target.value })} />
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const AdminCertificates = () => {
  const { data, issueCertificate, deleteCertificate } = useLMS();
  const [open, setOpen] = useState(false);
  const [studentId, setStudentId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [preview, setPreview] = useState(null);

  const studentName = (id) => data.students.find((s) => s.id === id)?.name || 'Student';
  const courseName = (id) => data.courses.find((c) => c.id === id)?.title || 'Course';

  const handleIssue = (e) => {
    e.preventDefault();
    if (!studentId || !courseId) return;
    issueCertificate(studentId, courseId);
    setOpen(false);
  };

  return (
    <div className="lms-panel">
      <div className="lms-panel-header">
        <h3>Certificates Issuance & Verification</h3>
        <button className="lms-btn lms-btn-primary" onClick={() => setOpen(true)}>
          <FaPlus /> Issue Certificate
        </button>
      </div>
      {data.certificates.length === 0 ? (
        <EmptyState
          icon={<FaCertificate />}
          title="No certificates issued yet"
          description="Issue verified printable VLSI completion certificates to students who finish their courses."
          actionLabel="Issue Certificate"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="lms-table-wrap">
          <table className="lms-table">
            <thead>
              <tr>
                <th>Certificate ID</th>
                <th>Student</th>
                <th>Course</th>
                <th>Issued Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.certificates.map((c) => (
                <tr key={c.id}>
                  <td><strong style={{ fontFamily: 'var(--font-mono)' }}>{c.certificateNo}</strong></td>
                  <td>{studentName(c.studentId)}</td>
                  <td>{courseName(c.courseId)}</td>
                  <td>{new Date(c.issuedAt).toLocaleDateString()}</td>
                  <td>
                    <div className="lms-actions-cell">
                      <button className="lms-btn lms-btn-sm lms-btn-outline" onClick={() => setPreview(c)}>
                        <FaPrint /> Preview
                      </button>
                      <button className="lms-icon-btn danger" onClick={() => deleteCertificate(c.id)}>
                        <FaTrash />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Issue Certificate"
        footer={
          <>
            <button className="lms-btn" onClick={() => setOpen(false)}>Cancel</button>
            <button className="lms-btn lms-btn-primary" onClick={handleIssue}>Issue</button>
          </>
        }
      >
        <form onSubmit={handleIssue} className="lms-form-grid">
          <div className="lms-field full">
            <label>Student *</label>
            <select className="lms-select" required value={studentId} onChange={(e) => setStudentId(e.target.value)}>
              <option value="">Select student</option>
              {data.students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div className="lms-field full">
            <label>Course *</label>
            <select className="lms-select" required value={courseId} onChange={(e) => setCourseId(e.target.value)}>
              <option value="">Select course</option>
              {data.courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        title="Certificate Preview"
        size="large"
        footer={
          <>
            <button className="lms-btn" onClick={() => setPreview(null)}>Close</button>
            <button className="lms-btn lms-btn-primary" onClick={() => window.print()}>
              <FaPrint /> Print / Save PDF
            </button>
          </>
        }
      >
        {preview && (() => {
          const courseObj = data.courses.find((c) => c.id === preview.courseId);
          const instObj = data.instructors.find((i) => i.id === courseObj?.instructorId);
          const courseQuizIds = data.quizzes.filter((q) => q.courseId === preview.courseId).map((q) => q.id);
          const attempts = data.quizAttempts.filter((a) => a.studentId === preview.studentId && courseQuizIds.includes(a.quizId));
          const quizAvg = attempts.length
            ? Math.round(attempts.reduce((s, a) => s + (a.score || 0), 0) / attempts.length)
            : null;
          return (
            <CertificateTemplate
              certificateNo={preview.certificateNo}
              studentName={studentName(preview.studentId)}
              courseTitle={courseObj?.title || 'VLSI Course'}
              courseTrack={courseObj?.track || ''}
              courseLevel={courseObj?.level || ''}
              courseCode={courseObj?.code || ''}
              courseDuration={courseObj?.duration || ''}
              instructorName={instObj?.name || ''}
              issuedAt={preview.issuedAt}
              academyName={data.settings.academyName}
              signatoryName={data.settings.certificateSignatory || 'Md. Shahrear Hossain'}
              signatoryTitle={data.settings.certificateSignatoryTitle || 'Founder & CEO, Algo Science Lab'}
              quizAvg={quizAvg}
            />
          );
        })()}
      </Modal>
    </div>
  );
};

export const AdminAnnouncements = () => {
  const { data, addAnnouncement, deleteAnnouncement } = useLMS();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', message: '', priority: 'normal', target: 'all' });

  const handleSave = (e) => {
    e.preventDefault();
    addAnnouncement(form);
    setOpen(false);
    setForm({ title: '', message: '', priority: 'normal', target: 'all' });
  };

  return (
    <div className="lms-panel">
      <div className="lms-panel-header">
        <h3>Notice Board & Announcements</h3>
        <button className="lms-btn lms-btn-primary" onClick={() => setOpen(true)}>
          <FaPlus /> Post Notice
        </button>
      </div>
      {data.announcements.length === 0 ? (
        <EmptyState
          icon={<FaBullhorn />}
          title="No announcements yet"
          description="Post batch updates, exam schedules, or lab maintenance notices for students."
          actionLabel="Post First Notice"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {data.announcements.map((a) => (
            <div key={a.id} style={{ padding: 16, borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div>
                  <span className={`lms-badge ${a.priority === 'urgent' ? 'red' : a.priority === 'important' ? 'amber' : 'gold'}`} style={{ marginRight: 8 }}>
                    {a.priority}
                  </span>
                  <strong>{a.title}</strong>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    {new Date(a.createdAt).toLocaleString()}
                  </div>
                </div>
                <button className="lms-icon-btn danger" onClick={() => deleteAnnouncement(a.id)}>
                  <FaTrash />
                </button>
              </div>
              <p style={{ marginTop: 10, color: 'var(--text-secondary)', fontSize: '0.94rem' }}>{a.message}</p>
            </div>
          ))}
        </div>
      )}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Post Announcement"
        footer={
          <>
            <button className="lms-btn" onClick={() => setOpen(false)}>Cancel</button>
            <button className="lms-btn lms-btn-primary" onClick={handleSave}>Publish</button>
          </>
        }
      >
        <form onSubmit={handleSave} className="lms-form-grid">
          <div className="lms-field full">
            <label>Title *</label>
            <input className="lms-input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="lms-field full">
            <label>Priority</label>
            <select className="lms-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              <option value="normal">Normal</option>
              <option value="important">Important</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
          <div className="lms-field full">
            <label>Message *</label>
            <textarea className="lms-textarea" required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const AdminSupport = () => {
  const { data, replyTicket, updateTicketStatus } = useLMS();
  const [selectedId, setSelectedId] = useState(null);
  const [reply, setReply] = useState('');

  const selected = data.tickets.find((t) => t.id === selectedId);
  const studentName = (id) => data.students.find((s) => s.id === id)?.name || 'Student';

  const handleReply = (e) => {
    e.preventDefault();
    if (!reply.trim() || !selected) return;
    replyTicket(selected.id, reply.trim(), 'admin');
    setReply('');
  };

  return (
    <div className="lms-panel">
      <div className="lms-panel-header">
        <h3>Student Support Helpdesk</h3>
      </div>
      {data.tickets.length === 0 ? (
        <EmptyState
          icon={<FaHeadset />}
          title="No support tickets yet"
          description="Questions submitted by students from the Student Portal will appear here."
        />
      ) : (
        <div className="lms-table-wrap">
          <table className="lms-table">
            <thead>
              <tr>
                <th>Subject</th>
                <th>Student</th>
                <th>Messages</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {data.tickets.map((t) => (
                <tr key={t.id}>
                  <td><strong>{t.subject}</strong></td>
                  <td>{studentName(t.studentId)}</td>
                  <td>{t.messages?.length || 0}</td>
                  <td><span className={`lms-badge ${t.status === 'resolved' ? 'green' : 'amber'}`}>{t.status}</span></td>
                  <td>
                    <button className="lms-btn lms-btn-sm lms-btn-outline" onClick={() => setSelectedId(t.id)}>
                      Open Thread
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={`Ticket · ${selected?.subject || ''}`}
      >
        {selected && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button className="lms-btn lms-btn-sm lms-btn-success" onClick={() => updateTicketStatus(selected.id, 'resolved')}>
                Mark Resolved
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 280, overflowY: 'auto' }}>
              {selected.messages.map((m) => (
                <div
                  key={m.id}
                  style={{
                    padding: 12,
                    borderRadius: 10,
                    background: m.senderRole === 'admin' ? 'rgba(212,175,55,0.12)' : 'rgba(255,255,255,0.04)',
                    alignSelf: m.senderRole === 'admin' ? 'flex-end' : 'flex-start',
                    maxWidth: '88%',
                  }}
                >
                  <div style={{ fontSize: '0.74rem', color: 'var(--gold-300)', marginBottom: 4 }}>
                    {m.senderName} ({m.senderRole})
                  </div>
                  <div>{m.text}</div>
                </div>
              ))}
            </div>
            <form onSubmit={handleReply} style={{ display: 'flex', gap: 8 }}>
              <input className="lms-input" placeholder="Write reply..." value={reply} onChange={(e) => setReply(e.target.value)} />
              <button className="lms-btn lms-btn-primary" type="submit">Send</button>
            </form>
          </div>
        )}
      </Modal>
    </div>
  );
};

export const AdminReviews = () => {
  const { data, updateReviewStatus, deleteReview } = useLMS();
  const [courseFilter, setCourseFilter] = useState('all');
  const courseName = (id) => data.courses.find((c) => c.id === id)?.title || '—';
  const studentName = (id) => data.students.find((s) => s.id === id)?.name || 'Student';

  const filtered = data.reviews.filter((r) => courseFilter === 'all' || r.courseId === courseFilter);

  return (
    <div className="lms-panel">
      <div className="lms-panel-header">
        <h3>Course Reviews Moderation ({filtered.length})</h3>
        <select
          className="lms-select"
          style={{ width: 'auto', minWidth: 220 }}
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
        >
          <option value="all">All Courses</option>
          {data.courses.map((c) => (
            <option key={c.id} value={c.id}>{c.title}</option>
          ))}
        </select>
      </div>
      {filtered.length === 0 ? (
        <EmptyState
          icon={<FaStar />}
          title="No reviews submitted yet"
          description="Student course ratings and feedback will appear here for moderation."
        />
      ) : (
        <div className="lms-table-wrap">
          <table className="lms-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Course</th>
                <th>Rating</th>
                <th>Comment</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td><strong>{studentName(r.studentId)}</strong></td>
                  <td>{courseName(r.courseId)}</td>
                  <td style={{ color: '#ffca28' }}>{'★'.repeat(r.rating)}</td>
                  <td>{r.comment}</td>
                  <td>
                    <span className={`lms-badge ${r.status === 'approved' ? 'green' : r.status === 'rejected' ? 'red' : 'amber'}`}>
                      {r.status}
                    </span>
                  </td>
                  <td>
                    <div className="lms-actions-cell">
                      {r.status !== 'approved' && (
                        <button className="lms-btn lms-btn-sm lms-btn-success" onClick={() => updateReviewStatus(r.id, 'approved')}>
                          Approve
                        </button>
                      )}
                      {r.status !== 'rejected' && (
                        <button className="lms-btn lms-btn-sm lms-btn-danger" onClick={() => updateReviewStatus(r.id, 'rejected')}>
                          Reject
                        </button>
                      )}
                      <button className="lms-icon-btn danger" onClick={() => deleteReview(r.id)}><FaTrash /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export const AdminAuditLogs = () => {
  const { data, clearAuditLogs } = useLMS();
  return (
    <div className="lms-panel">
      <div className="lms-panel-header">
        <h3>System Audit Logs</h3>
        {data.auditLogs.length > 0 && (
          <button className="lms-btn lms-btn-danger lms-btn-sm" onClick={clearAuditLogs}>
            Clear Logs
          </button>
        )}
      </div>
      {data.auditLogs.length === 0 ? (
        <EmptyState
          icon={<FaHistory />}
          title="No audit events logged yet"
          description="All administrative actions are automatically recorded here for security and traceability."
        />
      ) : (
        <div className="lms-table-wrap">
          <table className="lms-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Actor</th>
                <th>Action</th>
                <th>Entity</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {data.auditLogs.map((l) => (
                <tr key={l.id}>
                  <td>{new Date(l.timestamp).toLocaleString()}</td>
                  <td><strong>{l.actor}</strong></td>
                  <td><span className="lms-badge gold">{l.action}</span></td>
                  <td>{l.entity}</td>
                  <td>{l.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export const AdminSettings = () => {
  const {
    data,
    updateSettings,
    updateAdminPassword,
    exportBackupJSON,
    importBackupJSON,
    resetAllLMSData,
  } = useLMS();

  const [form, setForm] = useState(data.settings);
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' });
  const [pwMsg, setPwMsg] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    updateSettings(form);
  };

  const handlePwChange = async (e) => {
    e.preventDefault();
    setPwMsg('');
    if (pwForm.next.length < 6) return setPwMsg('New password must be at least 6 characters.');
    if (pwForm.next !== pwForm.confirm) return setPwMsg('Passwords do not match.');
    const res = await updateAdminPassword(pwForm.current, pwForm.next);
    if (!res.ok) setPwMsg(res.error);
    else setPwForm({ current: '', next: '', confirm: '' });
  };

  const handleImportFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => importBackupJSON(String(reader.result));
    reader.readAsText(file);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <form onSubmit={handleSave} className="lms-panel" style={{ marginBottom: 0 }}>
        <div className="lms-panel-header">
          <h3>Academy Configuration</h3>
          <button type="submit" className="lms-btn lms-btn-primary">Save Settings</button>
        </div>
        <div className="lms-form-grid">
          <div className="lms-field">
            <label>Academy Name</label>
            <input className="lms-input" value={form.academyName} onChange={(e) => setForm({ ...form, academyName: e.target.value })} />
          </div>
          <div className="lms-field">
            <label>Tagline</label>
            <input className="lms-input" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
          </div>
          <div className="lms-field">
            <label>Currency Symbol</label>
            <input className="lms-input" value={form.currencySymbol} onChange={(e) => setForm({ ...form, currencySymbol: e.target.value })} />
          </div>
          <div className="lms-field">
            <label>Enrollment Mode</label>
            <select className="lms-select" value={form.enrollmentMode} onChange={(e) => setForm({ ...form, enrollmentMode: e.target.value })}>
              <option value="approval">Admin Approval Required</option>
              <option value="instant">Instant Enrollment</option>
            </select>
          </div>
          <div className="lms-field">
            <label>Certificate Prefix</label>
            <input className="lms-input" value={form.certificatePrefix} onChange={(e) => setForm({ ...form, certificatePrefix: e.target.value })} />
          </div>
          <div className="lms-field">
            <label>Certificate Signatory</label>
            <input className="lms-input" value={form.certificateSignatory} onChange={(e) => setForm({ ...form, certificateSignatory: e.target.value })} />
          </div>
          <div className="lms-field full">
            <label>bKash Send Money Number (Personal)</label>
            <input
              className="lms-input"
              placeholder="e.g. 01XXXXXXXXX"
              value={form.bkashNumber || ''}
              onChange={(e) => setForm({ ...form, bkashNumber: e.target.value })}
            />
          </div>
          <div className="lms-field full">
            <label>bKash Payment Instructions</label>
            <textarea className="lms-textarea" value={form.paymentInstructions} onChange={(e) => setForm({ ...form, paymentInstructions: e.target.value })} />
          </div>
          <div className="lms-field full">
            <label className="lms-checkbox-row">
              <input
                type="checkbox"
                checked={form.allowStudentSignup}
                onChange={(e) => setForm({ ...form, allowStudentSignup: e.target.checked })}
              />
              Allow new students to self-register from Sign Up page
            </label>
          </div>
        </div>
      </form>

      <div className="lms-grid-2">
        <form onSubmit={handlePwChange} className="lms-panel" style={{ marginBottom: 0 }}>
          <div className="lms-panel-header">
            <h3><FaShieldAlt style={{ marginRight: 6 }} /> Admin Security</h3>
          </div>
          {pwMsg && <div className="lms-error-banner">{pwMsg}</div>}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="lms-field">
              <label>Current Password</label>
              <input className="lms-input" type="password" required value={pwForm.current} onChange={(e) => setPwForm({ ...pwForm, current: e.target.value })} />
            </div>
            <div className="lms-field">
              <label>New Password</label>
              <input className="lms-input" type="password" required value={pwForm.next} onChange={(e) => setPwForm({ ...pwForm, next: e.target.value })} />
            </div>
            <div className="lms-field">
              <label>Confirm New Password</label>
              <input className="lms-input" type="password" required value={pwForm.confirm} onChange={(e) => setPwForm({ ...pwForm, confirm: e.target.value })} />
            </div>
            <button type="submit" className="lms-btn lms-btn-outline">Update Admin Password</button>
          </div>
        </form>

        <div className="lms-panel" style={{ marginBottom: 0 }}>
          <div className="lms-panel-header">
            <h3>Data Backup & Reset</h3>
          </div>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: 16 }}>
            Export your entire LMS database as JSON for backup, restore a saved backup, or wipe all records back to a completely clean empty state.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button className="lms-btn lms-btn-primary" onClick={exportBackupJSON}>
              <FaDownload /> Export LMS Backup (JSON)
            </button>
            <label className="lms-btn lms-btn-outline" style={{ cursor: 'pointer' }}>
              <FaUpload /> Import LMS Backup (JSON)
              <input type="file" accept=".json" style={{ display: 'none' }} onChange={handleImportFile} />
            </label>
            <button className="lms-btn lms-btn-danger" onClick={() => setConfirmReset(true)}>
              <FaTrash /> Wipe All LMS Data (Clean Slate)
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Wipe All LMS Data?"
        message="This permanently removes all courses, students, enrollments, quizzes, orders, certificates, and logs from local storage. Admin credentials reset to default."
        confirmLabel="Yes, Wipe Everything"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          resetAllLMSData();
          setConfirmReset(false);
        }}
      />
    </div>
  );
};
