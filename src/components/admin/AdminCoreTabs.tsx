import { useMemo, useState } from 'react';
import {
  Check,
  Download,
  MessageCircle,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BrandLogo } from '../BrandLogo';
import type {
  AdminTab,
  AttendanceRecord,
  Course,
  FeeRecord,
  FinanceEntry,
  OnlineAdmission,
  Student,
} from '../../types';
import {
  buildWhatsAppLink,
  currentMonthISO,
  downloadCSV,
  formatMonthLabel,
  formatPKR,
  generateReceiptNumber,
  sanitizeId,
  todayISO,
} from '../../utils/helpers';

// ---------------- DASHBOARD TAB ----------------

export function DashboardTab({
  students,
  attendance,
  fees,
  finance,
  admissions,
  onNavigate,
  onLoadSample,
  seeding,
}: {
  students: Student[];
  attendance: AttendanceRecord[];
  fees: FeeRecord[];
  finance: FinanceEntry[];
  admissions: OnlineAdmission[];
  onNavigate: (tab: AdminTab) => void;
  onLoadSample: () => Promise<void>;
  seeding: boolean;
}) {
  const today = todayISO();
  const month = currentMonthISO();

  const activeStudents = students.filter((s) => s.status === 'active').length;
  const todayAttendance = attendance.filter((a) => a.date === today);
  const presentToday = todayAttendance.filter((a) => a.status === 'P').length;
  const absentToday = todayAttendance.filter((a) => a.status === 'A').length;

  const monthFees = fees.filter((f) => f.month === month);
  const feeCollected = monthFees.reduce((sum, f) => sum + (Number(f.paidAmount) || 0), 0);
  const feeExpected = students
    .filter((s) => s.status === 'active')
    .reduce((sum, s) => sum + (Number(s.monthlyFee) || 0), 0);
  const pendingAdmissions = admissions.filter((a) => a.status === 'pending').length;

  const monthIncome = finance
    .filter((f) => f.month === month && f.type === 'income')
    .reduce((s, f) => s + f.amount, 0);
  const monthExpense = finance
    .filter((f) => f.month === month && f.type === 'expense')
    .reduce((s, f) => s + f.amount, 0);
  const netProfit = monthIncome - monthExpense;

  const chartData = useMemo(() => {
    const map = new Map<string, { month: string; income: number; expense: number }>();
    finance.forEach((f) => {
      const cur = map.get(f.month) || { month: f.month, income: 0, expense: 0 };
      if (f.type === 'income') cur.income += f.amount;
      else cur.expense += f.amount;
      map.set(f.month, cur);
    });
    if (map.size === 0) {
      map.set(month, { month, income: feeCollected, expense: 0 });
    }
    return Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month)).slice(-6);
  }, [finance, feeCollected, month]);

  return (
    <div className="space-y-6">
      {students.length === 0 && (
        <div className="p-5 rounded-xl border border-sky-200 dark:border-sky-900 bg-sky-50/70 dark:bg-sky-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
              Welcome to Burhan Computer Academy Admin
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Start adding real students, or load a small sample dataset (courses, timetable, notices, 4 sample students, teachers & ledger) to preview every module immediately.
            </p>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={onLoadSample}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#0e3654] dark:bg-sky-600 text-white hover:bg-[#144a72] whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            {seeding ? 'Loading...' : 'Load Sample Data'}
          </button>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('students')}
          className="text-left p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-sky-400 transition-colors"
        >
          <div className="text-xs text-slate-500 dark:text-slate-400">Active Students</div>
          <div className="font-display text-3xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
            {activeStudents}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            Total registered: {students.length}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('attendance')}
          className="text-left p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-sky-400 transition-colors"
        >
          <div className="text-xs text-slate-500 dark:text-slate-400">Today Attendance ({today})</div>
          <div className="font-display text-3xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
            {presentToday} P
          </div>
          <div className="text-xs text-rose-600 dark:text-rose-400 mt-1 tabular-nums">
            {absentToday} Absent marked
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('fees')}
          className="text-left p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-sky-400 transition-colors"
        >
          <div className="text-xs text-slate-500 dark:text-slate-400">Fees Collected ({month})</div>
          <div className="font-display text-2xl font-bold text-[#0e3654] dark:text-sky-400 tabular-nums mt-1">
            {formatPKR(feeCollected)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            Target: {formatPKR(feeExpected)}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('finance')}
          className="text-left p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-sky-400 transition-colors"
        >
          <div className="text-xs text-slate-500 dark:text-slate-400">Net Profit ({month})</div>
          <div className={`font-display text-2xl font-bold tabular-nums mt-1 ${
            netProfit >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'
          }`}>
            {formatPKR(netProfit)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            Pending admissions: {pendingAdmissions}
          </div>
        </button>
      </div>

      {/* Income vs Expense Chart + Pending Admissions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
              Monthly Income vs Expense
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">PKR</span>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="income" name="Income" fill="#0e3654" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expense" name="Expense" fill="#dc2626" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
              Quick Actions
            </h3>
          </div>
          <div className="flex flex-col gap-2">
            {(
              [
                ['students', 'Add / Manage Students'],
                ['admissions', `Review Online Admissions (${pendingAdmissions})`],
                ['attendance', 'Mark Daily P/A Attendance'],
                ['fees', 'Fee Bring / Print Receipt Slip'],
                ['idcards', 'Print QR ID Cards'],
                ['reports', 'Print Monthly Report'],
                ['whatsapp', 'Send WhatsApp Broadcast'],
              ] as [AdminTab, string][]
            ).map(([tab, label]) => (
              <button
                key={tab}
                type="button"
                onClick={() => onNavigate(tab)}
                className="w-full text-left px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors text-slate-800 dark:text-slate-100"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------- STUDENTS TAB ----------------

export function StudentsTab({
  students,
  courses,
  onSave,
  onDelete,
}: {
  students: Student[];
  courses: Course[];
  onSave: (data: Omit<Student, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<void>;
  onDelete: (id: string, studentCode: string) => Promise<void>;
}) {
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('All');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [saving, setSaving] = useState(false);

  const nextCode = () => {
    const num = students.length + 1;
    return `BCA-${new Date().getFullYear()}-${String(num).padStart(3, '0')}`;
  };

  const [form, setForm] = useState({
    studentCode: nextCode(),
    name: '',
    fatherName: '',
    phone: '',
    whatsapp: '',
    course: courses[0]?.title || 'Diploma in Information Technology (DIT)',
    batch: 'Morning',
    monthlyFee: 2000,
    admissionDate: todayISO(),
    status: 'active' as 'active' | 'inactive' | 'completed',
    address: '',
  });

  const openAdd = () => {
    setEditing(null);
    setForm({
      studentCode: nextCode(),
      name: '',
      fatherName: '',
      phone: '',
      whatsapp: '',
      course: courses[0]?.title || 'Diploma in Information Technology (DIT)',
      batch: 'Morning',
      monthlyFee: courses[0]?.fee || 2000,
      admissionDate: todayISO(),
      status: 'active',
      address: '',
    });
    setShowForm(true);
  };

  const openEdit = (s: Student) => {
    setEditing(s);
    setForm({
      studentCode: s.studentCode,
      name: s.name,
      fatherName: s.fatherName,
      phone: s.phone || '',
      whatsapp: s.whatsapp || '',
      course: s.course,
      batch: s.batch,
      monthlyFee: s.monthlyFee,
      admissionDate: s.admissionDate,
      status: s.status,
      address: s.address || '',
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(
        {
          ...form,
          studentCode: sanitizeId(form.studentCode || nextCode()),
          monthlyFee: Number(form.monthlyFee) || 0,
        },
        editing?.id
      );
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  const filtered = students.filter((s) => {
    const q = search.trim().toLowerCase();
    const matchesQ =
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.fatherName.toLowerCase().includes(q) ||
      s.studentCode.toLowerCase().includes(q) ||
      (s.phone || '').includes(q);
    const matchesCourse = courseFilter === 'All' || s.course === courseFilter;
    return matchesQ && matchesCourse;
  });

  const exportCSV = () => {
    downloadCSV(
      `BCA-Students-${todayISO()}.csv`,
      ['Student ID', 'Name', 'Father Name', 'Phone', 'WhatsApp', 'Course', 'Batch', 'Monthly Fee', 'Admission Date', 'Status', 'Address'],
      filtered.map((s) => [
        s.studentCode,
        s.name,
        s.fatherName,
        s.phone,
        s.whatsapp,
        s.course,
        s.batch,
        s.monthlyFee,
        s.admissionDate,
        s.status,
        s.address,
      ])
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, father, ID, phone..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="All">All Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.title}>
                {c.title}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={exportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#0e3654] dark:bg-sky-600 text-white hover:bg-[#144a72] whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Student
          </button>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display font-semibold text-base">
              {editing ? 'Edit Student' : 'Register New Student'}
            </h3>
            <button type="button" onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <input
              required
              placeholder="Student ID (BCA-2026-001)"
              value={form.studentCode}
              onChange={(e) => setForm({ ...form, studentCode: e.target.value.toUpperCase() })}
              className="px-3 py-2 text-sm font-mono uppercase rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
            <input
              required
              placeholder="Full Name *"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
            <input
              required
              placeholder="Father Name *"
              value={form.fatherName}
              onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
              className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
            <input
              placeholder="Phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
            <input
              placeholder="Father WhatsApp"
              value={form.whatsapp}
              onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
              className="px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
            <select
              value={form.course}
              onChange={(e) => {
                const chosen = courses.find((c) => c.title === e.target.value);
                setForm({
                  ...form,
                  course: e.target.value,
                  monthlyFee: chosen ? chosen.fee : form.monthlyFee,
                });
              }}
              className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.title}>
                  {c.title}
                </option>
              ))}
            </select>
            <select
              value={form.batch}
              onChange={(e) => setForm({ ...form, batch: e.target.value })}
              className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            >
              <option value="Morning">Morning</option>
              <option value="Afternoon">Afternoon</option>
              <option value="Evening">Evening</option>
            </select>
            <input
              type="number"
              min={0}
              placeholder="Monthly Fee (PKR)"
              value={form.monthlyFee}
              onChange={(e) => setForm({ ...form, monthlyFee: Number(e.target.value) })}
              className="px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
            <input
              type="date"
              value={form.admissionDate}
              onChange={(e) => setForm({ ...form, admissionDate: e.target.value })}
              className="px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as 'active' | 'inactive' | 'completed' })}
              className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            >
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="inactive">Inactive</option>
            </select>
            <input
              placeholder="Address / Village"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="sm:col-span-2 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold rounded-lg bg-[#0e3654] dark:bg-sky-600 text-white disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Student'}
            </button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <tr>
              <th className="py-3 px-4">ID</th>
              <th className="py-3 px-4">Student / Father</th>
              <th className="py-3 px-4">Course & Batch</th>
              <th className="py-3 px-4 text-right">Fee</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-500 dark:text-slate-400">
                  No students match your filter.
                </td>
              </tr>
            ) : (
              filtered.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="py-3 px-4 font-mono text-xs font-semibold tabular-nums text-[#0e3654] dark:text-sky-400 whitespace-nowrap">
                    {s.studentCode}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900 dark:text-white">{s.name}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      S/O {s.fatherName} {s.phone ? `· ${s.phone}` : ''}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="text-slate-800 dark:text-slate-200 text-xs sm:text-sm">{s.course}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{s.batch}</div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                    {formatPKR(s.monthlyFee)}
                  </td>
                  <td className="py-3 px-4 text-xs font-medium capitalize">
                    <span className={
                      s.status === 'active'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : s.status === 'completed'
                        ? 'text-sky-700 dark:text-sky-400'
                        : 'text-slate-500'
                    }>
                      {s.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <a
                        href={buildWhatsAppLink(
                          s.whatsapp || s.phone,
                          `Assalam-o-Alaikum, update regarding ${s.name} (ID: ${s.studentCode}) from Burhan Computer Academy Pishin.`
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-md text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                        title="WhatsApp Father"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => openEdit(s)}
                        className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Edit"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(s.id, s.studentCode)}
                        className="p-1.5 rounded-md text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------------- ONLINE ADMISSIONS TAB ----------------

export function AdmissionsTab({
  admissions,
  onApprove,
  onReject,
  onDelete,
}: {
  admissions: OnlineAdmission[];
  onApprove: (adm: OnlineAdmission) => Promise<void>;
  onReject: (adm: OnlineAdmission) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  return (
    <div className="space-y-4">
      <div className="text-sm text-slate-600 dark:text-slate-300">
        Approve an online admission to automatically enroll the student and create their Student Portal ID.
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <tr>
              <th className="py-3 px-4">Applicant</th>
              <th className="py-3 px-4">Course & Batch</th>
              <th className="py-3 px-4">Phone</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {admissions.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-slate-500 dark:text-slate-400">
                  No online admission applications received yet.
                </td>
              </tr>
            ) : (
              admissions.map((adm) => (
                <tr key={adm.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900 dark:text-white">{adm.name}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      S/O {adm.fatherName} {adm.address ? `· ${adm.address}` : ''}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="text-xs sm:text-sm text-slate-800 dark:text-slate-200">{adm.course}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {adm.preferredBatch} {adm.education ? `· ${adm.education}` : ''}
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs tabular-nums">{adm.phone}</td>
                  <td className="py-3 px-4 text-xs font-semibold capitalize">
                    <span className={
                      adm.status === 'approved'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : adm.status === 'rejected'
                        ? 'text-rose-700 dark:text-rose-400'
                        : 'text-amber-700 dark:text-amber-400'
                    }>
                      {adm.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {adm.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => onApprove(adm)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md bg-emerald-600 text-white hover:bg-emerald-500"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => onReject(adm)}
                            className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            Reject
                          </button>
                        </>
                      )}
                      <a
                        href={buildWhatsAppLink(
                          adm.whatsapp || adm.phone,
                          `Assalam-o-Alaikum ${adm.name}, your online admission application for ${adm.course} at Burhan Computer Academy Pishin has been received.`
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-md text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                        title="WhatsApp"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => onDelete(adm.id)}
                        className="p-1.5 rounded-md text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------------- ATTENDANCE P/A TAB ----------------

export function AttendanceTab({
  students,
  attendance,
  onMark,
}: {
  students: Student[];
  attendance: AttendanceRecord[];
  onMark: (student: Student, date: string, status: 'P' | 'A' | 'L') => Promise<void>;
}) {
  const [date, setDate] = useState(todayISO());
  const [batchFilter, setBatchFilter] = useState('All');
  const [busyId, setBusyId] = useState('');

  const activeStudents = students.filter(
    (s) => s.status === 'active' && (batchFilter === 'All' || s.batch === batchFilter)
  );

  const dayMap = useMemo(() => {
    const m = new Map<string, 'P' | 'A' | 'L'>();
    attendance.filter((a) => a.date === date).forEach((a) => m.set(a.studentId, a.status));
    return m;
  }, [attendance, date]);

  const counts = useMemo(() => {
    let p = 0;
    let a = 0;
    let l = 0;
    activeStudents.forEach((s) => {
      const st = dayMap.get(s.id);
      if (st === 'P') p++;
      else if (st === 'A') a++;
      else if (st === 'L') l++;
    });
    return { p, a, l };
  }, [activeStudents, dayMap]);

  const handleMark = async (student: Student, status: 'P' | 'A' | 'L') => {
    setBusyId(student.id);
    try {
      await onMark(student, date, status);
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
          <select
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="All">All Batches</option>
            <option value="Morning">Morning</option>
            <option value="Afternoon">Afternoon</option>
            <option value="Evening">Evening</option>
          </select>
        </div>

        <div className="text-xs font-medium tabular-nums flex items-center gap-4">
          <span className="text-emerald-700 dark:text-emerald-400">Present: {counts.p}</span>
          <span className="text-rose-700 dark:text-rose-400">Absent: {counts.a}</span>
          <span className="text-amber-700 dark:text-amber-400">Leave: {counts.l}</span>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <tr>
              <th className="py-3 px-4">ID</th>
              <th className="py-3 px-4">Student</th>
              <th className="py-3 px-4">Course</th>
              <th className="py-3 px-4 text-right">Mark P / A / L</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {activeStudents.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-8 text-center text-slate-500 dark:text-slate-400">
                  No active students in this batch.
                </td>
              </tr>
            ) : (
              activeStudents.map((s) => {
                const cur = dayMap.get(s.id);
                return (
                  <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#0e3654] dark:text-sky-400 whitespace-nowrap">
                      {s.studentCode}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900 dark:text-white">{s.name}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">S/O {s.fatherName}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">{s.course} · {s.batch}</td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {(['P', 'A', 'L'] as const).map((code) => (
                          <button
                            key={code}
                            type="button"
                            disabled={busyId === s.id}
                            onClick={() => handleMark(s, code)}
                            className={`w-9 h-8 text-xs font-bold rounded-md border transition-colors ${
                              cur === code
                                ? code === 'P'
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : code === 'A'
                                  ? 'bg-rose-600 text-white border-rose-600'
                                  : 'bg-amber-500 text-white border-amber-500'
                                : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            {code}
                          </button>
                        ))}
                        {cur === 'A' && (
                          <a
                            href={buildWhatsAppLink(
                              s.whatsapp || s.phone,
                              `Assalam-o-Alaikum, your son ${s.name} (ID: ${s.studentCode}) is ABSENT today (${date}) at Burhan Computer Academy Pishin.`
                            )}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 rounded-md text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                            title="Send Absent Alert on WhatsApp"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------------- FEES BRING / NOT BRING & RECEIPT PRINT TAB ----------------

export function FeesTab({
  students,
  fees,
  onSaveFee,
}: {
  students: Student[];
  fees: FeeRecord[];
  onSaveFee: (payload: Omit<FeeRecord, 'id' | 'createdAt' | 'updatedAt'>, student: Student, existingId?: string) => Promise<void>;
}) {
  const [month, setMonth] = useState(currentMonthISO());
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'unpaid'>('all');
  const [receipt, setReceipt] = useState<FeeRecord | null>(null);
  const [busyId, setBusyId] = useState('');

  const feeMap = useMemo(() => {
    const m = new Map<string, FeeRecord>();
    fees.filter((f) => f.month === month).forEach((f) => m.set(f.studentId, f));
    return m;
  }, [fees, month]);

  const rows = students
    .filter((s) => s.status === 'active')
    .map((s) => ({
      student: s,
      record: feeMap.get(s.id),
    }))
    .filter((r) => {
      const st = r.record?.status || 'unpaid';
      if (statusFilter === 'all') return true;
      if (statusFilter === 'paid') return st === 'paid';
      return st !== 'paid';
    });

  const markBring = async (student: Student, status: 'paid' | 'unpaid') => {
    setBusyId(student.id);
    const existing = feeMap.get(student.id);
    try {
      const receiptNo =
        status === 'paid' ? existing?.receiptNo || generateReceiptNumber(month, student.studentCode) : existing?.receiptNo || '';
      await onSaveFee(
        {
          studentId: student.id,
          studentCode: student.studentCode,
          studentName: student.name,
          fatherName: student.fatherName,
          course: student.course,
          month,
          amount: student.monthlyFee,
          paidAmount: status === 'paid' ? student.monthlyFee : 0,
          status,
          receiptNo,
          paidDate: status === 'paid' ? todayISO() : '',
          paymentMethod: existing?.paymentMethod || 'cash',
        },
        student,
        existing?.id
      );
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800">
            {[
              ['all', 'All'],
              ['paid', 'Brought (Paid)'],
              ['unpaid', 'Not Brought'],
            ].map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                onClick={() => setStatusFilter(val as 'all' | 'paid' | 'unpaid')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                  statusFilter === val
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Printable Fee Receipt Modal */}
      {receipt && (
        <div className="print-area max-w-md mx-auto p-6 rounded-xl border-2 border-slate-300 bg-white text-slate-900 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-300 pb-3">
            <div className="flex items-center gap-3">
              <BrandLogo size={42} />
              <div>
                <div className="font-display font-bold text-base text-[#0e3654]">Burhan Computer Academy</div>
                <div className="text-xs text-slate-500">Pishin · Official Fee Receipt Slip</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setReceipt(null)}
              className="no-print text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-500">Receipt No:</span>
              <span className="font-mono font-semibold">{receipt.receiptNo || '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Payment Date:</span>
              <span className="font-mono">{receipt.paidDate || todayISO()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Fee Month:</span>
              <span className="font-semibold">{formatMonthLabel(receipt.month)}</span>
            </div>
            <div className="border-t border-dashed border-slate-300 pt-2 flex justify-between">
              <span className="text-slate-500">Student ID:</span>
              <span className="font-mono font-semibold">{receipt.studentCode}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Student Name:</span>
              <span className="font-semibold">{receipt.studentName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Father Name:</span>
              <span>{receipt.fatherName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Course:</span>
              <span>{receipt.course}</span>
            </div>
            <div className="border-t border-slate-300 pt-2 flex justify-between text-base font-bold text-[#0e3654]">
              <span>Amount Paid:</span>
              <span className="font-mono tabular-nums">{formatPKR(receipt.paidAmount)}</span>
            </div>
          </div>

          <div className="pt-6 flex items-end justify-between text-[11px] text-slate-500">
            <div className="border-t border-slate-400 pt-1 px-4">Receiver Signature</div>
            <div className="text-right">Status: PAID</div>
          </div>

          <div className="no-print pt-3 flex gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg bg-[#0e3654] text-white"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Receipt Slip
            </button>
            <button
              type="button"
              onClick={() => setReceipt(null)}
              className="px-4 py-2 text-xs rounded-lg border border-slate-300"
            >
              Close
            </button>
          </div>
        </div>
      )}

      <div className="no-print overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <tr>
              <th className="py-3 px-4">ID</th>
              <th className="py-3 px-4">Student / Father</th>
              <th className="py-3 px-4 text-right">Monthly Fee</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Action / Slip</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {rows.map(({ student, record }) => {
              const isPaid = record?.status === 'paid';
              return (
                <tr key={student.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#0e3654] dark:text-sky-400">
                    {student.studentCode}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900 dark:text-white">{student.name}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">S/O {student.fatherName}</div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                    {formatPKR(student.monthlyFee)}
                  </td>
                  <td className="py-3 px-4 text-xs font-semibold">
                    <span className={isPaid ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}>
                      {isPaid ? `Paid (${record.receiptNo})` : 'Not Brought'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {!isPaid ? (
                        <button
                          type="button"
                          disabled={busyId === student.id}
                          onClick={() => markBring(student, 'paid')}
                          className="px-3 py-1.5 text-xs font-semibold rounded-md bg-emerald-600 text-white hover:bg-emerald-500 whitespace-nowrap"
                        >
                          Fee Brought
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setReceipt(record)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            Slip
                          </button>
                          <button
                            type="button"
                            disabled={busyId === student.id}
                            onClick={() => markBring(student, 'unpaid')}
                            className="px-2.5 py-1.5 text-xs text-rose-600 border border-rose-200 dark:border-rose-900 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          >
                            Undo
                          </button>
                        </>
                      )}
                      <a
                        href={buildWhatsAppLink(
                          student.whatsapp || student.phone,
                          isPaid
                            ? `Fee Receipt: Assalam-o-Alaikum, we received ${formatPKR(student.monthlyFee)} for ${student.name} (${formatMonthLabel(month)}). Receipt: ${record.receiptNo}. Burhan Computer Academy Pishin.`
                            : `Fee Reminder: Assalam-o-Alaikum, monthly fee ${formatPKR(student.monthlyFee)} for ${student.name} (ID: ${student.studentCode}) for ${formatMonthLabel(month)} is pending. Burhan Computer Academy Pishin.`
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-md text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                        title="Send WhatsApp"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </a>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
