import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { DEFAULT_COURSES, DEFAULT_NOTICES, DEFAULT_TIMETABLE } from '../data/defaults';
import type {
  AttendanceRecord,
  CertificateRecord,
  Course,
  FeeRecord,
  FinanceEntry,
  Notice,
  OnlineAdmission,
  ResultRecord,
  Student,
  StudentPortalCard,
  Teacher,
  TeacherAttendance,
  TimetableSlot,
} from '../types';
import { clipStr, currentMonthISO, generateDocId, sanitizeId, todayISO } from '../utils/helpers';

// -------- Public Catalog Reads --------

export async function fetchPublicCourses(): Promise<Course[]> {
  try {
    const q = query(collection(db, 'courses'), limit(30));
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_COURSES;
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Course, 'id'>) }));
  } catch (error) {
    console.warn('Public courses fallback:', error);
    return DEFAULT_COURSES;
  }
}

export async function fetchPublicTimetable(): Promise<TimetableSlot[]> {
  try {
    const q = query(collection(db, 'timetable'), limit(40));
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_TIMETABLE;
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TimetableSlot, 'id'>) }));
  } catch (error) {
    console.warn('Public timetable fallback:', error);
    return DEFAULT_TIMETABLE;
  }
}

export async function fetchPublicNotices(): Promise<Notice[]> {
  try {
    const q = query(collection(db, 'notices'), orderBy('date', 'desc'), limit(25));
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_NOTICES;
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Notice, 'id'>) }));
  } catch (error) {
    console.warn('Public notices fallback:', error);
    return DEFAULT_NOTICES;
  }
}

// Exact-ID Student Portal Lookup (no list query — PII safe)
export async function fetchStudentPortalCard(rawStudentCode: string): Promise<StudentPortalCard | null> {
  const code = sanitizeId(rawStudentCode);
  if (!code || code.length < 3) return null;
  const path = `studentPortal/${code}`;
  try {
    const snap = await getDoc(doc(db, 'studentPortal', code));
    if (!snap.exists()) return null;
    return snap.data() as StudentPortalCard;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

// Public Online Admission Submission
export async function submitOnlineAdmission(payload: {
  name: string;
  fatherName: string;
  phone: string;
  whatsapp?: string;
  course: string;
  preferredBatch: string;
  education?: string;
  address?: string;
}): Promise<string> {
  const id = generateDocId('adm');
  const path = `admissions/${id}`;
  try {
    const docData: Record<string, unknown> = {
      name: clipStr(payload.name, 100),
      fatherName: clipStr(payload.fatherName, 100),
      phone: clipStr(payload.phone, 30),
      course: clipStr(payload.course, 80),
      preferredBatch: clipStr(payload.preferredBatch || 'Morning', 40),
      status: 'pending',
      createdAt: serverTimestamp(),
    };
    if (payload.whatsapp?.trim()) docData.whatsapp = clipStr(payload.whatsapp, 30);
    if (payload.education?.trim()) docData.education = clipStr(payload.education, 80);
    if (payload.address?.trim()) docData.address = clipStr(payload.address, 200);
    await setDoc(doc(db, 'admissions', id), docData);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// -------- Portal Card Sync Helper (Admin Only) --------

export async function syncPortalCardForStudent(
  student: Student,
  overrides?: Partial<Omit<StudentPortalCard, 'studentCode' | 'updatedAt'>>
): Promise<void> {
  const code = sanitizeId(student.studentCode);
  if (!code) return;
  const path = `studentPortal/${code}`;
  try {
    const existingSnap = await getDoc(doc(db, 'studentPortal', code));
    const base = existingSnap.exists() ? (existingSnap.data() as StudentPortalCard) : ({} as StudentPortalCard);

    const card: Record<string, unknown> = {
      studentCode: code,
      name: clipStr(overrides?.name ?? student.name, 100),
      fatherName: clipStr(overrides?.fatherName ?? student.fatherName, 100),
      course: clipStr(overrides?.course ?? student.course, 80),
      batch: clipStr(overrides?.batch ?? student.batch, 40),
      status: overrides?.status ?? student.status,
      monthlyFee: overrides?.monthlyFee ?? student.monthlyFee,
      presentDays: overrides?.presentDays ?? base.presentDays ?? 0,
      absentDays: overrides?.absentDays ?? base.absentDays ?? 0,
      leaveDays: overrides?.leaveDays ?? base.leaveDays ?? 0,
      feeStatus: overrides?.feeStatus ?? base.feeStatus ?? 'unpaid',
      updatedAt: serverTimestamp(),
    };

    const optStrings: Array<Exclude<keyof StudentPortalCard, 'studentCode' | 'updatedAt'>> = [
      'lastPaidMonth',
      'lastReceiptNo',
      'latestExamTitle',
      'latestGrade',
      'latestResultStatus',
      'certNumber',
      'certStatus',
      'certIssueDate',
    ];
    for (const key of optStrings) {
      const val = overrides?.[key] ?? base[key];
      if (typeof val === 'string' && val.trim().length > 0) {
        card[key] = clipStr(val, 80);
      }
    }
    const optNums: Array<Exclude<keyof StudentPortalCard, 'studentCode' | 'updatedAt'>> = ['latestPercentage', 'typingWpm'];
    for (const key of optNums) {
      const val = overrides?.[key] ?? base[key];
      if (typeof val === 'number' && Number.isFinite(val)) {
        card[key] = val;
      }
    }

    await setDoc(doc(db, 'studentPortal', code), card);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// -------- Admin Data Fetching (Bounded & Authenticated) --------

export async function fetchAllAdminData() {
  const fetchCol = async <T>(name: string, maxItems = 250): Promise<T[]> => {
    try {
      const snap = await getDocs(query(collection(db, name), limit(maxItems)));
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<T & { id: string }, 'id'>) } as T));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, name);
    }
  };

  const [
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
  ] = await Promise.all([
    fetchCol<Student>('students', 300),
    fetchCol<AttendanceRecord>('attendance', 600),
    fetchCol<FeeRecord>('fees', 400),
    fetchCol<CertificateRecord>('certificates', 300),
    fetchCol<ResultRecord>('results', 400),
    fetchCol<Teacher>('teachers', 100),
    fetchCol<TeacherAttendance>('teacherAttendance', 300),
    fetchCol<FinanceEntry>('finance', 400),
    fetchCol<OnlineAdmission>('admissions', 200),
    fetchCol<Notice>('notices', 100),
    fetchCol<TimetableSlot>('timetable', 100),
    fetchCol<Course>('courses', 50),
  ]);

  return {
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
  };
}

// -------- Students CRUD --------

export async function saveStudent(student: Omit<Student, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string): Promise<Student> {
  const id = existingId || generateDocId('stu');
  const code = sanitizeId(student.studentCode);
  const path = `students/${id}`;
  try {
    const data: Record<string, unknown> = {
      studentCode: code,
      name: clipStr(student.name, 100),
      fatherName: clipStr(student.fatherName, 100),
      course: clipStr(student.course, 80),
      batch: clipStr(student.batch, 40),
      monthlyFee: Math.max(0, Number(student.monthlyFee) || 0),
      admissionDate: clipStr(student.admissionDate || todayISO(), 20),
      status: student.status,
      updatedAt: serverTimestamp(),
    };
    if (student.phone?.trim()) data.phone = clipStr(student.phone, 30);
    if (student.whatsapp?.trim()) data.whatsapp = clipStr(student.whatsapp, 30);
    if (student.address?.trim()) data.address = clipStr(student.address, 200);
    if (student.notes?.trim()) data.notes = clipStr(student.notes, 300);

    if (existingId) {
      await updateDoc(doc(db, 'students', id), data);
    } else {
      data.createdAt = serverTimestamp();
      await setDoc(doc(db, 'students', id), data);
    }

    const saved: Student = { ...student, id, studentCode: code };
    await syncPortalCardForStudent(saved);
    return saved;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteStudentRecord(id: string, studentCode: string): Promise<void> {
  const path = `students/${id}`;
  try {
    await deleteDoc(doc(db, 'students', id));
    const code = sanitizeId(studentCode);
    if (code) {
      await deleteDoc(doc(db, 'studentPortal', code));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// -------- Attendance --------

export async function markStudentAttendance(
  student: Student,
  date: string,
  status: 'P' | 'A' | 'L',
  allAttendance: AttendanceRecord[]
): Promise<AttendanceRecord> {
  const id = `${date}_${student.id}`.replace(/[^a-zA-Z0-9_-]/g, '');
  const month = date.slice(0, 7);
  const path = `attendance/${id}`;
  const markedBy = auth.currentUser?.email || auth.currentUser?.uid || 'admin';
  try {
    const exists = allAttendance.some((a) => a.id === id);
    const data: Record<string, unknown> = {
      studentId: student.id,
      studentCode: sanitizeId(student.studentCode),
      studentName: clipStr(student.name, 100),
      course: clipStr(student.course, 80),
      date,
      month,
      status,
      markedBy: clipStr(markedBy, 128),
      updatedAt: serverTimestamp(),
    };
    if (exists) {
      await updateDoc(doc(db, 'attendance', id), data);
    } else {
      data.createdAt = serverTimestamp();
      await setDoc(doc(db, 'attendance', id), data);
    }

    const merged = allAttendance.filter((a) => a.id !== id);
    const updatedRecord: AttendanceRecord = {
      id,
      studentId: student.id,
      studentCode: sanitizeId(student.studentCode),
      studentName: student.name,
      course: student.course,
      date,
      month,
      status,
      markedBy,
    };
    merged.push(updatedRecord);
    const studentLogs = merged.filter((a) => a.studentId === student.id);
    await syncPortalCardForStudent(student, {
      presentDays: studentLogs.filter((a) => a.status === 'P').length,
      absentDays: studentLogs.filter((a) => a.status === 'A').length,
      leaveDays: studentLogs.filter((a) => a.status === 'L').length,
    });
    return updatedRecord;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// -------- Fees & Receipts --------

export async function saveFeeRecord(
  payload: Omit<FeeRecord, 'id' | 'createdAt' | 'updatedAt'>,
  student: Student,
  existingId?: string
): Promise<FeeRecord> {
  const id = existingId || `${payload.month}_${payload.studentId}`.replace(/[^a-zA-Z0-9_-]/g, '');
  const path = `fees/${id}`;
  try {
    const existingSnap = await getDoc(doc(db, 'fees', id));
    const data: Record<string, unknown> = {
      studentId: payload.studentId,
      studentCode: sanitizeId(payload.studentCode),
      studentName: clipStr(payload.studentName, 100),
      fatherName: clipStr(payload.fatherName, 100),
      course: clipStr(payload.course, 80),
      month: clipStr(payload.month, 7),
      amount: Math.max(0, Number(payload.amount) || 0),
      paidAmount: Math.max(0, Number(payload.paidAmount) || 0),
      status: payload.status,
      updatedAt: serverTimestamp(),
    };
    if (payload.receiptNo?.trim()) data.receiptNo = clipStr(payload.receiptNo, 40);
    if (payload.paidDate?.trim()) data.paidDate = clipStr(payload.paidDate, 20);
    if (payload.paymentMethod) data.paymentMethod = payload.paymentMethod;
    if (payload.notes?.trim()) data.notes = clipStr(payload.notes, 200);

    if (existingSnap.exists()) {
      await updateDoc(doc(db, 'fees', id), data);
    } else {
      data.createdAt = serverTimestamp();
      await setDoc(doc(db, 'fees', id), data);
    }

    await syncPortalCardForStudent(student, {
      feeStatus: payload.status,
      lastPaidMonth: payload.status === 'paid' || payload.status === 'partial' ? payload.month : undefined,
      lastReceiptNo: payload.receiptNo,
    });

    return { ...payload, id };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteFeeRecord(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'fees', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `fees/${id}`);
  }
}

// -------- Certificates --------

export async function saveCertificate(
  payload: Omit<CertificateRecord, 'id' | 'createdAt' | 'updatedAt'>,
  student?: Student,
  existingId?: string
): Promise<CertificateRecord> {
  const id = existingId || generateDocId('cert');
  const path = `certificates/${id}`;
  try {
    const data: Record<string, unknown> = {
      certNumber: clipStr(payload.certNumber.toUpperCase(), 40),
      studentId: payload.studentId,
      studentCode: sanitizeId(payload.studentCode),
      studentName: clipStr(payload.studentName, 100),
      fatherName: clipStr(payload.fatherName, 100),
      course: clipStr(payload.course, 80),
      duration: clipStr(payload.duration, 40),
      grade: clipStr(payload.grade, 10),
      issueDate: clipStr(payload.issueDate, 20),
      status: payload.status,
      updatedAt: serverTimestamp(),
    };
    if (payload.remarks?.trim()) data.remarks = clipStr(payload.remarks, 200);
    if (existingId) {
      await updateDoc(doc(db, 'certificates', id), data);
    } else {
      data.createdAt = serverTimestamp();
      await setDoc(doc(db, 'certificates', id), data);
    }
    if (student) {
      await syncPortalCardForStudent(student, {
        certNumber: payload.certNumber.toUpperCase(),
        certStatus: payload.status,
        certIssueDate: payload.issueDate,
      });
    }
    return { ...payload, id };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCertificate(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'certificates', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `certificates/${id}`);
  }
}

// -------- Results / Marks --------

export async function saveResult(
  payload: Omit<ResultRecord, 'id' | 'createdAt' | 'updatedAt'>,
  student?: Student,
  existingId?: string
): Promise<ResultRecord> {
  const id = existingId || generateDocId('res');
  const path = `results/${id}`;
  try {
    const data: Record<string, unknown> = {
      studentId: payload.studentId,
      studentCode: sanitizeId(payload.studentCode),
      studentName: clipStr(payload.studentName, 100),
      course: clipStr(payload.course, 80),
      examTitle: clipStr(payload.examTitle, 80),
      examDate: clipStr(payload.examDate, 20),
      totalMarks: Math.max(1, Number(payload.totalMarks) || 100),
      obtainedMarks: Math.max(0, Number(payload.obtainedMarks) || 0),
      percentage: Math.min(100, Math.max(0, Number(payload.percentage) || 0)),
      grade: clipStr(payload.grade, 10),
      status: payload.status,
      updatedAt: serverTimestamp(),
    };
    if (payload.typingWpm !== undefined && Number.isFinite(payload.typingWpm)) {
      data.typingWpm = Math.max(0, Math.min(300, Number(payload.typingWpm)));
    }
    if (payload.theoryMarks !== undefined && Number.isFinite(payload.theoryMarks)) {
      data.theoryMarks = Math.max(0, Number(payload.theoryMarks));
    }
    if (payload.practicalMarks !== undefined && Number.isFinite(payload.practicalMarks)) {
      data.practicalMarks = Math.max(0, Number(payload.practicalMarks));
    }

    if (existingId) {
      await updateDoc(doc(db, 'results', id), data);
    } else {
      data.createdAt = serverTimestamp();
      await setDoc(doc(db, 'results', id), data);
    }
    if (student) {
      await syncPortalCardForStudent(student, {
        latestExamTitle: payload.examTitle,
        latestPercentage: payload.percentage,
        latestGrade: payload.grade,
        latestResultStatus: payload.status,
        typingWpm: payload.typingWpm,
      });
    }
    return { ...payload, id };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteResult(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'results', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `results/${id}`);
  }
}

// -------- Teachers & Teacher Attendance --------

export async function saveTeacher(
  payload: Omit<Teacher, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<Teacher> {
  const id = existingId || generateDocId('tch');
  const path = `teachers/${id}`;
  try {
    const data: Record<string, unknown> = {
      name: clipStr(payload.name, 100),
      phone: clipStr(payload.phone, 30),
      subject: clipStr(payload.subject, 80),
      monthlySalary: Math.max(0, Number(payload.monthlySalary) || 0),
      joinDate: clipStr(payload.joinDate || todayISO(), 20),
      status: payload.status,
      updatedAt: serverTimestamp(),
    };
    if (existingId) {
      await updateDoc(doc(db, 'teachers', id), data);
    } else {
      data.createdAt = serverTimestamp();
      await setDoc(doc(db, 'teachers', id), data);
    }
    return { ...payload, id };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteTeacher(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'teachers', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `teachers/${id}`);
  }
}

export async function markTeacherAttendance(
  teacher: Teacher,
  date: string,
  status: 'P' | 'A' | 'L',
  existingRecords: TeacherAttendance[]
): Promise<TeacherAttendance> {
  const id = `${date}_${teacher.id}`.replace(/[^a-zA-Z0-9_-]/g, '');
  const month = date.slice(0, 7);
  const path = `teacherAttendance/${id}`;
  try {
    const exists = existingRecords.some((r) => r.id === id);
    const data: Record<string, unknown> = {
      teacherId: teacher.id,
      teacherName: clipStr(teacher.name, 100),
      date,
      month,
      status,
      updatedAt: serverTimestamp(),
    };
    if (exists) {
      await updateDoc(doc(db, 'teacherAttendance', id), data);
    } else {
      data.createdAt = serverTimestamp();
      await setDoc(doc(db, 'teacherAttendance', id), data);
    }
    return { id, teacherId: teacher.id, teacherName: teacher.name, date, month, status };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// -------- Income / Expense Finance --------

export async function saveFinanceEntry(
  payload: Omit<FinanceEntry, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<FinanceEntry> {
  const id = existingId || generateDocId('fin');
  const path = `finance/${id}`;
  try {
    const data: Record<string, unknown> = {
      type: payload.type,
      category: clipStr(payload.category, 60),
      title: clipStr(payload.title, 120),
      amount: Math.max(0, Number(payload.amount) || 0),
      date: clipStr(payload.date || todayISO(), 10),
      month: clipStr((payload.date || todayISO()).slice(0, 7), 7),
      updatedAt: serverTimestamp(),
    };
    if (payload.notes?.trim()) data.notes = clipStr(payload.notes, 250);
    if (existingId) {
      await updateDoc(doc(db, 'finance', id), data);
    } else {
      data.createdAt = serverTimestamp();
      await setDoc(doc(db, 'finance', id), data);
    }
    return { ...payload, id };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteFinanceEntry(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'finance', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `finance/${id}`);
  }
}

// -------- Admissions Review --------

export async function updateAdmissionStatus(
  id: string,
  admission: OnlineAdmission,
  status: 'pending' | 'approved' | 'rejected'
): Promise<void> {
  const path = `admissions/${id}`;
  try {
    const data: Record<string, unknown> = {
      name: admission.name,
      fatherName: admission.fatherName,
      phone: admission.phone,
      course: admission.course,
      preferredBatch: admission.preferredBatch,
      status,
    };
    if (admission.whatsapp) data.whatsapp = admission.whatsapp;
    if (admission.education) data.education = admission.education;
    if (admission.address) data.address = admission.address;
    await updateDoc(doc(db, 'admissions', id), data);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAdmission(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'admissions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `admissions/${id}`);
  }
}

// -------- Notices --------

export async function saveNotice(payload: Omit<Notice, 'id' | 'createdAt'>, existingId?: string): Promise<Notice> {
  const id = existingId || generateDocId('ntc');
  const path = `notices/${id}`;
  try {
    const data: Record<string, unknown> = {
      title: clipStr(payload.title, 120),
      body: clipStr(payload.body, 800),
      category: payload.category,
      date: clipStr(payload.date || todayISO(), 20),
      pinned: Boolean(payload.pinned),
    };
    if (payload.titlePs?.trim()) data.titlePs = clipStr(payload.titlePs, 150);
    if (payload.bodyPs?.trim()) data.bodyPs = clipStr(payload.bodyPs, 800);
    if (existingId) {
      await updateDoc(doc(db, 'notices', id), data);
    } else {
      data.createdAt = serverTimestamp();
      await setDoc(doc(db, 'notices', id), data);
    }
    return { ...payload, id };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteNotice(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'notices', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `notices/${id}`);
  }
}

// -------- Timetable --------

export async function saveTimetableSlot(
  payload: Omit<TimetableSlot, 'id' | 'createdAt'>,
  existingId?: string
): Promise<TimetableSlot> {
  const id = existingId || generateDocId('tt');
  const path = `timetable/${id}`;
  try {
    const data: Record<string, unknown> = {
      course: clipStr(payload.course, 80),
      teacherName: clipStr(payload.teacherName, 100),
      timeRange: clipStr(payload.timeRange, 50),
      days: clipStr(payload.days, 60),
      batch: clipStr(payload.batch, 40),
    };
    if (payload.room?.trim()) data.room = clipStr(payload.room, 40);
    if (existingId) {
      await updateDoc(doc(db, 'timetable', id), data);
    } else {
      data.createdAt = serverTimestamp();
      await setDoc(doc(db, 'timetable', id), data);
    }
    return { ...payload, id };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteTimetableSlot(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'timetable', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `timetable/${id}`);
  }
}

// -------- One-time Sample Academy Seeder (Explicit Admin Action Only) --------

export async function seedSampleAcademyData(): Promise<void> {
  const metaRef = doc(db, 'academyMeta', 'config');
  const metaSnap = await getDoc(metaRef);
  if (metaSnap.exists() && metaSnap.data()?.seeded === true) {
    return;
  }

  const batch = writeBatch(db);
  const now = serverTimestamp();
  const month = currentMonthISO();
  const today = todayISO();

  // Seed default courses
  for (const c of DEFAULT_COURSES.slice(0, 6)) {
    batch.set(doc(db, 'courses', c.id), {
      title: c.title,
      titlePs: c.titlePs || '',
      duration: c.duration,
      fee: c.fee,
      level: c.level,
      summary: c.summary,
      summaryPs: c.summaryPs || '',
      modules: c.modules || [],
      createdAt: now,
    });
  }

  // Seed default timetable
  for (const slot of DEFAULT_TIMETABLE) {
    batch.set(doc(db, 'timetable', slot.id), {
      course: slot.course,
      teacherName: slot.teacherName,
      timeRange: slot.timeRange,
      days: slot.days,
      room: slot.room || 'Lab A',
      batch: slot.batch,
      createdAt: now,
    });
  }

  // Seed default notices
  for (const n of DEFAULT_NOTICES) {
    batch.set(doc(db, 'notices', n.id), {
      title: n.title,
      titlePs: n.titlePs || '',
      body: n.body,
      bodyPs: n.bodyPs || '',
      category: n.category,
      date: n.date,
      pinned: n.pinned,
      createdAt: now,
    });
  }

  // Seed 4 sample students + portal cards + teachers + finance
  const sampleStudents: Student[] = [
    {
      id: 'stu-001',
      studentCode: 'BCA-2026-001',
      name: 'Muhammad Zubair',
      fatherName: 'Haji Abdul Rahim',
      phone: '0321-8899101',
      whatsapp: '03218899101',
      course: 'Diploma in Information Technology (DIT)',
      batch: 'Morning',
      monthlyFee: 2500,
      admissionDate: '2026-10-05',
      status: 'active',
      address: 'Main Bazaar, Pishin',
    },
    {
      id: 'stu-002',
      studentCode: 'BCA-2026-002',
      name: 'Hidayatullah Kakar',
      fatherName: 'Noor Muhammad',
      phone: '0300-4455202',
      whatsapp: '03004455202',
      course: '30-Day Practical Touch Typing',
      batch: 'Morning',
      monthlyFee: 1000,
      admissionDate: '2026-12-01',
      status: 'active',
      address: 'Batazai, Pishin',
    },
    {
      id: 'stu-003',
      studentCode: 'BCA-2026-003',
      name: 'Sanaullah Khan',
      fatherName: 'Gul Muhammad',
      phone: '0333-7788303',
      whatsapp: '03337788303',
      course: 'Graphic Design & Printing',
      batch: 'Evening',
      monthlyFee: 2200,
      admissionDate: '2026-11-10',
      status: 'active',
      address: 'Saranan Road, Pishin',
    },
    {
      id: 'stu-004',
      studentCode: 'BCA-2026-004',
      name: 'Zia ur Rehman',
      fatherName: 'Abdul Karim',
      phone: '0345-6677404',
      whatsapp: '03456677404',
      course: 'MS Office Automation & Accounting',
      batch: 'Afternoon',
      monthlyFee: 1800,
      admissionDate: '2026-09-15',
      status: 'active',
      address: 'Karbala, Pishin',
    },
  ];

  for (const s of sampleStudents) {
    batch.set(doc(db, 'students', s.id), { ...s, createdAt: now, updatedAt: now });
    batch.set(doc(db, 'studentPortal', s.studentCode), {
      studentCode: s.studentCode,
      name: s.name,
      fatherName: s.fatherName,
      course: s.course,
      batch: s.batch,
      status: s.status,
      monthlyFee: s.monthlyFee,
      presentDays: s.id === 'stu-001' ? 22 : s.id === 'stu-002' ? 18 : 15,
      absentDays: s.id === 'stu-001' ? 2 : 3,
      leaveDays: 1,
      feeStatus: s.id === 'stu-001' || s.id === 'stu-003' ? 'paid' : 'unpaid',
      lastPaidMonth: s.id === 'stu-001' || s.id === 'stu-003' ? month : '',
      lastReceiptNo: s.id === 'stu-001' ? `BCA-${month.replace('-', '')}-001` : '',
      latestExamTitle: 'Monthly Typing & Practical Test',
      latestPercentage: s.id === 'stu-001' ? 88 : s.id === 'stu-002' ? 82 : 76,
      latestGrade: s.id === 'stu-001' || s.id === 'stu-002' ? 'A' : 'B',
      latestResultStatus: 'pass',
      typingWpm: s.id === 'stu-001' ? 42 : s.id === 'stu-002' ? 38 : 29,
      certNumber: s.id === 'stu-001' ? 'CERT-BCA-2026-101' : '',
      certStatus: s.id === 'stu-001' ? 'issued' : 'pending',
      certIssueDate: s.id === 'stu-001' ? today : '',
      updatedAt: now,
    });
  }

  // Fees
  batch.set(doc(db, 'fees', `${month}_stu-001`), {
    studentId: 'stu-001',
    studentCode: 'BCA-2026-001',
    studentName: 'Muhammad Zubair',
    fatherName: 'Haji Abdul Rahim',
    course: 'Diploma in Information Technology (DIT)',
    month,
    amount: 2500,
    paidAmount: 2500,
    status: 'paid',
    receiptNo: `BCA-${month.replace('-', '')}-001`,
    paidDate: today,
    paymentMethod: 'cash',
    createdAt: now,
    updatedAt: now,
  });

  // Teachers
  batch.set(doc(db, 'teachers', 'tch-001'), {
    name: 'Ustad Abdul Waris',
    phone: '0325-8210001',
    subject: 'DIT, Typing & Web Design',
    monthlySalary: 35000,
    joinDate: '2024-01-15',
    status: 'active',
    createdAt: now,
    updatedAt: now,
  });
  batch.set(doc(db, 'teachers', 'tch-002'), {
    name: 'Ustad Bilal Ahmad',
    phone: '0300-8877661',
    subject: 'MS Office & Accounting',
    monthlySalary: 25000,
    joinDate: '2025-03-01',
    status: 'active',
    createdAt: now,
    updatedAt: now,
  });

  // Finance sample
  batch.set(doc(db, 'finance', 'fin-001'), {
    type: 'income',
    category: 'Student Fees',
    title: 'Monthly Fee Collection Batch A',
    amount: 45000,
    date: today,
    month,
    notes: 'Combined Morning & Evening fee receipts',
    createdAt: now,
    updatedAt: now,
  });
  batch.set(doc(db, 'finance', 'fin-002'), {
    type: 'expense',
    category: 'Rent',
    title: 'Academy Hall Monthly Rent',
    amount: 18000,
    date: today,
    month,
    createdAt: now,
    updatedAt: now,
  });
  batch.set(doc(db, 'finance', 'fin-003'), {
    type: 'expense',
    category: 'Electricity Bill',
    title: 'Electricity & UPS Maintenance',
    amount: 6500,
    date: today,
    month,
    createdAt: now,
    updatedAt: now,
  });

  // Result sample
  batch.set(doc(db, 'results', 'res-001'), {
    studentId: 'stu-001',
    studentCode: 'BCA-2026-001',
    studentName: 'Muhammad Zubair',
    course: 'Diploma in Information Technology (DIT)',
    examTitle: 'Monthly Typing & Practical Test',
    examDate: today,
    typingWpm: 42,
    theoryMarks: 44,
    practicalMarks: 44,
    totalMarks: 100,
    obtainedMarks: 88,
    percentage: 88,
    grade: 'A',
    status: 'pass',
    createdAt: now,
    updatedAt: now,
  });

  // Certificate sample
  batch.set(doc(db, 'certificates', 'cert-001'), {
    certNumber: 'CERT-BCA-2026-101',
    studentId: 'stu-001',
    studentCode: 'BCA-2026-001',
    studentName: 'Muhammad Zubair',
    fatherName: 'Haji Abdul Rahim',
    course: 'Diploma in Information Technology (DIT)',
    duration: '6 Months',
    grade: 'A',
    issueDate: today,
    status: 'issued',
    remarks: 'Completed with distinction in practical typing',
    createdAt: now,
    updatedAt: now,
  });

  batch.set(metaRef, {
    seeded: true,
    academyName: 'Burhan Computer Academy Pishin',
    updatedAt: now,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch-seed');
  }
}
