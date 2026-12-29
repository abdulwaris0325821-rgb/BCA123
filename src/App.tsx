import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from './firebase';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PublicWebsite } from './components/PublicWebsite';
import { AdminPanel } from './components/AdminPanel';
import { DEFAULT_COURSES, DEFAULT_NOTICES, DEFAULT_TIMETABLE } from './data/defaults';
import {
  fetchPublicCourses,
  fetchPublicNotices,
  fetchPublicTimetable,
} from './services/academyService';
import type { Course, Language, Notice, TimetableSlot } from './types';

function AppShell() {
  const [view, setView] = useState<'public' | 'admin'>('public');
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('bca_lang');
    return saved === 'ps' ? 'ps' : 'en';
  });
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('bca_theme') === 'dark';
  });

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [courses, setCourses] = useState<Course[]>(DEFAULT_COURSES);
  const [timetable, setTimetable] = useState<TimetableSlot[]>(DEFAULT_TIMETABLE);
  const [notices, setNotices] = useState<Notice[]>(DEFAULT_NOTICES);

  const initialPortalId =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('portal') || ''
      : '';

  // Sync Tailwind v4 `.dark` class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem('bca_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  // Sync RTL/LTR direction for Pashto / English
  useEffect(() => {
    document.documentElement.dir = lang === 'ps' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang === 'ps' ? 'ps' : 'en';
    localStorage.setItem('bca_lang', lang);
  }, [lang]);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const refreshPublicCatalog = useCallback(async () => {
    const [c, tt, n] = await Promise.all([
      fetchPublicCourses(),
      fetchPublicTimetable(),
      fetchPublicNotices(),
    ]);
    setCourses(c);
    setTimetable(tt);
    setNotices(n);
  }, []);

  useEffect(() => {
    void refreshPublicCatalog();
  }, [refreshPublicCatalog]);

  if (view === 'admin') {
    return (
      <AdminPanel
        user={user}
        authReady={authReady}
        lang={lang}
        darkMode={darkMode}
        onToggleLang={() => setLang((l) => (l === 'en' ? 'ps' : 'en'))}
        onToggleDark={() => setDarkMode((d) => !d)}
        onBackToPublic={() => setView('public')}
        onPublicCatalogChanged={() => void refreshPublicCatalog()}
      />
    );
  }

  return (
    <PublicWebsite
      courses={courses}
      timetable={timetable}
      notices={notices}
      lang={lang}
      darkMode={darkMode}
      onToggleLang={() => setLang((l) => (l === 'en' ? 'ps' : 'en'))}
      onToggleDark={() => setDarkMode((d) => !d)}
      onOpenAdmin={() => setView('admin')}
      initialPortalId={initialPortalId}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
