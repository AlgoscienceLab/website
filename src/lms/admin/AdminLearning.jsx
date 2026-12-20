import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaPlus,
  FaTrash,
  FaEdit,
  FaVideo,
  FaTasks,
  FaClipboardList,
  FaFolderOpen,
  FaExternalLinkAlt,
  FaCheck,
} from 'react-icons/fa';
import { useLMS } from '../context/LMSContext';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';

const emptyLiveForm = {
  title: '',
  courseId: '',
  moduleId: '',
  batchId: '',
  instructorId: '',
  date: '',
  time: '',
  duration: '60 min',
  recordingUrl: '',
  status: 'scheduled',
  notes: '',
};

export const AdminLiveClasses = () => {
  const navigate = useNavigate();
  const { data, addLiveClass, updateLiveClass, deleteLiveClass } = useLMS();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyLiveForm);

  const courseName = (id) => data.courses.find((c) => c.id === id)?.title || '—';
  const moduleName = (courseId, moduleId) => {
    const c = data.courses.find((item) => item.id === courseId);
    return (c?.modules || []).find((m) => m.id === moduleId)?.title || '';
  };
  const selectedCourseObj = data.courses.find((c) => c.id === form.courseId);
  const courseBatches = data.batches.filter((b) => !form.courseId || b.courseId === form.courseId);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyLiveForm);
    setOpen(true);
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    setForm({ ...emptyLiveForm, ...item });
    setOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.courseId) return;
    if (editingId) {
      updateLiveClass(editingId, { ...form, roomMode: 'builtin' });
    } else {
      addLiveClass({ ...form, roomMode: 'builtin' });
    }
    setOpen(false);
    setEditingId(null);
    setForm(emptyLiveForm);
  };

  return (
    <div className="lms-panel">
      <div className="lms-panel-header">
        <h3>Live Classes (Built-in Studio)</h3>
        <button className="lms-btn lms-btn-primary" onClick={openCreate}>
          <FaPlus /> Schedule Class
        </button>
      </div>
      {data.liveClasses.length === 0 ? (
        <EmptyState
          icon={<FaVideo />}
          title="No live classes scheduled"
          description="Schedule live classes using the built-in Algo Science Lab Studio with screen share, whiteboard, live chat, polls & Q&A."
          actionLabel="Schedule First Class"
          onAction={openCreate}
        />
      ) : (
        <div className="lms-table-wrap">
          <table className="lms-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Course</th>
                <th>Date / Time</th>
                <th>Links</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.liveClasses.map((l) => (
                <tr key={l.id}>
                  <td>
                    <strong>{l.title}</strong>
                    {moduleName(l.courseId, l.moduleId) && (
                      <div style={{ fontSize: '0.76rem', color: 'var(--gold-300)' }}>
                        Module: {moduleName(l.courseId, l.moduleId)}
                      </div>
                    )}
                  </td>
                  <td>{courseName(l.courseId)}</td>
                  <td>{l.date || 'TBA'} · {l.time || 'TBA'}</td>
                  <td>
                    <button
                      className="lms-btn lms-btn-sm lms-btn-primary"
                      onClick={() => navigate(`/live/${l.id}`)}
                    >
                      <FaVideo /> Launch Room
                    </button>
                  </td>
                  <td>
                    <select
                      className="lms-select"
                      style={{ padding: '4px 8px', width: 'auto', fontSize: '0.8rem' }}
                      value={l.status}
                      onChange={(e) => updateLiveClass(l.id, { status: e.target.value })}
                    >
                      <option value="scheduled">Scheduled</option>
                      <option value="live">Live Now</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                  <td>
                    <div className="lms-actions-cell">
                      <button className="lms-icon-btn" onClick={() => openEdit(l)} title="Edit Live Class">
                        <FaEdit />
                      </button>
                      <button className="lms-icon-btn danger" onClick={() => deleteLiveClass(l.id)} title="Delete">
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
        title={editingId ? 'Edit Live Class Session' : 'Schedule Built-in Live Class'}
        size="large"
        footer={
          <>
            <button className="lms-btn" onClick={() => setOpen(false)}>Cancel</button>
            <button className="lms-btn lms-btn-primary" onClick={handleSave}>
              {editingId ? 'Save Changes' : 'Schedule Live Class'}
            </button>
          </>
        }
      >
        <form onSubmit={handleSave} className="lms-form-grid">
          <div className="lms-field full">
            <div style={{ padding: '10px 14px', borderRadius: 10, background: 'rgba(212,175,55,0.1)', border: '1px solid rgba(212,175,55,0.28)', fontSize: '0.84rem', color: 'var(--gold-300)' }}>
              <FaVideo style={{ marginRight: 6 }} />
              Powered by <strong>Built-in Algo Science Lab Live Studio</strong> — Camera, Mic, Screen Share, Whiteboard, Chat, Live MCQ Polls &amp; Q&amp;A are created automatically. No Zoom/Meet link required.
            </div>
          </div>
          <div className="lms-field full">
            <label>Session Title *</label>
            <input className="lms-input" required placeholder="e.g. Live Lab: Setup/Hold Timing Closure" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="lms-field">
            <label>Course *</label>
            <select
              className="lms-select"
              required
              value={form.courseId}
              onChange={(e) => setForm({ ...form, courseId: e.target.value, moduleId: '' })}
            >
              <option value="">Select course</option>
              {data.courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </div>
          <div className="lms-field">
            <label>Course Module (Optional)</label>
            <select
              className="lms-select"
              value={form.moduleId}
              onChange={(e) => setForm({ ...form, moduleId: e.target.value })}
              disabled={!selectedCourseObj}
            >
              <option value="">— General / All Modules —</option>
              {(selectedCourseObj?.modules || []).map((m) => (
                <option key={m.id} value={m.id}>{m.title}</option>
              ))}
            </select>
          </div>
          <div className="lms-field">
            <label>Batch / Cohort (Optional)</label>
            <select
              className="lms-select"
              value={form.batchId}
              onChange={(e) => setForm({ ...form, batchId: e.target.value })}
            >
              <option value="">— All Batches —</option>
              {courseBatches.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>
          <div className="lms-field">
            <label>Instructor (Optional)</label>
            <select
              className="lms-select"
              value={form.instructorId}
              onChange={(e) => setForm({ ...form, instructorId: e.target.value })}
            >
              <option value="">— Select Instructor —</option>
              {data.instructors.map((i) => (
                <option key={i.id} value={i.id}>{i.name}</option>
              ))}
            </select>
          </div>
          <div className="lms-field">
            <label>Date</label>
            <input className="lms-input" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>
          <div className="lms-field">
            <label>Time</label>
            <input className="lms-input" type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
          </div>
          <div className="lms-field">
            <label>Duration</label>
            <select className="lms-select" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })}>
              <option value="30 min">30 Minutes</option>
              <option value="45 min">45 Minutes</option>
              <option value="60 min">60 Minutes (1 Hour)</option>
              <option value="90 min">90 Minutes (1.5 Hours)</option>
              <option value="120 min">120 Minutes (2 Hours)</option>
              <option value="180 min">180 Minutes (3 Hours)</option>
              <option value="Unlimited">Unlimited</option>
            </select>
          </div>
          <div className="lms-field">
            <label>Status</label>
            <select className="lms-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="scheduled">Scheduled</option>
              <option value="live">Live Now</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div className="lms-field full">
            <label>Recording URL (Optional — add after class ends)</label>
            <input className="lms-input" placeholder="Unlisted YouTube or recording link..." value={form.recordingUrl} onChange={(e) => setForm({ ...form, recordingUrl: e.target.value })} />
          </div>
          <div className="lms-field full">
            <label>Session Agenda / Notes (Optional)</label>
            <textarea className="lms-textarea" style={{ minHeight: 72 }} placeholder="Topics to cover, lab files needed, prerequisites..." value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const AdminAssignments = () => {
  const { data, addAssignment, deleteAssignment, gradeSubmission } = useLMS();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('list');
  const [form, setForm] = useState({ title: '', courseId: '', dueDate: '', maxMarks: 100, instructions: '', resourceUrl: '' });
  const [grading, setGrading] = useState(null);
  const [marks, setMarks] = useState('');
  const [feedback, setFeedback] = useState('');

  const courseName = (id) => data.courses.find((c) => c.id === id)?.title || '—';
  const studentName = (id) => data.students.find((s) => s.id === id)?.name || 'Unknown';
  const assignmentTitle = (id) => data.assignments.find((a) => a.id === id)?.title || '—';

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.courseId) return;
    addAssignment(form);
    setOpen(false);
    setForm({ title: '', courseId: '', dueDate: '', maxMarks: 100, instructions: '', resourceUrl: '' });
  };

  const handleGrade = (e) => {
    e.preventDefault();
    gradeSubmission(grading.id, marks, feedback);
    setGrading(null);
  };

  return (
    <div className="lms-panel">
      <div className="lms-panel-header">
        <div className="lms-tabs" style={{ marginBottom: 0 }}>
          <button className={`lms-tab ${tab === 'list' ? 'active' : ''}`} onClick={() => setTab('list')}>
            Assignments ({data.assignments.length})
          </button>
          <button className={`lms-tab ${tab === 'submissions' ? 'active' : ''}`} onClick={() => setTab('submissions')}>
            Submissions ({data.submissions.length})
          </button>
        </div>
        <button className="lms-btn lms-btn-primary" onClick={() => setOpen(true)}>
          <FaPlus /> New Assignment
        </button>
      </div>

      {tab === 'list' ? (
        data.assignments.length === 0 ? (
          <EmptyState
            icon={<FaTasks />}
            title="No assignments yet"
            description="Create Verilog/UVM/PnR lab assignments and grade student submissions here."
            actionLabel="Create Assignment"
            onAction={() => setOpen(true)}
          />
        ) : (
          <div className="lms-table-wrap">
            <table className="lms-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Course</th>
                  <th>Due Date</th>
                  <th>Max Marks</th>
                  <th>Submissions</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {data.assignments.map((a) => (
                  <tr key={a.id}>
                    <td><strong>{a.title}</strong></td>
                    <td>{courseName(a.courseId)}</td>
                    <td>{a.dueDate || 'No deadline'}</td>
                    <td>{a.maxMarks}</td>
                    <td>{data.submissions.filter((s) => s.assignmentId === a.id).length}</td>
                    <td>
                      <button className="lms-icon-btn danger" onClick={() => deleteAssignment(a.id)}>
                        <FaTrash />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : data.submissions.length === 0 ? (
        <EmptyState
          icon={<FaTasks />}
          title="No submissions yet"
          description="Student assignment submissions will appear here ready for grading."
        />
      ) : (
        <div className="lms-table-wrap">
          <table className="lms-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Assignment</th>
                <th>Link</th>
                <th>Marks</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {data.submissions.map((s) => (
                <tr key={s.id}>
                  <td><strong>{studentName(s.studentId)}</strong></td>
                  <td>{assignmentTitle(s.assignmentId)}</td>
                  <td>
                    {s.link ? (
                      <a href={s.link} target="_blank" rel="noreferrer" className="lms-btn lms-btn-sm">Open</a>
                    ) : '—'}
                  </td>
                  <td>{s.marks !== null ? s.marks : '—'}</td>
                  <td><span className={`lms-badge ${s.status === 'graded' ? 'green' : 'amber'}`}>{s.status}</span></td>
                  <td>
                    <button
                      className="lms-btn lms-btn-sm lms-btn-outline"
                      onClick={() => {
                        setGrading(s);
                        setMarks(s.marks ?? '');
                        setFeedback(s.feedback || '');
                      }}
                    >
                      Grade
                    </button>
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
        title="Create Assignment"
        footer={
          <>
            <button className="lms-btn" onClick={() => setOpen(false)}>Cancel</button>
            <button className="lms-btn lms-btn-primary" onClick={handleSave}>Create</button>
          </>
        }
      >
        <form onSubmit={handleSave} className="lms-form-grid">
          <div className="lms-field full">
            <label>Title *</label>
            <input className="lms-input" required placeholder="e.g. Lab 1: Design a Synchronous FIFO" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="lms-field full">
            <label>Course *</label>
            <select
              className="lms-select"
              required
              value={form.courseId}
              onChange={(e) => setForm({ ...form, courseId: e.target.value, moduleId: '' })}
            >
              <option value="">Select course</option>
              {data.courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </div>
          {selectedCourseObj && (selectedCourseObj.modules || []).length > 0 && (
            <div className="lms-field full">
              <label>Course Module (Optional)</label>
              <select
                className="lms-select"
                value={form.moduleId}
                onChange={(e) => setForm({ ...form, moduleId: e.target.value })}
              >
                <option value="">— All / General Course Session —</option>
                {selectedCourseObj.modules.map((m) => (
                  <option key={m.id} value={m.id}>{m.title}</option>
                ))}
              </select>
            </div>
          )}
          <div className="lms-field">
            <label>Due Date</label>
            <input className="lms-input" type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
          </div>
          <div className="lms-field">
            <label>Max Marks</label>
            <input className="lms-input" type="number" min="1" value={form.maxMarks} onChange={(e) => setForm({ ...form, maxMarks: e.target.value })} />
          </div>
          <div className="lms-field full">
            <label>Instructions</label>
            <textarea className="lms-textarea" value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} />
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(grading)}
        onClose={() => setGrading(null)}
        title="Grade Submission"
        footer={
          <>
            <button className="lms-btn" onClick={() => setGrading(null)}>Cancel</button>
            <button className="lms-btn lms-btn-primary" onClick={handleGrade}>Save Grade</button>
          </>
        }
      >
        {grading && (
          <form onSubmit={handleGrade} className="lms-form-grid">
            <div className="lms-field full">
              <label>Student Notes</label>
              <div style={{ padding: 12, background: 'rgba(255,255,255,0.04)', borderRadius: 10 }}>
                {grading.content || 'No notes provided.'}
              </div>
            </div>
            <div className="lms-field">
              <label>Marks *</label>
              <input className="lms-input" type="number" required value={marks} onChange={(e) => setMarks(e.target.value)} />
            </div>
            <div className="lms-field full">
              <label>Feedback</label>
              <textarea className="lms-textarea" value={feedback} onChange={(e) => setFeedback(e.target.value)} />
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export const AdminQuizzes = () => {
  const { data, addQuiz, updateQuiz, deleteQuiz } = useLMS();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', courseId: '', durationMins: 15, passPercent: 60 });
  const [activeQuizId, setActiveQuizId] = useState(null);
  const [qForm, setQForm] = useState({ text: '', options: ['', '', '', ''], correctIndex: 0 });

  const activeQuiz = data.quizzes.find((q) => q.id === activeQuizId);
  const courseName = (id) => data.courses.find((c) => c.id === id)?.title || '—';

  const handleCreate = (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.courseId) return;
    addQuiz(form);
    setOpen(false);
    setForm({ title: '', courseId: '', durationMins: 15, passPercent: 60 });
  };

  const handleAddQuestion = (e) => {
    e.preventDefault();
    if (!activeQuiz || !qForm.text.trim()) return;
    const newQ = {
      id: `q_${Date.now()}`,
      text: qForm.text,
      options: qForm.options.map((o) => o.trim()).filter(Boolean),
      correctIndex: Number(qForm.correctIndex),
    };
    updateQuiz(activeQuiz.id, { questions: [...(activeQuiz.questions || []), newQ] });
    setQForm({ text: '', options: ['', '', '', ''], correctIndex: 0 });
  };

  return (
    <div className="lms-panel">
      <div className="lms-panel-header">
        <h3>Quizzes & MCQ Question Bank</h3>
        <button className="lms-btn lms-btn-primary" onClick={() => setOpen(true)}>
          <FaPlus /> Create Quiz
        </button>
      </div>
      {data.quizzes.length === 0 ? (
        <EmptyState
          icon={<FaClipboardList />}
          title="No quizzes created yet"
          description="Build timed MCQ assessments with automatic grading for your VLSI modules."
          actionLabel="Create First Quiz"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="lms-table-wrap">
          <table className="lms-table">
            <thead>
              <tr>
                <th>Quiz Title</th>
                <th>Course</th>
                <th>Duration</th>
                <th>Pass %</th>
                <th>Questions</th>
                <th>Attempts</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.quizzes.map((q) => (
                <tr key={q.id}>
                  <td><strong>{q.title}</strong></td>
                  <td>{courseName(q.courseId)}</td>
                  <td>{q.durationMins} min</td>
                  <td>{q.passPercent}%</td>
                  <td>
                    {(q.questions?.length || 0) === 0 ? (
                      <span className="lms-badge amber">0 Qs · Add</span>
                    ) : (
                      <span className="lms-badge green">{q.questions.length} Qs</span>
                    )}
                  </td>
                  <td>{data.quizAttempts.filter((a) => a.quizId === q.id).length}</td>
                  <td>
                    <div className="lms-actions-cell">
                      <button className="lms-btn lms-btn-sm lms-btn-outline" onClick={() => setActiveQuizId(q.id)}>
                        Questions
                      </button>
                      <button className="lms-icon-btn danger" onClick={() => deleteQuiz(q.id)}>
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
        title="Create Quiz"
        footer={
          <>
            <button className="lms-btn" onClick={() => setOpen(false)}>Cancel</button>
            <button className="lms-btn lms-btn-primary" onClick={handleCreate}>Create</button>
          </>
        }
      >
        <form onSubmit={handleCreate} className="lms-form-grid">
          <div className="lms-field full">
            <label>Quiz Title *</label>
            <input className="lms-input" required placeholder="e.g. Digital Logic & FSM Quiz" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="lms-field full">
            <label>Course *</label>
            <select
              className="lms-select"
              required
              value={form.courseId}
              onChange={(e) => setForm({ ...form, courseId: e.target.value, moduleId: '' })}
            >
              <option value="">Select course</option>
              {data.courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </div>
          {selectedCourseObj && (selectedCourseObj.modules || []).length > 0 && (
            <div className="lms-field full">
              <label>Course Module (Optional)</label>
              <select
                className="lms-select"
                value={form.moduleId}
                onChange={(e) => setForm({ ...form, moduleId: e.target.value })}
              >
                <option value="">— All / General Course Session —</option>
                {selectedCourseObj.modules.map((m) => (
                  <option key={m.id} value={m.id}>{m.title}</option>
                ))}
              </select>
            </div>
          )}
          <div className="lms-field">
            <label>Duration (minutes)</label>
            <input className="lms-input" type="number" min="1" value={form.durationMins} onChange={(e) => setForm({ ...form, durationMins: e.target.value })} />
          </div>
          <div className="lms-field">
            <label>Pass Percentage (%)</label>
            <input className="lms-input" type="number" min="1" max="100" value={form.passPercent} onChange={(e) => setForm({ ...form, passPercent: e.target.value })} />
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(activeQuiz)}
        onClose={() => setActiveQuizId(null)}
        title={`Question Bank · ${activeQuiz?.title || ''}`}
        size="large"
        footer={<button className="lms-btn lms-btn-primary" onClick={() => setActiveQuizId(null)}>Done</button>}
      >
        {activeQuiz && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <form onSubmit={handleAddQuestion} className="lms-panel" style={{ marginBottom: 0 }}>
              <div className="lms-field" style={{ marginBottom: 12 }}>
                <label>Question Text *</label>
                <input className="lms-input" required placeholder="Enter MCQ question..." value={qForm.text} onChange={(e) => setQForm({ ...qForm, text: e.target.value })} />
              </div>
              <div className="lms-form-grid">
                {qForm.options.map((opt, idx) => (
                  <div key={idx} className="lms-field">
                    <label>Option {idx + 1}</label>
                    <input
                      className="lms-input"
                      required
                      value={opt}
                      onChange={(e) => {
                        const next = [...qForm.options];
                        next[idx] = e.target.value;
                        setQForm({ ...qForm, options: next });
                      }}
                    />
                  </div>
                ))}
                <div className="lms-field full">
                  <label>Correct Option</label>
                  <select className="lms-select" value={qForm.correctIndex} onChange={(e) => setQForm({ ...qForm, correctIndex: Number(e.target.value) })}>
                    <option value={0}>Option 1</option>
                    <option value={1}>Option 2</option>
                    <option value={2}>Option 3</option>
                    <option value={3}>Option 4</option>
                  </select>
                </div>
              </div>
              <button type="submit" className="lms-btn lms-btn-primary" style={{ marginTop: 12 }}>
                <FaPlus /> Add Question
              </button>
            </form>

            {(activeQuiz.questions || []).map((q, idx) => (
              <div key={q.id} style={{ padding: 14, background: 'rgba(255,255,255,0.03)', borderRadius: 12, border: '1px solid rgba(255,255,255,0.07)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <strong>Q{idx + 1}. {q.text}</strong>
                  <button
                    className="lms-icon-btn danger"
                    onClick={() => updateQuiz(activeQuiz.id, { questions: activeQuiz.questions.filter((item) => item.id !== q.id) })}
                  >
                    <FaTrash />
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontSize: '0.86rem' }}>
                  {q.options.map((opt, oi) => (
                    <div key={oi} style={{ color: oi === q.correctIndex ? '#4ade80' : 'var(--text-muted)' }}>
                      {oi === q.correctIndex && <FaCheck style={{ marginRight: 5 }} />}
                      {opt}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
};

export const AdminResources = () => {
  const { data, addResource, deleteResource } = useLMS();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', category: 'Verilog / SV', type: 'PDF', url: '', description: '' });

  const handleSave = (e) => {
    e.preventDefault();
    addResource(form);
    setOpen(false);
    setForm({ title: '', category: 'Verilog / SV', type: 'PDF', url: '', description: '' });
  };

  return (
    <div className="lms-panel">
      <div className="lms-panel-header">
        <h3>VLSI Lab & Resource Library</h3>
        <button className="lms-btn lms-btn-primary" onClick={() => setOpen(true)}>
          <FaPlus /> Add Resource
        </button>
      </div>
      {data.resources.length === 0 ? (
        <EmptyState
          icon={<FaFolderOpen />}
          title="Resource library is empty"
          description="Store EDA Tcl scripts, Verilog templates, SPICE decks, datasheets, and lab PDFs."
          actionLabel="Add First Resource"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="lms-table-wrap">
          <table className="lms-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Category</th>
                <th>Type</th>
                <th>Link</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {data.resources.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.title}</strong></td>
                  <td><span className="lms-badge gold">{r.category}</span></td>
                  <td>{r.type}</td>
                  <td>
                    {r.url ? (
                      <a href={r.url} target="_blank" rel="noreferrer" className="lms-btn lms-btn-sm">Open</a>
                    ) : '—'}
                  </td>
                  <td>
                    <button className="lms-icon-btn danger" onClick={() => deleteResource(r.id)}>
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
        open={open}
        onClose={() => setOpen(false)}
        title="Add Lab Resource"
        footer={
          <>
            <button className="lms-btn" onClick={() => setOpen(false)}>Cancel</button>
            <button className="lms-btn lms-btn-primary" onClick={handleSave}>Save</button>
          </>
        }
      >
        <form onSubmit={handleSave} className="lms-form-grid">
          <div className="lms-field full">
            <label>Title *</label>
            <input className="lms-input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="lms-field">
            <label>Category</label>
            <input className="lms-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
          </div>
          <div className="lms-field">
            <label>Type</label>
            <select className="lms-select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option>PDF</option>
              <option>GitHub</option>
              <option>Verilog/SV</option>
              <option>Tcl Script</option>
              <option>Slide Deck</option>
              <option>External Link</option>
            </select>
          </div>
          <div className="lms-field full">
            <label>URL *</label>
            <input className="lms-input" required placeholder="https://..." value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
          </div>
        </form>
      </Modal>
    </div>
  );
};
