import { ExternalLink, MapPin, QrCode } from 'lucide-react';
import type { Attendance } from '@/types';
import {
  googleMapsUrl,
  punchCoordsLabel,
  punchMethodLabel,
  readPunchMeta,
  type PunchSide,
} from '@/lib/punchMeta';

function SideLink({ label, side }: { label: string; side: PunchSide }) {
  const url = googleMapsUrl(side.lat, side.lng);
  const method = punchMethodLabel(side);
  const coords = punchCoordsLabel(side);
  const verified = side.locationVerified || side.qrVerified || (side.lat != null && side.lng != null);

  if (!verified && side.lat == null) {
    return (
      <div className="text-[11px] text-slate-400">
        <span className="font-semibold text-slate-500">{label}:</span> ללא אימות
      </div>
    );
  }

  const inner = (
    <>
      <span className="font-semibold text-slate-600">{label}:</span>{' '}
      <span className="font-bold text-slate-800">{method}</span>
      {side.lat != null && side.lng != null ? (
        <span className="ms-1 font-mono text-[10px] text-slate-500" dir="ltr">
          {coords}
        </span>
      ) : null}
      {url ? <ExternalLink className="h-3 w-3 shrink-0 opacity-70" /> : null}
    </>
  );

  if (!url) {
    return <div className="flex flex-wrap items-center gap-1 text-[11px] text-slate-600">{inner}</div>;
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-lg text-[11px] text-brand-700 transition hover:bg-brand-50 hover:text-brand-800"
      title="פתח במפות Google"
    >
      {inner}
    </a>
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
      <SideLink label="כניסה" side={meta.in} />
      {record.clock_out ? <SideLink label="יציאה" side={meta.out} /> : null}
    </div>
  );
}

export function PunchVerificationBadge({ record }: { record: Attendance }) {
  const meta = readPunchMeta(record);
  const url = googleMapsUrl(meta.in.lat, meta.in.lng) ?? googleMapsUrl(meta.out.lat, meta.out.lng);
  const verified = meta.in.locationVerified || meta.out.locationVerified || meta.in.qrVerified || meta.out.qrVerified;
  const label = verified
    ? meta.in.qrVerified || meta.out.qrVerified
      ? meta.in.locationVerified || meta.out.locationVerified
        ? 'QR + GPS'
        : 'QR'
      : 'GPS מאומת'
    : 'לא מאומת';

  const content = (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
        verified ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
      }`}
    >
      {meta.in.qrVerified || meta.out.qrVerified ? <QrCode className="h-3 w-3" /> : <MapPin className="h-3 w-3" />}
      {label}
      {url ? <ExternalLink className="h-3 w-3 opacity-70" /> : null}
    </span>
  );

  if (!url) return content;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" title="פתח מיקום במפות Google" className="inline-flex">
      {content}
    </a>
  );
}

export { mapsAnchorHtml, punchVerificationHtml, punchVerificationPlain } from '@/lib/punchMeta';
