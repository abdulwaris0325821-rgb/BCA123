export type Language = 'en' | 'ps';

export interface Student {
  id: string;
  studentCode: string;
  name: string;
  fatherName: string;
  phone?: string;
  whatsapp?: string;
  course: string;
  batch: string;
  monthlyFee: number;
  admissionDate: string;
  status: 'active' | 'inactive' | 'completed';
  address?: string;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  studentCode: string;
  studentName: string;
  course: string;
  date: string; // YYYY-MM-DD
  month: string; // YYYY-MM
  status: 'P' | 'A' | 'L';
  markedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FeeRecord {
  id: string;
  studentId: string;
  studentCode: string;
  studentName: string;
  fatherName: string;
  course: string;
  month: string; // YYYY-MM
  amount: number;
  paidAmount: number;
  status: 'paid' | 'unpaid' | 'partial';
  receiptNo?: string;
  paidDate?: string;
  paymentMethod?: 'cash' | 'easypaisa' | 'jazzcash' | 'bank';
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CertificateRecord {
  id: string;
  certNumber: string;
  studentId: string;
  studentCode: string;
  studentName: string;
  fatherName: string;
  course: string;
  duration: string;
  grade: string;
  issueDate: string;
  status: 'issued' | 'pending' | 'revoked';
  remarks?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ResultRecord {
  id: string;
  studentId: string;
  studentCode: string;
  studentName: string;
  course: string;
  examTitle: string;
  examDate: string;
  typingWpm?: number;
  theoryMarks?: number;
  practicalMarks?: number;
  totalMarks: number;
  obtainedMarks: number;
  percentage: number;
  grade: string;
  status: 'pass' | 'fail';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Teacher {
  id: string;
  name: string;
  phone: string;
  subject: string;
  monthlySalary: number;
  joinDate: string;
  status: 'active' | 'inactive';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TeacherAttendance {
  id: string;
  teacherId: string;
  teacherName: string;
  date: string;
  month: string;
  status: 'P' | 'A' | 'L';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FinanceEntry {
  id: string;
  type: 'income' | 'expense';
  category: string;
  title: string;
  amount: number;
  date: string;
  month: string;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OnlineAdmission {
  id: string;
  name: string;
  fatherName: string;
  phone: string;
  whatsapp?: string;
  course: string;
  preferredBatch: string;
  education?: string;
  address?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt?: unknown;
}

export interface Notice {
  id: string;
  title: string;
  titlePs?: string;
  body: string;
  bodyPs?: string;
  category: 'exam' | 'holiday' | 'admission' | 'general';
  date: string;
  pinned: boolean;
  createdAt?: unknown;
}

export interface TimetableSlot {
  id: string;
  course: string;
  teacherName: string;
  timeRange: string;
  days: string;
  room?: string;
  batch: string;
  createdAt?: unknown;
}

export interface Course {
  id: string;
  title: string;
  titlePs?: string;
  duration: string;
  fee: number;
  level: string;
  summary: string;
  summaryPs?: string;
  modules?: string[];
  createdAt?: unknown;
}

export interface StudentPortalCard {
  studentCode: string;
  name: string;
  fatherName?: string;
  course: string;
  batch: string;
  status: 'active' | 'inactive' | 'completed';
  monthlyFee?: number;
  presentDays?: number;
  absentDays?: number;
  leaveDays?: number;
  feeStatus?: 'paid' | 'unpaid' | 'partial';
  lastPaidMonth?: string;
  lastReceiptNo?: string;
  latestExamTitle?: string;
  latestPercentage?: number;
  latestGrade?: string;
  latestResultStatus?: string;
  typingWpm?: number;
  certNumber?: string;
  certStatus?: string;
  certIssueDate?: string;
  updatedAt?: unknown;
}

export type PublicSection = 'home' | 'courses' | 'timetable' | 'notices' | 'admission' | 'portal';

export type AdminTab =
  | 'dashboard'
  | 'students'
  | 'admissions'
  | 'attendance'
  | 'fees'
  | 'idcards'
  | 'certificates'
  | 'results'
  | 'reports'
  | 'timetable'
  | 'teachers'
  | 'finance'
  | 'whatsapp'
  | 'notices'
  | 'backup';
