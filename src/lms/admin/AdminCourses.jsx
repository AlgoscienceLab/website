import React, { useState } from 'react';
import {
  FaPlus,
  FaSearch,
  FaEdit,
  FaTrash,
  FaListUl,
  FaBookOpen,
  FaEye,
  FaCheck,
  FaLock,
  FaUnlock,
  FaStar,
  FaClock,
  FaGlobe,
} from 'react-icons/fa';
import { useLMS, VLSI_TRACKS, COURSE_LEVELS, LESSON_TYPES } from '../context/LMSContext';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';

const emptyForm = {
  title: '',
  subtitle: '',
  code: '',
  track: VLSI_TRACKS[0],
  level: 'Beginner',
  instructorId: '',
  price: 0,
  discountPrice: 0,
  duration: '',
  language: 'English / Bengali',
  thumbnailUrl: '',
  prerequisites: '',
  outcomes: '',
  description: '',
  status: 'published',
  featured: false,
};

const AdminCourses = () => {
  const {
    data,
    formatMoney,
    addCourse,
    updateCourse,
    deleteCourse,
    addModule,
    updateModule,
    deleteModule,
    addLesson,
    updateLesson,
    deleteLesson,
    toggleLessonPreview,
  } = useLMS();

  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [previewCourseId, setPreviewCourseId] = useState(null);

  const previewCourse = data.courses.find((c) => c.id === previewCourseId);

  // Curriculum Builder State
  const [curriculumCourseId, setCurriculumCourseId] = useState(null);
  const [newModTitle, setNewModTitle] = useState('');
  const [editingModId, setEditingModId] = useState(null);
  const [editingModTitle, setEditingModTitle] = useState('');
  const [editingLessonTarget, setEditingLessonTarget] = useState(null); // { moduleId, lessonId }
  const [lessonForm, setLessonForm] = useState({
    moduleId: '',
    title: '',
    type: 'video',
    duration: '',
    url: '',
    notes: '',
    resourceUrl: '',
    isPreview: false,
  });

  const curriculumCourse = data.courses.find((c) => c.id === curriculumCourseId);

  const filtered = data.courses.filter((c) => {
    const matchQ =
      !search ||
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      (c.code || '').toLowerCase().includes(search.toLowerCase()) ||
      (c.track || '').toLowerCase().includes(search.toLowerCase());
    const matchS = filterStatus === 'all' || c.status === filterStatus;
    return matchQ && matchS;
  });

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (course) => {
    setEditingId(course.id);
    setForm({ ...emptyForm, ...course });
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const payload = {
      ...form,
      price: Number(form.price) || 0,
      discountPrice: Number(form.discountPrice) || 0,
    };
    if (editingId) {
      updateCourse(editingId, payload);
    } else {
      addCourse(payload);
    }
    setModalOpen(false);
  };

  const handleAddModule = (e) => {
    e.preventDefault();
    if (!newModTitle.trim() || !curriculumCourseId) return;
    addModule(curriculumCourseId, newModTitle.trim());
    setNewModTitle('');
  };

  const resetLessonForm = (fallbackModId = '') => {
    setEditingLessonTarget(null);
    setLessonForm({
      moduleId: fallbackModId,
      title: '',
      type: 'video',
      duration: '',
      url: '',
      notes: '',
      resourceUrl: '',
      isPreview: false,
    });
  };

  const handleSaveModuleRename = (e) => {
    e.preventDefault();
    if (!editingModId || !editingModTitle.trim() || !curriculumCourseId) return;
    updateModule(curriculumCourseId, editingModId, editingModTitle.trim());
    setEditingModId(null);
    setEditingModTitle('');
  };

  const startEditLesson = (moduleId, lesson) => {
    setEditingLessonTarget({ moduleId, lessonId: lesson.id });
    setLessonForm({
      moduleId,
      title: lesson.title || '',
      type: lesson.type || 'video',
      duration: lesson.duration || '',
      url: lesson.url || '',
      notes: lesson.notes || '',
      resourceUrl: lesson.resourceUrl || '',
      isPreview: Boolean(lesson.isPreview),
    });
  };

  const handleAddLesson = (e) => {
    e.preventDefault();
    if (!lessonForm.moduleId || !lessonForm.title.trim()) return;
    if (editingLessonTarget) {
      updateLesson(
        curriculumCourseId,
        editingLessonTarget.moduleId,
        editingLessonTarget.lessonId,
        lessonForm
      );
      resetLessonForm(lessonForm.moduleId);
      return;
    }
    addLesson(curriculumCourseId, lessonForm.moduleId, lessonForm);
    resetLessonForm(lessonForm.moduleId);
  };

  return (
    <div>
      <div className="lms-panel">
        <div className="lms-toolbar">
          <div className="lms-search-box">
            <FaSearch />
            <input
              className="lms-input"
              placeholder="Search courses by title, code, track..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <select
              className="lms-select"
              style={{ width: 'auto', minWidth: 150 }}
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="all">All Status</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
            <button className="lms-btn lms-btn-primary" onClick={openCreate}>
              <FaPlus /> New VLSI Course
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<FaBookOpen />}
            title="No courses created yet"
            description="Create your first VLSI course (e.g. RTL Design with Verilog, UVM Verification, Physical Design, STA) and build its curriculum modules."
            actionLabel="Create First Course"
            onAction={openCreate}
          />
        ) : (
          <div className="lms-table-wrap">
            <table className="lms-table">
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Track / Level</th>
                  <th>Price</th>
                  <th>Curriculum</th>
                  <th>Enrolled</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => {
                  const lessons = (c.modules || []).reduce((s, m) => s + (m.lessons?.length || 0), 0);
                  const enrolled = data.enrollments.filter((e) => e.courseId === c.id).length;
                  return (
                    <tr key={c.id}>
                      <td>
                        <strong>{c.title}</strong>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {c.code || 'No code'} · {c.duration || 'Duration TBA'}
                        </div>
                      </td>
                      <td>
                        <div>{c.track}</div>
                        <span className="lms-badge gray" style={{ marginTop: 4 }}>{c.level}</span>
                      </td>
                      <td>
                        <strong>{c.price === 0 ? 'FREE' : formatMoney(c.discountPrice > 0 ? c.discountPrice : c.price)}</strong>
                      </td>
                      <td>{(c.modules || []).length} mod · {lessons} les</td>
                      <td>{enrolled}</td>
                      <td>
                        <span
                          className={`lms-badge ${
                            c.status === 'published'
                              ? 'green'
                              : c.status === 'draft'
                              ? 'amber'
                              : 'gray'
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>
                      <td>
                        <div className="lms-actions-cell">
                          <button
                            className="lms-btn lms-btn-sm"
                            onClick={() => setPreviewCourseId(c.id)}
                            title="Preview Course Details Popup"
                          >
                            <FaEye /> Details
                          </button>
                          <button
                            className="lms-btn lms-btn-outline lms-btn-sm"
                            onClick={() => {
                              setCurriculumCourseId(c.id);
                              setLessonForm((prev) => ({
                                ...prev,
                                moduleId: c.modules?.[0]?.id || '',
                              }));
                            }}
                            title="Manage Curriculum"
                          >
                            <FaListUl /> Syllabus
                          </button>
                          <button
                            className="lms-icon-btn"
                            onClick={() =>
                              updateCourse(c.id, {
                                status: c.status === 'published' ? 'draft' : 'published',
                              })
                            }
                            title={c.status === 'published' ? 'Move to Draft' : 'Publish'}
                          >
                            {c.status === 'published' ? <FaUnlock /> : <FaCheck />}
                          </button>
                          <button className="lms-icon-btn" onClick={() => openEdit(c)} title="Edit">
                            <FaEdit />
                          </button>
                          <button
                            className="lms-icon-btn danger"
                            onClick={() => setDeleteTarget(c)}
                            title="Delete"
                          >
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
      </div>

      {/* Create / Edit Course Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit VLSI Course' : 'Create New VLSI Course'}
        size="large"
        footer={
          <>
            <button className="lms-btn" onClick={() => setModalOpen(false)}>Cancel</button>
            <button className="lms-btn lms-btn-primary" onClick={handleSave}>
              {editingId ? 'Save Changes' : 'Create Course'}
            </button>
          </>
        }
      >
        <form onSubmit={handleSave} className="lms-form-grid">
          <div className="lms-field full">
            <label>Course Title *</label>
            <input
              className="lms-input"
              required
              placeholder="e.g. RTL Design & Verilog HDL Bootcamp"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>
          <div className="lms-field">
            <label>Course Code</label>
            <input
              className="lms-input"
              placeholder="e.g. VLSI-101"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
            />
          </div>
          <div className="lms-field">
            <label>Duration</label>
            <input
              className="lms-input"
              placeholder="e.g. 12 Weeks"
              value={form.duration}
              onChange={(e) => setForm({ ...form, duration: e.target.value })}
            />
          </div>
          <div className="lms-field">
            <label>VLSI Track</label>
            <select
              className="lms-select"
              value={form.track}
              onChange={(e) => setForm({ ...form, track: e.target.value })}
            >
              {VLSI_TRACKS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="lms-field">
            <label>Difficulty Level</label>
            <select
              className="lms-select"
              value={form.level}
              onChange={(e) => setForm({ ...form, level: e.target.value })}
            >
              {COURSE_LEVELS.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>
          <div className="lms-field">
            <label>Regular Price ({data.settings.currencySymbol})</label>
            <input
              className="lms-input"
              type="number"
              min="0"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
            />
          </div>
          <div className="lms-field">
            <label>Discount Price (0 for none)</label>
            <input
              className="lms-input"
              type="number"
              min="0"
              value={form.discountPrice}
              onChange={(e) => setForm({ ...form, discountPrice: e.target.value })}
            />
          </div>
          <div className="lms-field">
            <label>Assign Instructor</label>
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
            <label>Publish Status</label>
            <select
              className="lms-select"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="published">Published (Visible in Catalog)</option>
              <option value="draft">Draft (Hidden)</option>
              <option value="archived">Archived</option>
            </select>
          </div>
          <div className="lms-field full">
            <label>Short Subtitle</label>
            <input
              className="lms-input"
              placeholder="One-line summary of the course"
              value={form.subtitle}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
            />
          </div>
          <div className="lms-field full">
            <label>Full Description</label>
            <textarea
              className="lms-textarea"
              placeholder="Course syllabus overview, EDA tools covered, projects..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="lms-field full">
            <label>Learning Outcomes (What students will learn)</label>
            <textarea
              className="lms-textarea"
              style={{ minHeight: 72 }}
              placeholder="e.g. Write synthesizable Verilog, build UVM testbenches, perform STA closure..."
              value={form.outcomes}
              onChange={(e) => setForm({ ...form, outcomes: e.target.value })}
            />
          </div>
          <div className="lms-field">
            <label>Prerequisites</label>
            <input
              className="lms-input"
              placeholder="e.g. Digital Logic Design basics"
              value={form.prerequisites}
              onChange={(e) => setForm({ ...form, prerequisites: e.target.value })}
            />
          </div>
          <div className="lms-field">
            <label>Language</label>
            <input
              className="lms-input"
              placeholder="e.g. English / Bengali"
              value={form.language}
              onChange={(e) => setForm({ ...form, language: e.target.value })}
            />
          </div>
          <div className="lms-field full">
            <label>Thumbnail Image URL (Optional)</label>
            <input
              className="lms-input"
              placeholder="https://..."
              value={form.thumbnailUrl}
              onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      {/* Curriculum Builder Modal */}
      <Modal
        open={Boolean(curriculumCourse)}
        onClose={() => {
          setCurriculumCourseId(null);
          setEditingModId(null);
          resetLessonForm('');
        }}
        title={`Curriculum Builder · ${curriculumCourse?.title || ''}`}
        size="large"
        footer={
          <button
            className="lms-btn lms-btn-primary"
            onClick={() => {
              setCurriculumCourseId(null);
              setEditingModId(null);
              resetLessonForm('');
            }}
          >
            Done
          </button>
        }
      >
        {curriculumCourse && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <form onSubmit={handleAddModule} style={{ display: 'flex', gap: 10 }}>
              <input
                className="lms-input"
                placeholder="New module title (e.g. Module 1: Verilog Syntax & Combinational Logic)"
                value={newModTitle}
                onChange={(e) => setNewModTitle(e.target.value)}
              />
              <button className="lms-btn lms-btn-primary" type="submit">
                <FaPlus /> Add Module
              </button>
            </form>

            {(curriculumCourse.modules || []).length > 0 && (
              <form
                onSubmit={handleAddLesson}
                style={{
                  padding: 16,
                  background: 'rgba(255,255,255,0.03)',
                  borderRadius: 12,
                  border: '1px solid rgba(255,255,255,0.07)',
                }}
              >
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--gold-300)', marginBottom: 10 }}>
                  {editingLessonTarget ? 'Edit Lesson Content' : 'Add Lesson to Module'}
                </div>
                <div className="lms-form-grid">
                  <div className="lms-field">
                    <label>Target Module *</label>
                    <select
                      className="lms-select"
                      required
                      disabled={Boolean(editingLessonTarget)}
                      value={lessonForm.moduleId}
                      onChange={(e) => setLessonForm({ ...lessonForm, moduleId: e.target.value })}
                    >
                      <option value="">Select module</option>
                      {curriculumCourse.modules.map((m) => (
                        <option key={m.id} value={m.id}>{m.title}</option>
                      ))}
                    </select>
                  </div>
                  <div className="lms-field">
                    <label>Lesson Title *</label>
                    <input
                      className="lms-input"
                      required
                      placeholder="e.g. Writing a 4-bit ALU Testbench"
                      value={lessonForm.title}
                      onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                    />
                  </div>
                  <div className="lms-field">
                    <label>Lesson Type</label>
                    <select
                      className="lms-select"
                      value={lessonForm.type}
                      onChange={(e) => setLessonForm({ ...lessonForm, type: e.target.value })}
                    >
                      {LESSON_TYPES.map((t) => (
                        <option key={t} value={t}>{t.toUpperCase()}</option>
                      ))}
                    </select>
                  </div>
                  <div className="lms-field">
                    <label>Duration</label>
                    <input
                      className="lms-input"
                      placeholder="e.g. 24:15"
                      value={lessonForm.duration}
                      onChange={(e) => setLessonForm({ ...lessonForm, duration: e.target.value })}
                    />
                  </div>
                  <div className="lms-field full">
                    <label>Video / Embed / Lab URL</label>
                    <input
                      className="lms-input"
                      placeholder="YouTube embed URL, Drive link, or PDF URL"
                      value={lessonForm.url}
                      onChange={(e) => setLessonForm({ ...lessonForm, url: e.target.value })}
                    />
                  </div>
                  <div className="lms-field full">
                    <label>Lesson Notes / Code Instructions</label>
                    <textarea
                      className="lms-textarea"
                      style={{ minHeight: 68 }}
                      placeholder="Summary, commands, or EDA lab instructions..."
                      value={lessonForm.notes}
                      onChange={(e) => setLessonForm({ ...lessonForm, notes: e.target.value })}
                    />
                  </div>
                  <div className="lms-field full">
                    <label className="lms-checkbox-row">
                      <input
                        type="checkbox"
                        checked={lessonForm.isPreview}
                        onChange={(e) => setLessonForm({ ...lessonForm, isPreview: e.target.checked })}
                      />
                      Allow Free Preview before enrollment
                    </label>
                  </div>
                  <div className="lms-field full" style={{ display: 'flex', flexDirection: 'row', gap: 10 }}>
                    <button type="submit" className="lms-btn lms-btn-primary">
                      {editingLessonTarget ? <><FaCheck /> Update Lesson</> : <><FaPlus /> Add Lesson</>}
                    </button>
                    {editingLessonTarget && (
                      <button
                        type="button"
                        className="lms-btn"
                        onClick={() => resetLessonForm(lessonForm.moduleId)}
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>
                </div>
              </form>
            )}

            {(curriculumCourse.modules || []).length === 0 ? (
              <EmptyState
                icon={<FaListUl />}
                title="No modules yet"
                description="Add your first curriculum module above to start adding video lectures, PDFs, and VLSI lab lessons."
              />
            ) : (
              curriculumCourse.modules.map((mod) => (
                <div key={mod.id} className="lms-module-box">
                  <div className="lms-module-head" style={{ gap: 8 }}>
                    {editingModId === mod.id ? (
                      <form
                        onSubmit={handleSaveModuleRename}
                        style={{ display: 'flex', gap: 8, flex: 1, alignItems: 'center' }}
                      >
                        <input
                          className="lms-input"
                          style={{ padding: '6px 10px' }}
                          autoFocus
                          value={editingModTitle}
                          onChange={(e) => setEditingModTitle(e.target.value)}
                        />
                        <button type="submit" className="lms-btn lms-btn-primary lms-btn-sm">
                          Save
                        </button>
                        <button
                          type="button"
                          className="lms-btn lms-btn-sm"
                          onClick={() => {
                            setEditingModId(null);
                            setEditingModTitle('');
                          }}
                        >
                          Cancel
                        </button>
                      </form>
                    ) : (
                      <>
                        <span>{mod.title} ({mod.lessons?.length || 0})</span>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            className="lms-icon-btn"
                            title="Edit Module Title"
                            onClick={() => {
                              setEditingModId(mod.id);
                              setEditingModTitle(mod.title);
                            }}
                          >
                            <FaEdit />
                          </button>
                          <button
                            className="lms-icon-btn danger"
                            title="Delete Module"
                            onClick={() => deleteModule(curriculumCourse.id, mod.id)}
                          >
                            <FaTrash />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                  {(mod.lessons || []).length === 0 ? (
                    <div style={{ padding: '12px 14px', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                      No lessons added to this module yet.
                    </div>
                  ) : (
                    mod.lessons.map((les) => (
                      <div key={les.id} className="lms-lesson-row">
                        <div>
                          <strong>{les.title}</strong>
                          <span className="lms-badge gray" style={{ marginLeft: 8 }}>{les.type}</span>
                          {les.duration && (
                            <span style={{ marginLeft: 8, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                              {les.duration}
                            </span>
                          )}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <button
                            className={`lms-btn lms-btn-sm ${les.isPreview ? 'lms-btn-success' : ''}`}
                            onClick={() => toggleLessonPreview(curriculumCourse.id, mod.id, les.id)}
                            title="Toggle Free Preview before enrollment"
                          >
                            {les.isPreview ? <><FaUnlock /> Free Preview</> : <><FaLock /> Locked</>}
                          </button>
                          <button
                            className="lms-icon-btn"
                            onClick={() => startEditLesson(mod.id, les)}
                            title="Edit Lesson Content"
                          >
                            <FaEdit />
                          </button>
                          <button
                            className="lms-icon-btn danger"
                            onClick={() => deleteLesson(curriculumCourse.id, mod.id, les.id)}
                            title="Delete Lesson"
                          >
                            <FaTrash />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </Modal>

      {/* Detailed Course Preview Popup for Admin */}
      <Modal
        open={Boolean(previewCourse)}
        onClose={() => setPreviewCourseId(null)}
        title={`Course Preview · ${previewCourse?.title || ''}`}
        size="large"
        footer={
          previewCourse && (
            <>
              <button className="lms-btn" onClick={() => setPreviewCourseId(null)}>Close</button>
              <button
                className="lms-btn lms-btn-outline"
                onClick={() => {
                  const id = previewCourse.id;
                  setPreviewCourseId(null);
                  setCurriculumCourseId(id);
                }}
              >
                <FaListUl /> Edit Syllabus / Previews
              </button>
              <button
                className="lms-btn lms-btn-primary"
                onClick={() => {
                  const c = previewCourse;
                  setPreviewCourseId(null);
                  openEdit(c);
                }}
              >
                <FaEdit /> Edit Course
              </button>
            </>
          )
        }
      >
        {previewCourse && (() => {
          const courseReviews = data.reviews.filter((r) => r.courseId === previewCourse.id);
          const approved = courseReviews.filter((r) => r.status === 'approved');
          const avg = approved.length
            ? (approved.reduce((s, r) => s + Number(r.rating), 0) / approved.length).toFixed(1)
            : '0.0';
          const enrolledCount = data.enrollments.filter((e) => e.courseId === previewCourse.id).length;

          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <span className="lms-badge gold">{previewCourse.track}</span>
                <span className="lms-badge blue">{previewCourse.level}</span>
                <span className={`lms-badge ${previewCourse.status === 'published' ? 'green' : 'amber'}`}>
                  {previewCourse.status}
                </span>
                <span className="lms-badge gray"><FaClock /> {previewCourse.duration || 'Self-paced'}</span>
                <span className="lms-badge gray"><FaGlobe /> {previewCourse.language || 'English / Bengali'}</span>
              </div>

              <div className="lms-grid-3" style={{ gap: 12 }}>
                <div style={{ padding: 14, borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Price</div>
                  <div className="lms-price" style={{ fontSize: '1.15rem' }}>
                    {previewCourse.price === 0 ? 'FREE' : formatMoney(previewCourse.discountPrice > 0 ? previewCourse.discountPrice : previewCourse.price)}
                  </div>
                </div>
                <div style={{ padding: 14, borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Enrollments</div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', fontWeight: 700 }}>{enrolledCount}</div>
                </div>
                <div style={{ padding: 14, borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Reviews / Rating</div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', fontWeight: 700, color: '#ffca28' }}>
                    <FaStar style={{ marginRight: 5 }} /> {approved.length ? `${avg} (${courseReviews.length})` : `${courseReviews.length} total`}
                  </div>
                </div>
              </div>

              <div>
                <h4 style={{ fontSize: '0.88rem', color: 'var(--gold-300)', marginBottom: 6 }}>Description</h4>
                <p style={{ color: 'var(--text-secondary)', whiteSpace: 'pre-line' }}>
                  {previewCourse.description || previewCourse.subtitle || 'No description added yet.'}
                </p>
              </div>

              {previewCourse.outcomes && (
                <div>
                  <h4 style={{ fontSize: '0.88rem', color: 'var(--gold-300)', marginBottom: 6 }}>Learning Outcomes</h4>
                  <p style={{ color: 'var(--text-secondary)', whiteSpace: 'pre-line' }}>{previewCourse.outcomes}</p>
                </div>
              )}

              <div>
                <h4 style={{ fontSize: '0.88rem', color: 'var(--gold-300)', marginBottom: 8 }}>
                  Syllabus Preview Access ({(previewCourse.modules || []).length} Modules)
                </h4>
                {(previewCourse.modules || []).length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No modules added yet.</p>
                ) : (
                  previewCourse.modules.map((m) => (
                    <div key={m.id} className="lms-module-box">
                      <div className="lms-module-head">
                        <span>{m.title}</span>
                        <span className="lms-badge gray">{m.lessons?.length || 0} lessons</span>
                      </div>
                      {(m.lessons || []).map((les) => (
                        <div key={les.id} className="lms-lesson-row">
                          <span>{les.title}</span>
                          <span className={`lms-badge ${les.isPreview ? 'green' : 'gray'}`}>
                            {les.isPreview ? 'Free Preview' : 'Locked until enrolled'}
                          </span>
                        </div>
                      ))}
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })()}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Course"
        message={`Delete "${deleteTarget?.title}"? All linked batches and enrollments will also be removed.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteCourse(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};

export default AdminCourses;
