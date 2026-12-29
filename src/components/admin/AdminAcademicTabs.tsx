import { useMemo, useState } from 'react';
import { Award, Download, MessageCircle, Plus, Printer, Trash2, X } from 'lucide-react';
import { BrandLogo } from '../BrandLogo';
import { QrCodeImage } from '../QrCodeCanvas';
import { StudentIdCard3D } from '../StudentIdCard3D';
import { Tilt3DCard } from '../Tilt3DCard';
import type {
  AttendanceRecord,
  CertificateRecord,
  FeeRecord,
  ResultRecord,
  Student,
} from '../../types';
import {
  buildWhatsAppLink,
  calculateGrade,
  currentMonthISO,
  downloadCSV,
  formatMonthLabel,
  formatPKR,
  todayISO,
} from '../../utils/helpers';

// Note: StudentIdCard3D import path fixed below using relative sibling path
// ---------------- QR ID CARDS TAB ----------------

export function IdCardsTab({ students }: { students: Student[] }) {
  const [courseFilter, setCourseFilter] = useState('All');
  const courses = Array.from(new Set(students.map((s) => s.course)));
  const visible = students.filter((s) => courseFilter === 'All' || s.course === courseFilter);

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <select
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
          className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
        >
          <option value="All">All Courses</option>
          {courses.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#0e3654] dark:bg-sky-600 text-white hover:bg-[#144a72]"
        >
          <Printer className="w-3.5 h-3.5" />
          Print ID Cards Sheet
        </button>
      </div>

      {visible.length === 0 ? (
        <div className="p-8 text-center text-sm text-slate-500 border border-slate-200 dark:border-slate-800 rounded-xl">
          Add students first to generate 3D QR ID Cards.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {visible.map((s) => (
            <div key={s.id} className="print-area p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col items-center">
              <StudentIdCard3D
                studentCode={s.studentCode}
                name={s.name}
                fatherName={s.fatherName}
                course={s.course}
                batch={s.batch}
                phone={s.phone}
                status={s.status}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------- CERTIFICATES TAB ----------------

export function CertificatesTab({
  students,
  certificates,
  onSave,
  onDelete,
}: {
  students: Student[];
  certificates: CertificateRecord[];
  onSave: (payload: Omit<CertificateRecord, 'id' | 'createdAt' | 'updatedAt'>, student?: Student) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id || '');
  const [certNumber, setCertNumber] = useState(`CERT-BCA-${new Date().getFullYear()}-${String(certificates.length + 101)}`);
  const [duration, setDuration] = useState('6 Months');
  const [grade, setGrade] = useState('A');
  const [issueDate, setIssueDate] = useState(todayISO());
  const [remarks, setRemarks] = useState('Successfully completed practical & theory requirements.');
  const [previewCert, setPreviewCert] = useState<CertificateRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((s) => s.id === selectedStudentId);
    if (!stu) return;
    setSaving(true);
    try {
      await onSave(
        {
          certNumber: certNumber.toUpperCase(),
          studentId: stu.id,
          studentCode: stu.studentCode,
          studentName: stu.name,
          fatherName: stu.fatherName,
          course: stu.course,
          duration,
          grade,
          issueDate,
          status: 'issued',
          remarks,
        },
        stu
      );
      setCertNumber(`CERT-BCA-${new Date().getFullYear()}-${String(certificates.length + 102)}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleAdd}
        className="no-print p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4"
      >
        <h3 className="font-display font-semibold text-base">Register New Certificate</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <select
            required
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          >
            <option value="">Select Student...</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.studentCode} — {s.name}
              </option>
            ))}
          </select>
          <input
            required
            placeholder="Certificate No"
            value={certNumber}
            onChange={(e) => setCertNumber(e.target.value.toUpperCase())}
            className="px-3 py-2 text-sm font-mono uppercase rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          <input
            required
            placeholder="Duration (e.g. 6 Months)"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          <select
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          >
            {['A+', 'A', 'B', 'C', 'D'].map((g) => (
              <option key={g} value={g}>
                Grade {g}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={issueDate}
            onChange={(e) => setIssueDate(e.target.value)}
            className="px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          <input
            placeholder="Remarks"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
        </div>
        <button
          type="submit"
          disabled={saving || !selectedStudentId}
          className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold rounded-lg bg-[#0e3654] dark:bg-sky-600 text-white disabled:opacity-60"
        >
          <Plus className="w-3.5 h-3.5" />
          Register Certificate
        </button>
      </form>

      {/* 3D Tilt Printable Certificate Preview */}
      {previewCert && (
        <div className="space-y-3">
          <Tilt3DCard maxTilt={3}>
            <div className="print-area max-w-3xl mx-auto p-8 sm:p-12 rounded-xl border-4 border-double border-[#0e3654] bg-[#fffdf7] text-slate-900 shadow-lg space-y-6 relative">
              <button
                type="button"
                onClick={() => setPreviewCert(null)}
                className="no-print absolute top-4 right-4 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center justify-between border-b-2 border-amber-500/50 pb-4">
                <div className="flex items-center gap-4">
                  <BrandLogo size={64} />
                  <div>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0e3654] tracking-tight">
                      Burhan Computer Academy
                    </h2>
                    <div className="text-xs text-slate-600">
                      Pishin, Balochistan · Registered Practical IT Institute
                    </div>
                  </div>
                </div>
                <QrCodeImage value={`CERT:${previewCert.certNumber}:${previewCert.studentCode}`} size={76} />
              </div>

              <div className="text-center space-y-3 py-4">
                <div className="text-xs font-semibold tracking-widest uppercase text-amber-700">
                  Certificate of Achievement
                </div>
                <p className="text-sm text-slate-600">This is to certify that</p>
                <div className="font-display text-3xl sm:text-4xl font-bold text-[#0e3654]">
                  {previewCert.studentName}
                </div>
                <p className="text-sm text-slate-600">
                  Son of <strong className="text-slate-800">{previewCert.fatherName}</strong> · Student ID:{' '}
                  <span className="font-mono font-semibold">{previewCert.studentCode}</span>
                </p>
                <p className="text-sm text-slate-700 max-w-xl mx-auto leading-relaxed pt-2">
                  has successfully completed the <strong>{previewCert.course}</strong> ({previewCert.duration})
                  with overall grade <strong className="text-emerald-700">{previewCert.grade}</strong>.
                </p>
                {previewCert.remarks && (
                  <p className="text-xs italic text-slate-500">{previewCert.remarks}</p>
                )}
              </div>

              <div className="pt-6 border-t border-slate-300 flex flex-wrap items-end justify-between gap-4 text-xs text-slate-600">
                <div>
                  <div>Serial No: <strong className="font-mono text-slate-900">{previewCert.certNumber}</strong></div>
                  <div>Issue Date: <strong className="font-mono text-slate-900">{previewCert.issueDate}</strong></div>
                </div>
                <div className="text-center">
                  <div className="border-t border-slate-500 pt-1 px-8 font-semibold text-slate-900">
                    Director Signature
                  </div>
                  <div>Burhan Computer Academy Pishin</div>
                </div>
              </div>
            </div>
          </Tilt3DCard>
          <div className="no-print flex justify-center gap-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold rounded-lg bg-[#0e3654] text-white"
            >
              <Printer className="w-4 h-4" />
              Print Certificate
            </button>
            <button
              type="button"
              onClick={() => setPreviewCert(null)}
              className="px-4 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700"
            >
              Close Preview
            </button>
          </div>
        </div>
      )}

      <div className="no-print overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <tr>
              <th className="py-3 px-4">Certificate #</th>
              <th className="py-3 px-4">Student</th>
              <th className="py-3 px-4">Course & Duration</th>
              <th className="py-3 px-4">Grade</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {certificates.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-slate-500">
                  No certificates registered yet.
                </td>
              </tr>
            ) : (
              certificates.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="py-3 px-4 font-mono text-xs font-semibold text-[#0e3654] dark:text-sky-400">
                    {c.certNumber}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900 dark:text-white">{c.studentName}</div>
                    <div className="text-xs text-slate-500">{c.studentCode} · {c.issueDate}</div>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300">
                    {c.course} · {c.duration}
                  </td>
                  <td className="py-3 px-4 font-semibold text-emerald-700 dark:text-emerald-400">{c.grade}</td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPreviewCert(c)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Award className="w-3.5 h-3.5" />
                        View / Print
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(c.id)}
                        className="p-1.5 rounded-md text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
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

// ---------------- RESULTS / MARKS TAB ----------------

export function ResultsTab({
  students,
  results,
  onSave,
  onDelete,
}: {
  students: Student[];
  results: ResultRecord[];
  onSave: (payload: Omit<ResultRecord, 'id' | 'createdAt' | 'updatedAt'>, student?: Student) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [studentId, setStudentId] = useState(students[0]?.id || '');
  const [examTitle, setExamTitle] = useState('Monthly Practical & Typing Test');
  const [examDate, setExamDate] = useState(todayISO());
  const [theory, setTheory] = useState(40);
  const [practical, setPractical] = useState(45);
  const [totalMarks, setTotalMarks] = useState(100);
  const [wpm, setWpm] = useState(35);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((s) => s.id === studentId);
    if (!stu) return;
    const obtained = Number(theory) + Number(practical);
    const total = Math.max(1, Number(totalMarks));
    const percentage = Math.min(100, Math.round((obtained / total) * 100));
    const { grade, status } = calculateGrade(percentage);
    setSaving(true);
    try {
      await onSave(
        {
          studentId: stu.id,
          studentCode: stu.studentCode,
          studentName: stu.name,
          course: stu.course,
          examTitle,
          examDate,
          typingWpm: Number(wpm) || 0,
          theoryMarks: Number(theory) || 0,
          practicalMarks: Number(practical) || 0,
          totalMarks: total,
          obtainedMarks: obtained,
          percentage,
          grade,
          status,
        },
        stu
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4"
      >
        <h3 className="font-display font-semibold text-base">Post Student Marks / Result</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            required
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            className="sm:col-span-2 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          >
            <option value="">Select Student...</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.studentCode} — {s.name}
              </option>
            ))}
          </select>
          <input
            required
            placeholder="Exam Title"
            value={examTitle}
            onChange={(e) => setExamTitle(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          <input
            type="date"
            value={examDate}
            onChange={(e) => setExamDate(e.target.value)}
            className="px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          <label className="text-xs space-y-1 text-slate-500">
            Theory Marks
            <input
              type="number"
              min={0}
              value={theory}
              onChange={(e) => setTheory(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono text-slate-900 dark:text-white rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
          </label>
          <label className="text-xs space-y-1 text-slate-500">
            Practical Marks
            <input
              type="number"
              min={0}
              value={practical}
              onChange={(e) => setPractical(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono text-slate-900 dark:text-white rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
          </label>
          <label className="text-xs space-y-1 text-slate-500">
            Total Marks
            <input
              type="number"
              min={1}
              value={totalMarks}
              onChange={(e) => setTotalMarks(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono text-slate-900 dark:text-white rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
          </label>
          <label className="text-xs space-y-1 text-slate-500">
            Typing Speed (WPM)
            <input
              type="number"
              min={0}
              value={wpm}
              onChange={(e) => setWpm(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono text-slate-900 dark:text-white rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
          </label>
        </div>
        <button
          type="submit"
          disabled={saving || !studentId}
          className="px-5 py-2 text-xs font-semibold rounded-lg bg-[#0e3654] dark:bg-sky-600 text-white disabled:opacity-60"
        >
          Save Result & Update Portal
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <tr>
              <th className="py-3 px-4">Student</th>
              <th className="py-3 px-4">Exam</th>
              <th className="py-3 px-4 text-right">Marks</th>
              <th className="py-3 px-4 text-right">Typing</th>
              <th className="py-3 px-4">Grade</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {results.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-500">
                  No results posted yet.
                </td>
              </tr>
            ) : (
              results.map((r) => {
                const stu = students.find((s) => s.id === r.studentId);
                return (
                  <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900 dark:text-white">{r.studentName}</div>
                      <div className="text-xs font-mono text-slate-500">{r.studentCode}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                      {r.examTitle} · {r.examDate}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                      {r.obtainedMarks}/{r.totalMarks} ({r.percentage}%)
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                      {r.typingWpm ? `${r.typingWpm} WPM` : '—'}
                    </td>
                    <td className={`py-3 px-4 font-semibold text-xs ${r.status === 'pass' ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                      {r.grade} · {r.status.toUpperCase()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <a
                          href={buildWhatsAppLink(
                            stu?.whatsapp || stu?.phone,
                            `Result Alert: ${r.studentName} (${r.studentCode}) scored ${r.obtainedMarks}/${r.totalMarks} (${r.percentage}%, Grade ${r.grade}) in ${r.examTitle}. Typing: ${r.typingWpm || 0} WPM. Burhan Computer Academy Pishin.`
                          )}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-md text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                          title="Send Result on WhatsApp"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </a>
                        <button
                          type="button"
                          onClick={() => onDelete(r.id)}
                          className="p-1.5 rounded-md text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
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

// ---------------- MONTHLY REPORT TAB (#14) ----------------

export function ReportsTab({
  students,
  attendance,
  fees,
}: {
  students: Student[];
  attendance: AttendanceRecord[];
  fees: FeeRecord[];
}) {
  const [month, setMonth] = useState(currentMonthISO());

  const rows = useMemo(() => {
    return students.map((s) => {
      const mAtt = attendance.filter((a) => a.studentId === s.id && a.month === month);
      const present = mAtt.filter((a) => a.status === 'P').length;
      const absent = mAtt.filter((a) => a.status === 'A').length;
      const leave = mAtt.filter((a) => a.status === 'L').length;
      const fee = fees.find((f) => f.studentId === s.id && f.month === month);
      return {
        student: s,
        present,
        absent,
        leave,
        feeStatus: fee?.status || 'unpaid',
        paidAmount: fee?.paidAmount || 0,
        receiptNo: fee?.receiptNo || '—',
      };
    });
  }, [students, attendance, fees, month]);

  const totalCollected = rows.reduce((sum, r) => sum + r.paidAmount, 0);
  const totalPresent = rows.reduce((sum, r) => sum + r.present, 0);
  const totalAbsent = rows.reduce((sum, r) => sum + r.absent, 0);

  const exportCsv = () => {
    downloadCSV(
      `BCA-Monthly-Report-${month}.csv`,
      ['Student ID', 'Name', 'Father', 'Course', 'Present', 'Absent', 'Leave', 'Fee Status', 'Paid Amount', 'Receipt #'],
      rows.map((r) => [
        r.student.studentCode,
        r.student.name,
        r.student.fatherName,
        r.student.course,
        r.present,
        r.absent,
        r.leave,
        r.feeStatus,
        r.paidAmount,
        r.receiptNo,
      ])
    );
  };

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
        />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#0e3654] dark:bg-sky-600 text-white"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Monthly Report
          </button>
        </div>
      </div>

      <div className="print-area p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <BrandLogo size={44} />
            <div>
              <h3 className="font-display font-bold text-lg text-[#0e3654] dark:text-white">
                Monthly Attendance & Fee Report
              </h3>
              <div className="text-xs text-slate-500">
                Burhan Computer Academy Pishin · {formatMonthLabel(month)}
              </div>
            </div>
          </div>
          <div className="text-right text-xs font-mono tabular-nums space-y-0.5">
            <div>Collected: <strong>{formatPKR(totalCollected)}</strong></div>
            <div>P: {totalPresent} · A: {totalAbsent}</div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <tr>
                <th className="py-2.5 px-3">ID</th>
                <th className="py-2.5 px-3">Student</th>
                <th className="py-2.5 px-3 text-right">Present</th>
                <th className="py-2.5 px-3 text-right">Absent</th>
                <th className="py-2.5 px-3 text-right">Leave</th>
                <th className="py-2.5 px-3">Fee Status</th>
                <th className="py-2.5 px-3 text-right">Paid</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map((r) => (
                <tr key={r.student.id}>
                  <td className="py-2.5 px-3 font-mono tabular-nums">{r.student.studentCode}</td>
                  <td className="py-2.5 px-3 font-medium">{r.student.name}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">{r.present}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-rose-700 dark:text-rose-400">{r.absent}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400">{r.leave}</td>
                  <td className="py-2.5 px-3 capitalize font-medium">{r.feeStatus}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">{formatPKR(r.paidAmount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
