import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaBookOpen,
  FaCheckCircle,
  FaCertificate,
  FaVideo,
  FaTasks,
  FaClipboardList,
  FaPlayCircle,
  FaPrint,
  FaBullhorn,
  FaHeadset,
  FaMoneyBillWave,
  FaPlus,
  FaExternalLinkAlt,
  FaMicrochip,
} from 'react-icons/fa';
import { useLMS, computeCourseProgress } from '../context/LMSContext';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import SecureVideoPlayer from '../components/SecureVideoPlayer';
import CertificateTemplate from '../components/CertificateTemplate';

export const StudentDashboard = ({ onNavigate }) => {
  const { data, currentUser } = useLMS();
  const myEnrollments = data.enrollments.filter((e) => e.studentId === currentUser.id);
  const myCerts = data.certificates.filter((c) => c.studentId === currentUser.id);
  const myAttempts = data.quizAttempts.filter((a) => a.studentId === currentUser.id);
  const avgProgress = myEnrollments.length
    ? Math.round(
        myEnrollments.reduce((s, e) => s + computeCourseProgress(data, e).progress, 0) /
          myEnrollments.length
      )
    : 0;
  const completedLessons = myEnrollments.reduce(
    (s, e) => s + computeCourseProgress(data, e).lessonsDone,
    0
  );

  return (
    <div>
      <div className="lms-panel" style={{ background: 'linear-gradient(135deg, rgba(212,175,55,0.14), rgba(18,22,31,0.9))' }}>
        <h2 style={{ marginBottom: 6 }}>
          Welcome back, <span className="gold-text">{currentUser.name}</span>
        </h2>
        <p style={{ color: 'var(--text-secondary)' }}>
          Track your VLSI course progress, join live classes, take quizzes, and download certificates.
        </p>
      </div>

      <div className="lms-kpi-grid">
        <div className="lms-kpi-card">
          <div className="lms-kpi-top">
            <span className="lms-kpi-label">Enrolled Courses</span>
            <span className="lms-kpi-icon"><FaBookOpen /></span>
          </div>
          <div className="lms-kpi-value">{myEnrollments.length}</div>
          <div className="lms-kpi-foot">{avgProgress}% average progress</div>
        </div>
        <div className="lms-kpi-card">
          <div className="lms-kpi-top">
            <span className="lms-kpi-label">Completed Lessons</span>
            <span className="lms-kpi-icon"><FaCheckCircle /></span>
          </div>
          <div className="lms-kpi-value">{completedLessons}</div>
          <div className="lms-kpi-foot">Across all active courses</div>
        </div>
        <div className="lms-kpi-card">
          <div className="lms-kpi-top">
            <span className="lms-kpi-label">Quiz Attempts</span>
            <span className="lms-kpi-icon"><FaClipboardList /></span>
          </div>
          <div className="lms-kpi-value">{myAttempts.length}</div>
          <div className="lms-kpi-foot">Keep practicing VLSI concepts</div>
        </div>
        <div className="lms-kpi-card">
          <div className="lms-kpi-top">
            <span className="lms-kpi-label">Certificates</span>
            <span className="lms-kpi-icon"><FaCertificate /></span>
          </div>
          <div className="lms-kpi-value">{myCerts.length}</div>
          <div className="lms-kpi-foot">Verified completions</div>
        </div>
      </div>

      <div className="lms-panel">
        <div className="lms-panel-header">
          <h3>Continue Learning</h3>
          <button className="lms-btn lms-btn-outline lms-btn-sm" onClick={() => onNavigate('catalog')}>
            Browse VLSI Courses
          </button>
        </div>
        {myEnrollments.length === 0 ? (
          <EmptyState
            icon={<FaMicrochip />}
            title="You haven't enrolled in any courses yet"
            description="Explore the VLSI course catalog and enroll when courses are published by the academy."
            actionLabel="Browse Course Catalog"
            onAction={() => onNavigate('catalog')}
          />
        ) : (
          <div className="lms-grid-2">
            {myEnrollments.map((en) => {
              const course = data.courses.find((c) => c.id === en.courseId);
              if (!course) return null;
              const stats = computeCourseProgress(data, en);
              return (
                <div key={en.id} className="lms-course-card">
                  <div className="lms-course-body">
                    <span className="lms-badge gold" style={{ alignSelf: 'flex-start' }}>{course.track}</span>
                    <h3 style={{ marginTop: 10 }}>{course.title}</h3>
                    <div className="lms-progress-wrap" style={{ margin: '12px 0 6px' }}>
                      <div className="lms-progress-track">
                        <div className="lms-progress-fill" style={{ width: `${stats.progress}%` }} />
                      </div>
                      <span className="lms-progress-label">{stats.progress}%</span>
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: 12 }}>
                      Lessons {stats.lessonsDone}/{stats.lessonsTotal} · Quizzes {stats.quizzesDone}/{stats.quizzesTotal} · Assignments {stats.assignmentsDone}/{stats.assignmentsTotal}
                    </div>
                    <button
                      className="lms-btn lms-btn-primary lms-btn-sm"
                      onClick={() => onNavigate('my-courses')}
                    >
                      <FaPlayCircle /> Open Course Player
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export const StudentMyCourses = () => {
  const {
    data,
    currentUser,
    toggleLessonComplete,
    submitAssignment,
    recordQuizAttempt,
    issueCertificate,
    notify,
  } = useLMS();
  const myEnrollments = data.enrollments.filter((e) => e.studentId === currentUser.id);
  const [activeEnrollmentId, setActiveEnrollmentId] = useState(null);
  const [activeLesson, setActiveLesson] = useState(null);

  // Inline Quiz & Assignment modals right inside the course player
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizTimeLeft, setQuizTimeLeft] = useState(0);

  const [activeAssignment, setActiveAssignment] = useState(null);
  const [asgLink, setAsgLink] = useState('');
  const [asgContent, setAsgContent] = useState('');

  useEffect(() => {
    if (!activeQuiz || quizTimeLeft <= 0) return;
    const t = setInterval(() => setQuizTimeLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [activeQuiz, quizTimeLeft]);

  const activeEnrollment = myEnrollments.find((e) => e.id === activeEnrollmentId);
  const activeCourse = activeEnrollment
    ? data.courses.find((c) => c.id === activeEnrollment.courseId)
    : null;

  const openPlayer = (en) => {
    setActiveEnrollmentId(en.id);
    const course = data.courses.find((c) => c.id === en.courseId);
    const firstLes = course?.modules?.[0]?.lessons?.[0] || null;
    setActiveLesson(firstLes);
  };

  const handleQuizSubmit = () => {
    if (!activeQuiz) return;
    const qs = activeQuiz.questions || [];
    let correct = 0;
    qs.forEach((q) => {
      if (quizAnswers[q.id] === q.correctIndex) correct += 1;
    });
    const score = qs.length ? Math.round((correct / qs.length) * 100) : 0;
    const passed = score >= (activeQuiz.passPercent || 60);
    recordQuizAttempt({
      quizId: activeQuiz.id,
      studentId: currentUser.id,
      score,
      correct,
      total: qs.length,
      passed,
    });
    notify(
      `Quiz submitted! Score: ${score}% (${passed ? 'Passed — Progress updated!' : 'Below pass score'})`,
      passed ? 'success' : 'info'
    );
    setActiveQuiz(null);
  };

  const handleAssignmentSubmit = (e) => {
    e.preventDefault();
    if (!activeAssignment) return;
    submitAssignment({
      assignmentId: activeAssignment.id,
      studentId: currentUser.id,
      content: asgContent,
      link: asgLink,
    });
    setActiveAssignment(null);
    setAsgLink('');
    setAsgContent('');
  };

  if (activeEnrollment && activeCourse) {
    const completed = activeEnrollment.completedLessons || [];
    const isCompleted = activeLesson && completed.includes(activeLesson.id);
    const stats = computeCourseProgress(data, activeEnrollment);
    const courseQuizzes = data.quizzes.filter((q) => q.courseId === activeCourse.id);
    const courseAssignments = data.assignments.filter((a) => a.courseId === activeCourse.id);

    return (
      <div>
        <div className="lms-panel-header" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div>
            <button className="lms-btn lms-btn-sm" onClick={() => setActiveEnrollmentId(null)} style={{ marginRight: 12 }}>
              ← Back to My Courses
            </button>
            <strong style={{ fontSize: '1.05rem' }}>{activeCourse.title}</strong>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className="lms-badge gold">
              {stats.progress}% Complete ({stats.completedItems}/{stats.totalItems})
            </span>
            {stats.isComplete && (
              <button
                className="lms-btn lms-btn-success lms-btn-sm"
                onClick={() => issueCertificate(currentUser.id, activeCourse.id)}
              >
                <FaCertificate /> Claim Certificate
              </button>
            )}
          </div>
        </div>

        {/* Live Progress Breakdown Bar */}
        <div className="lms-panel" style={{ padding: '14px 18px', marginBottom: 16 }}>
          <div className="lms-progress-wrap" style={{ marginBottom: 8 }}>
            <div className="lms-progress-track">
              <div className="lms-progress-fill" style={{ width: `${stats.progress}%` }} />
            </div>
            <span className="lms-progress-label">{stats.progress}%</span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            <span>Lessons: <strong>{stats.lessonsDone}/{stats.lessonsTotal}</strong></span>
            <span>Quizzes / MCQs: <strong>{stats.quizzesDone}/{stats.quizzesTotal}</strong></span>
            <span>Assignments: <strong>{stats.assignmentsDone}/{stats.assignmentsTotal}</strong></span>
            {!stats.isComplete && (
              <span style={{ color: 'var(--gold-300)' }}>
                Complete 100% of lessons, quizzes & assignments to unlock Certificate.
              </span>
            )}
          </div>
        </div>

        <div className="lms-player-layout">
          <div className="lms-player-stage">
            <div className="lms-video-frame" style={{ display: 'block', padding: 0 }}>
              {activeLesson ? (
                <SecureVideoPlayer url={activeLesson.url} title={activeLesson.title} />
              ) : (
                <div className="svp-empty">
                  Select a lesson from the curriculum sidebar to start learning.
                </div>
              )}
            </div>
            {activeLesson && (
              <div style={{ padding: 22 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <span className="lms-badge gray" style={{ marginBottom: 6 }}>{activeLesson.type}</span>
                    <h3>{activeLesson.title}</h3>
                  </div>
                  <button
                    className={`lms-btn ${isCompleted ? 'lms-btn-success' : 'lms-btn-primary'}`}
                    onClick={() => toggleLessonComplete(activeEnrollment.id, activeLesson.id)}
                  >
                    <FaCheckCircle /> {isCompleted ? 'Completed' : 'Mark Complete'}
                  </button>
                </div>
                {activeLesson.notes && (
                  <p style={{ marginTop: 14, color: 'var(--text-secondary)', whiteSpace: 'pre-line' }}>
                    {activeLesson.notes}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="lms-curriculum-list">
            <h4 style={{ fontSize: '0.88rem', marginBottom: 12, color: 'var(--gold-300)' }}>Course Syllabus</h4>
            {(activeCourse.modules || []).length === 0 ? (
              <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: 14 }}>No modules published yet.</p>
            ) : (
              activeCourse.modules.map((m) => (
                <div key={m.id} className="lms-module-box">
                  <div className="lms-module-head">
                    <span>{m.title}</span>
                  </div>
                  {(m.lessons || []).map((les) => {
                    const done = completed.includes(les.id);
                    return (
                      <div
                        key={les.id}
                        className={`lms-lesson-row ${activeLesson?.id === les.id ? 'active' : ''}`}
                        onClick={() => setActiveLesson(les)}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <FaCheckCircle color={done ? '#4ade80' : 'rgba(255,255,255,0.2)'} />
                          <span>{les.title}</span>
                        </span>
                        <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{les.duration}</span>
                      </div>
                    );
                  })}
                </div>
              ))
            )}

            {/* Linked Quizzes / MCQs inside Course Syllabus */}
            {courseQuizzes.length > 0 && (
              <div className="lms-module-box">
                <div className="lms-module-head">
                  <span><FaClipboardList style={{ marginRight: 6 }} /> Quizzes & MCQs ({stats.quizzesDone}/{stats.quizzesTotal})</span>
                </div>
                {courseQuizzes.map((q) => {
                  const attempts = data.quizAttempts.filter(
                    (a) => a.quizId === q.id && a.studentId === currentUser.id
                  );
                  const passed = attempts.some((a) => a.passed);
                  const best = attempts.length ? Math.max(...attempts.map((a) => a.score)) : null;
                  return (
                    <div
                      key={q.id}
                      className="lms-lesson-row"
                      style={{ cursor: 'pointer' }}
                      onClick={() => {
                        setActiveQuiz(q);
                        setQuizAnswers({});
                        setQuizTimeLeft((q.durationMins || 15) * 60);
                      }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <FaCheckCircle color={passed ? '#4ade80' : 'rgba(255,255,255,0.2)'} />
                        <span>
                          {q.title}{' '}
                          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                            ({q.questions?.length || 0} Qs)
                          </span>
                        </span>
                      </span>
                      <span className={`lms-badge ${passed ? 'green' : (q.questions?.length ? 'gold' : 'amber')}`}>
                        {best !== null ? `${best}%` : (q.questions?.length ? 'Start' : 'View')}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Linked Assignments inside Course Syllabus */}
            {courseAssignments.length > 0 && (
              <div className="lms-module-box">
                <div className="lms-module-head">
                  <span><FaTasks style={{ marginRight: 6 }} /> Assignments ({stats.assignmentsDone}/{stats.assignmentsTotal})</span>
                </div>
                {courseAssignments.map((a) => {
                  const sub = data.submissions.find(
                    (s) => s.assignmentId === a.id && s.studentId === currentUser.id
                  );
                  return (
                    <div
                      key={a.id}
                      className="lms-lesson-row"
                      onClick={() => {
                        setActiveAssignment(a);
                        setAsgLink(sub?.link || '');
                        setAsgContent(sub?.content || '');
                      }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <FaCheckCircle color={sub ? '#4ade80' : 'rgba(255,255,255,0.2)'} />
                        <span>{a.title}</span>
                      </span>
                      <span className={`lms-badge ${sub ? 'green' : 'amber'}`}>
                        {sub ? (sub.marks !== null ? `${sub.marks}/${a.maxMarks}` : 'Submitted') : 'Submit'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Inline Quiz Modal */}
        <Modal
          open={Boolean(activeQuiz)}
          onClose={() => setActiveQuiz(null)}
          title={
            activeQuiz?.questions?.length
              ? `${activeQuiz?.title || ''} · ${Math.floor(quizTimeLeft / 60)}:${String(quizTimeLeft % 60).padStart(2, '0')}`
              : `${activeQuiz?.title || 'Quiz'}`
          }
          size="large"
          footer={
            <>
              <button className="lms-btn" onClick={() => setActiveQuiz(null)}>Close</button>
              {activeQuiz?.questions?.length > 0 && (
                <button className="lms-btn lms-btn-primary" onClick={handleQuizSubmit}>Submit Quiz</button>
              )}
            </>
          }
        >
          {activeQuiz && (
            (activeQuiz.questions || []).length === 0 ? (
              <EmptyState
                icon={<FaClipboardList />}
                title="No MCQ questions added yet"
                description="This quiz has been created, but the instructor/admin has not added any MCQ questions yet. Please check back once questions are added."
              />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  Pass score: <strong style={{ color: 'var(--gold-300)' }}>{activeQuiz.passPercent || 60}%</strong> · Total questions: <strong>{activeQuiz.questions.length}</strong>
                </div>
                {activeQuiz.questions.map((q, idx) => (
                  <div key={q.id} style={{ padding: 14, background: 'rgba(255,255,255,0.03)', borderRadius: 12 }}>
                    <div style={{ fontWeight: 700, marginBottom: 10 }}>Q{idx + 1}. {q.text}</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {q.options.map((opt, oi) => (
                        <label key={oi} className="lms-checkbox-row">
                          <input
                            type="radio"
                            name={`inline_${q.id}`}
                            checked={quizAnswers[q.id] === oi}
                            onChange={() => setQuizAnswers({ ...quizAnswers, [q.id]: oi })}
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )
          )}
        </Modal>

        {/* Inline Assignment Modal */}
        <Modal
          open={Boolean(activeAssignment)}
          onClose={() => setActiveAssignment(null)}
          title={`Assignment · ${activeAssignment?.title || ''}`}
          footer={
            <>
              <button className="lms-btn" onClick={() => setActiveAssignment(null)}>Cancel</button>
              <button className="lms-btn lms-btn-primary" onClick={handleAssignmentSubmit}>Submit Work</button>
            </>
          }
        >
          {activeAssignment && (
            <form onSubmit={handleAssignmentSubmit} className="lms-form-grid">
              {activeAssignment.instructions && (
                <div className="lms-field full">
                  <label>Instructions</label>
                  <div style={{ padding: 12, borderRadius: 10, background: 'rgba(255,255,255,0.03)', color: 'var(--text-secondary)', whiteSpace: 'pre-line' }}>
                    {activeAssignment.instructions}
                  </div>
                </div>
              )}
              <div className="lms-field full">
                <label>GitHub / Google Drive Link</label>
                <input className="lms-input" placeholder="https://github.com/..." value={asgLink} onChange={(e) => setAsgLink(e.target.value)} />
              </div>
              <div className="lms-field full">
                <label>Solution Notes</label>
                <textarea className="lms-textarea" value={asgContent} onChange={(e) => setAsgContent(e.target.value)} />
              </div>
            </form>
          )}
        </Modal>
      </div>
    );
  }

  return (
    <div className="lms-panel">
      <div className="lms-panel-header">
        <h3>My Enrolled Courses</h3>
      </div>
      {myEnrollments.length === 0 ? (
        <EmptyState
          icon={<FaBookOpen />}
          title="No enrolled courses yet"
          description="Once your enrollment is approved by admin (or instant enrollment is enabled), your courses will show up here."
        />
      ) : (
        <div className="lms-grid-3">
          {myEnrollments.map((en) => {
            const c = data.courses.find((item) => item.id === en.courseId);
            if (!c) return null;
            const stats = computeCourseProgress(data, en);
            return (
              <div key={en.id} className="lms-course-card">
                <div className="lms-course-thumb">
                  <FaMicrochip style={{ fontSize: '2.4rem', color: 'rgba(212,175,55,0.5)' }} />
                  <div className="lms-course-thumb-badge">
                    <span className="lms-badge gold">{c.level}</span>
                  </div>
                </div>
                <div className="lms-course-body">
                  <h3>{c.title}</h3>
                  <div className="lms-progress-wrap" style={{ margin: '10px 0 6px' }}>
                    <div className="lms-progress-track">
                      <div className="lms-progress-fill" style={{ width: `${stats.progress}%` }} />
                    </div>
                    <span className="lms-progress-label">{stats.progress}%</span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 12 }}>
                    Lessons {stats.lessonsDone}/{stats.lessonsTotal} · Quizzes {stats.quizzesDone}/{stats.quizzesTotal} · Assignments {stats.assignmentsDone}/{stats.assignmentsTotal}
                  </div>
                  <button className="lms-btn lms-btn-primary lms-btn-sm" onClick={() => openPlayer(en)}>
                    <FaPlayCircle /> Start / Resume
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const StudentCatalog = () => {
  const navigate = useNavigate();
  const { data, currentUser, formatMoney, createOrder, notify } = useLMS();
  const [selected, setSelected] = useState(null);
  const [senderNumber, setSenderNumber] = useState('');
  const [txnId, setTxnId] = useState('');
  const [payNote, setPayNote] = useState('');
  const [coupon, setCoupon] = useState('');

  const published = data.courses.filter((c) => c.status === 'published');
  const enrolledIds = data.enrollments.filter((e) => e.studentId === currentUser.id).map((e) => e.courseId);

  const handleEnroll = () => {
    const base = Number(selected.discountPrice > 0 ? selected.discountPrice : selected.price) || 0;
    let amount = base;
    if (coupon.trim()) {
      const found = data.coupons.find((c) => c.code === coupon.trim().toUpperCase() && c.active);
      if (found) {
        amount = found.type === 'percent' ? Math.max(0, Math.round(base - (base * found.value) / 100)) : Math.max(0, base - found.value);
      }
    }
    if (amount > 0) {
      if (!senderNumber.trim()) {
        notify('Please enter your bKash mobile number.', 'error');
        return;
      }
      if (!txnId.trim()) {
        notify('Please enter the bKash Transaction ID (TrxID).', 'error');
        return;
      }
    }
    createOrder({
      studentId: currentUser.id,
      courseId: selected.id,
      originalAmount: base,
      amount,
      couponCode: coupon.trim().toUpperCase(),
      method: amount === 0 ? 'Free/Scholarship' : 'bKash',
      senderNumber: amount === 0 ? '' : senderNumber.trim(),
      transactionId: amount === 0 ? 'FREE' : txnId.trim(),
      note: payNote.trim(),
      status: amount === 0 ? 'approved' : 'pending',
    });
    setSelected(null);
    setSenderNumber('');
    setTxnId('');
    setPayNote('');
    setCoupon('');
  };

  return (
    <div className="lms-panel">
      <div className="lms-panel-header">
        <h3>Available VLSI Courses</h3>
        <button className="lms-btn lms-btn-sm" onClick={() => navigate('/courses')}>
          Open Public Catalog
        </button>
      </div>
      {published.length === 0 ? (
        <EmptyState
          icon={<FaBookOpen />}
          title="No published courses available yet"
          description="Check back soon — new VLSI courses published by the admin will appear here automatically."
        />
      ) : (
        <div className="lms-grid-3">
          {published.map((c) => {
            const isEnrolled = enrolledIds.includes(c.id);
            return (
              <div key={c.id} className="lms-course-card">
                <div className="lms-course-body">
                  <span className="lms-badge gold" style={{ alignSelf: 'flex-start' }}>{c.track}</span>
                  <h3>{c.title}</h3>
                  <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>{c.subtitle}</p>
                  <div className="lms-course-footer" style={{ marginTop: 14 }}>
                    <span className="lms-price">
                      {c.price === 0 ? 'FREE' : formatMoney(c.discountPrice > 0 ? c.discountPrice : c.price)}
                    </span>
                    {isEnrolled ? (
                      <span className="lms-badge green">Enrolled</span>
                    ) : (
                      <button className="lms-btn lms-btn-primary lms-btn-sm" onClick={() => setSelected(c)}>
                        Enroll Now
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Enroll · ${selected?.title || ''}`}
        footer={
          <>
            <button className="lms-btn" onClick={() => setSelected(null)}>Cancel</button>
            <button className="lms-btn lms-btn-primary" onClick={handleEnroll}>Confirm Enrollment</button>
          </>
        }
      >
        {selected && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              {data.settings.paymentInstructions}
            </p>
            <div style={{ padding: '14px 16px', borderRadius: 12, background: 'rgba(226, 19, 110, 0.1)', border: '1px solid rgba(226, 19, 110, 0.35)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <div style={{ fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#f472b6', fontWeight: 700 }}>
                  bKash Send Money (Personal)
                </div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.1rem', fontWeight: 700, color: '#fff', marginTop: 2 }}>
                  {data.settings.bkashNumber || 'Admin will add bKash number in Settings'}
                </div>
              </div>
              {data.settings.bkashNumber && (
                <button
                  type="button"
                  className="lms-btn lms-btn-sm lms-btn-outline"
                  onClick={() => {
                    navigator.clipboard?.writeText(data.settings.bkashNumber);
                    notify('bKash number copied!');
                  }}
                >
                  Copy
                </button>
              )}
            </div>
            <div className="lms-form-grid">
              <div className="lms-field">
                <label>Your bKash Mobile Number *</label>
                <input className="lms-input" value={senderNumber} onChange={(e) => setSenderNumber(e.target.value)} placeholder="01XXXXXXXXX" />
              </div>
              <div className="lms-field">
                <label>bKash Transaction ID (TrxID) *</label>
                <input className="lms-input" value={txnId} onChange={(e) => setTxnId(e.target.value)} placeholder="e.g. BL71X9K2QA" />
              </div>
              <div className="lms-field">
                <label>Coupon Code (Optional)</label>
                <input className="lms-input" value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="Enter coupon code if any" />
              </div>
              <div className="lms-field">
                <label>Reference / Note (Optional)</label>
                <input className="lms-input" value={payNote} onChange={(e) => setPayNote(e.target.value)} placeholder="Any extra note" />
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export const StudentLiveClasses = () => {
  const navigate = useNavigate();
  const { data, currentUser } = useLMS();
  const enrolledIds = data.enrollments.filter((e) => e.studentId === currentUser.id).map((e) => e.courseId);
  const sessions = data.liveClasses.filter((l) => enrolledIds.includes(l.courseId));
  const [recordingSession, setRecordingSession] = useState(null);

  const canStudentJoin = (session) => {
    if (session.status === 'live') return true;
    if (session.status === 'completed' || session.status === 'cancelled') return false;
    // Scheduled: open once scheduled date & time arrives
    if (session.status === 'scheduled' && session.date) {
      const timeStr = session.time || '00:00';
      const target = new Date(`${session.date}T${timeStr}`);
      if (!isNaN(target.getTime())) {
        return Date.now() >= target.getTime();
      }
    }
    return false;
  };

  return (
    <div className="lms-panel">
      <div className="lms-panel-header"><h3>Live Classes (Built-in Studio)</h3></div>
      {sessions.length === 0 ? (
        <EmptyState
          icon={<FaVideo />}
          title="No upcoming live classes"
          description="Live classes scheduled for your enrolled courses will appear here. Join directly inside Algo Science Lab."
        />
      ) : (
        <div className="lms-table-wrap">
          <table className="lms-table">
            <thead>
              <tr><th>Title</th><th>Schedule</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              {sessions.map((l) => {
                const joinable = canStudentJoin(l);
                const badgeClass =
                  l.status === 'live'
                    ? 'red'
                    : l.status === 'completed'
                    ? 'green'
                    : l.status === 'cancelled'
                    ? 'gray'
                    : 'gold';

                return (
                  <tr key={l.id}>
                    <td>
                      <strong>{l.title}</strong>
                      {l.notes && (
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 2 }}>
                          {l.notes.slice(0, 60)}
                        </div>
                      )}
                    </td>
                    <td>{l.date || 'TBA'} · {l.time || 'TBA'}</td>
                    <td>
                      <span className={`lms-badge ${badgeClass}`}>
                        {l.status === 'live'
                          ? 'LIVE NOW'
                          : l.status === 'completed'
                          ? 'COMPLETED'
                          : l.status === 'cancelled'
                          ? 'CANCELLED'
                          : 'SCHEDULED'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {joinable && (
                          <button
                            className="lms-btn lms-btn-primary lms-btn-sm"
                            onClick={() => navigate(`/live/${l.id}`)}
                          >
                            <FaVideo /> Join Live Room
                          </button>
                        )}
                        {l.status === 'scheduled' && !joinable && (
                          <span className="lms-badge gray">Opens at Scheduled Time</span>
                        )}
                        {l.status === 'completed' && !l.recordingUrl && (
                          <span className="lms-badge green">Class Completed</span>
                        )}
                        {l.status === 'cancelled' && (
                          <span className="lms-badge red">Cancelled</span>
                        )}
                        {l.recordingUrl && (
                          <button
                            className="lms-btn lms-btn-outline lms-btn-sm"
                            onClick={() => setRecordingSession(l)}
                          >
                            <FaPlayCircle /> Watch Recording
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Recording Player Modal (uses SecureVideoPlayer for unlisted YouTube links!) */}
      <Modal
        open={Boolean(recordingSession)}
        onClose={() => setRecordingSession(null)}
        title={`Recording · ${recordingSession?.title || ''}`}
        size="large"
        footer={
          <button className="lms-btn lms-btn-primary" onClick={() => setRecordingSession(null)}>
            Close
          </button>
        }
      >
        {recordingSession && (
          <div className="lms-player-stage">
            <SecureVideoPlayer
              url={recordingSession.recordingUrl}
              title={recordingSession.title}
            />
          </div>
        )}
      </Modal>
    </div>
  );
};

export const StudentAssignments = () => {
  const { data, currentUser, submitAssignment } = useLMS();
  const enrolledIds = data.enrollments.filter((e) => e.studentId === currentUser.id).map((e) => e.courseId);
  const list = data.assignments.filter((a) => enrolledIds.includes(a.courseId));
  const [active, setActive] = useState(null);
  const [content, setContent] = useState('');
  const [link, setLink] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    submitAssignment({ assignmentId: active.id, studentId: currentUser.id, content, link });
    setActive(null);
    setContent('');
    setLink('');
  };

  return (
    <div className="lms-panel">
      <div className="lms-panel-header"><h3>Assignments</h3></div>
      {list.length === 0 ? (
        <EmptyState
          icon={<FaTasks />}
          title="No assignments yet"
          description="Assignments posted for your enrolled VLSI courses will appear here."
        />
      ) : (
        <div className="lms-table-wrap">
          <table className="lms-table">
            <thead>
              <tr><th>Title</th><th>Due Date</th><th>Max Marks</th><th>My Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              {list.map((a) => {
                const sub = data.submissions.find((s) => s.assignmentId === a.id && s.studentId === currentUser.id);
                return (
                  <tr key={a.id}>
                    <td><strong>{a.title}</strong></td>
                    <td>{a.dueDate || '—'}</td>
                    <td>{a.maxMarks}</td>
                    <td>
                      {sub ? (
                        <span className={`lms-badge ${sub.status === 'graded' ? 'green' : 'blue'}`}>
                          {sub.status}{sub.marks !== null ? ` (${sub.marks})` : ''}
                        </span>
                      ) : <span className="lms-badge gray">Pending</span>}
                    </td>
                    <td>
                      <button className="lms-btn lms-btn-sm lms-btn-primary" onClick={() => setActive(a)}>
                        {sub ? 'Resubmit' : 'Submit'}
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
        open={Boolean(active)}
        onClose={() => setActive(null)}
        title={`Submit · ${active?.title || ''}`}
        footer={
          <>
            <button className="lms-btn" onClick={() => setActive(null)}>Cancel</button>
            <button className="lms-btn lms-btn-primary" onClick={handleSubmit}>Submit Work</button>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="lms-form-grid">
          <div className="lms-field full">
            <label>GitHub / Google Drive Link</label>
            <input className="lms-input" placeholder="https://github.com/..." value={link} onChange={(e) => setLink(e.target.value)} />
          </div>
          <div className="lms-field full">
            <label>Solution Notes</label>
            <textarea className="lms-textarea" value={content} onChange={(e) => setContent(e.target.value)} />
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const StudentQuizzes = () => {
  const { data, currentUser, recordQuizAttempt, notify } = useLMS();
  const enrolledIds = data.enrollments.filter((e) => e.studentId === currentUser.id).map((e) => e.courseId);
  const quizzes = data.quizzes.filter((q) => enrolledIds.includes(q.courseId));
  const [taking, setTaking] = useState(null);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(0);

  useEffect(() => {
    if (!taking || timeLeft <= 0) return;
    const t = setInterval(() => setTimeLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [taking, timeLeft]);

  const startQuiz = (q) => {
    setTaking(q);
    setAnswers({});
    setTimeLeft((q.durationMins || 15) * 60);
  };

  const submitQuiz = () => {
    const questions = taking.questions || [];
    let correct = 0;
    questions.forEach((q) => {
      if (answers[q.id] === q.correctIndex) correct += 1;
    });
    const score = questions.length ? Math.round((correct / questions.length) * 100) : 0;
    const passed = score >= (taking.passPercent || 60);
    recordQuizAttempt({
      quizId: taking.id,
      studentId: currentUser.id,
      score,
      correct,
      total: questions.length,
      passed,
    });
    notify(`Quiz submitted! Score: ${score}% (${passed ? 'Passed' : 'Needs Review'})`, passed ? 'success' : 'info');
    setTaking(null);
  };

  return (
    <div className="lms-panel">
      <div className="lms-panel-header"><h3>Quizzes & Assessments</h3></div>
      {quizzes.length === 0 ? (
        <EmptyState
          icon={<FaClipboardList />}
          title="No quizzes available yet"
          description="Quizzes assigned to your enrolled VLSI courses will appear here."
        />
      ) : (
        <div className="lms-table-wrap">
          <table className="lms-table">
            <thead>
              <tr><th>Quiz</th><th>Questions</th><th>Duration</th><th>Best Score</th><th>Action</th></tr>
            </thead>
            <tbody>
              {quizzes.map((q) => {
                const attempts = data.quizAttempts.filter((a) => a.quizId === q.id && a.studentId === currentUser.id);
                const best = attempts.length ? Math.max(...attempts.map((a) => a.score)) : null;
                return (
                  <tr key={q.id}>
                    <td><strong>{q.title}</strong></td>
                    <td>{q.questions?.length || 0}</td>
                    <td>{q.durationMins} min</td>
                    <td>{best !== null ? <span className="lms-badge gold">{best}%</span> : '—'}</td>
                    <td>
                      <button
                        className="lms-btn lms-btn-sm lms-btn-primary"
                        onClick={() => startQuiz(q)}
                      >
                        {q.questions?.length ? 'Start Quiz' : 'Open Quiz'}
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
        open={Boolean(taking)}
        onClose={() => setTaking(null)}
        title={
          taking?.questions?.length
            ? `${taking?.title || ''} · ${Math.floor(timeLeft / 60)}:${String(timeLeft % 60).padStart(2, '0')}`
            : `${taking?.title || 'Quiz'}`
        }
        size="large"
        footer={
          <>
            <button className="lms-btn" onClick={() => setTaking(null)}>Close</button>
            {taking?.questions?.length > 0 && (
              <button className="lms-btn lms-btn-primary" onClick={submitQuiz}>Submit Quiz</button>
            )}
          </>
        }
      >
        {taking && (
          (taking.questions || []).length === 0 ? (
            <EmptyState
              icon={<FaClipboardList />}
              title="No MCQ questions added yet"
              description="This quiz has been created, but the instructor/admin has not added any MCQ questions yet. Please check back once questions are added."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {taking.questions.map((q, idx) => (
                <div key={q.id} style={{ padding: 14, background: 'rgba(255,255,255,0.03)', borderRadius: 12 }}>
                  <div style={{ fontWeight: 700, marginBottom: 10 }}>Q{idx + 1}. {q.text}</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {q.options.map((opt, oi) => (
                      <label key={oi} className="lms-checkbox-row">
                        <input
                          type="radio"
                          name={q.id}
                          checked={answers[q.id] === oi}
                          onChange={() => setAnswers({ ...answers, [q.id]: oi })}
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </Modal>
    </div>
  );
};

export const StudentCertificates = () => {
  const { data, currentUser } = useLMS();
  const certs = data.certificates.filter((c) => {
    if (c.studentId !== currentUser.id) return false;
    const enr = data.enrollments.find(
      (e) => e.studentId === currentUser.id && e.courseId === c.courseId
    );
    return computeCourseProgress(data, enr).isComplete;
  });
  const [preview, setPreview] = useState(null);
  const courseName = (id) => data.courses.find((c) => c.id === id)?.title || 'Course';

  return (
    <div className="lms-panel">
      <div className="lms-panel-header"><h3>My Certificates</h3></div>
      {certs.length === 0 ? (
        <EmptyState
          icon={<FaCertificate />}
          title="No certificates earned yet"
          description="Complete 100% of a course to claim your verified Algo Science Lab VLSI certificate."
        />
      ) : (
        <div className="lms-grid-2">
          {certs.map((c) => (
            <div key={c.id} className="lms-course-card">
              <div className="lms-course-body">
                <span className="lms-badge gold" style={{ alignSelf: 'flex-start' }}>{c.certificateNo}</span>
                <h3>{courseName(c.courseId)}</h3>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  Issued on {new Date(c.issuedAt).toLocaleDateString()}
                </p>
                <button className="lms-btn lms-btn-primary lms-btn-sm" style={{ marginTop: 12 }} onClick={() => setPreview(c)}>
                  <FaPrint /> View & Print
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        title="Certificate"
        size="large"
        footer={
          <>
            <button className="lms-btn" onClick={() => setPreview(null)}>Close</button>
            <button className="lms-btn lms-btn-primary" onClick={() => window.print()}>Print / Save PDF</button>
          </>
        }
      >
        {preview && (() => {
          const courseObj = data.courses.find((c) => c.id === preview.courseId);
          const instObj = data.instructors.find((i) => i.id === courseObj?.instructorId);
          const courseQuizIds = data.quizzes.filter((q) => q.courseId === preview.courseId).map((q) => q.id);
          const attempts = data.quizAttempts.filter((a) => a.studentId === currentUser.id && courseQuizIds.includes(a.quizId));
          const quizAvg = attempts.length
            ? Math.round(attempts.reduce((s, a) => s + (a.score || 0), 0) / attempts.length)
            : null;
          return (
            <CertificateTemplate
              certificateNo={preview.certificateNo}
              studentName={currentUser.name}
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

export const StudentPayments = () => {
  const { data, currentUser, formatMoney } = useLMS();
  const orders = data.orders.filter((o) => o.studentId === currentUser.id);
  const courseName = (id) => data.courses.find((c) => c.id === id)?.title || '—';

  return (
    <div className="lms-panel">
      <div className="lms-panel-header"><h3>Orders & Payment History</h3></div>
      {orders.length === 0 ? (
        <EmptyState icon={<FaMoneyBillWave />} title="No orders yet" description="Your course enrollment orders will appear here." />
      ) : (
        <div className="lms-table-wrap">
          <table className="lms-table">
            <thead>
              <tr><th>Course</th><th>Amount</th><th>bKash Number</th><th>TrxID</th><th>Status</th></tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td><strong>{courseName(o.courseId)}</strong></td>
                  <td>{formatMoney(o.amount)}</td>
                  <td style={{ fontFamily: 'var(--font-mono)' }}>{o.senderNumber || '—'}</td>
                  <td style={{ fontFamily: 'var(--font-mono)' }}>{o.transactionId || '—'}</td>
                  <td><span className={`lms-badge ${o.status === 'approved' ? 'green' : o.status === 'rejected' ? 'red' : 'amber'}`}>{o.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export const StudentAnnouncements = () => {
  const { data } = useLMS();
  return (
    <div className="lms-panel">
      <div className="lms-panel-header"><h3>Notices & Announcements</h3></div>
      {data.announcements.length === 0 ? (
        <EmptyState icon={<FaBullhorn />} title="No notices yet" description="Academy updates and schedule notices will appear here." />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {data.announcements.map((a) => (
            <div key={a.id} style={{ padding: 16, borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
              <span className="lms-badge gold" style={{ marginRight: 8 }}>{a.priority}</span>
              <strong>{a.title}</strong>
              <p style={{ marginTop: 8, color: 'var(--text-secondary)' }}>{a.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const StudentSupport = () => {
  const { data, currentUser, createTicket, replyTicket } = useLMS();
  const tickets = data.tickets.filter((t) => t.studentId === currentUser.id);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ subject: '', message: '' });
  const [selectedId, setSelectedId] = useState(null);
  const [reply, setReply] = useState('');
  const selected = tickets.find((t) => t.id === selectedId);

  const handleCreate = (e) => {
    e.preventDefault();
    createTicket({ studentId: currentUser.id, subject: form.subject, message: form.message });
    setOpen(false);
    setForm({ subject: '', message: '' });
  };

  return (
    <div className="lms-panel">
      <div className="lms-panel-header">
        <h3>Support Tickets</h3>
        <button className="lms-btn lms-btn-primary" onClick={() => setOpen(true)}>
          <FaPlus /> New Ticket
        </button>
      </div>
      {tickets.length === 0 ? (
        <EmptyState
          icon={<FaHeadset />}
          title="No support tickets"
          description="Need help with a course, lab setup, or payment? Open a support ticket."
          actionLabel="Create Ticket"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="lms-table-wrap">
          <table className="lms-table">
            <thead><tr><th>Subject</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {tickets.map((t) => (
                <tr key={t.id}>
                  <td><strong>{t.subject}</strong></td>
                  <td><span className={`lms-badge ${t.status === 'resolved' ? 'green' : 'amber'}`}>{t.status}</span></td>
                  <td><button className="lms-btn lms-btn-sm" onClick={() => setSelectedId(t.id)}>View Thread</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Create Support Ticket" footer={<><button className="lms-btn" onClick={() => setOpen(false)}>Cancel</button><button className="lms-btn lms-btn-primary" onClick={handleCreate}>Submit</button></>}>
        <form onSubmit={handleCreate} className="lms-form-grid">
          <div className="lms-field full"><label>Subject *</label><input className="lms-input" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></div>
          <div className="lms-field full"><label>Message *</label><textarea className="lms-textarea" required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></div>
        </form>
      </Modal>

      <Modal open={Boolean(selected)} onClose={() => setSelectedId(null)} title={selected?.subject || 'Ticket'}>
        {selected && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {selected.messages.map((m) => (
              <div key={m.id} style={{ padding: 10, borderRadius: 10, background: 'rgba(255,255,255,0.04)' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--gold-300)' }}>{m.senderName}</div>
                <div>{m.text}</div>
              </div>
            ))}
            <form onSubmit={(e) => { e.preventDefault(); if (reply.trim()) { replyTicket(selected.id, reply.trim(), 'student'); setReply(''); } }} style={{ display: 'flex', gap: 8 }}>
              <input className="lms-input" placeholder="Reply..." value={reply} onChange={(e) => setReply(e.target.value)} />
              <button className="lms-btn lms-btn-primary" type="submit">Send</button>
            </form>
          </div>
        )}
      </Modal>
    </div>
  );
};

export const StudentProfile = () => {
  const { data, currentUser, updateStudent } = useLMS();
  const student = data.students.find((s) => s.id === currentUser.id) || currentUser;
  const [form, setForm] = useState({
    name: student.name || '',
    phone: student.phone || '',
    institution: student.institution || '',
    background: student.background || '',
  });

  const handleSave = (e) => {
    e.preventDefault();
    updateStudent(currentUser.id, form);
  };

  return (
    <form onSubmit={handleSave} className="lms-panel">
      <div className="lms-panel-header">
        <h3>My Profile</h3>
        <button type="submit" className="lms-btn lms-btn-primary">Save Profile</button>
      </div>
      <div className="lms-form-grid">
        <div className="lms-field"><label>Full Name</label><input className="lms-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
        <div className="lms-field"><label>Email (read-only)</label><input className="lms-input" value={currentUser.email} disabled /></div>
        <div className="lms-field"><label>Phone</label><input className="lms-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
        <div className="lms-field"><label>University / Company</label><input className="lms-input" value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} /></div>
        <div className="lms-field full"><label>VLSI Interest / Track</label><input className="lms-input" value={form.background} onChange={(e) => setForm({ ...form, background: e.target.value })} /></div>
      </div>
    </form>
  );
};
