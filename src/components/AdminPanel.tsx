import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  BarChart3,
  Bell,
  CalendarClock,
  CheckSquare,
  DatabaseBackup,
  FileBarChart2,
  GraduationCap,
  Home,
  IdCard,
  Languages,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  Receipt,
  Sun,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, isUserAdminEmail, logoutUser, signInWithGoogle } from '../firebase';
import { BrandLogo } from './BrandLogo';
import { DEFAULT_COURSES } from '../data/defaults';
import { getTranslations } from '../i18n';
import {
  deleteAdmission,
  deleteCertificate,
  deleteFinanceEntry,
  deleteNotice,
  deleteResult,
  deleteStudentRecord,
  deleteTeacher,
  deleteTimetableSlot,
  fetchAllAdminData,
  markStudentAttendance,
  markTeacherAttendance,
  saveCertificate,
  saveFeeRecord,
  saveFinanceEntry,
  saveNotice,
  saveResult,
  saveStudent,
  saveTeacher,
  saveTimetableSlot,
  seedSampleAcademyData,
  updateAdmissionStatus,
} from '../services/academyService';
import type {
  AdminTab,
  AttendanceRecord,
  CertificateRecord,
  Course,
  FeeRecord,
  FinanceEntry,
  Language,
  Notice,
  OnlineAdmission,
  ResultRecord,
  Student,
  Teacher,
  TeacherAttendance,
  TimetableSlot,
} from '../types';
import { todayISO } from '../utils/helpers';
import {
  AdmissionsTab,
  AttendanceTab,
  DashboardTab,
  FeesTab,
  StudentsTab,
} from './admin/AdminCoreTabs';
import {
  CertificatesTab,
  IdCardsTab,
  ReportsTab,
  ResultsTab,
} from './admin/AdminAcademicTabs';
import {
  BackupTab,
  FinanceTab,
  NoticesAdminTab,
  TeachersTab,
  TimetableAdminTab,
  WhatsAppBroadcastTab,
} from './admin/AdminOpsTabs';

interface AdminPanelProps {
  user: User | null;
  authReady: boolean;
  lang: Language;
  darkMode: boolean;
  onToggleLang: () => void;
  onToggleDark: () => void;
  onBackToPublic: () => void;
  onPublicCatalogChanged: () => void;
}

const NAV_ITEMS: { id: AdminTab; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', icon: LayoutDashboard },
  { id: 'students', icon: Users },
  { id: 'admissions', icon: UserPlus },
  { id: 'attendance', icon: CheckSquare },
  { id: 'fees', icon: Receipt },
  { id: 'idcards', icon: IdCard },
  { id: 'certificates', icon: Award },
  { id: 'results', icon: GraduationCap },
  { id: 'reports', icon: FileBarChart2 },
  { id: 'timetable', icon: CalendarClock },
  { id: 'teachers', icon: BarChart3 },
  { id: 'finance', icon: Wallet },
  { id: 'whatsapp', icon: MessageCircle },
  { id: 'notices', icon: Bell },
  { id: 'backup', icon: DatabaseBackup },
];

export function AdminPanel({
  user,
  authReady,
  lang,
  darkMode,
  onToggleLang,
  onToggleDark,
  onBackToPublic,
  onPublicCatalogChanged,
}: AdminPanelProps) {
  const t = getTranslations(lang);
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingRole, setCheckingRole] = useState(true);
  const [authError, setAuthError] = useState('');
  const [loadingData, setLoadingData] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; msg: string } | null>(null);

  // Admin Collections State
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [fees, setFees] = useState<FeeRecord[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [results, setResults] = useState<ResultRecord[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [teacherAttendance, setTeacherAttendance] = useState<TeacherAttendance[]>([]);
  const [finance, setFinance] = useState<FinanceEntry[]>([]);
  const [admissions, setAdmissions] = useState<OnlineAdmission[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [timetable, setTimetable] = useState<TimetableSlot[]>([]);
  const [courses, setCourses] = useState<Course[]>(DEFAULT_COURSES);

  const notify = (msg: string, kind: 'ok' | 'err' = 'ok') => {
    setToast({ kind, msg });
    window.setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setIsAdmin(false);
      setCheckingRole(false);
      return;
    }
    let active = true;
    setCheckingRole(true);
    const verify = async () => {
      if (isUserAdminEmail(user)) {
        if (active) {
          setIsAdmin(true);
          setCheckingRole(false);
        }
        return;
      }
      try {
        const snap = await getDoc(doc(db, 'admins', user.uid));
        if (active) setIsAdmin(snap.exists());
      } catch {
        if (active) setIsAdmin(false);
      } finally {
        if (active) setCheckingRole(false);
      }
    };
    void verify();
    return () => {
      active = false;
    };
  }, [user, authReady]);

  const loadAll = useCallback(async () => {
    setLoadingData(true);
    try {
      const data = await fetchAllAdminData();
      setStudents(data.students);
      setAttendance(data.attendance);
      setFees(data.fees);
      setCertificates(data.certificates);
      setResults(data.results);
      setTeachers(data.teachers);
      setTeacherAttendance(data.teacherAttendance);
      setFinance(data.finance);
      setAdmissions(data.admissions);
      setNotices(data.notices);
      setTimetable(data.timetable);
      setCourses(data.courses.length > 0 ? data.courses : DEFAULT_COURSES);
    } catch (err) {
      console.error(err);
      notify('Could not load some Firestore records.', 'err');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) {
      void loadAll();
    }
  }, [isAdmin, loadAll]);

  const handleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
    }
  };

  const handleLoadSample = async () => {
    setSeeding(true);
    try {
      await seedSampleAcademyData();
      await loadAll();
      onPublicCatalogChanged();
      notify('Sample academy data loaded successfully.');
    } catch {
      notify('Failed to load sample data.', 'err');
    } finally {
      setSeeding(false);
    }
  };

  // Sign-In Gate
  if (!authReady || checkingRole) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 text-sm">
        {t.common.loading}
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div dir={t.dir} className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 space-y-6 text-center shadow-sm">
          <div className="flex justify-center">
            <BrandLogo size={64} />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              {t.admin.signInTitle}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {user && !isAdmin ? t.admin.accessDenied : t.admin.signInSub}
            </p>
            {user && !isAdmin && (
              <div className="text-xs font-mono text-rose-600 dark:text-rose-400">
                Signed in as: {user.email}
              </div>
            )}
          </div>

          {authError && (
            <div className="text-xs text-rose-600 dark:text-rose-400">{authError}</div>
          )}

          <div className="space-y-2.5">
            {!user ? (
              <button
                type="button"
                onClick={handleSignIn}
                className="w-full py-3 px-4 text-sm font-semibold rounded-lg bg-[#0e3654] dark:bg-sky-600 text-white hover:bg-[#144a72] dark:hover:bg-sky-500 transition-colors"
              >
                {t.admin.signInBtn}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => logoutUser()}
                className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {t.admin.signOut}
              </button>
            )}
            <button
              type="button"
              onClick={onBackToPublic}
              className="w-full py-2.5 px-4 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            >
              {t.admin.backToSite}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div dir={t.dir} className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Sidebar */}
      <aside
        className={`no-print fixed lg:static inset-y-0 left-0 z-50 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col transition-transform ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo size={32} />
            <span className="font-display font-bold text-sm truncate text-[#0e3654] dark:text-white">
              {t.brandShort}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV_ITEMS.map(({ id, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setActiveTab(id);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                activeTab === id
                  ? 'bg-[#0e3654] dark:bg-sky-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{t.admin.tabs[id]}</span>
            </button>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1">
          <button
            type="button"
            onClick={onBackToPublic}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Home className="w-4 h-4" />
            <span>{t.admin.backToSite}</span>
          </button>
          <button
            type="button"
            onClick={() => logoutUser()}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
          >
            <LogOut className="w-4 h-4" />
            <span>{t.admin.signOut}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="no-print h-16 px-4 sm:px-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="font-display font-semibold text-base sm:text-lg truncate">
              {t.admin.tabs[activeTab]}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden md:inline text-xs text-slate-500 dark:text-slate-400 font-mono">
              {user.email}
            </span>
            <button
              type="button"
              onClick={onToggleLang}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700"
            >
              <Languages className="w-3.5 h-3.5" />
              <span>{t.common.languageLabel}</span>
            </button>
            <button
              type="button"
              onClick={onToggleDark}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700"
              aria-label="Toggle dark mode"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {toast && (
          <div className={`no-print mx-4 sm:mx-6 mt-4 px-4 py-2.5 text-xs font-medium rounded-lg border ${
            toast.kind === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-300'
          }`}>
            {toast.msg}
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 max-w-[1400px] w-full mx-auto">
          {loadingData && students.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">{t.common.loading}</div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <DashboardTab
                  students={students}
                  attendance={attendance}
                  fees={fees}
                  finance={finance}
                  admissions={admissions}
                  onNavigate={setActiveTab}
                  onLoadSample={handleLoadSample}
                  seeding={seeding}
                />
              )}

              {activeTab === 'students' && (
                <StudentsTab
                  students={students}
                  courses={courses}
                  onSave={async (data, existingId) => {
                    const saved = await saveStudent(data, existingId);
                    setStudents((prev) =>
                      existingId ? prev.map((s) => (s.id === existingId ? saved : s)) : [saved, ...prev]
                    );
                    notify(existingId ? 'Student updated.' : 'Student registered & portal created.');
                  }}
                  onDelete={async (id, code) => {
                    await deleteStudentRecord(id, code);
                    setStudents((prev) => prev.filter((s) => s.id !== id));
                    notify('Student deleted.');
                  }}
                />
              )}

              {activeTab === 'admissions' && (
                <AdmissionsTab
                  admissions={admissions}
                  onApprove={async (adm) => {
                    const newCode = `BCA-${new Date().getFullYear()}-${String(students.length + 1).padStart(3, '0')}`;
                    const courseObj = courses.find((c) => c.title === adm.course);
                    const enrolled = await saveStudent({
                      studentCode: newCode,
                      name: adm.name,
                      fatherName: adm.fatherName,
                      phone: adm.phone,
                      whatsapp: adm.whatsapp || adm.phone,
                      course: adm.course,
                      batch: adm.preferredBatch,
                      monthlyFee: courseObj?.fee || 2000,
                      admissionDate: todayISO(),
                      status: 'active',
                      address: adm.address || '',
                    });
                    await updateAdmissionStatus(adm.id, adm, 'approved');
                    setStudents((prev) => [enrolled, ...prev]);
                    setAdmissions((prev) =>
                      prev.map((a) => (a.id === adm.id ? { ...a, status: 'approved' } : a))
                    );
                    notify(`Approved & enrolled as ${newCode}.`);
                  }}
                  onReject={async (adm) => {
                    await updateAdmissionStatus(adm.id, adm, 'rejected');
                    setAdmissions((prev) =>
                      prev.map((a) => (a.id === adm.id ? { ...a, status: 'rejected' } : a))
                    );
                    notify('Admission rejected.');
                  }}
                  onDelete={async (id) => {
                    await deleteAdmission(id);
                    setAdmissions((prev) => prev.filter((a) => a.id !== id));
                    notify('Application deleted.');
                  }}
                />
              )}

              {activeTab === 'attendance' && (
                <AttendanceTab
                  students={students}
                  attendance={attendance}
                  onMark={async (student, date, status) => {
                    const rec = await markStudentAttendance(student, date, status, attendance);
                    setAttendance((prev) => [...prev.filter((a) => a.id !== rec.id), rec]);
                    notify(`Marked ${student.name} as ${status}.`);
                  }}
                />
              )}

              {activeTab === 'fees' && (
                <FeesTab
                  students={students}
                  fees={fees}
                  onSaveFee={async (payload, student, existingId) => {
                    const saved = await saveFeeRecord(payload, student, existingId);
                    setFees((prev) => [...prev.filter((f) => f.id !== saved.id), saved]);
                    notify(payload.status === 'paid' ? `Fee marked paid (${saved.receiptNo}).` : 'Fee marked unpaid.');
                  }}
                />
              )}

              {activeTab === 'idcards' && <IdCardsTab students={students} />}

              {activeTab === 'certificates' && (
                <CertificatesTab
                  students={students}
                  certificates={certificates}
                  onSave={async (payload, stu) => {
                    const saved = await saveCertificate(payload, stu);
                    setCertificates((prev) => [saved, ...prev]);
                    notify(`Certificate ${saved.certNumber} registered.`);
                  }}
                  onDelete={async (id) => {
                    await deleteCertificate(id);
                    setCertificates((prev) => prev.filter((c) => c.id !== id));
                    notify('Certificate deleted.');
                  }}
                />
              )}

              {activeTab === 'results' && (
                <ResultsTab
                  students={students}
                  results={results}
                  onSave={async (payload, stu) => {
                    const saved = await saveResult(payload, stu);
                    setResults((prev) => [saved, ...prev]);
                    notify('Result saved & student portal updated.');
                  }}
                  onDelete={async (id) => {
                    await deleteResult(id);
                    setResults((prev) => prev.filter((r) => r.id !== id));
                    notify('Result deleted.');
                  }}
                />
              )}

              {activeTab === 'reports' && (
                <ReportsTab students={students} attendance={attendance} fees={fees} />
              )}

              {activeTab === 'timetable' && (
                <TimetableAdminTab
                  timetable={timetable}
                  courses={courses}
                  teachers={teachers}
                  onSave={async (payload) => {
                    const saved = await saveTimetableSlot(payload);
                    setTimetable((prev) => [...prev, saved]);
                    onPublicCatalogChanged();
                    notify('Timetable slot added.');
                  }}
                  onDelete={async (id) => {
                    await deleteTimetableSlot(id);
                    setTimetable((prev) => prev.filter((tItem) => tItem.id !== id));
                    onPublicCatalogChanged();
                    notify('Timetable slot deleted.');
                  }}
                />
              )}

              {activeTab === 'teachers' && (
                <TeachersTab
                  teachers={teachers}
                  teacherAttendance={teacherAttendance}
                  onSave={async (payload) => {
                    const saved = await saveTeacher(payload);
                    setTeachers((prev) => [saved, ...prev]);
                    notify('Teacher added.');
                  }}
                  onDelete={async (id) => {
                    await deleteTeacher(id);
                    setTeachers((prev) => prev.filter((tItem) => tItem.id !== id));
                    notify('Teacher removed.');
                  }}
                  onMarkAttendance={async (teacher, date, status) => {
                    const rec = await markTeacherAttendance(teacher, date, status, teacherAttendance);
                    setTeacherAttendance((prev) => [...prev.filter((r) => r.id !== rec.id), rec]);
                    notify(`Teacher ${teacher.name}: ${status}.`);
                  }}
                />
              )}

              {activeTab === 'finance' && (
                <FinanceTab
                  entries={finance}
                  onSave={async (payload) => {
                    const saved = await saveFinanceEntry(payload);
                    setFinance((prev) => [saved, ...prev]);
                    notify('Finance entry saved.');
                  }}
                  onDelete={async (id) => {
                    await deleteFinanceEntry(id);
                    setFinance((prev) => prev.filter((f) => f.id !== id));
                    notify('Entry deleted.');
                  }}
                />
              )}

              {activeTab === 'whatsapp' && <WhatsAppBroadcastTab students={students} />}

              {activeTab === 'notices' && (
                <NoticesAdminTab
                  notices={notices}
                  onSave={async (payload) => {
                    const saved = await saveNotice(payload);
                    setNotices((prev) => [saved, ...prev]);
                    onPublicCatalogChanged();
                    notify('Notice published.');
                  }}
                  onDelete={async (id) => {
                    await deleteNotice(id);
                    setNotices((prev) => prev.filter((n) => n.id !== id));
                    onPublicCatalogChanged();
                    notify('Notice deleted.');
                  }}
                />
              )}

              {activeTab === 'backup' && (
                <BackupTab
                  fullState={{
                    students,
                    attendance,
                    fees,
                    certificates,
                    results,
                    teachers,
                    teacherAttendance,
                    finance,
                    admissions,
                    notices,
                    timetable,
                    courses,
                  }}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
