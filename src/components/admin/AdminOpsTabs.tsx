import { useMemo, useState } from 'react';
import {
  Copy,
  Download,
  MessageCircle,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  Course,
  FinanceEntry,
  Notice,
  Student,
  Teacher,
  TeacherAttendance,
  TimetableSlot,
} from '../../types';
import {
  buildWhatsAppLink,
  currentMonthISO,
  downloadCSV,
  downloadJSON,
  formatPKR,
  normalizePhoneForWhatsApp,
  todayISO,
} from '../../utils/helpers';

// ---------------- TIMETABLE TAB (#15) ----------------

export function TimetableAdminTab({
  timetable,
  courses,
  teachers,
  onSave,
  onDelete,
}: {
  timetable: TimetableSlot[];
  courses: Course[];
  teachers: Teacher[];
  onSave: (payload: Omit<TimetableSlot, 'id' | 'createdAt'>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [course, setCourse] = useState(courses[0]?.title || 'Diploma in Information Technology (DIT)');
  const [teacherName, setTeacherName] = useState(teachers[0]?.name || 'Ustad Abdul Waris');
  const [timeRange, setTimeRange] = useState('09:00 AM - 10:30 AM');
  const [days, setDays] = useState('Sat - Thu');
  const [room, setRoom] = useState('Lab A');
  const [batch, setBatch] = useState('Morning');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave({ course, teacherName, timeRange, days, room, batch });
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleAdd}
        className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4"
      >
        <h3 className="font-display font-semibold text-base">Add Class Timetable Slot</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <select
            value={course}
            onChange={(e) => setCourse(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.title}>
                {c.title}
              </option>
            ))}
          </select>
          <input
            required
            placeholder="Teacher Name"
            value={teacherName}
            onChange={(e) => setTeacherName(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          <input
            required
            placeholder="Time (e.g. 09:00 AM - 10:30 AM)"
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          <input
            required
            placeholder="Days (e.g. Sat - Thu)"
            value={days}
            onChange={(e) => setDays(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          <input
            placeholder="Room / Lab"
            value={room}
            onChange={(e) => setRoom(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          <select
            value={batch}
            onChange={(e) => setBatch(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          >
            <option value="Morning">Morning</option>
            <option value="Afternoon">Afternoon</option>
            <option value="Evening">Evening</option>
          </select>
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold rounded-lg bg-[#0e3654] dark:bg-sky-600 text-white"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Schedule
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-xs font-semibold">
            <tr>
              <th className="py-3 px-4">Course</th>
              <th className="py-3 px-4">Teacher</th>
              <th className="py-3 px-4">Time</th>
              <th className="py-3 px-4">Batch / Lab</th>
              <th className="py-3 px-4 text-right">Delete</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {timetable.map((slot) => (
              <tr key={slot.id}>
                <td className="py-3 px-4 font-medium">{slot.course}</td>
                <td className="py-3 px-4">{slot.teacherName}</td>
                <td className="py-3 px-4 font-mono text-xs">{slot.timeRange} · {slot.days}</td>
                <td className="py-3 px-4 text-xs">{slot.batch} · {slot.room || 'Lab A'}</td>
                <td className="py-3 px-4 text-right">
                  <button type="button" onClick={() => onDelete(slot.id)} className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-md">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------------- TEACHERS TAB (#16) ----------------

export function TeachersTab({
  teachers,
  teacherAttendance,
  onSave,
  onDelete,
  onMarkAttendance,
}: {
  teachers: Teacher[];
  teacherAttendance: TeacherAttendance[];
  onSave: (payload: Omit<Teacher, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onMarkAttendance: (teacher: Teacher, date: string, status: 'P' | 'A' | 'L') => Promise<void>;
}) {
  const [date, setDate] = useState(todayISO());
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [monthlySalary, setMonthlySalary] = useState(25000);

  const totalSalaries = teachers
    .filter((t) => t.status === 'active')
    .reduce((sum, t) => sum + t.monthlySalary, 0);

  const attMap = useMemo(() => {
    const m = new Map<string, 'P' | 'A' | 'L'>();
    teacherAttendance.filter((r) => r.date === date).forEach((r) => m.set(r.teacherId, r.status));
    return m;
  }, [teacherAttendance, date]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave({
      name,
      phone,
      subject,
      monthlySalary: Number(monthlySalary) || 0,
      joinDate: todayISO(),
      status: 'active',
    });
    setName('');
    setPhone('');
    setSubject('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div>
          <div className="text-xs text-slate-500">Total Monthly Salary Budget</div>
          <div className="font-display text-2xl font-bold text-[#0e3654] dark:text-sky-400 tabular-nums">
            {formatPKR(totalSalaries)}
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-500">Attendance Date:</span>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="px-3 py-1.5 font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
        </div>
      </div>

      <form
        onSubmit={handleAdd}
        className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4"
      >
        <h3 className="font-display font-semibold text-base">Add Teacher</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            required
            placeholder="Teacher Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          <input
            required
            placeholder="Phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          <input
            required
            placeholder="Subject / Courses"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          <input
            type="number"
            min={0}
            placeholder="Monthly Salary"
            value={monthlySalary}
            onChange={(e) => setMonthlySalary(Number(e.target.value))}
            className="px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold rounded-lg bg-[#0e3654] dark:bg-sky-600 text-white"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Teacher
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-xs font-semibold">
            <tr>
              <th className="py-3 px-4">Teacher</th>
              <th className="py-3 px-4">Subject</th>
              <th className="py-3 px-4 text-right">Salary</th>
              <th className="py-3 px-4 text-right">Attendance ({date})</th>
              <th className="py-3 px-4 text-right">Remove</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {teachers.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-slate-500">
                  No teachers added yet.
                </td>
              </tr>
            ) : (
              teachers.map((t) => {
                const cur = attMap.get(t.id);
                return (
                  <tr key={t.id}>
                    <td className="py-3 px-4">
                      <div className="font-medium">{t.name}</div>
                      <div className="text-xs font-mono text-slate-500">{t.phone}</div>
                    </td>
                    <td className="py-3 px-4 text-xs">{t.subject}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{formatPKR(t.monthlySalary)}</td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex gap-1">
                        {(['P', 'A', 'L'] as const).map((code) => (
                          <button
                            key={code}
                            type="button"
                            onClick={() => onMarkAttendance(t, date, code)}
                            className={`w-8 h-7 text-xs font-bold rounded border ${
                              cur === code
                                ? code === 'P'
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : code === 'A'
                                  ? 'bg-rose-600 text-white border-rose-600'
                                  : 'bg-amber-500 text-white border-amber-500'
                                : 'border-slate-300 dark:border-slate-700'
                            }`}
                          >
                            {code}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button type="button" onClick={() => onDelete(t.id)} className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-md">
                        <Trash2 className="w-4 h-4" />
                      </button>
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

// ---------------- INCOME / EXPENSE FINANCE TAB (#17) ----------------

export function FinanceTab({
  entries,
  onSave,
  onDelete,
}: {
  entries: FinanceEntry[];
  onSave: (payload: Omit<FinanceEntry, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [month, setMonth] = useState(currentMonthISO());
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [category, setCategory] = useState('Rent');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState(0);
  const [date, setDate] = useState(todayISO());

  const monthEntries = entries
    .filter((e) => e.month === month)
    .sort((a, b) => b.date.localeCompare(a.date));

  const totalIncome = monthEntries.filter((e) => e.type === 'income').reduce((s, e) => s + e.amount, 0);
  const totalExpense = monthEntries.filter((e) => e.type === 'expense').reduce((s, e) => s + e.amount, 0);
  const profit = totalIncome - totalExpense;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave({
      type,
      category,
      title,
      amount: Number(amount) || 0,
      date,
      month: date.slice(0, 7),
    });
    setTitle('');
    setAmount(0);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
        />
        <button
          type="button"
          onClick={() =>
            downloadCSV(
              `BCA-Finance-${month}.csv`,
              ['Date', 'Type', 'Category', 'Title', 'Amount (PKR)'],
              monthEntries.map((e) => [e.date, e.type, e.category, e.title, e.amount])
            )
          }
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700"
        >
          <Download className="w-3.5 h-3.5" />
          Export Ledger CSV
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500">Total Income</div>
          <div className="font-display text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
            {formatPKR(totalIncome)}
          </div>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500">Total Expense (Kharcha)</div>
          <div className="font-display text-2xl font-bold text-rose-700 dark:text-rose-400 tabular-nums">
            {formatPKR(totalExpense)}
          </div>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500">Total Profit</div>
          <div className={`font-display text-2xl font-bold tabular-nums ${profit >= 0 ? 'text-[#0e3654] dark:text-sky-400' : 'text-rose-700 dark:text-rose-400'}`}>
            {formatPKR(profit)}
          </div>
        </div>
      </div>

      <form
        onSubmit={handleAdd}
        className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4"
      >
        <h3 className="font-display font-semibold text-base">Record Income / Academy Kharcha</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <select
            value={type}
            onChange={(e) => {
              const t = e.target.value as 'income' | 'expense';
              setType(t);
              setCategory(t === 'income' ? 'Student Fees' : 'Rent');
            }}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          >
            <option value="income">Income</option>
            <option value="expense">Expense (Kharcha)</option>
          </select>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          >
            {type === 'income'
              ? ['Student Fees', 'Admission Fee', 'Certificate Fee', 'Other Income'].map((c) => <option key={c}>{c}</option>)
              : ['Rent', 'Electricity Bill', 'Internet Bill', 'Teacher Salary', 'Equipment / Repair', 'Tea / Misc'].map((c) => (
                  <option key={c}>{c}</option>
                ))}
          </select>
          <input
            required
            placeholder="Description"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          <input
            required
            type="number"
            min={0}
            placeholder="Amount (PKR)"
            value={amount || ''}
            onChange={(e) => setAmount(Number(e.target.value))}
            className="px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold rounded-lg bg-[#0e3654] dark:bg-sky-600 text-white"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Entry
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-xs font-semibold">
            <tr>
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Title / Category</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4 text-right">Amount</th>
              <th className="py-3 px-4 text-right">Delete</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {monthEntries.map((e) => (
              <tr key={e.id}>
                <td className="py-3 px-4 font-mono text-xs">{e.date}</td>
                <td className="py-3 px-4">
                  <div className="font-medium">{e.title}</div>
                  <div className="text-xs text-slate-500">{e.category}</div>
                </td>
                <td className={`py-3 px-4 text-xs font-semibold capitalize ${e.type === 'income' ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                  {e.type}
                </td>
                <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{formatPKR(e.amount)}</td>
                <td className="py-3 px-4 text-right">
                  <button type="button" onClick={() => onDelete(e.id)} className="p-1.5 text-rose-600 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/40">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------------- WHATSAPP BROADCAST TAB (#18) ----------------

export function WhatsAppBroadcastTab({ students }: { students: Student[] }) {
  const [message, setMessage] = useState(
    'Assalam-o-Alaikum, this is an important update from Burhan Computer Academy Pishin. Please note regular classes resume on time.'
  );
  const [copied, setCopied] = useState(false);

  const activeWithPhone = students.filter((s) => s.status === 'active' && (s.whatsapp || s.phone));
  const numbersList = activeWithPhone
    .map((s) => normalizePhoneForWhatsApp(s.whatsapp || s.phone))
    .filter(Boolean)
    .join(', ');

  const copyNumbers = async () => {
    await navigator.clipboard.writeText(numbersList);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display font-semibold text-base">Broadcast Message to All Fathers</h3>
          <div className="flex flex-wrap gap-1.5">
            {[
              ['Holiday', 'Assalam-o-Alaikum, Burhan Computer Academy Pishin will remain closed tomorrow due to holiday. Regular classes resume next day.'],
              ['Exam', 'Assalam-o-Alaikum, monthly practical typing & theory exam starts next week at Burhan Computer Academy Pishin. Please ensure punctual attendance.'],
              ['Fee Reminder', 'Assalam-o-Alaikum, kindly submit this month academy fee before the 10th of the month. JazakAllah. Burhan Computer Academy Pishin.'],
            ].map(([label, tpl]) => (
              <button
                key={label}
                type="button"
                onClick={() => setMessage(tpl)}
                className="px-2.5 py-1 text-xs rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <textarea
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full p-3 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
        />

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={copyNumbers}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#0e3654] dark:bg-sky-600 text-white"
          >
            <Copy className="w-3.5 h-3.5" />
            {copied ? 'Copied All Numbers!' : `Copy All Numbers (${activeWithPhone.length})`}
          </button>
          <span className="text-xs text-slate-500">
            Paste into WhatsApp Broadcast List, or click any father below for direct one-tap send.
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {activeWithPhone.map((s) => (
          <div key={s.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-medium text-sm truncate">{s.name}</div>
              <div className="text-xs text-slate-500 truncate">
                S/O {s.fatherName} · {s.whatsapp || s.phone}
              </div>
            </div>
            <a
              href={buildWhatsAppLink(s.whatsapp || s.phone, message.replace('{name}', s.name))}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 shrink-0"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Send
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------- NOTICES TAB (#19) ----------------

export function NoticesAdminTab({
  notices,
  onSave,
  onDelete,
}: {
  notices: Notice[];
  onSave: (payload: Omit<Notice, 'id' | 'createdAt'>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [title, setTitle] = useState('');
  const [titlePs, setTitlePs] = useState('');
  const [body, setBody] = useState('');
  const [bodyPs, setBodyPs] = useState('');
  const [category, setCategory] = useState<'exam' | 'holiday' | 'admission' | 'general'>('general');
  const [pinned, setPinned] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave({ title, titlePs, body, bodyPs, category, date: todayISO(), pinned });
    setTitle('');
    setTitlePs('');
    setBody('');
    setBodyPs('');
    setPinned(false);
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleAdd}
        className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4"
      >
        <h3 className="font-display font-semibold text-base">Publish Notice / Announcement</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            required
            placeholder="Title (English)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          <input
            dir="rtl"
            placeholder="سرلیک (پښتو - اختیاري)"
            value={titlePs}
            onChange={(e) => setTitlePs(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          <textarea
            required
            rows={2}
            placeholder="Announcement message (English)"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          <textarea
            dir="rtl"
            rows={2}
            placeholder="اعلان (پښتو - اختیاري)"
            value={bodyPs}
            onChange={(e) => setBodyPs(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as 'exam' | 'holiday' | 'admission' | 'general')}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          >
            <option value="exam">Exam Notice</option>
            <option value="holiday">Holiday Notice</option>
            <option value="admission">Admission Notice</option>
            <option value="general">General</option>
          </select>
          <label className="inline-flex items-center gap-2 text-xs">
            <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} />
            Pin to top
          </label>
          <button
            type="submit"
            className="ml-auto inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold rounded-lg bg-[#0e3654] dark:bg-sky-600 text-white"
          >
            <Plus className="w-3.5 h-3.5" />
            Publish Notice
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {notices.map((n) => (
          <div key={n.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs text-slate-500 capitalize">
                {n.category} · {n.date} {n.pinned ? '· Pinned' : ''}
              </div>
              <div className="font-semibold text-sm">{n.title}</div>
              <div className="text-xs text-slate-600 dark:text-slate-300">{n.body}</div>
            </div>
            <button type="button" onClick={() => onDelete(n.id)} className="p-1.5 text-rose-600 self-start rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/40">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------- BACKUP & EXPORT TAB (#10) ----------------

export function BackupTab({ fullState }: { fullState: Record<string, unknown> }) {
  return (
    <div className="space-y-6 max-w-2xl">
      <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
        <h3 className="font-display font-semibold text-lg">Academy Data Backup</h3>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Download a complete JSON snapshot of all students, attendance records, fee receipts, certificates, exam results, teachers, finance ledger, admissions, notices, and timetable.
        </p>
        <button
          type="button"
          onClick={() => downloadJSON(`Burhan-Academy-Backup-${todayISO()}.json`, { exportedAt: new Date().toISOString(), ...fullState })}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#0e3654] dark:bg-sky-600 text-white hover:bg-[#144a72]"
        >
          <Download className="w-4 h-4" />
          Download Full JSON Backup
        </button>
      </div>

      <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2 text-sm text-slate-600 dark:text-slate-300">
        <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
          GitHub & Vercel Ready
        </h3>
        <p>
          This project includes <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">vercel.json</code> SPA routing and builds cleanly with <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">npm run build</code> (<code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">dist/</code> output). Push to GitHub and import into Vercel anytime—also add your Vercel domain to Firebase Authentication Authorized Domains.
        </p>
      </div>
    </div>
  );
}
