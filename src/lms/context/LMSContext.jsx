import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';

const STORAGE_KEY = 'algosciencelab_lms_v1';
const AUTH_KEY = 'algosciencelab_lms_auth_v1';

// Default empty LMS database — ZERO demo/showcase data
export const createInitialLMSData = () => ({
  courses: [],
  batches: [],
  students: [],
  instructors: [],
  enrollments: [],
  liveClasses: [],
  assignments: [],
  submissions: [],
  quizzes: [],
  quizAttempts: [],
  orders: [],
  coupons: [],
  certificates: [],
  announcements: [],
  tickets: [],
  reviews: [],
  resources: [],
  auditLogs: [],
  settings: {
    academyName: 'Algo Science Lab',
    tagline: 'VLSI & Semiconductor Engineering LMS',
    currency: 'BDT',
    currencySymbol: '৳',
    contactEmail: 'info@algosciencelab.com',
    contactPhone: '',
    supportUrl: '',
    enrollmentMode: 'approval', // 'approval' | 'instant'
    certificatePrefix: 'ASL-VLSI',
    certificateSignatory: 'Md. Shahrear Hossain',
    certificateSignatoryTitle: 'Founder & CEO, Algo Science Lab',
    taxPercent: 0,
    allowStudentSignup: true,
    maintenanceMode: false,
    bkashNumber: '01585752562',
    paymentInstructions: 'Send Money via bKash (Personal) to 01585752562, then submit your sender bKash mobile number and Transaction ID (TrxID) for admin approval.',
  },
});

// VLSI-specific constants used in dropdowns/filters (not fake records)
export const VLSI_TRACKS = [
  'Digital RTL Design',
  'Design Verification (UVM)',
  'Physical Design (PnR)',
  'Static Timing Analysis (STA)',
  'Analog & Mixed-Signal',
  'Design For Test (DFT)',
  'FPGA Prototyping',
  'Full-Custom Layout',
  'Synthesis & Formal Verification',
  'EDA Scripting (Tcl/Python/Perl)',
  'Package Design',
  'Semiconductor Physics & Devices',
  'Computer Architecture',
];

export const COURSE_LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'Professional'];

export const LESSON_TYPES = ['video', 'pdf', 'lab', 'code', 'article'];

export const PAYMENT_METHODS = ['bKash', 'Free/Scholarship'];

const generateId = (prefix = 'id') =>
  `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

// Compute real course progress across Lessons + Quizzes/MCQs + Assignments
export const computeCourseProgress = (state, enrollment) => {
  if (!state || !enrollment) {
    return {
      progress: 0,
      totalItems: 0,
      completedItems: 0,
      lessonsDone: 0,
      lessonsTotal: 0,
      quizzesDone: 0,
      quizzesTotal: 0,
      assignmentsDone: 0,
      assignmentsTotal: 0,
      isComplete: false,
    };
  }
  const course = (state.courses || []).find((c) => c.id === enrollment.courseId);
  const allLessonIds = (course?.modules || []).flatMap((m) =>
    (m.lessons || []).map((l) => l.id)
  );
  const lessonsTotal = allLessonIds.length;
  const lessonsDone = (enrollment.completedLessons || []).filter((id) =>
    allLessonIds.includes(id)
  ).length;

  const courseQuizzes = (state.quizzes || []).filter(
    (q) => q.courseId === enrollment.courseId
  );
  const quizzesTotal = courseQuizzes.length;
  const quizzesDone = courseQuizzes.filter((q) =>
    (state.quizAttempts || []).some(
      (a) =>
        a.quizId === q.id &&
        a.studentId === enrollment.studentId &&
        Boolean(a.passed)
    )
  ).length;

  const courseAssignments = (state.assignments || []).filter(
    (a) => a.courseId === enrollment.courseId
  );
  const assignmentsTotal = courseAssignments.length;
  const assignmentsDone = courseAssignments.filter((a) =>
    (state.submissions || []).some(
      (s) => s.assignmentId === a.id && s.studentId === enrollment.studentId
    )
  ).length;

  const totalItems = lessonsTotal + quizzesTotal + assignmentsTotal;
  const completedItems = lessonsDone + quizzesDone + assignmentsDone;
  const progress =
    totalItems > 0 ? Math.min(100, Math.round((completedItems / totalItems) * 100)) : 0;

  return {
    progress,
    totalItems,
    completedItems,
    lessonsDone,
    lessonsTotal,
    quizzesDone,
    quizzesTotal,
    assignmentsDone,
    assignmentsTotal,
    isComplete: totalItems > 0 && completedItems === totalItems,
  };
};

const LMSContext = createContext(null);

export const LMSProvider = ({ children }) => {
  const [data, setData] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...createInitialLMSData(),
          ...parsed,
          settings: {
            ...createInitialLMSData().settings,
            ...(parsed.settings || {}),
            academyName:
              !parsed.settings?.academyName ||
              parsed.settings?.academyName === 'Algo Science Lab Academy'
                ? 'Algo Science Lab'
                : parsed.settings.academyName,
            bkashNumber:
              parsed.settings?.bkashNumber || createInitialLMSData().settings.bkashNumber,
            certificateSignatory:
              !parsed.settings?.certificateSignatory ||
              parsed.settings?.certificateSignatory === 'Director, Algo Science Lab'
                ? 'Md. Shahrear Hossain'
                : parsed.settings.certificateSignatory,
            certificateSignatoryTitle:
              !parsed.settings?.certificateSignatoryTitle ||
              parsed.settings?.certificateSignatoryTitle === 'Founder & Chief Architect'
                ? 'Founder & CEO, Algo Science Lab'
                : parsed.settings.certificateSignatoryTitle,
          },
        };
      }
    } catch (err) {
      console.error('Failed to load LMS data from localStorage:', err);
    }
    return createInitialLMSData();
  });

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem(AUTH_KEY);
      if (saved) return JSON.parse(saved);
    } catch (err) {
      console.error('Failed to load auth session:', err);
    }
    return null;
  });

  const [toasts, setToasts] = useState([]);
  const [cloudReady, setCloudReady] = useState(false);
  const skipNextPushRef = useRef(false);
  const pushTimerRef = useRef(null);

  // Sync Supabase Auth session on mount & auth state changes
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let active = true;

    const mapUser = async (supaUser) => {
      if (!supaUser) return null;
      let role = supaUser.user_metadata?.role || 'student';
      let name = supaUser.user_metadata?.name || supaUser.email?.split('@')[0] || 'User';
      try {
        const { data: prof } = await supabase
          .from('profiles')
          .select('name, role, status')
          .eq('id', supaUser.id)
          .maybeSingle();
        if (prof) {
          if (prof.role) role = prof.role;
          if (prof.name) name = prof.name;
        }
      } catch {
        // profiles table may not be created yet; fall back to user_metadata
      }
      return {
        id: supaUser.id,
        name,
        email: supaUser.email,
        role: role === 'admin' ? 'admin' : 'student',
      };
    };

    supabase.auth.getSession().then(async ({ data: sessionData }) => {
      if (!active) return;
      if (sessionData?.session?.user) {
        const mapped = await mapUser(sessionData.session.user);
        if (active && mapped) setCurrentUser(mapped);
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!active) return;
      if (event === 'SIGNED_OUT') {
        setCurrentUser(null);
      } else if (session?.user) {
        const mapped = await mapUser(session.user);
        if (active && mapped) setCurrentUser(mapped);
      }
    });

    return () => {
      active = false;
      authListener?.subscription?.unsubscribe?.();
    };
  }, []);

  // Load initial LMS cloud state from Supabase + subscribe to Realtime updates
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setCloudReady(true);
      return;
    }
    let mounted = true;

    const pullState = async () => {
      try {
        const { data: row, error } = await supabase
          .from('lms_state')
          .select('payload')
          .eq('id', 'primary')
          .maybeSingle();
        if (!error && row?.payload && Object.keys(row.payload).length > 0 && mounted) {
          skipNextPushRef.current = true;
          setData((prev) => ({
            ...createInitialLMSData(),
            ...prev,
            ...row.payload,
            settings: {
              ...createInitialLMSData().settings,
              ...(row.payload.settings || {}),
            },
          }));
        } else if (!error && (!row?.payload || Object.keys(row.payload).length === 0)) {
          // Supabase is empty: if this device already has local courses/data, push it UP immediately once signed in!
          const { data: sessionData } = await supabase.auth.getSession();
          if (sessionData?.session) {
            const hasLocalData =
              data.courses?.length > 0 ||
              data.students?.length > 0 ||
              data.instructors?.length > 0 ||
              data.batches?.length > 0 ||
              data.enrollments?.length > 0;
            if (hasLocalData) {
              await supabase.from('lms_state').upsert({
                id: 'primary',
                payload: data,
                updated_at: new Date().toISOString(),
                updated_by: sessionData.session.user.id,
              });
            }
          }
        }
      } catch (err) {
        console.error('Supabase pullState error:', err);
      } finally {
        if (mounted) setCloudReady(true);
      }
    };

    pullState();

    const channel = supabase
      .channel('lms_state_sync')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'lms_state', filter: 'id=eq.primary' },
        (payload) => {
          const next = payload?.new?.payload;
          if (next && Object.keys(next).length > 0 && mounted) {
            skipNextPushRef.current = true;
            setData((prev) => ({
              ...createInitialLMSData(),
              ...prev,
              ...next,
              settings: {
                ...createInitialLMSData().settings,
                ...(next.settings || {}),
              },
            }));
          }
        }
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, []);

  // Persist LMS data locally + debounced upsert to Supabase
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (err) {
      console.error('Failed to persist LMS data:', err);
    }

    if (!isSupabaseConfigured || !supabase || !cloudReady) return;
    if (skipNextPushRef.current) {
      skipNextPushRef.current = false;
      return;
    }

    clearTimeout(pushTimerRef.current);
    pushTimerRef.current = setTimeout(async () => {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        if (!sessionData?.session) return; // only push when authenticated
        await supabase.from('lms_state').upsert({
          id: 'primary',
          payload: data,
          updated_at: new Date().toISOString(),
          updated_by: sessionData.session.user.id,
        });
      } catch {
        // schema may not be initialized yet
      }
    }, 600);

    return () => clearTimeout(pushTimerRef.current);
  }, [data, cloudReady]);

  // Persist auth session
  useEffect(() => {
    try {
      if (currentUser) {
        localStorage.setItem(AUTH_KEY, JSON.stringify(currentUser));
      } else {
        localStorage.removeItem(AUTH_KEY);
      }
    } catch (err) {
      console.error('Failed to persist auth session:', err);
    }
  }, [currentUser]);

  const notify = useCallback((message, type = 'success') => {
    const id = generateId('toast');
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addLog = useCallback((action, entity, details = '') => {
    const log = {
      id: generateId('log'),
      timestamp: new Date().toISOString(),
      actor: currentUser?.name || 'System',
      actorRole: currentUser?.role || 'system',
      action,
      entity,
      details,
    };
    setData((prev) => ({
      ...prev,
      auditLogs: [log, ...(prev.auditLogs || [])].slice(0, 500),
    }));
  }, [currentUser]);

  // ---------- AUTH (Supabase Auth) ----------
  const loginAdmin = async (email, password) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, error: 'Supabase is not configured. Check .env file.' };
    }
    try {
      const { data: res, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) {
        return { ok: false, error: error.message || 'Invalid admin email or password.' };
      }
      const supaUser = res.user;
      let role = supaUser?.user_metadata?.role || 'student';
      let name = supaUser?.user_metadata?.name || 'Admin';
      try {
        const { data: prof } = await supabase
          .from('profiles')
          .select('role, name')
          .eq('id', supaUser.id)
          .maybeSingle();
        if (prof?.role) role = prof.role;
        if (prof?.name) name = prof.name;
      } catch {
        // fallback to user_metadata role
      }
      if (role !== 'admin') {
        await supabase.auth.signOut();
        return { ok: false, error: 'This account does not have Super Admin privileges.' };
      }
      const user = {
        id: supaUser.id,
        name,
        email: supaUser.email,
        role: 'admin',
      };
      setCurrentUser(user);
      notify('Logged in as Super Admin', 'success');
      return { ok: true, user };
    } catch (err) {
      return { ok: false, error: err.message || 'Authentication error.' };
    }
  };

  const loginStudent = async (email, password) => {
    const cleanEmail = email.trim().toLowerCase();
    if (isSupabaseConfigured && supabase) {
      try {
        const { data: res, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (!error && res.user) {
          // Check if admin banned/suspended this student
          const matchedStu = data.students.find(
            (s) => s.id === res.user.id || (s.email || '').toLowerCase() === cleanEmail
          );
          if (matchedStu && (matchedStu.status === 'banned' || matchedStu.status === 'suspended')) {
            await supabase.auth.signOut().catch(() => {});
            return {
              ok: false,
              error: 'Your account has been banned by the administrator. Contact support.',
            };
          }
          const user = {
            id: res.user.id,
            name: res.user.user_metadata?.name || cleanEmail.split('@')[0],
            email: res.user.email,
            role: res.user.user_metadata?.role === 'admin' ? 'admin' : 'student',
          };
          setCurrentUser(user);
          // Ensure student appears in students list
          setData((prev) => {
            if (prev.students.some((s) => s.id === user.id || s.email === user.email)) return prev;
            return {
              ...prev,
              students: [
                {
                  id: user.id,
                  name: user.name,
                  email: user.email,
                  phone: res.user.user_metadata?.phone || '',
                  institution: res.user.user_metadata?.institution || '',
                  background: res.user.user_metadata?.background || '',
                  status: 'active',
                  joinedAt: new Date().toISOString(),
                },
                ...prev.students,
              ],
            };
          });
          notify(`Welcome back, ${user.name}!`, 'success');
          return { ok: true, user };
        }
        if (error) {
          return { ok: false, error: error.message };
        }
      } catch (err) {
        return { ok: false, error: err.message };
      }
    }
    return { ok: false, error: 'Unable to sign in. Please check your credentials.' };
  };

  const signupStudent = async (payload) => {
    if (!data.settings.allowStudentSignup) {
      return { ok: false, error: 'Student registration is currently closed.' };
    }
    const emailLower = payload.email.trim().toLowerCase();
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, error: 'Supabase is not configured. Check .env file.' };
    }
    try {
      const siteUrl = (import.meta.env.VITE_SITE_URL || 'https://algosciencelab.vercel.app').replace(/\/$/, '');
      const { data: res, error } = await supabase.auth.signUp({
        email: emailLower,
        password: payload.password,
        options: {
          emailRedirectTo: `${siteUrl}/auth?mode=student-login`,
          data: {
            name: payload.name.trim(),
            role: 'student',
            phone: payload.phone?.trim() || '',
            institution: payload.institution?.trim() || '',
            background: payload.background?.trim() || '',
          },
        },
      });
      if (error) {
        return { ok: false, error: error.message };
      }
      const userId = res.user?.id || generateId('stu');
      const newStudent = {
        id: userId,
        name: payload.name.trim(),
        email: emailLower,
        phone: payload.phone?.trim() || '',
        institution: payload.institution?.trim() || '',
        background: payload.background?.trim() || '',
        status: 'active',
        joinedAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        students: [newStudent, ...prev.students.filter((s) => s.email !== emailLower)],
      }));

      if (!res.session) {
        notify('Account created! Please check your email to verify and sign in.', 'info');
        return { ok: false, error: 'Verification email sent! Please confirm your email, then log in.' };
      }
      const user = {
        id: userId,
        name: newStudent.name,
        email: newStudent.email,
        role: 'student',
      };
      setCurrentUser(user);
      notify('Account created successfully!', 'success');
      return { ok: true, user };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  const logout = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    setCurrentUser(null);
    notify('Signed out successfully', 'info');
  };

  const updateAdminPassword = async (_currentPassword, newPassword) => {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, error: 'Supabase is not configured.' };
    }
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) return { ok: false, error: error.message };
      addLog('UPDATE', 'Admin Security', 'Changed admin password via Supabase Auth');
      notify('Admin password updated in Supabase Auth!', 'success');
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  const sendPasswordResetEmail = async (email) => {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, error: 'Supabase is not configured.' };
    }
    try {
      const siteUrl = (import.meta.env.VITE_SITE_URL || 'https://algosciencelab.vercel.app').replace(/\/$/, '');
      const redirectTo = `${siteUrl}/auth?mode=reset-password`;
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo,
      });
      if (error) return { ok: false, error: error.message };
      notify('Password reset link sent to your email!', 'success');
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  const updateUserPassword = async (newPassword) => {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, error: 'Supabase is not configured.' };
    }
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) return { ok: false, error: error.message };
      notify('Password updated successfully! You can now sign in.', 'success');
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  // ---------- COURSES ----------
  const addCourse = (course) => {
    const newCourse = {
      id: generateId('crs'),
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
      status: 'draft', // 'draft' | 'published' | 'archived'
      featured: false,
      modules: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...course,
    };
    setData((prev) => ({ ...prev, courses: [newCourse, ...prev.courses] }));
    addLog('CREATE', 'Course', `Created course "${newCourse.title}"`);
    notify(`Course "${newCourse.title}" created`);
    return newCourse;
  };

  const updateCourse = (id, updates) => {
    setData((prev) => ({
      ...prev,
      courses: prev.courses.map((c) =>
        c.id === id ? { ...c, ...updates, updatedAt: new Date().toISOString() } : c
      ),
    }));
    addLog('UPDATE', 'Course', `Updated course (${id})`);
    notify('Course updated');
  };

  const deleteCourse = (id) => {
    const target = data.courses.find((c) => c.id === id);
    setData((prev) => ({
      ...prev,
      courses: prev.courses.filter((c) => c.id !== id),
      enrollments: prev.enrollments.filter((e) => e.courseId !== id),
      batches: prev.batches.filter((b) => b.courseId !== id),
    }));
    addLog('DELETE', 'Course', `Deleted course "${target?.title || id}"`);
    notify('Course deleted', 'info');
  };

  // Curriculum helpers
  const addModule = (courseId, title) => {
    const newMod = { id: generateId('mod'), title, lessons: [] };
    setData((prev) => ({
      ...prev,
      courses: prev.courses.map((c) =>
        c.id === courseId
          ? { ...c, modules: [...(c.modules || []), newMod], updatedAt: new Date().toISOString() }
          : c
      ),
    }));
    addLog('CREATE', 'Module', `Added module "${title}" to course ${courseId}`);
    notify('Module added');
  };

  const deleteModule = (courseId, moduleId) => {
    setData((prev) => ({
      ...prev,
      courses: prev.courses.map((c) =>
        c.id === courseId
          ? { ...c, modules: (c.modules || []).filter((m) => m.id !== moduleId) }
          : c
      ),
    }));
    notify('Module removed', 'info');
  };

  const updateModule = (courseId, moduleId, title) => {
    setData((prev) => ({
      ...prev,
      courses: prev.courses.map((c) =>
        c.id === courseId
          ? {
              ...c,
              modules: (c.modules || []).map((m) =>
                m.id === moduleId ? { ...m, title } : m
              ),
              updatedAt: new Date().toISOString(),
            }
          : c
      ),
    }));
    addLog('UPDATE', 'Module', `Renamed module to "${title}"`);
    notify('Module updated');
  };

  const addLesson = (courseId, moduleId, lesson) => {
    const newLesson = {
      id: generateId('les'),
      title: lesson.title,
      type: lesson.type || 'video',
      duration: lesson.duration || '',
      url: lesson.url || '',
      notes: lesson.notes || '',
      resourceUrl: lesson.resourceUrl || '',
      isPreview: Boolean(lesson.isPreview),
    };
    setData((prev) => ({
      ...prev,
      courses: prev.courses.map((c) =>
        c.id === courseId
          ? {
              ...c,
              modules: (c.modules || []).map((m) =>
                m.id === moduleId
                  ? { ...m, lessons: [...(m.lessons || []), newLesson] }
                  : m
              ),
              updatedAt: new Date().toISOString(),
            }
          : c
      ),
    }));
    notify('Lesson added');
  };

  const deleteLesson = (courseId, moduleId, lessonId) => {
    setData((prev) => ({
      ...prev,
      courses: prev.courses.map((c) =>
        c.id === courseId
          ? {
              ...c,
              modules: (c.modules || []).map((m) =>
                m.id === moduleId
                  ? { ...m, lessons: (m.lessons || []).filter((l) => l.id !== lessonId) }
                  : m
              ),
            }
          : c
      ),
    }));
    notify('Lesson removed', 'info');
  };

  const updateLesson = (courseId, moduleId, lessonId, updates) => {
    setData((prev) => ({
      ...prev,
      courses: prev.courses.map((c) =>
        c.id === courseId
          ? {
              ...c,
              modules: (c.modules || []).map((m) =>
                m.id === moduleId
                  ? {
                      ...m,
                      lessons: (m.lessons || []).map((l) =>
                        l.id === lessonId
                          ? {
                              ...l,
                              title: updates.title,
                              type: updates.type || l.type,
                              duration: updates.duration ?? l.duration,
                              url: updates.url ?? l.url,
                              notes: updates.notes ?? l.notes,
                              resourceUrl: updates.resourceUrl ?? l.resourceUrl,
                              isPreview: Boolean(updates.isPreview),
                            }
                          : l
                      ),
                    }
                  : m
              ),
              updatedAt: new Date().toISOString(),
            }
          : c
      ),
    }));
    addLog('UPDATE', 'Lesson', `Updated lesson "${updates.title}"`);
    notify('Lesson updated');
  };

  const toggleLessonPreview = (courseId, moduleId, lessonId) => {
    setData((prev) => ({
      ...prev,
      courses: prev.courses.map((c) =>
        c.id === courseId
          ? {
              ...c,
              modules: (c.modules || []).map((m) =>
                m.id === moduleId
                  ? {
                      ...m,
                      lessons: (m.lessons || []).map((l) =>
                        l.id === lessonId ? { ...l, isPreview: !l.isPreview } : l
                      ),
                    }
                  : m
              ),
              updatedAt: new Date().toISOString(),
            }
          : c
      ),
    }));
    notify('Lesson preview setting updated');
  };

  // ---------- STUDENTS ----------
  const addStudent = (student) => {
    const emailLower = student.email.trim().toLowerCase();
    if (data.students.some((s) => s.email.toLowerCase() === emailLower)) {
      notify('A student with this email already exists', 'error');
      return null;
    }
    const newStudent = {
      id: generateId('stu'),
      name: student.name.trim(),
      email: emailLower,
      phone: student.phone || '',
      institution: student.institution || '',
      background: student.background || '',
      password: student.password || 'Student@123',
      status: student.status || 'active',
      joinedAt: new Date().toISOString(),
    };
    setData((prev) => ({ ...prev, students: [newStudent, ...prev.students] }));
    addLog('CREATE', 'Student', `Added student "${newStudent.name}"`);
    notify(`Student "${newStudent.name}" added`);
    return newStudent;
  };

  const updateStudent = (id, updates) => {
    setData((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === id ? { ...s, ...updates } : s)),
    }));
    if (currentUser && currentUser.id === id && updates.name) {
      setCurrentUser((prev) => ({ ...prev, name: updates.name }));
    }
    addLog('UPDATE', 'Student', `Updated student (${id})`);
    notify('Student profile updated');
  };

  const adminUpdateStudentPassword = async (studentId, email, newPassword) => {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, error: 'Supabase is not configured.' };
    }
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData?.session?.access_token;
      if (!accessToken) {
        return {
          ok: false,
          error: 'Your admin session expired. Please sign out and sign in as Super Admin again.',
        };
      }

      const { data: fnData, error: fnError } = await supabase.functions.invoke(
        'admin-update-password',
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          body: { userId: studentId, email, password: newPassword },
        }
      );

      if (fnError) {
        let realError = fnError.message;
        try {
          if (fnError.context && typeof fnError.context.json === 'function') {
            const errBody = await fnError.context.json();
            if (errBody?.error) realError = errBody.error;
          }
        } catch {
          // ignore parse error
        }
        return { ok: false, error: realError };
      }

      if (fnData?.ok) {
        addLog('UPDATE', 'Student Password', `Admin updated password for ${email}`);
        notify('Password updated in Supabase Auth!', 'success');
        return { ok: true };
      }
      return { ok: false, error: fnData?.error || 'Could not update password.' };
    } catch (err) {
      return { ok: false, error: err?.message || 'Unexpected error calling Edge Function.' };
    }
  };

  const deleteStudent = (id) => {
    setData((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== id),
      enrollments: prev.enrollments.filter((e) => e.studentId !== id),
    }));
    addLog('DELETE', 'Student', `Deleted student (${id})`);
    notify('Student removed', 'info');
  };

  // ---------- INSTRUCTORS ----------
  const addInstructor = (inst) => {
    const newInst = {
      id: generateId('ins'),
      name: inst.name,
      email: inst.email || '',
      phone: inst.phone || '',
      specialization: inst.specialization || '',
      experience: inst.experience || '',
      bio: inst.bio || '',
      status: inst.status || 'active',
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({ ...prev, instructors: [newInst, ...prev.instructors] }));
    addLog('CREATE', 'Instructor', `Added instructor "${newInst.name}"`);
    notify(`Instructor "${newInst.name}" added`);
  };

  const updateInstructor = (id, updates) => {
    setData((prev) => ({
      ...prev,
      instructors: prev.instructors.map((i) => (i.id === id ? { ...i, ...updates } : i)),
    }));
    notify('Instructor updated');
  };

  const deleteInstructor = (id) => {
    setData((prev) => ({
      ...prev,
      instructors: prev.instructors.filter((i) => i.id !== id),
    }));
    notify('Instructor removed', 'info');
  };

  // ---------- BATCHES ----------
  const addBatch = (batch) => {
    const newBatch = {
      id: generateId('bat'),
      name: batch.name,
      courseId: batch.courseId,
      instructorId: batch.instructorId || '',
      startDate: batch.startDate || '',
      endDate: batch.endDate || '',
      schedule: batch.schedule || '',
      capacity: Number(batch.capacity) || 30,
      status: batch.status || 'upcoming', // upcoming | active | completed
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({ ...prev, batches: [newBatch, ...prev.batches] }));
    addLog('CREATE', 'Batch', `Created batch "${newBatch.name}"`);
    notify(`Batch "${newBatch.name}" created`);
  };

  const updateBatch = (id, updates) => {
    setData((prev) => ({
      ...prev,
      batches: prev.batches.map((b) => (b.id === id ? { ...b, ...updates } : b)),
    }));
    notify('Batch updated');
  };

  const deleteBatch = (id) => {
    setData((prev) => ({ ...prev, batches: prev.batches.filter((b) => b.id !== id) }));
    notify('Batch deleted', 'info');
  };

  // ---------- ENROLLMENTS ----------
  const enrollStudent = ({ studentId, courseId, batchId = '', status = 'active', paymentStatus = 'paid' }) => {
    const exists = data.enrollments.find(
      (e) => e.studentId === studentId && e.courseId === courseId
    );
    if (exists) {
      notify('Student is already enrolled in this course', 'error');
      return exists;
    }
    const newEnrollment = {
      id: generateId('enr'),
      studentId,
      courseId,
      batchId,
      status, // active | pending | completed | dropped
      paymentStatus, // paid | pending | free
      completedLessons: [],
      progress: 0,
      enrolledAt: new Date().toISOString(),
    };
    setData((prev) => ({ ...prev, enrollments: [newEnrollment, ...prev.enrollments] }));
    addLog('CREATE', 'Enrollment', `Enrolled student ${studentId} in course ${courseId}`);
    notify('Enrollment recorded');
    return newEnrollment;
  };

  const updateEnrollment = (id, updates) => {
    setData((prev) => ({
      ...prev,
      enrollments: prev.enrollments.map((e) => (e.id === id ? { ...e, ...updates } : e)),
    }));
    notify('Enrollment updated');
  };

  const toggleLessonComplete = (enrollmentId, lessonId) => {
    setData((prev) => {
      const enrollment = prev.enrollments.find((e) => e.id === enrollmentId);
      if (!enrollment) return prev;
      const current = enrollment.completedLessons || [];
      const updated = current.includes(lessonId)
        ? current.filter((id) => id !== lessonId)
        : [...current, lessonId];
      const nextEnr = { ...enrollment, completedLessons: updated };
      const stats = computeCourseProgress(prev, nextEnr);
      return {
        ...prev,
        enrollments: prev.enrollments.map((e) =>
          e.id === enrollmentId
            ? {
                ...e,
                completedLessons: updated,
                progress: stats.progress,
                status: stats.isComplete ? 'completed' : 'active',
              }
            : e
        ),
      };
    });
  };

  const deleteEnrollment = (id) => {
    setData((prev) => ({
      ...prev,
      enrollments: prev.enrollments.filter((e) => e.id !== id),
    }));
    notify('Enrollment deleted', 'info');
  };

  // ---------- LIVE CLASSES ----------
  const addLiveClass = (item) => {
    const newItem = {
      id: generateId('liv'),
      title: item.title,
      courseId: item.courseId,
      moduleId: item.moduleId || '',
      batchId: item.batchId || '',
      instructorId: item.instructorId || '',
      date: item.date,
      time: item.time,
      duration: item.duration || '60 min',
      meetingUrl: item.meetingUrl || '',
      recordingUrl: item.recordingUrl || '',
      status: item.status || 'scheduled', // scheduled | live | completed | cancelled
      notes: item.notes || '',
      roomMode: 'builtin', // 'builtin' | 'external'
      chatMessages: [],
      polls: [],
      qaItems: [],
      feedbacks: [],
      raisedHands: [],
      classNotes: '',
    };
    setData((prev) => ({ ...prev, liveClasses: [newItem, ...prev.liveClasses] }));
    addLog('CREATE', 'Live Class', `Scheduled "${newItem.title}"`);
    notify('Built-in live class scheduled');
    return newItem;
  };

  const updateLiveClass = (id, updates) => {
    setData((prev) => ({
      ...prev,
      liveClasses: prev.liveClasses.map((l) => (l.id === id ? { ...l, ...updates } : l)),
    }));
    notify('Live class updated');
  };

  const updateLiveRoom = useCallback((id, updater) => {
    setData((prev) => ({
      ...prev,
      liveClasses: prev.liveClasses.map((l) =>
        l.id === id ? (typeof updater === 'function' ? updater(l) : { ...l, ...updater }) : l
      ),
    }));
  }, []);

  const deleteLiveClass = (id) => {
    setData((prev) => ({
      ...prev,
      liveClasses: prev.liveClasses.filter((l) => l.id !== id),
    }));
    notify('Live class removed', 'info');
  };

  // ---------- ASSIGNMENTS ----------
  const addAssignment = (item) => {
    const newItem = {
      id: generateId('asg'),
      title: item.title,
      courseId: item.courseId,
      dueDate: item.dueDate || '',
      maxMarks: Number(item.maxMarks) || 100,
      instructions: item.instructions || '',
      resourceUrl: item.resourceUrl || '',
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({ ...prev, assignments: [newItem, ...prev.assignments] }));
    addLog('CREATE', 'Assignment', `Created "${newItem.title}"`);
    notify('Assignment created');
  };

  const deleteAssignment = (id) => {
    setData((prev) => ({
      ...prev,
      assignments: prev.assignments.filter((a) => a.id !== id),
      submissions: prev.submissions.filter((s) => s.assignmentId !== id),
    }));
    notify('Assignment deleted', 'info');
  };

  const submitAssignment = (submission) => {
    const newSub = {
      id: generateId('sub'),
      assignmentId: submission.assignmentId,
      studentId: submission.studentId,
      content: submission.content || '',
      link: submission.link || '',
      submittedAt: new Date().toISOString(),
      marks: null,
      feedback: '',
      status: 'submitted', // submitted | graded
    };
    setData((prev) => {
      const nextSubmissions = [
        newSub,
        ...prev.submissions.filter(
          (s) =>
            !(s.assignmentId === submission.assignmentId && s.studentId === submission.studentId)
        ),
      ];
      const nextState = { ...prev, submissions: nextSubmissions };
      const assignment = prev.assignments.find((a) => a.id === submission.assignmentId);
      const updatedEnrollments = prev.enrollments.map((e) => {
        if (e.studentId === submission.studentId && assignment && e.courseId === assignment.courseId) {
          const stats = computeCourseProgress(nextState, e);
          return {
            ...e,
            progress: stats.progress,
            status: stats.isComplete ? 'completed' : 'active',
          };
        }
        return e;
      });
      return { ...prev, submissions: nextSubmissions, enrollments: updatedEnrollments };
    });
    notify('Assignment submitted successfully!');
  };

  const gradeSubmission = (id, marks, feedback) => {
    setData((prev) => ({
      ...prev,
      submissions: prev.submissions.map((s) =>
        s.id === id ? { ...s, marks: Number(marks), feedback, status: 'graded' } : s
      ),
    }));
    addLog('GRADE', 'Submission', `Graded submission ${id} (${marks} marks)`);
    notify('Submission graded');
  };

  // ---------- QUIZZES ----------
  const addQuiz = (quiz) => {
    const newQuiz = {
      id: generateId('qiz'),
      title: quiz.title,
      courseId: quiz.courseId,
      durationMins: Number(quiz.durationMins) || 15,
      passPercent: Number(quiz.passPercent) || 60,
      questions: quiz.questions || [],
      status: quiz.status || 'published',
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({ ...prev, quizzes: [newQuiz, ...prev.quizzes] }));
    addLog('CREATE', 'Quiz', `Created quiz "${newQuiz.title}"`);
    notify('Quiz created');
  };

  const updateQuiz = (id, updates) => {
    setData((prev) => ({
      ...prev,
      quizzes: prev.quizzes.map((q) => (q.id === id ? { ...q, ...updates } : q)),
    }));
    notify('Quiz updated');
  };

  const deleteQuiz = (id) => {
    setData((prev) => ({
      ...prev,
      quizzes: prev.quizzes.filter((q) => q.id !== id),
      quizAttempts: prev.quizAttempts.filter((a) => a.quizId !== id),
    }));
    notify('Quiz deleted', 'info');
  };

  const recordQuizAttempt = (attempt) => {
    const newAttempt = {
      id: generateId('att'),
      ...attempt,
      attemptedAt: new Date().toISOString(),
    };
    setData((prev) => {
      const nextAttempts = [newAttempt, ...prev.quizAttempts];
      const nextState = { ...prev, quizAttempts: nextAttempts };
      const quiz = prev.quizzes.find((q) => q.id === attempt.quizId);
      const updatedEnrollments = prev.enrollments.map((e) => {
        if (e.studentId === attempt.studentId && quiz && e.courseId === quiz.courseId) {
          const stats = computeCourseProgress(nextState, e);
          return {
            ...e,
            progress: stats.progress,
            status: stats.isComplete ? 'completed' : 'active',
          };
        }
        return e;
      });
      return { ...prev, quizAttempts: nextAttempts, enrollments: updatedEnrollments };
    });
    return newAttempt;
  };

  // ---------- ORDERS & PAYMENTS ----------
  const createOrder = (order) => {
    const newOrder = {
      id: generateId('ord'),
      studentId: order.studentId,
      courseId: order.courseId,
      amount: Number(order.amount) || 0,
      originalAmount: Number(order.originalAmount || order.amount) || 0,
      couponCode: order.couponCode || '',
      method: order.method || 'bKash',
      senderNumber: order.senderNumber || '',
      transactionId: order.transactionId || '',
      note: order.note || '',
      status: order.status || 'pending', // pending | approved | rejected
      createdAt: new Date().toISOString(),
    };
    setData((prev) => {
      const updatedCoupons = order.couponCode
        ? prev.coupons.map((c) =>
            c.code.toUpperCase() === order.couponCode.toUpperCase()
              ? { ...c, usedCount: (c.usedCount || 0) + 1 }
              : c
          )
        : prev.coupons;
      return { ...prev, orders: [newOrder, ...prev.orders], coupons: updatedCoupons };
    });
    if (order.status === 'approved') {
      enrollStudent({
        studentId: order.studentId,
        courseId: order.courseId,
        status: 'active',
        paymentStatus: order.amount === 0 ? 'free' : 'paid',
      });
    } else {
      notify('Order submitted! Pending admin approval.', 'info');
    }
    return newOrder;
  };

  const updateOrderStatus = (orderId, status) => {
    const order = data.orders.find((o) => o.id === orderId);
    setData((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (o.id === orderId ? { ...o, status } : o)),
    }));
    if (order && status === 'approved') {
      const alreadyEnrolled = data.enrollments.some(
        (e) => e.studentId === order.studentId && e.courseId === order.courseId
      );
      if (!alreadyEnrolled) {
        enrollStudent({
          studentId: order.studentId,
          courseId: order.courseId,
          status: 'active',
          paymentStatus: order.amount === 0 ? 'free' : 'paid',
        });
      }
    }
    addLog('UPDATE', 'Order', `Order ${orderId} marked as ${status}`);
    notify(`Order marked as ${status}`);
  };

  const deleteOrder = (id) => {
    setData((prev) => ({ ...prev, orders: prev.orders.filter((o) => o.id !== id) }));
    notify('Order removed', 'info');
  };

  // ---------- COUPONS ----------
  const addCoupon = (coupon) => {
    const code = coupon.code.trim().toUpperCase();
    if (data.coupons.some((c) => c.code === code)) {
      notify('Coupon code already exists', 'error');
      return;
    }
    const newCoupon = {
      id: generateId('cpn'),
      code,
      type: coupon.type || 'percent', // percent | fixed
      value: Number(coupon.value) || 0,
      maxUses: Number(coupon.maxUses) || 100,
      usedCount: 0,
      expiresAt: coupon.expiresAt || '',
      active: coupon.active !== false,
    };
    setData((prev) => ({ ...prev, coupons: [newCoupon, ...prev.coupons] }));
    addLog('CREATE', 'Coupon', `Created coupon "${code}"`);
    notify(`Coupon "${code}" created`);
  };

  const toggleCoupon = (id) => {
    setData((prev) => ({
      ...prev,
      coupons: prev.coupons.map((c) => (c.id === id ? { ...c, active: !c.active } : c)),
    }));
  };

  const deleteCoupon = (id) => {
    setData((prev) => ({ ...prev, coupons: prev.coupons.filter((c) => c.id !== id) }));
    notify('Coupon deleted', 'info');
  };

  // ---------- CERTIFICATES ----------
  const issueCertificate = (studentId, courseId, options = {}) => {
    const enrollment = data.enrollments.find(
      (e) => e.studentId === studentId && e.courseId === courseId
    );
    const stats = computeCourseProgress(data, enrollment);
    if (!options.force && !stats.isComplete) {
      notify(
        `Complete 100% of lessons, quizzes & assignments first (currently ${stats.progress}%).`,
        'error'
      );
      return null;
    }
    const existing = data.certificates.find(
      (c) => c.studentId === studentId && c.courseId === courseId
    );
    if (existing) {
      notify('Certificate already issued for this student & course', 'info');
      return existing;
    }
    const serial = `${data.settings.certificatePrefix}-${new Date().getFullYear()}-${String(
      data.certificates.length + 1
    ).padStart(4, '0')}`;
    const cert = {
      id: generateId('cert'),
      certificateNo: serial,
      studentId,
      courseId,
      issuedAt: new Date().toISOString(),
      signatory: data.settings.certificateSignatory,
      signatoryTitle: data.settings.certificateSignatoryTitle,
    };
    setData((prev) => ({ ...prev, certificates: [cert, ...prev.certificates] }));
    addLog('ISSUE', 'Certificate', `Issued ${serial}`);
    notify(`Certificate ${serial} issued!`);
    return cert;
  };

  const deleteCertificate = (id) => {
    setData((prev) => ({
      ...prev,
      certificates: prev.certificates.filter((c) => c.id !== id),
    }));
    notify('Certificate revoked', 'info');
  };

  // ---------- ANNOUNCEMENTS ----------
  const addAnnouncement = (item) => {
    const newItem = {
      id: generateId('ann'),
      title: item.title,
      message: item.message,
      target: item.target || 'all', // all | course
      courseId: item.courseId || '',
      priority: item.priority || 'normal', // normal | important | urgent
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({ ...prev, announcements: [newItem, ...prev.announcements] }));
    addLog('CREATE', 'Announcement', `Posted "${newItem.title}"`);
    notify('Announcement published');
  };

  const deleteAnnouncement = (id) => {
    setData((prev) => ({
      ...prev,
      announcements: prev.announcements.filter((a) => a.id !== id),
    }));
    notify('Announcement deleted', 'info');
  };

  // ---------- SUPPORT TICKETS ----------
  const createTicket = ({ studentId, subject, message, priority = 'normal' }) => {
    const ticket = {
      id: generateId('tkt'),
      studentId,
      subject,
      priority,
      status: 'open', // open | in_progress | resolved
      createdAt: new Date().toISOString(),
      messages: [
        {
          id: generateId('msg'),
          senderRole: 'student',
          senderName: currentUser?.name || 'Student',
          text: message,
          sentAt: new Date().toISOString(),
        },
      ],
    };
    setData((prev) => ({ ...prev, tickets: [ticket, ...prev.tickets] }));
    notify('Support ticket submitted');
    return ticket;
  };

  const replyTicket = (ticketId, text, senderRole = 'admin') => {
    setData((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              messages: [
                ...t.messages,
                {
                  id: generateId('msg'),
                  senderRole,
                  senderName: currentUser?.name || (senderRole === 'admin' ? 'Admin' : 'Student'),
                  text,
                  sentAt: new Date().toISOString(),
                },
              ],
            }
          : t
      ),
    }));
    notify('Reply sent');
  };

  const updateTicketStatus = (ticketId, status) => {
    setData((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) => (t.id === ticketId ? { ...t, status } : t)),
    }));
    notify(`Ticket marked as ${status.replace('_', ' ')}`);
  };

  // ---------- REVIEWS ----------
  const addReview = ({ courseId, studentId, rating, comment }) => {
    const newRev = {
      id: generateId('rev'),
      courseId,
      studentId,
      rating: Number(rating) || 5,
      comment,
      status: 'pending', // pending | approved | rejected
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({ ...prev, reviews: [newRev, ...prev.reviews] }));
    notify('Review submitted for moderation');
  };

  const updateReviewStatus = (id, status) => {
    setData((prev) => ({
      ...prev,
      reviews: prev.reviews.map((r) => (r.id === id ? { ...r, status } : r)),
    }));
    notify(`Review ${status}`);
  };

  const deleteReview = (id) => {
    setData((prev) => ({ ...prev, reviews: prev.reviews.filter((r) => r.id !== id) }));
    notify('Review deleted', 'info');
  };

  // ---------- RESOURCES ----------
  const addResource = (res) => {
    const newRes = {
      id: generateId('res'),
      title: res.title,
      category: res.category || 'Verilog / SV',
      courseId: res.courseId || '',
      type: res.type || 'PDF',
      url: res.url || '',
      description: res.description || '',
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({ ...prev, resources: [newRes, ...prev.resources] }));
    addLog('CREATE', 'Resource', `Added resource "${newRes.title}"`);
    notify('Resource added to library');
  };

  const deleteResource = (id) => {
    setData((prev) => ({ ...prev, resources: prev.resources.filter((r) => r.id !== id) }));
    notify('Resource removed', 'info');
  };

  // ---------- SETTINGS / BACKUP ----------
  const updateSettings = (updates) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...updates },
    }));
    addLog('UPDATE', 'Settings', 'Updated LMS academy settings');
    notify('Settings saved');
  };

  const clearAuditLogs = () => {
    setData((prev) => ({ ...prev, auditLogs: [] }));
    notify('Audit logs cleared', 'info');
  };

  const exportBackupJSON = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `algosciencelab-lms-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Backup exported as JSON');
  };

  const importBackupJSON = (jsonString) => {
    try {
      const parsed = JSON.parse(jsonString);
      setData({
        ...createInitialLMSData(),
        ...parsed,
        settings: {
          ...createInitialLMSData().settings,
          ...(parsed.settings || {}),
        },
      });
      notify('Backup restored successfully');
      return { ok: true };
    } catch (err) {
      notify('Invalid JSON backup file', 'error');
      return { ok: false, error: err.message };
    }
  };

  const resetAllLMSData = () => {
    const fresh = createInitialLMSData();
    setData(fresh);
    setCurrentUser(null);
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(AUTH_KEY);
    notify('All LMS data cleared to fresh empty state', 'info');
  };

  const formatMoney = (amount) => {
    const num = Number(amount) || 0;
    return `${data.settings.currencySymbol || '৳'}${num.toLocaleString()}`;
  };

  const value = {
    data,
    currentUser,
    toasts,
    notify,
    dismissToast,
    formatMoney,
    // Auth
    loginAdmin,
    loginStudent,
    signupStudent,
    logout,
    updateAdminPassword,
    sendPasswordResetEmail,
    updateUserPassword,
    // Courses & Curriculum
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
    // People
    addStudent,
    updateStudent,
    adminUpdateStudentPassword,
    deleteStudent,
    addInstructor,
    updateInstructor,
    deleteInstructor,
    // Batches & Enrollments
    addBatch,
    updateBatch,
    deleteBatch,
    enrollStudent,
    updateEnrollment,
    toggleLessonComplete,
    deleteEnrollment,
    // Learning
    addLiveClass,
    updateLiveClass,
    updateLiveRoom,
    deleteLiveClass,
    addAssignment,
    deleteAssignment,
    submitAssignment,
    gradeSubmission,
    addQuiz,
    updateQuiz,
    deleteQuiz,
    recordQuizAttempt,
    // Commerce
    createOrder,
    updateOrderStatus,
    deleteOrder,
    addCoupon,
    toggleCoupon,
    deleteCoupon,
    // Engagement
    issueCertificate,
    deleteCertificate,
    addAnnouncement,
    deleteAnnouncement,
    createTicket,
    replyTicket,
    updateTicketStatus,
    addReview,
    updateReviewStatus,
    deleteReview,
    addResource,
    deleteResource,
    // System
    updateSettings,
    clearAuditLogs,
    exportBackupJSON,
    importBackupJSON,
    resetAllLMSData,
  };

  return <LMSContext.Provider value={value}>{children}</LMSContext.Provider>;
};

export const useLMS = () => {
  const ctx = useContext(LMSContext);
  if (!ctx) throw new Error('useLMS must be used within LMSProvider');
  return ctx;
};
