import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  BarChart3,
  BookOpenCheck,
  CalendarCheck,
  Edit3,
  FileSpreadsheet,
  LogOut,
  Moon,
  Plus,
  Settings,
  Sun,
  Users,
} from 'lucide-react';
import { auth, googleProvider } from './lib/firebase';
import {
  createClassroom,
  createStudent,
  createSubject,
  deleteClassroom,
  deleteStudent,
  deleteSubject,
  fetchAllTeacherData,
  getOrCreateTeacherProfile,
  saveAttendanceLog,
  saveGradeRecord,
  seedSampleClassroom,
  updateClassroom,
  updateStudent,
  updateSubject,
  updateTeacherProfile,
} from './services/academicService';
import {
  AttendanceLog,
  Classroom,
  GradeRecord,
  Student,
  Subject,
  TeacherProfile,
} from './types/academic';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginView } from './components/LoginView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { OverviewTab } from './components/OverviewTab';
import { StudentsTab } from './components/StudentsTab';
import { GradesTab } from './components/GradesTab';
import { AttendanceTab } from './components/AttendanceTab';
import { ReportsTab } from './components/ReportsTab';
import { ClassroomModal, ProfileModal } from './components/ClassroomModal';

type NavTab = 'overview' | 'students' | 'grades' | 'attendance' | 'reports';

const NAV_ITEMS: Array<{ key: NavTab; label: string; shortLabel: string; icon: typeof BarChart3 }> = [
  { key: 'overview', label: 'ภาพรวมห้องเรียน', shortLabel: 'ภาพรวม', icon: BarChart3 },
  { key: 'students', label: 'ข้อมูลนักเรียน', shortLabel: 'นักเรียน', icon: Users },
  { key: 'grades', label: 'บันทึกคะแนน', shortLabel: 'คะแนน', icon: BookOpenCheck },
  { key: 'attendance', label: 'เช็คชื่อ & พฤติกรรม', shortLabel: 'เช็คชื่อ', icon: CalendarCheck },
  { key: 'reports', label: 'รายงานสรุป', shortLabel: 'รายงาน', icon: FileSpreadsheet },
];

function WorkspaceApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('krutrack_theme') === 'dark';
  });

  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);

  const [teacherProfile, setTeacherProfile] = useState<TeacherProfile | null>(null);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [activeClassroomId, setActiveClassroomId] = useState<string>('');
  const [students, setStudents] = useState<Student[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [gradeRecords, setGradeRecords] = useState<GradeRecord[]>([]);
  const [attendanceLogs, setAttendanceLogs] = useState<AttendanceLog[]>([]);

  const [classroomModalOpen, setClassroomModalOpen] = useState(false);
  const [editingClassroom, setEditingClassroom] = useState<Classroom | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem('krutrack_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('krutrack_theme', 'light');
    }
  }, [isDark]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const loadWorkspace = async (uid: string, displayName: string) => {
    setIsLoadingData(true);
    try {
      const [profile, data] = await Promise.all([
        getOrCreateTeacherProfile(uid, displayName),
        fetchAllTeacherData(uid),
      ]);
      setTeacherProfile(profile);
      setClassrooms(data.classrooms);
      setStudents(data.students);
      setSubjects(data.subjects);
      setGradeRecords(data.gradeRecords);
      setAttendanceLogs(data.attendanceLogs);

      setActiveClassroomId((prev) => {
        if (prev && data.classrooms.some((c) => c.id === prev)) return prev;
        return data.classrooms[0]?.id || '';
      });
    } finally {
      setIsLoadingData(false);
    }
  };

  useEffect(() => {
    if (!authReady || !user) {
      setClassrooms([]);
      setStudents([]);
      setSubjects([]);
      setGradeRecords([]);
      setAttendanceLogs([]);
      setTeacherProfile(null);
      return;
    }
    void loadWorkspace(user.uid, user.displayName || user.email || 'คุณครูผู้สอน');
  }, [authReady, user?.uid]);

  const activeClassroom = useMemo(
    () => classrooms.find((c) => c.id === activeClassroomId) || null,
    [classrooms, activeClassroomId]
  );

  const classroomStudents = useMemo(
    () => students.filter((s) => s.classroomId === activeClassroomId),
    [students, activeClassroomId]
  );

  const classroomSubjects = useMemo(
    () => subjects.filter((s) => s.classroomId === activeClassroomId),
    [subjects, activeClassroomId]
  );

  const classroomGrades = useMemo(
    () => gradeRecords.filter((g) => g.classroomId === activeClassroomId),
    [gradeRecords, activeClassroomId]
  );

  const classroomAttendance = useMemo(
    () => attendanceLogs.filter((a) => a.classroomId === activeClassroomId),
    [attendanceLogs, activeClassroomId]
  );

  const handleSignIn = async () => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'ไม่สามารถเข้าสู่ระบบได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleSeedSample = async () => {
    if (!user) return;
    setIsSeeding(true);
    try {
      await seedSampleClassroom();
      await loadWorkspace(user.uid, user.displayName || 'คุณครูผู้สอน');
    } finally {
      setIsSeeding(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">กำลังตรวจสอบสิทธิ์การใช้งาน...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <LoginView onSignIn={handleSignIn} isSigningIn={isSigningIn} authError={authError} />
        <OfflineIndicator />
      </>
    );
  }

  const currentTabTitle = NAV_ITEMS.find((item) => item.key === activeTab)?.label || 'ภาพรวมห้องเรียน';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar (240px) */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <span className="text-xl font-bold tracking-tight text-indigo-900 dark:text-indigo-300">
            KruTrack
          </span>
          <button
            type="button"
            onClick={() => setIsDark((prev) => !prev)}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label={isDark ? 'สลับเป็นโหมดสว่าง' : 'สลับเป็นโหมดมืด'}
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        {/* Classroom Switcher */}
        <div className="px-4 py-4 border-b border-slate-100 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">ห้องเรียนที่ดูแล</span>
            <button
              type="button"
              onClick={() => {
                setEditingClassroom(null);
                setClassroomModalOpen(true);
              }}
              className="text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              เพิ่มห้อง
            </button>
          </div>
          {classrooms.length > 0 ? (
            <div className="flex items-center gap-1.5">
              <select
                value={activeClassroomId}
                onChange={(e) => setActiveClassroomId(e.target.value)}
                className="flex-1 min-w-0 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
                aria-label="เลือกห้องเรียน"
              >
                {classrooms.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} ({cls.academicTerm})
                  </option>
                ))}
              </select>
              {activeClassroom && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingClassroom(activeClassroom);
                    setClassroomModalOpen(true);
                  }}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
                  aria-label="แก้ไขห้องเรียน"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-400">ยังไม่มีห้องเรียน</p>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="เมนูหลัก">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`w-full min-h-[44px] flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Teacher Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <button
            type="button"
            onClick={() => setProfileModalOpen(true)}
            className="w-full min-h-[44px] flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                {teacherProfile?.displayName || user.displayName || 'คุณครูผู้สอน'}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {teacherProfile?.schoolName || 'ตั้งค่าสถานศึกษา'}
              </p>
            </div>
            <Settings className="h-4 w-4 text-slate-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="w-full min-h-[40px] flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            ออกจากระบบ
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen pb-20 lg:pb-8">
        {/* Top Bar (Desktop & Mobile compact 52px) */}
        <header className="no-print sticky top-0 z-30 h-14 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="lg:hidden text-base font-bold text-indigo-900 dark:text-indigo-300 whitespace-nowrap shrink-0">
              KruTrack
            </span>
            <h1 className="hidden lg:block text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
              {currentTabTitle}
            </h1>
            {activeClassroom && (
              <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400 truncate">
                · {activeClassroom.name} · {activeClassroom.academicTerm}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {classrooms.length > 0 && (
              <select
                value={activeClassroomId}
                onChange={(e) => setActiveClassroomId(e.target.value)}
                className="lg:hidden min-h-[38px] max-w-[120px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 text-xs font-medium truncate"
                aria-label="เลือกห้องเรียน"
              >
                {classrooms.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name}
                  </option>
                ))}
              </select>
            )}

            <PWAInstallButton />

            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label={isDark ? 'โหมดสว่าง' : 'โหมดมืด'}
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setProfileModalOpen(true)}
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="ตั้งค่าผู้สอน"
            >
              <Settings className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="ออกจากระบบ"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 py-5 sm:px-6 lg:px-8">
          {isLoadingData ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((idx) => (
                  <div
                    key={idx}
                    className="h-28 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse"
                  />
                ))}
              </div>
              <div className="h-64 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse" />
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <OverviewTab
                  activeClassroom={activeClassroom}
                  students={classroomStudents}
                  subjects={classroomSubjects}
                  gradeRecords={classroomGrades}
                  attendanceLogs={classroomAttendance}
                  onCreateClassroomClick={() => {
                    setEditingClassroom(null);
                    setClassroomModalOpen(true);
                  }}
                  onSeedSampleClick={handleSeedSample}
                  isSeeding={isSeeding}
                  onNavigateTab={(tab) => setActiveTab(tab)}
                />
              )}

              {activeTab === 'students' && (
                <StudentsTab
                  activeClassroom={activeClassroom}
                  students={classroomStudents}
                  subjects={classroomSubjects}
                  gradeRecords={classroomGrades}
                  onCreateClassroomClick={() => {
                    setEditingClassroom(null);
                    setClassroomModalOpen(true);
                  }}
                  onCreateStudent={async (data) => {
                    const created = await createStudent(data);
                    setStudents((prev) => [...prev, created].sort((a, b) => a.seatNumber - b.seatNumber));
                  }}
                  onUpdateStudent={async (id, data) => {
                    await updateStudent(id, data);
                    setStudents((prev) =>
                      prev
                        .map((s) => (s.id === id ? { ...s, ...data } : s))
                        .sort((a, b) => a.seatNumber - b.seatNumber)
                    );
                  }}
                  onDeleteStudent={async (id) => {
                    await deleteStudent(id);
                    setStudents((prev) => prev.filter((s) => s.id !== id));
                  }}
                />
              )}

              {activeTab === 'grades' && (
                <GradesTab
                  activeClassroom={activeClassroom}
                  students={classroomStudents}
                  subjects={classroomSubjects}
                  gradeRecords={classroomGrades}
                  onCreateClassroomClick={() => {
                    setEditingClassroom(null);
                    setClassroomModalOpen(true);
                  }}
                  onCreateSubject={async (data) => {
                    const created = await createSubject(data);
                    setSubjects((prev) => [...prev, created]);
                    return created;
                  }}
                  onUpdateSubject={async (id, data) => {
                    await updateSubject(id, data);
                    setSubjects((prev) => prev.map((s) => (s.id === id ? { ...s, ...data } : s)));
                  }}
                  onDeleteSubject={async (id) => {
                    await deleteSubject(id);
                    setSubjects((prev) => prev.filter((s) => s.id !== id));
                  }}
                  onSaveGrade={async (data) => {
                    const saved = await saveGradeRecord(data);
                    setGradeRecords((prev) => {
                      const exists = prev.some((g) => g.id === saved.id);
                      if (exists) {
                        return prev.map((g) => (g.id === saved.id ? saved : g));
                      }
                      return [...prev, saved];
                    });
                  }}
                />
              )}

              {activeTab === 'attendance' && (
                <AttendanceTab
                  activeClassroom={activeClassroom}
                  students={classroomStudents}
                  attendanceLogs={classroomAttendance}
                  onCreateClassroomClick={() => {
                    setEditingClassroom(null);
                    setClassroomModalOpen(true);
                  }}
                  onSaveAttendance={async (data) => {
                    const saved = await saveAttendanceLog(data);
                    setAttendanceLogs((prev) => {
                      const exists = prev.some((a) => a.id === saved.id);
                      if (exists) {
                        return prev.map((a) => (a.id === saved.id ? saved : a));
                      }
                      return [saved, ...prev];
                    });
                  }}
                />
              )}

              {activeTab === 'reports' && (
                <ReportsTab
                  teacherProfile={teacherProfile}
                  activeClassroom={activeClassroom}
                  students={classroomStudents}
                  subjects={classroomSubjects}
                  gradeRecords={classroomGrades}
                  attendanceLogs={classroomAttendance}
                  onCreateClassroomClick={() => {
                    setEditingClassroom(null);
                    setClassroomModalOpen(true);
                  }}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Tab Bar (Thumb Zone) */}
      <nav
        aria-label="เมนูนำทางบนมือถือ"
        className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-5 h-15 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 px-1 transition-colors cursor-pointer ${
                  active
                    ? 'text-indigo-800 dark:text-indigo-300 font-semibold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="text-[10px] leading-tight whitespace-nowrap">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals */}
      <ClassroomModal
        open={classroomModalOpen}
        editingClassroom={editingClassroom}
        onClose={() => setClassroomModalOpen(false)}
        onCreate={async (data) => {
          const created = await createClassroom(data);
          setClassrooms((prev) => [...prev, created]);
          setActiveClassroomId(created.id);
        }}
        onUpdate={async (id, data) => {
          await updateClassroom(id, data);
          setClassrooms((prev) => prev.map((c) => (c.id === id ? { ...c, ...data } : c)));
        }}
        onDelete={async (id) => {
          await deleteClassroom(id);
          setClassrooms((prev) => {
            const next = prev.filter((c) => c.id !== id);
            setActiveClassroomId(next[0]?.id || '');
            return next;
          });
        }}
      />

      <ProfileModal
        open={profileModalOpen}
        profile={teacherProfile}
        onClose={() => setProfileModalOpen(false)}
        onSave={async (data) => {
          if (!user) return;
          await updateTeacherProfile(user.uid, data);
          setTeacherProfile((prev) => (prev ? { ...prev, ...data } : prev));
        }}
      />

      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceApp />
    </ErrorBoundary>
  );
}
