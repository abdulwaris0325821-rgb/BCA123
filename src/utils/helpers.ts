export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function currentMonthISO(): string {
  return todayISO().slice(0, 7);
}

export function formatPKR(value: number): string {
  const num = Number.isFinite(value) ? Math.round(value) : 0;
  return `Rs. ${num.toLocaleString('en-PK')}`;
}

export function formatMonthLabel(monthIso: string): string {
  if (!/^\d{4}-\d{2}$/.test(monthIso)) return monthIso;
  const [y, m] = monthIso.split('-').map(Number);
  const date = new Date(y, (m || 1) - 1, 1);
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function sanitizeId(input: string): string {
  return input
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
}

export function generateDocId(prefix: string): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${ts}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function normalizePhoneForWhatsApp(phone?: string): string {
  if (!phone) return '';
  let digits = phone.replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('0') && digits.length === 11) {
    digits = `92${digits.slice(1)}`;
  }
  return digits;
}

export function buildWhatsAppLink(phone: string | undefined, message: string): string {
  const normalized = normalizePhoneForWhatsApp(phone);
  const encoded = encodeURIComponent(message);
  if (!normalized) {
    return `https://wa.me/?text=${encoded}`;
  }
  return `https://wa.me/${normalized}?text=${encoded}`;
}

export function calculateGrade(percentage: number): { grade: string; status: 'pass' | 'fail' } {
  if (percentage >= 90) return { grade: 'A+', status: 'pass' };
  if (percentage >= 80) return { grade: 'A', status: 'pass' };
  if (percentage >= 70) return { grade: 'B', status: 'pass' };
  if (percentage >= 60) return { grade: 'C', status: 'pass' };
  if (percentage >= 50) return { grade: 'D', status: 'pass' };
  if (percentage >= 40) return { grade: 'E', status: 'pass' };
  return { grade: 'F', status: 'fail' };
}

export function generateReceiptNumber(month: string, studentCode: string): string {
  const compactMonth = month.replace('-', '');
  const suffix = Math.floor(100 + Math.random() * 900);
  const codeTail = studentCode.slice(-3).replace(/[^A-Z0-9]/g, '0');
  return `BCA-${compactMonth}-${codeTail}${suffix}`;
}

export function downloadJSON(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function downloadCSV(filename: string, headers: string[], rows: (string | number | undefined)[][]): void {
  const escape = (val: string | number | undefined) => {
    const str = val === undefined || val === null ? '' : String(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'BC';
}

export function clipStr(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}
