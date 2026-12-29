import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Languages,
  Lock,
  Menu,
  Moon,
  Printer,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { Academy3DScene } from './Academy3DScene';
import { BrandLogo } from './BrandLogo';
import { StudentIdCard3D } from './StudentIdCard3D';
import { Tilt3DCard } from './Tilt3DCard';
import { TYPING_30_DAY_PLAN, TYPING_PRACTICE_ROWS } from '../data/defaults';
import { getTranslations } from '../i18n';
import { fetchStudentPortalCard, submitOnlineAdmission } from '../services/academyService';
import type { Course, Language, Notice, StudentPortalCard, TimetableSlot } from '../types';
import { buildWhatsAppLink, formatPKR, sanitizeId } from '../utils/helpers';

interface PublicWebsiteProps {
  courses: Course[];
  timetable: TimetableSlot[];
  notices: Notice[];
  lang: Language;
  darkMode: boolean;
  onToggleLang: () => void;
  onToggleDark: () => void;
  onOpenAdmin: () => void;
  initialPortalId?: string;
}

export function PublicWebsite({
  courses,
  timetable,
  notices,
  lang,
  darkMode,
  onToggleLang,
  onToggleDark,
  onOpenAdmin,
  initialPortalId = '',
}: PublicWebsiteProps) {
  const t = getTranslations(lang);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [batchFilter, setBatchFilter] = useState<string>('All');
  const [noticeFilter, setNoticeFilter] = useState<string>('all');

  // Online Admission State
  const [admName, setAdmName] = useState('');
  const [admFather, setAdmFather] = useState('');
  const [admPhone, setAdmPhone] = useState('');
  const [admWhatsapp, setAdmWhatsapp] = useState('');
  const [admCourse, setAdmCourse] = useState(courses[0]?.title || 'Diploma in Information Technology (DIT)');
  const [admBatch, setAdmBatch] = useState('Morning');
  const [admEducation, setAdmEducation] = useState('');
  const [admAddress, setAdmAddress] = useState('');
  const [admSubmitting, setAdmSubmitting] = useState(false);
  const [admError, setAdmError] = useState('');
  const [admSuccessId, setAdmSuccessId] = useState('');

  // Student Portal State
  const [portalQuery, setPortalQuery] = useState(initialPortalId);
  const [portalLoading, setPortalLoading] = useState(false);
  const [portalResult, setPortalResult] = useState<StudentPortalCard | null>(null);
  const [portalSearched, setPortalSearched] = useState(false);
  const [portalError, setPortalError] = useState('');

  useEffect(() => {
    if (courses.length > 0 && !courses.some((c) => c.title === admCourse)) {
      setAdmCourse(courses[0].title);
    }
  }, [courses, admCourse]);

  const handlePortalLookup = async (overrideId?: string) => {
    const raw = (overrideId ?? portalQuery).trim();
    if (!raw) return;
    const code = sanitizeId(raw);
    setPortalQuery(code);
    setPortalLoading(true);
    setPortalError('');
    setPortalSearched(true);
    try {
      const card = await fetchStudentPortalCard(code);
      setPortalResult(card);
    } catch {
      setPortalResult(null);
      setPortalError('Unable to check portal right now. Please try again.');
    } finally {
      setPortalLoading(false);
    }
  };

  useEffect(() => {
    if (initialPortalId) {
      void handlePortalLookup(initialPortalId);
      const el = document.getElementById('portal');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPortalId]);

  const handleAdmissionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdmError('');
    if (admName.trim().length < 2 || admFather.trim().length < 2 || admPhone.trim().length < 7) {
      setAdmError('Please enter student name, father name, and a valid mobile number.');
      return;
    }
    setAdmSubmitting(true);
    try {
      const id = await submitOnlineAdmission({
        name: admName,
        fatherName: admFather,
        phone: admPhone,
        whatsapp: admWhatsapp || admPhone,
        course: admCourse,
        preferredBatch: admBatch,
        education: admEducation,
        address: admAddress,
      });
      setAdmSuccessId(id);
      setAdmName('');
      setAdmFather('');
      setAdmPhone('');
      setAdmWhatsapp('');
      setAdmEducation('');
      setAdmAddress('');
    } catch {
      setAdmError('Could not submit application. Please check your connection and try again.');
    } finally {
      setAdmSubmitting(false);
    }
  };

  const filteredTimetable = batchFilter === 'All'
    ? timetable
    : timetable.filter((slot) => slot.batch.toLowerCase() === batchFilter.toLowerCase());

  const filteredNotices = noticeFilter === 'all'
    ? notices
    : notices.filter((n) => n.category === noticeFilter);

  const jumpToCourseAdmission = (courseTitle: string) => {
    setAdmCourse(courseTitle);
    document.getElementById('admission')?.scrollIntoView({ behavior: 'smooth' });
  };

  const totalDays = portalResult
    ? (portalResult.presentDays || 0) + (portalResult.absentDays || 0) + (portalResult.leaveDays || 0)
    : 0;
  const attendancePct = totalDays > 0 && portalResult
    ? Math.round(((portalResult.presentDays || 0) / totalDays) * 100)
    : 0;

  return (
    <div dir={t.dir} className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Navigation Bar — clean single-row 3-zone structure */}
      <header className="no-print sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Brand mark */}
          <a href="#home" className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <BrandLogo size={36} />
            <span className="font-display font-bold text-lg tracking-tight text-[#0e3654] dark:text-white">
              {t.brandShort}
            </span>
          </a>

          {/* Zone 2: Single-line nav links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#home" className="hover:text-[#0e3654] dark:hover:text-sky-400 transition-colors whitespace-nowrap shrink-0">
              {t.nav.home}
            </a>
            <a href="#courses" className="hover:text-[#0e3654] dark:hover:text-sky-400 transition-colors whitespace-nowrap shrink-0">
              {t.nav.courses}
            </a>
            <a href="#timetable" className="hover:text-[#0e3654] dark:hover:text-sky-400 transition-colors whitespace-nowrap shrink-0">
              {t.nav.timetable}
            </a>
            <a href="#notices" className="hover:text-[#0e3654] dark:hover:text-sky-400 transition-colors whitespace-nowrap shrink-0">
              {t.nav.notices}
            </a>
            <a href="#portal" className="hover:text-[#0e3654] dark:hover:text-sky-400 transition-colors whitespace-nowrap shrink-0">
              {t.nav.portal}
            </a>
          </nav>

          {/* Zone 3: Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleLang}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              title="Switch English / Pashto"
            >
              <Languages className="w-3.5 h-3.5" />
              <span>{t.common.languageLabel}</span>
            </button>

            <button
              type="button"
              onClick={onToggleDark}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
              aria-label="Toggle dark mode"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onOpenAdmin}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{t.nav.admin}</span>
            </button>

            <a
              href="#admission"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#0e3654] dark:bg-sky-600 text-white hover:bg-[#144a72] dark:hover:bg-sky-500 transition-colors whitespace-nowrap shrink-0"
            >
              {t.nav.admission}
            </a>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
              aria-label="Menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-3 space-y-2">
            {[
              ['#home', t.nav.home],
              ['#courses', t.nav.courses],
              ['#timetable', t.nav.timetable],
              ['#notices', t.nav.notices],
              ['#portal', t.nav.portal],
              ['#admission', t.nav.admission],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2 text-sm font-medium text-slate-700 dark:text-slate-200 border-b border-slate-100 dark:border-slate-800 last:border-b-0"
              >
                {label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAdmin();
              }}
              className="w-full py-2.5 text-sm font-semibold rounded-lg bg-[#0e3654] dark:bg-sky-600 text-white"
            >
              {t.nav.admin}
            </button>
          </div>
        )}
      </header>

      {/* Hero Section with Interactive Three.js 3D Emblem */}
      <section id="home" className="no-print border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Hero Copy */}
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="text-xs font-medium text-sky-700 dark:text-sky-400 tracking-wide">
                {t.hero.kicker}
              </div>

              <h1
                className="font-display font-bold text-slate-900 dark:text-white leading-[1.08] tracking-tight max-w-2xl"
                style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.65rem)', textWrap: 'balance' }}
              >
                {t.hero.title}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                {t.hero.subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href="#admission"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-lg bg-[#0e3654] dark:bg-sky-600 text-white hover:bg-[#144a72] dark:hover:bg-sky-500 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{t.hero.ctaPrimary}</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href="#portal"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{t.hero.ctaSecondary}</span>
                </a>
              </div>
            </div>

            {/* Interactive 3D WebGL Stage */}
            <div className="lg:col-span-6 relative min-h-[340px] sm:min-h-[420px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#0b1220]">
              <Academy3DScene darkMode={darkMode} />
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between pointer-events-none text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-white/80 dark:bg-slate-900/80 px-3 py-1.5 rounded-lg border border-slate-200/80 dark:border-slate-700/80">
                <span>{t.brand}</span>
                <span>{t.hero.dragHint}</span>
              </div>
            </div>
          </div>

          {/* Full-width 4-Column Highlights Strip */}
          <div className="mt-10 pt-8 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { label: t.highlights.h1Label, value: t.highlights.h1Value, sub: t.highlights.h1Sub },
              { label: t.highlights.h2Label, value: t.highlights.h2Value, sub: t.highlights.h2Sub },
              { label: t.highlights.h3Label, value: t.highlights.h3Value, sub: t.highlights.h3Sub },
              { label: t.highlights.h4Label, value: t.highlights.h4Value, sub: t.highlights.h4Sub },
            ].map((item) => (
              <div key={item.label} className="space-y-1">
                <div className="text-xs text-slate-500 dark:text-slate-400">{item.label}</div>
                <div className="font-display font-bold text-2xl text-[#0e3654] dark:text-sky-400 tabular-nums">
                  {item.value}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300">{item.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Academic Programs (Courses) with 3D Perspective Tilt Cards */}
      <section id="courses" className="no-print py-16 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t.sections.coursesTitle}
            </h2>
            <p className="text-slate-600 dark:text-slate-300">{t.sections.coursesSub}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((course, idx) => (
              <Tilt3DCard key={course.id} maxTilt={6} className="h-full">
                <article className="h-full flex flex-col justify-between p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-colors hover:border-sky-300 dark:hover:border-sky-700">
                  <div className="space-y-3">
                    <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums flex items-center gap-2 flex-wrap">
                      <span>{String(idx + 1).padStart(2, '0')}</span>
                      <span aria-hidden="true">·</span>
                      <span>{course.duration}</span>
                      <span aria-hidden="true">·</span>
                      <span>{course.level}</span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white leading-snug">
                      {lang === 'ps' && course.titlePs ? course.titlePs : course.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {lang === 'ps' && course.summaryPs ? course.summaryPs : course.summary}
                    </p>
                    {course.modules && course.modules.length > 0 && (
                      <ul className="pt-2 space-y-1 text-xs text-slate-600 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800">
                        {course.modules.slice(0, 4).map((m) => (
                          <li key={m} className="flex items-start gap-2">
                            <span className="text-sky-600 dark:text-sky-400 font-semibold">—</span>
                            <span>{m}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="pt-5 mt-5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">Monthly Fee</div>
                      <div className="font-mono font-semibold text-base text-[#0e3654] dark:text-sky-400 tabular-nums">
                        {formatPKR(course.fee)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => jumpToCourseAdmission(course.title)}
                      className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#0e3654] dark:bg-sky-600 text-white hover:bg-[#144a72] dark:hover:bg-sky-500 whitespace-nowrap shrink-0"
                    >
                      {t.nav.admission}
                    </button>
                  </div>
                </article>
              </Tilt3DCard>
            ))}
          </div>
        </div>
      </section>

      {/* Practical Typing Lab & Authentic Campus Photo */}
      <section className="no-print py-16 bg-white dark:bg-slate-900/40 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
              <div className="space-y-2">
                <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {t.sections.typingTitle}
                </h2>
                <p className="text-slate-600 dark:text-slate-300">{t.sections.typingSub}</p>
              </div>

              <Tilt3DCard maxTilt={4} className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <img
                  src="/assets/aistudio/IMG-20261129-WA0003_61038c8a.jpg"
                  alt="Typing Guide Practical - Correct Finger Placement on Keyboard"
                  referrerPolicy="no-referrer"
                  className="w-full h-auto object-cover"
                />
              </Tilt3DCard>
            </div>

            <div className="lg:col-span-5 flex flex-col justify-between gap-6">
              {/* Practice Rows */}
              <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 space-y-4">
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Daily Practice Rows (10× Each)
                </h3>
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {TYPING_PRACTICE_ROWS.map((row) => (
                    <div key={row.step} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                      <span className="font-mono font-semibold text-[#0e3654] dark:text-sky-400">
                        {row.step}. {row.keys}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 text-right">{row.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 30-Day Plan */}
              <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 space-y-4">
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  30-Day Speed Roadmap
                </h3>
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {TYPING_30_DAY_PLAN.map((plan) => (
                    <div key={plan.days} className="py-2 flex items-center justify-between gap-3 text-xs sm:text-sm">
                      <span className="font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap">{plan.days}</span>
                      <span className="text-slate-600 dark:text-slate-400 text-right">{plan.focus}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Authentic Academy Hands-On Photo Feature */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 aspect-[4/5] max-h-[460px]">
              <img
                src="/assets/aistudio/IMG-20261214-WA0004_175b526f.jpg"
                alt="Students practicing practical typing with external keyboard and laptop at Burhan Computer Academy Pishin"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/15 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 text-white space-y-1">
                <div className="text-xs text-sky-200">{t.city}</div>
                <div className="font-display font-semibold text-base">
                  Practical keyboard and laptop sessions at Burhan Computer Academy
                </div>
              </div>
            </div>
            <div className="lg:col-span-7 space-y-4">
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                {t.sections.campusTitle}
              </h2>
              <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                {t.sections.campusSub}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-slate-200 dark:border-slate-800">
                <div className="space-y-1">
                  <div className="font-display font-semibold text-base text-slate-900 dark:text-white">
                    Daily P/A Attendance & Fee Tracking
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Every student has an assigned ID with digital attendance records, fee receipts, and exam marks parents can verify online.
                  </p>
                </div>
                <div className="space-y-1">
                  <div className="font-display font-semibold text-base text-slate-900 dark:text-white">
                    Verified Certificates & QR ID Cards
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Graduates receive registered diploma certificates linked to their Student ID and scannable QR code cards.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Class Timetable */}
      <section id="timetable" className="no-print py-16 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                {t.sections.timetableTitle}
              </h2>
              <p className="text-slate-600 dark:text-slate-300">{t.sections.timetableSub}</p>
            </div>
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 self-start">
              {['All', 'Morning', 'Afternoon', 'Evening'].map((batch) => (
                <button
                  key={batch}
                  type="button"
                  onClick={() => setBatchFilter(batch)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    batchFilter === batch
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {batch}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-3.5 px-4">Course</th>
                  <th className="py-3.5 px-4">Teacher</th>
                  <th className="py-3.5 px-4">Class Time</th>
                  <th className="py-3.5 px-4">Days</th>
                  <th className="py-3.5 px-4">Batch / Lab</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredTimetable.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500 dark:text-slate-400">
                      {t.common.empty}
                    </td>
                  </tr>
                ) : (
                  filteredTimetable.map((slot) => (
                    <tr key={slot.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="py-3.5 px-4 font-medium text-slate-900 dark:text-white">{slot.course}</td>
                      <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">{slot.teacherName}</td>
                      <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-[#0e3654] dark:text-sky-400 whitespace-nowrap">
                        {slot.timeRange}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">{slot.days}</td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {slot.batch} · {slot.room || 'Lab A'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Notices & Announcements */}
      <section id="notices" className="no-print py-16 bg-white dark:bg-slate-900/40 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                {t.sections.noticesTitle}
              </h2>
              <p className="text-slate-600 dark:text-slate-300">{t.sections.noticesSub}</p>
            </div>
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 self-start">
              {[
                ['all', 'All'],
                ['exam', 'Exam'],
                ['holiday', 'Holiday'],
                ['admission', 'Admission'],
              ].map(([val, lbl]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setNoticeFilter(val)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    noticeFilter === val
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredNotices.map((notice) => (
              <article
                key={notice.id}
                className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3"
              >
                <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 capitalize">
                  <span className="font-semibold text-sky-700 dark:text-sky-400">{notice.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{notice.date}</span>
                  {notice.pinned && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-amber-600 dark:text-amber-400 font-medium">Pinned</span>
                    </>
                  )}
                </div>
                <h3 className="font-display font-semibold text-lg text-slate-900 dark:text-white leading-snug">
                  {lang === 'ps' && notice.titlePs ? notice.titlePs : notice.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {lang === 'ps' && notice.bodyPs ? notice.bodyPs : notice.body}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Student Portal (Exact-ID Lookup + 3D Flip QR ID Card) */}
      <section id="portal" className="py-16 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="max-w-2xl space-y-2 no-print">
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t.sections.portalTitle}
            </h2>
            <p className="text-slate-600 dark:text-slate-300">{t.sections.portalSub}</p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handlePortalLookup();
            }}
            className="no-print max-w-xl flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={portalQuery}
                onChange={(e) => setPortalQuery(e.target.value)}
                placeholder={t.portal.placeholder}
                className="w-full pl-10 pr-4 py-2.5 text-sm font-mono uppercase rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <button
              type="submit"
              disabled={portalLoading}
              className="px-6 py-2.5 text-sm font-semibold rounded-lg bg-[#0e3654] dark:bg-sky-600 text-white hover:bg-[#144a72] dark:hover:bg-sky-500 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {portalLoading ? t.common.loading : t.portal.search}
            </button>
          </form>

          {portalError && (
            <div className="no-print max-w-xl text-sm text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 rounded-lg px-4 py-3">
              {portalError}
            </div>
          )}

          {portalSearched && !portalLoading && !portalResult && !portalError && (
            <div className="no-print max-w-xl text-sm text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-6">
              {t.portal.notFound}
            </div>
          )}

          {portalResult && (
            <div className="print-area p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-8">
              <div className="flex flex-col lg:flex-row gap-8 items-start justify-between">
                <div className="flex-1 space-y-6 w-full">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
                    <div>
                      <div className="text-xs font-mono text-sky-700 dark:text-sky-400 font-semibold tabular-nums">
                        {portalResult.studentCode} · {portalResult.batch} · {portalResult.status.toUpperCase()}
                      </div>
                      <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-1">
                        {portalResult.name}
                      </h3>
                      <div className="text-sm text-slate-600 dark:text-slate-300">
                        {portalResult.fatherName ? `S/O ${portalResult.fatherName} · ` : ''}
                        {portalResult.course}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="no-print inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{t.common.print}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {/* Attendance */}
                    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                      <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.portal.attendance}</div>
                      <div className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                        {attendancePct}%
                      </div>
                      <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div className="h-full bg-emerald-600" style={{ width: `${attendancePct}%` }} />
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300 tabular-nums flex items-center gap-3">
                        <span>{t.portal.present}: {portalResult.presentDays || 0}</span>
                        <span>{t.portal.absent}: {portalResult.absentDays || 0}</span>
                        <span>{t.portal.leave}: {portalResult.leaveDays || 0}</span>
                      </div>
                    </div>

                    {/* Fee Status */}
                    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                      <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.portal.feeStatus}</div>
                      <div className={`font-display text-xl font-bold ${
                        portalResult.feeStatus === 'paid'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : portalResult.feeStatus === 'partial'
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-rose-700 dark:text-rose-400'
                      }`}>
                        {portalResult.feeStatus === 'paid'
                          ? t.portal.paid
                          : portalResult.feeStatus === 'partial'
                          ? t.portal.partial
                          : t.portal.unpaid}
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                        Monthly Fee: {formatPKR(portalResult.monthlyFee || 0)}
                      </div>
                      {portalResult.lastReceiptNo && (
                        <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                          Last Receipt: {portalResult.lastReceiptNo} ({portalResult.lastPaidMonth})
                        </div>
                      )}
                    </div>

                    {/* Exam Result */}
                    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                      <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.portal.result}</div>
                      {portalResult.latestExamTitle ? (
                        <>
                          <div className="font-display text-xl font-bold text-[#0e3654] dark:text-sky-400 tabular-nums">
                            {portalResult.latestPercentage ?? 0}% · Grade {portalResult.latestGrade}
                          </div>
                          <div className="text-xs text-slate-600 dark:text-slate-300">
                            {portalResult.latestExamTitle} · {(portalResult.latestResultStatus || 'pass').toUpperCase()}
                          </div>
                          {portalResult.typingWpm ? (
                            <div className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                              Typing Speed: {portalResult.typingWpm} WPM
                            </div>
                          ) : null}
                        </>
                      ) : (
                        <div className="text-sm text-slate-500 dark:text-slate-400">No exam result posted yet.</div>
                      )}
                    </div>

                    {/* Certificate */}
                    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                      <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.portal.certificate}</div>
                      {portalResult.certNumber ? (
                        <>
                          <div className="font-mono font-semibold text-base text-slate-900 dark:text-white tabular-nums">
                            {portalResult.certNumber}
                          </div>
                          <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium capitalize">
                            Status: {portalResult.certStatus || 'issued'} · {portalResult.certIssueDate}
                          </div>
                        </>
                      ) : (
                        <div className="text-sm text-slate-500 dark:text-slate-400">Certificate not issued yet.</div>
                      )}
                    </div>
                  </div>
                </div>

                {/* 3D Flip QR ID Card */}
                <div className="w-full lg:w-[360px] shrink-0 flex flex-col items-center">
                  <StudentIdCard3D
                    studentCode={portalResult.studentCode}
                    name={portalResult.name}
                    fatherName={portalResult.fatherName}
                    course={portalResult.course}
                    batch={portalResult.batch}
                    status={portalResult.status}
                    hintText={t.portal.idCardHint}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Online Admission Form (#11) */}
      <section id="admission" className="no-print py-16 bg-white dark:bg-slate-900/40">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="space-y-2 text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t.sections.admissionTitle}
            </h2>
            <p className="text-slate-600 dark:text-slate-300">{t.sections.admissionSub}</p>
          </div>

          {admSuccessId ? (
            <div className="p-8 rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 text-center space-y-4">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400 mx-auto" />
              <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                {t.admission.successTitle}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                {t.admission.successBody}
              </p>
              <div className="font-mono text-xs text-slate-500 dark:text-slate-400">
                Reference: {admSuccessId}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <a
                  href={buildWhatsAppLink(
                    '03258210001',
                    `Assalam-o-Alaikum Burhan Computer Academy, I submitted an online admission form. Reference: ${admSuccessId}`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500"
                >
                  Confirm on WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => setAdmSuccessId('')}
                  className="px-5 py-2.5 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Submit Another
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleAdmissionSubmit}
              className="p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t.admission.name} *
                  </label>
                  <input
                    required
                    value={admName}
                    onChange={(e) => setAdmName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t.admission.fatherName} *
                  </label>
                  <input
                    required
                    value={admFather}
                    onChange={(e) => setAdmFather(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t.admission.phone} *
                  </label>
                  <input
                    required
                    type="tel"
                    placeholder="03XX-XXXXXXX"
                    value={admPhone}
                    onChange={(e) => setAdmPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t.admission.whatsapp}
                  </label>
                  <input
                    type="tel"
                    placeholder="03XX-XXXXXXX"
                    value={admWhatsapp}
                    onChange={(e) => setAdmWhatsapp(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t.admission.course} *
                  </label>
                  <select
                    value={admCourse}
                    onChange={(e) => setAdmCourse(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.title}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t.admission.batch}
                  </label>
                  <select
                    value={admBatch}
                    onChange={(e) => setAdmBatch(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="Morning">{t.admission.morning}</option>
                    <option value="Afternoon">{t.admission.afternoon}</option>
                    <option value="Evening">{t.admission.evening}</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t.admission.education}
                  </label>
                  <input
                    placeholder="e.g. Matric / FA / FSc"
                    value={admEducation}
                    onChange={(e) => setAdmEducation(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t.admission.address}
                  </label>
                  <input
                    placeholder="Village / Area, Pishin"
                    value={admAddress}
                    onChange={(e) => setAdmAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              {admError && (
                <div className="text-sm text-rose-700 dark:text-rose-400">{admError}</div>
              )}

              <button
                type="submit"
                disabled={admSubmitting}
                className="w-full py-3 text-sm font-semibold rounded-lg bg-[#0e3654] dark:bg-sky-600 text-white hover:bg-[#144a72] dark:hover:bg-sky-500 disabled:opacity-60 transition-colors"
              >
                {admSubmitting ? t.admission.submitting : t.admission.submit}
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="no-print border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <BrandLogo size={28} />
            <span>
              <strong className="text-slate-800 dark:text-slate-200 font-semibold">{t.brand}</strong> · {t.city}
            </span>
          </div>
          <div className="flex items-center gap-5">
            <a href="#courses" className="hover:text-slate-900 dark:hover:text-white">{t.nav.courses}</a>
            <a href="#portal" className="hover:text-slate-900 dark:hover:text-white">{t.nav.portal}</a>
            <a href="#admission" className="hover:text-slate-900 dark:hover:text-white">{t.nav.admission}</a>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="hover:text-slate-900 dark:hover:text-white font-medium"
            >
              {t.nav.admin}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
