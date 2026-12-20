import React, { useState } from 'react';
import {
  FaPlus,
  FaSearch,
  FaTrash,
  FaUserGraduate,
  FaChalkboardTeacher,
  FaLayerGroup,
  FaUserCheck,
  FaBan,
  FaCheck,
  FaKey,
  FaEye,
  FaEyeSlash,
} from 'react-icons/fa';
import { useLMS, computeCourseProgress } from '../context/LMSContext';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';

export const AdminStudents = () => {
  const { data, addStudent, updateStudent, adminUpdateStudentPassword, deleteStudent } = useLMS();
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    institution: '',
    background: '',
    password: '',
  });
  const [pwModal, setPwModal] = useState(null);
  const [newPw, setNewPw] = useState('');
  const [showNewPw, setShowNewPw] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [detailsStudent, setDetailsStudent] = useState(null);

  const filtered = data.students.filter(
    (s) =>
      !search ||
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.email.toLowerCase().includes(search.toLowerCase())
  );

  const handleAdd = (e) => {
    e.preventDefault();
    if (addStudent(form)) {
      setOpen(false);
      setForm({ name: '', email: '', phone: '', institution: '', background: '', password: '' });
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    if (!pwModal) return;
    setPwError('');
    if (newPw.length < 6) {
      setPwError('Password must be at least 6 characters.');
      return;
    }
    setPwSaving(true);
    const res = await adminUpdateStudentPassword(pwModal.id, pwModal.email, newPw);
    setPwSaving(false);
    if (res.ok) {
      setPwModal(null);
      setNewPw('');
    } else {
      setPwError(res.error);
    }
  };

  return (
    <div className="lms-panel">
      <div className="lms-toolbar">
        <div className="lms-search-box">
          <FaSearch />
          <input
            className="lms-input"
            placeholder="Search students..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button className="lms-btn lms-btn-primary" onClick={() => setOpen(true)}>
          <FaPlus /> Add Student
        </button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FaUserGraduate />}
          title="No students registered yet"
          description="Students who sign up via the portal or are added manually by admin will appear here."
          actionLabel="Add Student Manually"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="lms-table-wrap">
          <table className="lms-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email / Phone</th>
                <th>Institution</th>
                <th>Enrollments</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => {
                const count = data.enrollments.filter((e) => e.studentId === s.id).length;
                return (
                  <tr key={s.id}>
                    <td><strong>{s.name}</strong></td>
                    <td>
                      <div>{s.email}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{s.phone || '—'}</div>
                    </td>
                    <td>{s.institution || '—'}</td>
                    <td>{count}</td>
                    <td>
                      <span className={`lms-badge ${s.status === 'active' ? 'green' : 'red'}`}>
                        {s.status === 'banned' ? 'BANNED' : s.status}
                      </span>
                    </td>
                    <td>
                      <div className="lms-actions-cell">
                        <button
                          className="lms-icon-btn"
                          title="View Details"
                          onClick={() => setDetailsStudent(s)}
                        >
                          <FaEye />
                        </button>
                        <button
                          className="lms-icon-btn"
                          title="Set / Update Password"
                          onClick={() => {
                            setPwModal(s);
                            setNewPw('');
                            setPwError('');
                            setShowNewPw(false);
                          }}
                        >
                          <FaKey />
                        </button>
                        <button
                          className="lms-btn lms-btn-sm"
                          style={{
                            borderColor: s.status === 'active' ? 'rgba(239,68,68,0.4)' : 'rgba(34,197,94,0.4)',
                            color: s.status === 'active' ? '#f87171' : '#4ade80',
                          }}
                          title={s.status === 'active' ? 'Ban User' : 'Unban User'}
                          onClick={() =>
                            updateStudent(s.id, {
                              status: s.status === 'active' ? 'banned' : 'active',
                            })
                          }
                        >
                          {s.status === 'active' ? <><FaBan /> Ban</> : <><FaCheck /> Unban</>}
                        </button>
                        <button className="lms-icon-btn danger" onClick={() => deleteStudent(s.id)}>
                          <FaTrash />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Admin Set / Update Password Modal */}
      <Modal
        open={Boolean(pwModal)}
        onClose={() => setPwModal(null)}
        title={`Update Password · ${pwModal?.name || ''}`}
        footer={
          <>
            <button className="lms-btn" onClick={() => setPwModal(null)}>Cancel</button>
            <button
              className="lms-btn lms-btn-primary"
              disabled={pwSaving}
              onClick={handleUpdatePassword}
            >
              {pwSaving ? 'Updating...' : 'Update Password'}
            </button>
          </>
        }
      >
        {pwModal && (
          <form onSubmit={handleUpdatePassword} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              Email: <strong style={{ color: 'var(--gold-300)' }}>{pwModal.email}</strong>
            </div>
            <div className="lms-demo-hint" style={{ marginTop: 0 }}>
              For security, existing passwords are encrypted (hashed) in Supabase Auth and cannot be viewed in plaintext. Set a new password below to update it directly.
            </div>
            {pwError && <div className="lms-error-banner">{pwError}</div>}
            <div className="lms-field">
              <label>New Password *</label>
              <div style={{ position: 'relative' }}>
                <input
                  className="lms-input"
                  type={showNewPw ? 'text' : 'password'}
                  required
                  style={{ paddingRight: 42 }}
                  placeholder="Enter new password (min 6 chars)"
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPw((v) => !v)}
                  style={{
                    position: 'absolute',
                    right: 12,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                  }}
                >
                  {showNewPw ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
            </div>
          </form>
        )}
      </Modal>

      {/* Student Full Details Modal */}
      <Modal
        open={Boolean(detailsStudent)}
        onClose={() => setDetailsStudent(null)}
        title={`User Details · ${detailsStudent?.name || ''}`}
        footer={
          detailsStudent && (
            <>
              <button
                className="lms-btn lms-btn-outline"
                onClick={() => {
                  const stu = detailsStudent;
                  setDetailsStudent(null);
                  setPwModal(stu);
                  setNewPw('');
                  setPwError('');
                }}
              >
                <FaKey /> Set / Update Password
              </button>
              <button className="lms-btn" onClick={() => setDetailsStudent(null)}>Close</button>
            </>
          )
        }
      >
        {detailsStudent && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: '0.92rem' }}>
            <div className="lms-form-grid">
              <div><strong style={{ color: 'var(--gold-300)' }}>Full Name:</strong> {detailsStudent.name}</div>
              <div><strong style={{ color: 'var(--gold-300)' }}>Email:</strong> {detailsStudent.email}</div>
              <div><strong style={{ color: 'var(--gold-300)' }}>Phone:</strong> {detailsStudent.phone || '—'}</div>
              <div><strong style={{ color: 'var(--gold-300)' }}>Institution:</strong> {detailsStudent.institution || '—'}</div>
              <div><strong style={{ color: 'var(--gold-300)' }}>Background:</strong> {detailsStudent.background || '—'}</div>
              <div>
                <strong style={{ color: 'var(--gold-300)' }}>Status:</strong>{' '}
                <span className={`lms-badge ${detailsStudent.status === 'active' ? 'green' : 'red'}`}>
                  {detailsStudent.status === 'banned' ? 'BANNED' : detailsStudent.status}
                </span>
              </div>
              <div><strong style={{ color: 'var(--gold-300)' }}>Joined:</strong> {detailsStudent.joinedAt ? new Date(detailsStudent.joinedAt).toLocaleString() : '—'}</div>
            </div>
            <div className="lms-demo-hint">
              <strong>Password:</strong> Stored securely as a one-way cryptographic hash in Supabase Auth (never stored in plaintext). Use <strong>Set / Update Password</strong> anytime to assign a new password.
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add Student Account"
        footer={
          <>
            <button className="lms-btn" onClick={() => setOpen(false)}>Cancel</button>
            <button className="lms-btn lms-btn-primary" onClick={handleAdd}>Create Student</button>
          </>
        }
      >
        <form onSubmit={handleAdd} className="lms-form-grid">
          <div className="lms-field">
            <label>Full Name *</label>
            <input className="lms-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="lms-field">
            <label>Email *</label>
            <input className="lms-input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="lms-field">
            <label>Phone</label>
            <input className="lms-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div className="lms-field">
            <label>Institution</label>
            <input className="lms-input" value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} />
          </div>
          <div className="lms-field full">
            <label>Temporary Password</label>
            <input className="lms-input" placeholder="Defaults to Student@123" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const AdminInstructors = () => {
  const { data, addInstructor, deleteInstructor } = useLMS();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', specialization: '', experience: '', bio: '' });

  const handleAdd = (e) => {
    e.preventDefault();
    addInstructor(form);
    setOpen(false);
    setForm({ name: '', email: '', phone: '', specialization: '', experience: '', bio: '' });
  };

  return (
    <div className="lms-panel">
      <div className="lms-panel-header">
        <h3>Instructors & VLSI Mentors</h3>
        <button className="lms-btn lms-btn-primary" onClick={() => setOpen(true)}>
          <FaPlus /> Add Instructor
        </button>
      </div>
      {data.instructors.length === 0 ? (
        <EmptyState
          icon={<FaChalkboardTeacher />}
          title="No instructors added yet"
          description="Add silicon engineers and mentors to assign them to courses and batches."
          actionLabel="Add Instructor"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="lms-table-wrap">
          <table className="lms-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Specialization</th>
                <th>Experience</th>
                <th>Email</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.instructors.map((i) => (
                <tr key={i.id}>
                  <td><strong>{i.name}</strong></td>
                  <td><span className="lms-badge gold">{i.specialization || 'VLSI'}</span></td>
                  <td>{i.experience || '—'}</td>
                  <td>{i.email || '—'}</td>
                  <td>
                    <button className="lms-icon-btn danger" onClick={() => deleteInstructor(i.id)}>
                      <FaTrash />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal
        open={Boolean(pwModal)}
        onClose={() => setPwModal(null)}
        title={`Update Password · ${pwModal?.name || ''}`}
        footer={
          <>
            <button className="lms-btn" onClick={() => setPwModal(null)}>Cancel</button>
            <button
              className="lms-btn lms-btn-primary"
              disabled={pwSaving}
              onClick={handleUpdatePassword}
            >
              {pwSaving ? 'Updating...' : 'Update Password'}
            </button>
          </>
        }
      >
        {pwModal && (
          <form onSubmit={handleUpdatePassword} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              Email: <strong style={{ color: 'var(--gold-300)' }}>{pwModal.email}</strong>
            </div>
            <div className="lms-demo-hint" style={{ marginTop: 0 }}>
              For security, existing passwords are encrypted (hashed) in Supabase Auth and cannot be viewed in plaintext. Set a new password below to update it directly.
            </div>
            {pwError && <div className="lms-error-banner">{pwError}</div>}
            <div className="lms-field">
              <label>New Password *</label>
              <div style={{ position: 'relative' }}>
                <input
                  className="lms-input"
                  type={showNewPw ? 'text' : 'password'}
                  required
                  style={{ paddingRight: 42 }}
                  placeholder="Enter new password (min 6 chars)"
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPw((v) => !v)}
                  style={{
                    position: 'absolute',
                    right: 12,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                  }}
                >
                  {showNewPw ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add Instructor"
        footer={
          <>
            <button className="lms-btn" onClick={() => setOpen(false)}>Cancel</button>
            <button className="lms-btn lms-btn-primary" onClick={handleAdd}>Save</button>
          </>
        }
      >
        <form onSubmit={handleAdd} className="lms-form-grid">
          <div className="lms-field">
            <label>Name *</label>
            <input className="lms-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="lms-field">
            <label>Email</label>
            <input className="lms-input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="lms-field">
            <label>Specialization</label>
            <input className="lms-input" placeholder="e.g. Physical Design / STA" value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} />
          </div>
          <div className="lms-field">
            <label>Experience</label>
            <input className="lms-input" placeholder="e.g. 6 Years" value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} />
          </div>
          <div className="lms-field full">
            <label>Bio</label>
            <textarea className="lms-textarea" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const AdminBatches = () => {
  const { data, addBatch, deleteBatch } = useLMS();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', courseId: '', instructorId: '', startDate: '', endDate: '', schedule: '', capacity: 30, status: 'upcoming' });

  const handleAdd = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.courseId) return;
    addBatch(form);
    setOpen(false);
    setForm({ name: '', courseId: '', instructorId: '', startDate: '', endDate: '', schedule: '', capacity: 30, status: 'upcoming' });
  };

  const courseName = (id) => data.courses.find((c) => c.id === id)?.title || '—';

  return (
    <div className="lms-panel">
      <div className="lms-panel-header">
        <h3>Batches & Cohorts</h3>
        <button className="lms-btn lms-btn-primary" onClick={() => setOpen(true)}>
          <FaPlus /> Create Batch
        </button>
      </div>
      {data.batches.length === 0 ? (
        <EmptyState
          icon={<FaLayerGroup />}
          title="No batches created yet"
          description="Organize students into cohorts with start dates, class schedules, and capacity limits."
          actionLabel="Create First Batch"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="lms-table-wrap">
          <table className="lms-table">
            <thead>
              <tr>
                <th>Batch Name</th>
                <th>Course</th>
                <th>Schedule</th>
                <th>Dates</th>
                <th>Capacity</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {data.batches.map((b) => (
                <tr key={b.id}>
                  <td><strong>{b.name}</strong></td>
                  <td>{courseName(b.courseId)}</td>
                  <td>{b.schedule || '—'}</td>
                  <td>{b.startDate || 'TBA'} → {b.endDate || 'TBA'}</td>
                  <td>{b.capacity}</td>
                  <td><span className="lms-badge blue">{b.status}</span></td>
                  <td>
                    <button className="lms-icon-btn danger" onClick={() => deleteBatch(b.id)}>
                      <FaTrash />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(pwModal)}
        onClose={() => setPwModal(null)}
        title={`Update Password · ${pwModal?.name || ''}`}
        footer={
          <>
            <button className="lms-btn" onClick={() => setPwModal(null)}>Cancel</button>
            <button
              className="lms-btn lms-btn-primary"
              disabled={pwSaving}
              onClick={handleUpdatePassword}
            >
              {pwSaving ? 'Updating...' : 'Update Password'}
            </button>
          </>
        }
      >
        {pwModal && (
          <form onSubmit={handleUpdatePassword} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              Email: <strong style={{ color: 'var(--gold-300)' }}>{pwModal.email}</strong>
            </div>
            <div className="lms-demo-hint" style={{ marginTop: 0 }}>
              For security, existing passwords are encrypted (hashed) in Supabase Auth and cannot be viewed in plaintext. Set a new password below to update it directly.
            </div>
            {pwError && <div className="lms-error-banner">{pwError}</div>}
            <div className="lms-field">
              <label>New Password *</label>
              <div style={{ position: 'relative' }}>
                <input
                  className="lms-input"
                  type={showNewPw ? 'text' : 'password'}
                  required
                  style={{ paddingRight: 42 }}
                  placeholder="Enter new password (min 6 chars)"
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPw((v) => !v)}
                  style={{
                    position: 'absolute',
                    right: 12,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                  }}
                >
                  {showNewPw ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Create Cohort / Batch"
        footer={
          <>
            <button className="lms-btn" onClick={() => setOpen(false)}>Cancel</button>
            <button className="lms-btn lms-btn-primary" onClick={handleAdd}>Create Batch</button>
          </>
        }
      >
        <form onSubmit={handleAdd} className="lms-form-grid">
          <div className="lms-field">
            <label>Batch Name *</label>
            <input className="lms-input" required placeholder="e.g. Batch-01 (Spring)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="lms-field">
            <label>Course *</label>
            <select className="lms-select" required value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })}>
              <option value="">Select course</option>
              {data.courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </div>
          <div className="lms-field">
            <label>Start Date</label>
            <input className="lms-input" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
          </div>
          <div className="lms-field">
            <label>End Date</label>
            <input className="lms-input" type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
          </div>
          <div className="lms-field">
            <label>Class Schedule</label>
            <input className="lms-input" placeholder="e.g. Fri & Sat 9:00 PM" value={form.schedule} onChange={(e) => setForm({ ...form, schedule: e.target.value })} />
          </div>
          <div className="lms-field">
            <label>Capacity</label>
            <input className="lms-input" type="number" min="1" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} />
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const AdminEnrollments = () => {
  const { data, enrollStudent, deleteEnrollment } = useLMS();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ studentId: '', courseId: '', batchId: '', paymentStatus: 'paid' });

  const studentName = (id) => data.students.find((s) => s.id === id)?.name || 'Unknown';
  const courseName = (id) => data.courses.find((c) => c.id === id)?.title || 'Unknown';

  const handleEnroll = (e) => {
    e.preventDefault();
    if (!form.studentId || !form.courseId) return;
    enrollStudent(form);
    setOpen(false);
  };

  return (
    <div className="lms-panel">
      <div className="lms-panel-header">
        <h3>Enrollments Management</h3>
        <button className="lms-btn lms-btn-primary" onClick={() => setOpen(true)}>
          <FaPlus /> Enroll Student
        </button>
      </div>
      {data.enrollments.length === 0 ? (
        <EmptyState
          icon={<FaUserCheck />}
          title="No enrollments yet"
          description="Manually enroll a student into a course or approve student payment orders."
          actionLabel="Enroll Student"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="lms-table-wrap">
          <table className="lms-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Course</th>
                <th>Progress</th>
                <th>Payment</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {data.enrollments.map((en) => {
                const stats = computeCourseProgress(data, en);
                return (
                <tr key={en.id}>
                  <td><strong>{studentName(en.studentId)}</strong></td>
                  <td>{courseName(en.courseId)}</td>
                  <td style={{ minWidth: 160 }}>
                    <div className="lms-progress-wrap">
                      <div className="lms-progress-track">
                        <div className="lms-progress-fill" style={{ width: `${stats.progress}%` }} />
                      </div>
                      <span className="lms-progress-label">{stats.progress}%</span>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 3 }}>
                      L:{stats.lessonsDone}/{stats.lessonsTotal} · Q:{stats.quizzesDone}/{stats.quizzesTotal} · A:{stats.assignmentsDone}/{stats.assignmentsTotal}
                    </div>
                  </td>
                  <td><span className="lms-badge gray">{en.paymentStatus}</span></td>
                  <td><span className={`lms-badge ${stats.isComplete ? 'green' : 'gold'}`}>{stats.isComplete ? 'completed' : en.status}</span></td>
                  <td>
                    <button className="lms-icon-btn danger" onClick={() => deleteEnrollment(en.id)}>
                      <FaTrash />
                    </button>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(pwModal)}
        onClose={() => setPwModal(null)}
        title={`Update Password · ${pwModal?.name || ''}`}
        footer={
          <>
            <button className="lms-btn" onClick={() => setPwModal(null)}>Cancel</button>
            <button
              className="lms-btn lms-btn-primary"
              disabled={pwSaving}
              onClick={handleUpdatePassword}
            >
              {pwSaving ? 'Updating...' : 'Update Password'}
            </button>
          </>
        }
      >
        {pwModal && (
          <form onSubmit={handleUpdatePassword} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              Email: <strong style={{ color: 'var(--gold-300)' }}>{pwModal.email}</strong>
            </div>
            <div className="lms-demo-hint" style={{ marginTop: 0 }}>
              For security, existing passwords are encrypted (hashed) in Supabase Auth and cannot be viewed in plaintext. Set a new password below to update it directly.
            </div>
            {pwError && <div className="lms-error-banner">{pwError}</div>}
            <div className="lms-field">
              <label>New Password *</label>
              <div style={{ position: 'relative' }}>
                <input
                  className="lms-input"
                  type={showNewPw ? 'text' : 'password'}
                  required
                  style={{ paddingRight: 42 }}
                  placeholder="Enter new password (min 6 chars)"
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPw((v) => !v)}
                  style={{
                    position: 'absolute',
                    right: 12,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                  }}
                >
                  {showNewPw ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Manual Enrollment"
        footer={
          <>
            <button className="lms-btn" onClick={() => setOpen(false)}>Cancel</button>
            <button className="lms-btn lms-btn-primary" onClick={handleEnroll}>Enroll</button>
          </>
        }
      >
        <form onSubmit={handleEnroll} className="lms-form-grid">
          <div className="lms-field full">
            <label>Student *</label>
            <select className="lms-select" required value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })}>
              <option value="">Select student</option>
              {data.students.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.email})</option>)}
            </select>
          </div>
          <div className="lms-field full">
            <label>Course *</label>
            <select className="lms-select" required value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })}>
              <option value="">Select course</option>
              {data.courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </div>
          <div className="lms-field">
            <label>Batch (Optional)</label>
            <select className="lms-select" value={form.batchId} onChange={(e) => setForm({ ...form, batchId: e.target.value })}>
              <option value="">None</option>
              {data.batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div className="lms-field">
            <label>Payment Status</label>
            <select className="lms-select" value={form.paymentStatus} onChange={(e) => setForm({ ...form, paymentStatus: e.target.value })}>
              <option value="paid">Paid</option>
              <option value="free">Free / Scholarship</option>
              <option value="pending">Pending</option>
            </select>
          </div>
        </form>
      </Modal>
    </div>
  );
};
