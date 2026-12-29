import { useState } from 'react';
import { RotateCw } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { QrCodeImage } from './QrCodeCanvas';
import { getInitials } from '../utils/helpers';

interface StudentIdCard3DProps {
  studentCode: string;
  name: string;
  fatherName?: string;
  course: string;
  batch: string;
  phone?: string;
  status?: string;
  interactive?: boolean;
  hintText?: string;
}

export function StudentIdCard3D({
  studentCode,
  name,
  fatherName,
  course,
  batch,
  phone,
  status = 'active',
  interactive = true,
  hintText = 'Click to flip 3D QR ID Card',
}: StudentIdCard3DProps) {
  const [flipped, setFlipped] = useState(false);

  const qrPayload =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?portal=${encodeURIComponent(studentCode)}`
      : `BCA:${studentCode}`;

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        onClick={() => interactive && setFlipped((f) => !f)}
        className={`w-full max-w-[340px] h-[220px] perspective-1400 ${interactive ? 'cursor-pointer' : ''}`}
        role={interactive ? 'button' : undefined}
        tabIndex={interactive ? 0 : undefined}
        onKeyDown={(e) => {
          if (interactive && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            setFlipped((f) => !f);
          }
        }}
        aria-label={`Student ID Card for ${name}`}
      >
        <div
          className={`relative w-full h-full preserve-3d transition-transform duration-500 ${
            flipped ? 'rotate-y-180' : ''
          }`}
          style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
        >
          {/* Front Face */}
          <div className="absolute inset-0 backface-hidden rounded-xl overflow-hidden bg-gradient-to-br from-[#0e3654] via-[#12456c] to-[#082136] text-white border border-sky-400/20 p-4 flex flex-col justify-between shadow-md">
            <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <BrandLogo size={34} />
                <div className="min-w-0">
                  <div className="font-display font-semibold text-sm leading-tight truncate">
                    Burhan Computer Academy
                  </div>
                  <div className="text-[11px] text-sky-200/90 leading-tight">
                    Pishin · Student Identity Card
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 my-2">
              <div className="w-14 h-16 rounded-lg bg-white/10 border border-white/25 flex items-center justify-center font-display font-bold text-lg tracking-wide shrink-0 text-sky-100">
                {getInitials(name)}
              </div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="font-display font-semibold text-base leading-tight truncate">
                  {name}
                </div>
                {fatherName && (
                  <div className="text-xs text-sky-100/85 truncate">
                    S/O {fatherName}
                  </div>
                )}
                <div className="text-xs text-amber-300 font-medium truncate">
                  {course}
                </div>
              </div>
            </div>

            <div className="flex items-end justify-between border-t border-white/15 pt-2 text-[11px]">
              <div>
                <div className="text-sky-200/75">ID Number</div>
                <div className="font-mono font-semibold text-xs tabular-nums tracking-wide">
                  {studentCode}
                </div>
              </div>
              <div className="text-right">
                <div className="text-sky-200/75">Batch · Status</div>
                <div className="font-medium capitalize">
                  {batch} · {status}
                </div>
              </div>
            </div>
          </div>

          {/* Back Face (QR Code) */}
          <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-xl overflow-hidden bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 p-4 flex flex-col justify-between shadow-md">
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="font-display font-semibold text-xs text-[#0e3654] dark:text-sky-400">
                  Scan to Verify Student
                </div>
                <div className="font-mono text-sm font-semibold tabular-nums">
                  {studentCode}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400 truncate">
                  {course}
                </div>
                {phone && (
                  <div className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                    Contact: {phone}
                  </div>
                )}
              </div>
              <QrCodeImage value={qrPayload} size={94} className="shrink-0" />
            </div>

            <div className="border-t border-slate-200 dark:border-slate-700 pt-2 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
              <span>Main Bazaar, Pishin</span>
              <span>If found, return to academy office</span>
            </div>
          </div>
        </div>
      </div>

      {interactive && (
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          className="no-print inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0"
        >
          <RotateCw className="w-3.5 h-3.5" />
          <span>{hintText}</span>
        </button>
      )}
    </div>
  );
}
