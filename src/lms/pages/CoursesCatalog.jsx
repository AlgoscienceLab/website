import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaSearch,
  FaMicrochip,
  FaClock,
  FaLayerGroup,
  FaBookOpen,
  FaStar,
  FaLock,
  FaPlayCircle,
  FaCheckCircle,
  FaEye,
  FaGlobe,
  FaChalkboardTeacher,
  FaExternalLinkAlt,
  FaTag,
} from 'react-icons/fa';
import { useLMS, VLSI_TRACKS, COURSE_LEVELS } from '../context/LMSContext';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import SecureVideoPlayer from '../components/SecureVideoPlayer';

const toEmbedUrl = (url = '') => {
  if (url.includes('youtube.com/watch?v=')) {
    const id = url.split('v=')[1]?.split('&')[0];
    return `https://www.youtube.com/embed/${id}`;
  }
  if (url.includes('youtu.be/')) {
    const id = url.split('youtu.be/')[1]?.split('?')[0];
    return `https://www.youtube.com/embed/${id}`;
  }
  return url;
};

const CoursesCatalog = () => {
  const { data, currentUser, formatMoney, createOrder, addReview, notify } = useLMS();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [track, setTrack] = useState('all');
  const [level, setLevel] = useState('all');
  const [selected, setSelected] = useState(null);
  const [modalTab, setModalTab] = useState('overview'); // overview | curriculum | reviews | enroll
  const [previewLesson, setPreviewLesson] = useState(null);

  // Enrollment state
  const [couponInput, setCouponInput] = useState('');
  const [senderNumber, setSenderNumber] = useState('');
  const [txnId, setTxnId] = useState('');
  const [payNote, setPayNote] = useState('');

  // Review state
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');

  const publishedCourses = data.courses.filter((c) => c.status === 'published');

  const filtered = publishedCourses.filter((c) => {
    const matchSearch =
      !search ||
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      (c.track || '').toLowerCase().includes(search.toLowerCase()) ||
      (c.code || '').toLowerCase().includes(search.toLowerCase());
    const matchTrack = track === 'all' || c.track === track;
    const matchLevel = level === 'all' || c.level === level;
    return matchSearch && matchTrack && matchLevel;
  });

  const getInstructorName = (id) =>
    data.instructors.find((i) => i.id === id)?.name || 'TBA';

  const getStudentName = (id) =>
    data.students.find((s) => s.id === id)?.name || 'Student';

  const getLessonCount = (course) =>
    (course.modules || []).reduce((acc, m) => acc + (m.lessons?.length || 0), 0);

  const getPreviewCount = (course) =>
    (course.modules || []).reduce(
      (acc, m) => acc + (m.lessons || []).filter((l) => l.isPreview).length,
      0
    );

  const getCourseReviews = (courseId) =>
    data.reviews.filter((r) => r.courseId === courseId && r.status === 'approved');

  const getAverageRating = (courseId) => {
    const list = getCourseReviews(courseId);
    if (!list.length) return 0;
    return (list.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / list.length).toFixed(1);
  };

  const isEnrolled = (courseId) => {
    if (!currentUser || currentUser.role !== 'student') return false;
    return data.enrollments.some(
      (e) => e.studentId === currentUser.id && e.courseId === courseId
    );
  };

  const openCourseModal = (course, initialTab = 'overview') => {
    setSelected(course);
    setModalTab(initialTab);
    setPreviewLesson(null);
    setCouponInput('');
    setSenderNumber('');
    setTxnId('');
    setPayNote('');
    setRating(5);
    setReviewText('');
  };

  const getPriceInfo = (course) => {
    const basePrice = Number(course.discountPrice > 0 ? course.discountPrice : course.price) || 0;
    let finalPrice = basePrice;
    let appliedCoupon = null;
    if (couponInput.trim()) {
      const cpn = data.coupons.find(
        (c) => c.code.toUpperCase() === couponInput.trim().toUpperCase() && c.active
      );
      if (cpn) {
        finalPrice =
          cpn.type === 'percent'
            ? Math.max(0, Math.round(basePrice - (basePrice * cpn.value) / 100))
            : Math.max(0, basePrice - cpn.value);
        appliedCoupon = cpn;
      }
    }
    return { basePrice, finalPrice, appliedCoupon };
  };

  const handleEnroll = () => {
    if (!currentUser || currentUser.role !== 'student') {
      notify('Please sign in or sign up as a Student to enroll.', 'info');
      navigate('/auth?mode=student-signup');
      return;
    }
    const { basePrice, finalPrice, appliedCoupon } = getPriceInfo(selected);
    if (finalPrice > 0) {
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
      originalAmount: basePrice,
      amount: finalPrice,
      couponCode: appliedCoupon?.code || '',
      method: finalPrice === 0 ? 'Free/Scholarship' : 'bKash',
      senderNumber: finalPrice === 0 ? '' : senderNumber.trim(),
      transactionId: finalPrice === 0 ? 'FREE' : txnId.trim(),
      note: payNote.trim(),
      status: finalPrice === 0 ? 'approved' : 'pending',
    });

    setSelected(null);
    setCouponInput('');
    setSenderNumber('');
    setTxnId('');
    setPayNote('');
    navigate('/student');
  };

  const handleReviewSubmit = (e) => {
    e.preventDefault();
    if (!currentUser || currentUser.role !== 'student') {
      notify('Sign in as a student to submit a review.', 'info');
      return;
    }
    if (!reviewText.trim()) return;
    addReview({
      courseId: selected.id,
      studentId: currentUser.id,
      rating,
      comment: reviewText.trim(),
    });
    setReviewText('');
    setRating(5);
  };

  return (
    <div className="lms-catalog-page">
      <div className="section-header" style={{ marginBottom: 42 }}>
        <span className="lms-badge gold" style={{ marginBottom: 14 }}>
          <FaMicrochip /> Algo Science Lab Academy
        </span>
        <h1 className="section-title">
          VLSI & Semiconductor <span className="gold-text">Courses</span>
        </h1>
        <p className="section-subtitle">
          Preview syllabus & free lessons before enrolling. Full course access unlocks automatically after enrollment.
        </p>
      </div>

      <div className="lms-panel">
        <div className="lms-toolbar" style={{ marginBottom: 0 }}>
          <div className="lms-search-box">
            <FaSearch />
            <input
              className="lms-input"
              placeholder="Search VLSI courses..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <select
              className="lms-select"
              style={{ width: 'auto', minWidth: 200 }}
              value={track}
              onChange={(e) => setTrack(e.target.value)}
            >
              <option value="all">All VLSI Tracks</option>
              {VLSI_TRACKS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <select
              className="lms-select"
              style={{ width: 'auto', minWidth: 150 }}
              value={level}
              onChange={(e) => setLevel(e.target.value)}
            >
              <option value="all">All Levels</option>
              {COURSE_LEVELS.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FaBookOpen />}
          title="No published VLSI courses yet"
          description="Courses created and published from the Super Admin LMS Panel will appear here automatically."
          actionLabel={currentUser?.role === 'admin' ? 'Create First Course in Admin' : 'Go to Admin Panel'}
          onAction={() => navigate('/admin')}
        />
      ) : (
        <div className="lms-grid-3">
          {filtered.map((course) => {
            const approvedReviews = getCourseReviews(course.id);
            const avg = getAverageRating(course.id);
            const enrolled = isEnrolled(course.id);
            const previews = getPreviewCount(course);
            return (
              <div key={course.id} className="lms-course-card">
                <div
                  className="lms-course-thumb"
                  style={{ cursor: 'pointer' }}
                  onClick={() => openCourseModal(course)}
                >
                  {course.thumbnailUrl ? (
                    <img src={course.thumbnailUrl} alt={course.title} />
                  ) : (
                    <FaMicrochip style={{ fontSize: '2.5rem', color: 'rgba(212,175,55,0.45)' }} />
                  )}
                  <div className="lms-course-thumb-badge" style={{ display: 'flex', gap: 6 }}>
                    <span className="lms-badge gold">{course.level}</span>
                    {enrolled && <span className="lms-badge green">Enrolled</span>}
                  </div>
                </div>
                <div className="lms-course-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--gold-400)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      {course.track}
                    </span>
                    {approvedReviews.length > 0 && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.8rem', color: 'var(--gold-300)' }}>
                        <FaStar /> {avg} ({approvedReviews.length})
                      </span>
                    )}
                  </div>
                  <h3>{course.title}</h3>
                  <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                    {course.subtitle || course.description?.slice(0, 90)}
                  </p>
                  <div className="lms-course-meta">
                    <span><FaClock /> {course.duration || 'Self-paced'}</span>
                    <span><FaLayerGroup /> {getLessonCount(course)} lessons</span>
                    {previews > 0 && (
                      <span style={{ color: '#4ade80' }}><FaEye /> {previews} free preview</span>
                    )}
                  </div>
                  <div className="lms-course-footer">
                    <div>
                      <span className="lms-price">
                        {course.price === 0
                          ? 'FREE'
                          : formatMoney(course.discountPrice > 0 ? course.discountPrice : course.price)}
                      </span>
                      {course.discountPrice > 0 && course.price > course.discountPrice && (
                        <span className="lms-price-strike">{formatMoney(course.price)}</span>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        className="lms-btn lms-btn-outline lms-btn-sm"
                        onClick={() => openCourseModal(course, 'overview')}
                      >
                        <FaEye /> Preview
                      </button>
                      <button
                        className="lms-btn lms-btn-primary lms-btn-sm"
                        onClick={() =>
                          enrolled
                            ? navigate('/student')
                            : openCourseModal(course, 'enroll')
                        }
                      >
                        {enrolled ? 'Open' : 'Enroll'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detailed Course Preview Popup Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title || 'Course Preview'}
        size="large"
        footer={
          selected && (
            <>
              <button className="lms-btn" onClick={() => setSelected(null)}>Close</button>
              {isEnrolled(selected.id) ? (
                <button className="lms-btn lms-btn-success" onClick={() => navigate('/student')}>
                  <FaCheckCircle /> Enrolled · Go to Full Course
                </button>
              ) : modalTab === 'enroll' ? (
                <button className="lms-btn lms-btn-primary" onClick={handleEnroll}>
                  {currentUser?.role === 'student' ? 'Submit Enrollment' : 'Sign Up & Enroll'}
                </button>
              ) : (
                <button className="lms-btn lms-btn-primary" onClick={() => setModalTab('enroll')}>
                  Proceed to Enrollment
                </button>
              )}
            </>
          )
        }
      >
        {selected && (() => {
          const enrolled = isEnrolled(selected.id);
          const approvedReviews = getCourseReviews(selected.id);
          const avg = getAverageRating(selected.id);
          const { basePrice, finalPrice, appliedCoupon } = getPriceInfo(selected);
          const totalEnrolled = data.enrollments.filter((e) => e.courseId === selected.id).length;

          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Header Badges */}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <span className="lms-badge gold">{selected.track}</span>
                <span className="lms-badge blue">{selected.level}</span>
                {selected.code && <span className="lms-badge gray">{selected.code}</span>}
                <span className="lms-badge gray"><FaClock /> {selected.duration || 'Self-paced'}</span>
                <span className="lms-badge gray"><FaGlobe /> {selected.language || 'English / Bengali'}</span>
                <span className="lms-badge gray"><FaChalkboardTeacher /> {getInstructorName(selected.instructorId)}</span>
                {enrolled && <span className="lms-badge green"><FaCheckCircle /> Enrolled</span>}
              </div>

              {/* Popup Tabs */}
              <div className="lms-tabs" style={{ marginBottom: 4 }}>
                <button
                  className={`lms-tab ${modalTab === 'overview' ? 'active' : ''}`}
                  onClick={() => setModalTab('overview')}
                >
                  Overview
                </button>
                <button
                  className={`lms-tab ${modalTab === 'curriculum' ? 'active' : ''}`}
                  onClick={() => setModalTab('curriculum')}
                >
                  Preview Syllabus ({getLessonCount(selected)})
                </button>
                <button
                  className={`lms-tab ${modalTab === 'reviews' ? 'active' : ''}`}
                  onClick={() => setModalTab('reviews')}
                >
                  Reviews ({approvedReviews.length})
                </button>
                {!enrolled && (
                  <button
                    className={`lms-tab ${modalTab === 'enroll' ? 'active' : ''}`}
                    onClick={() => setModalTab('enroll')}
                  >
                    Enroll Now
                  </button>
                )}
              </div>

              {/* TAB: OVERVIEW */}
              {modalTab === 'overview' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {selected.thumbnailUrl && (
                    <img
                      src={selected.thumbnailUrl}
                      alt={selected.title}
                      style={{ width: '100%', maxHeight: 240, objectFit: 'cover', borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)' }}
                    />
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', background: 'rgba(212,175,55,0.08)', border: '1px solid rgba(212,175,55,0.2)', borderRadius: 12, flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <span className="lms-price" style={{ fontSize: '1.35rem' }}>
                        {selected.price === 0 ? 'FREE' : formatMoney(basePrice)}
                      </span>
                      {selected.discountPrice > 0 && selected.price > selected.discountPrice && (
                        <span className="lms-price-strike">{formatMoney(selected.price)}</span>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 14, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                      <span><FaStar color="#ffca28" /> {approvedReviews.length ? `${avg} avg` : 'No ratings yet'}</span>
                      <span>{totalEnrolled} enrolled</span>
                      <span style={{ color: '#4ade80' }}>{getPreviewCount(selected)} free previews</span>
                    </div>
                  </div>
                  <div>
                    <h4 style={{ fontSize: '0.88rem', color: 'var(--gold-300)', marginBottom: 6 }}>About This Course</h4>
                    <p style={{ color: 'var(--text-secondary)', whiteSpace: 'pre-line' }}>
                      {selected.description || selected.subtitle || 'No detailed description provided yet.'}
                    </p>
                  </div>
                  {selected.outcomes && (
                    <div>
                      <h4 style={{ fontSize: '0.88rem', color: 'var(--gold-300)', marginBottom: 6 }}>What You Will Learn</h4>
                      <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', whiteSpace: 'pre-line' }}>{selected.outcomes}</p>
                    </div>
                  )}
                  {selected.prerequisites && (
                    <div>
                      <h4 style={{ fontSize: '0.88rem', color: 'var(--gold-300)', marginBottom: 6 }}>Prerequisites</h4>
                      <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)' }}>{selected.prerequisites}</p>
                    </div>
                  )}
                </div>
              )}

              {/* TAB: CURRICULUM PREVIEW */}
              {modalTab === 'curriculum' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {previewLesson && (
                    <div className="lms-player-stage">
                      <div className="lms-video-frame" style={{ display: 'block', padding: 0 }}>
                        <SecureVideoPlayer url={previewLesson.url} title={previewLesson.title} />
                      </div>
                      <div style={{ padding: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <span className="lms-badge green" style={{ marginRight: 8 }}>Free Preview</span>
                          <strong>{previewLesson.title}</strong>
                        </div>
                        <button className="lms-btn lms-btn-sm" onClick={() => setPreviewLesson(null)}>Close Preview</button>
                      </div>
                    </div>
                  )}

                  {(selected.modules || []).length === 0 ? (
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Syllabus coming soon.</p>
                  ) : (
                    selected.modules.map((m) => (
                      <div key={m.id} className="lms-module-box">
                        <div className="lms-module-head">
                          <span>{m.title}</span>
                          <span className="lms-badge gray">{m.lessons?.length || 0} lessons</span>
                        </div>
                        {(m.lessons || []).map((les) => {
                          const canView = enrolled || les.isPreview;
                          return (
                            <div key={les.id} className="lms-lesson-row" style={{ cursor: canView ? 'pointer' : 'default' }}>
                              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                {canView ? (
                                  <FaPlayCircle color="#4ade80" />
                                ) : (
                                  <FaLock color="var(--text-muted)" />
                                )}
                                <span>{les.title}</span>
                                <span className="lms-badge gray">{les.type}</span>
                              </span>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                {les.duration && <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{les.duration}</span>}
                                {les.isPreview ? (
                                  <button
                                    className="lms-btn lms-btn-success lms-btn-sm"
                                    onClick={() => setPreviewLesson(les)}
                                  >
                                    Preview
                                  </button>
                                ) : enrolled ? (
                                  <button
                                    className="lms-btn lms-btn-outline lms-btn-sm"
                                    onClick={() => navigate('/student')}
                                  >
                                    Open
                                  </button>
                                ) : (
                                  <span className="lms-badge gray">Locked</span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB: REVIEWS */}
              {modalTab === 'reviews' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div style={{ padding: 14, borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <div style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--gold-300)', fontFamily: 'var(--font-display)' }}>
                        <FaStar style={{ marginRight: 6 }} />
                        {approvedReviews.length ? `${avg} / 5.0` : 'No reviews yet'}
                      </div>
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                        Based on {approvedReviews.length} verified student review(s)
                      </div>
                    </div>
                  </div>

                  {approvedReviews.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {approvedReviews.map((rev) => (
                        <div key={rev.id} style={{ padding: 14, borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                            <strong>{getStudentName(rev.studentId)}</strong>
                            <span style={{ color: '#ffca28' }}>{'★'.repeat(rev.rating)}</span>
                          </div>
                          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>{rev.comment}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {enrolled ? (
                    <form onSubmit={handleReviewSubmit} className="lms-panel" style={{ marginBottom: 0 }}>
                      <h4 style={{ fontSize: '0.9rem', marginBottom: 10 }}>Write a Course Review</h4>
                      <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            type="button"
                            key={star}
                            onClick={() => setRating(star)}
                            style={{
                              background: 'none',
                              border: 'none',
                              cursor: 'pointer',
                              fontSize: '1.3rem',
                              color: star <= rating ? '#ffca28' : 'rgba(255,255,255,0.2)',
                            }}
                          >
                            <FaStar />
                          </button>
                        ))}
                      </div>
                      <textarea
                        className="lms-textarea"
                        required
                        placeholder="Share your honest feedback about this VLSI course..."
                        value={reviewText}
                        onChange={(e) => setReviewText(e.target.value)}
                      />
                      <button type="submit" className="lms-btn lms-btn-primary lms-btn-sm" style={{ marginTop: 10 }}>
                        Submit Review
                      </button>
                    </form>
                  ) : (
                    <div className="lms-demo-hint" style={{ marginTop: 0 }}>
                      Only enrolled students can submit a review for this course.
                    </div>
                  )}
                </div>
              )}

              {/* TAB: ENROLLMENT */}
              {modalTab === 'enroll' && !enrolled && (
                <div className="lms-panel" style={{ marginBottom: 0 }}>
                  <h4 style={{ fontSize: '0.95rem', marginBottom: 8 }}>bKash Send Money Payment</h4>
                  <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: 14 }}>
                    {data.settings.paymentInstructions}
                  </p>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', borderRadius: 10, background: 'rgba(212,175,55,0.08)', marginBottom: 14 }}>
                    <span>Total Payable</span>
                    <span className="lms-price">
                      {finalPrice === 0 ? 'FREE' : formatMoney(finalPrice)}
                      {appliedCoupon && (
                        <span className="lms-badge green" style={{ marginLeft: 8 }}>
                          <FaTag /> {appliedCoupon.code} applied
                        </span>
                      )}
                    </span>
                  </div>
                  {finalPrice > 0 && (
                    <>
                      <div style={{ padding: '14px 16px', borderRadius: 12, background: 'rgba(226, 19, 110, 0.1)', border: '1px solid rgba(226, 19, 110, 0.35)', marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                        <div>
                          <div style={{ fontSize: '0.76rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#f472b6', fontWeight: 700 }}>
                            bKash Send Money (Personal)
                          </div>
                          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.15rem', fontWeight: 700, color: '#fff', marginTop: 2 }}>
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
                            Copy Number
                          </button>
                        )}
                      </div>
                      <div className="lms-form-grid">
                        <div className="lms-field">
                          <label>Your bKash Mobile Number *</label>
                          <input
                            className="lms-input"
                            required
                            placeholder="01XXXXXXXXX"
                            value={senderNumber}
                            onChange={(e) => setSenderNumber(e.target.value)}
                          />
                        </div>
                        <div className="lms-field">
                          <label>bKash Transaction ID (TrxID) *</label>
                          <input
                            className="lms-input"
                            required
                            placeholder="e.g. BL71X9K2QA"
                            value={txnId}
                            onChange={(e) => setTxnId(e.target.value)}
                          />
                        </div>
                        <div className="lms-field">
                          <label>Coupon Code (Optional)</label>
                          <input
                            className="lms-input"
                            placeholder="Enter coupon code"
                            value={couponInput}
                            onChange={(e) => setCouponInput(e.target.value)}
                          />
                        </div>
                        <div className="lms-field">
                          <label>Reference / Note (Optional)</label>
                          <input
                            className="lms-input"
                            placeholder="Any extra note for admin"
                            value={payNote}
                            onChange={(e) => setPayNote(e.target.value)}
                          />
                        </div>
                      </div>
                    </>
                  )}
                  {!currentUser && (
                    <div className="lms-demo-hint">
                      Click <strong>Sign Up & Enroll</strong> below to create your student account first.
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })()}
      </Modal>
    </div>
  );
};

export default CoursesCatalog;
