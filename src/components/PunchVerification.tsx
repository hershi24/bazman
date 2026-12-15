import type { ReactNode } from 'react';
import { MapPin, QrCode } from 'lucide-react';
import type { Attendance } from '@/types';
import { googleMapsUrl, punchMethodLabel, readPunchMeta, type PunchSide } from '@/lib/punchMeta';

function SideStatus({ label, side }: { label: string; side: PunchSide }) {
  const verified = side.locationVerified || side.qrVerified || (side.lat != null && side.lng != null);
  return (
    <div className="text-[11px] text-slate-500">
      <span className="font-semibold text-slate-600">{label}:</span>{' '}
      <span className={verified ? 'font-bold text-slate-700' : ''}>{verified ? punchMethodLabel(side) : 'ללא אימות'}</span>
    </div>
  );
}

export function PunchVerificationDetails({
  record,
  compact = false,
}: {
  record: Attendance;
  compact?: boolean;
}) {
  const meta = readPunchMeta(record);
  return (
    <div className={`space-y-0.5 ${compact ? '' : 'mt-1'}`}>
      <SideStatus label="כניסה" side={meta.in} />
      {record.clock_out ? <SideStatus label="יציאה" side={meta.out} /> : null}
    </div>
  );
}

export function PunchVerificationBadge({ record }: { record: Attendance }) {
  const meta = readPunchMeta(record);
  const verified = meta.in.locationVerified || meta.out.locationVerified || meta.in.qrVerified || meta.out.qrVerified;
  const label = verified
    ? meta.in.qrVerified || meta.out.qrVerified
      ? meta.in.locationVerified || meta.out.locationVerified
        ? 'QR + GPS'
        : 'QR'
      : 'GPS מאומת'
    : 'לא מאומת';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
        verified ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
      }`}
    >
      {meta.in.qrVerified || meta.out.qrVerified ? <QrCode className="h-3 w-3" /> : <MapPin className="h-3 w-3" />}
      {label}
    </span>
  );
}

/** Clock-in / clock-out icon. Opens that punch's Google Maps pin when coordinates exist. */
export function PunchLocationIcon({
  record,
  side,
  className,
  children,
}: {
  record: Attendance;
  side: 'in' | 'out';
  className: string;
  children: ReactNode;
}) {
  const punch = readPunchMeta(record)[side];
  const url = googleMapsUrl(punch.lat, punch.lng);
  const title = side === 'in' ? 'פתח מיקום כניסה במפות' : 'פתח מיקום יציאה במפות';
  if (!url) return <div className={className}>{children}</div>;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      title={title}
      onClick={(e) => e.stopPropagation()}
      className={`${className} cursor-pointer ring-brand-200 transition hover:ring-2`}
    >
      {children}
    </a>
  );
}

export { punchVerificationHtml, punchVerificationPlain } from '@/lib/punchMeta';
