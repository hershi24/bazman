import type { Attendance } from '@/types';

export type PunchMethod = 'qr' | 'location' | 'manual' | null;

export type PunchSide = {
  method: PunchMethod;
  lat: number | null;
  lng: number | null;
  locationVerified: boolean;
  qrVerified: boolean;
};

export type PunchMeta = {
  in: PunchSide;
  out: PunchSide;
};

const META_START = '⟪punch:';
const META_END = '⟫';

function num(value: unknown): number | null {
  if (value == null || value === '') return null;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

function bool(value: unknown): boolean {
  return value === true || value === 1 || value === '1' || value === 'true';
}

function methodOf(value: unknown): PunchMethod {
  if (value === 'qr' || value === 'location' || value === 'manual') return value;
  return null;
}

export function googleMapsUrl(lat: number | null | undefined, lng: number | null | undefined): string | null {
  const la = num(lat);
  const ln = num(lng);
  if (la == null || ln == null) return null;
  return `https://www.google.com/maps?q=${la},${ln}`;
}

export function emptyPunchSide(): PunchSide {
  return {
    method: null,
    lat: null,
    lng: null,
    locationVerified: false,
    qrVerified: false,
  };
}

function fromLegacy(record: Pick<Attendance, 'lat' | 'lng' | 'location_verified' | 'qr_verified' | 'clock_out'>): PunchMeta {
  const hasCoords = record.lat != null && record.lng != null;
  const method: PunchMethod = record.qr_verified ? 'qr' : record.location_verified || hasCoords ? 'location' : null;
  return {
    in: {
      method,
      lat: num(record.lat),
      lng: num(record.lng),
      locationVerified: !!record.location_verified,
      qrVerified: !!record.qr_verified,
    },
    out: emptyPunchSide(),
  };
}

function parseNoteMeta(note: string | null | undefined): PunchMeta | null {
  if (!note) return null;
  const start = note.indexOf(META_START);
  const end = note.indexOf(META_END);
  if (start < 0 || end < 0 || end <= start) return null;
  try {
    const raw = JSON.parse(note.slice(start + META_START.length, end));
    const side = (v: any): PunchSide => ({
      method: methodOf(v?.method),
      lat: num(v?.lat),
      lng: num(v?.lng),
      locationVerified: bool(v?.locationVerified ?? v?.loc),
      qrVerified: bool(v?.qrVerified ?? v?.qr),
    });
    return {
      in: side(raw?.in),
      out: side(raw?.out),
    };
  } catch {
    return null;
  }
}

export function stripPunchMeta(note: string | null | undefined): string {
  if (!note) return '';
  const start = note.indexOf(META_START);
  const end = note.indexOf(META_END);
  if (start < 0 || end < 0 || end <= start) return note.trim();
  return `${note.slice(0, start)}${note.slice(end + META_END.length)}`.replace(/\n{3,}/g, '\n\n').trim();
}

export function writePunchMeta(visibleNote: string, meta: PunchMeta): string {
  const clean = stripPunchMeta(visibleNote);
  const payload = {
    in: {
      method: meta.in.method,
      lat: meta.in.lat,
      lng: meta.in.lng,
      locationVerified: meta.in.locationVerified,
      qrVerified: meta.in.qrVerified,
    },
    out: {
      method: meta.out.method,
      lat: meta.out.lat,
      lng: meta.out.lng,
      locationVerified: meta.out.locationVerified,
      qrVerified: meta.out.qrVerified,
    },
  };
  const encoded = `${META_START}${JSON.stringify(payload)}${META_END}`;
  return clean ? `${clean}\n${encoded}` : encoded;
}

function sideFromColumns(
  record: Attendance,
  prefix: 'clock_in' | 'clock_out',
): PunchSide | null {
  const latKey = `${prefix}_lat` as keyof Attendance;
  const lngKey = `${prefix}_lng` as keyof Attendance;
  const locKey = `${prefix}_location_verified` as keyof Attendance;
  const qrKey = `${prefix}_qr_verified` as keyof Attendance;
  if (!(latKey in record) && !(locKey in record) && !(qrKey in record)) return null;
  const lat = num(record[latKey] as never);
  const lng = num(record[lngKey] as never);
  const locationVerified = bool(record[locKey]);
  const qrVerified = bool(record[qrKey]);
  const method: PunchMethod = qrVerified ? 'qr' : locationVerified || (lat != null && lng != null) ? 'location' : null;
  return { method, lat, lng, locationVerified, qrVerified };
}

export function readPunchMeta(record: Attendance): PunchMeta {
  const fromNote = parseNoteMeta(record.note);
  const inCols = sideFromColumns(record, 'clock_in');
  const outCols = sideFromColumns(record, 'clock_out');
  if (inCols || outCols) {
    const legacy = fromLegacy(record);
    return {
      in: inCols ?? fromNote?.in ?? legacy.in,
      out: outCols ?? fromNote?.out ?? emptyPunchSide(),
    };
  }
  if (fromNote) {
    const legacy = fromLegacy(record);
    return {
      in: {
        method: fromNote.in.method ?? legacy.in.method,
        lat: fromNote.in.lat ?? legacy.in.lat,
        lng: fromNote.in.lng ?? legacy.in.lng,
        locationVerified: fromNote.in.locationVerified || legacy.in.locationVerified,
        qrVerified: fromNote.in.qrVerified || legacy.in.qrVerified,
      },
      out: fromNote.out,
    };
  }
  return fromLegacy(record);
}

export function punchMethodLabel(side: PunchSide): string {
  if (side.qrVerified && side.locationVerified) return 'QR + GPS';
  if (side.qrVerified) return 'QR';
  if (side.locationVerified || side.method === 'location') return 'GPS';
  if (side.method === 'manual') return 'ידני';
  return 'ללא אימות';
}

export function punchCoordsLabel(side: PunchSide): string {
  if (side.lat == null || side.lng == null) return '—';
  return `${Number(side.lat).toFixed(5)}, ${Number(side.lng).toFixed(5)}`;
}

export function hasAnyGps(record: Attendance): boolean {
  const meta = readPunchMeta(record);
  return (meta.in.lat != null && meta.in.lng != null) || (meta.out.lat != null && meta.out.lng != null);
}

export function preferredMapsUrl(record: Attendance): string | null {
  const meta = readPunchMeta(record);
  return googleMapsUrl(meta.in.lat, meta.in.lng) ?? googleMapsUrl(meta.out.lat, meta.out.lng);
}

export function mapsAnchorHtml(lat: number | null, lng: number | null, label: string): string {
  const url = googleMapsUrl(lat, lng);
  if (!url) return label;
  return `<a href="${url}" target="_blank" rel="noopener noreferrer" style="color:#0f766e;font-weight:700;text-decoration:underline">${label}</a>`;
}

/** HTML cell for print/PDF reports: method + clickable Maps coords for in/out. */
export function punchVerificationHtml(record: Attendance): string {
  const meta = readPunchMeta(record);
  const sideHtml = (label: string, side: PunchSide) => {
    const method = punchMethodLabel(side);
    if (side.lat != null && side.lng != null) {
      const coords = punchCoordsLabel(side);
      return `<div><strong>${label}:</strong> ${mapsAnchorHtml(side.lat, side.lng, `${method} · ${coords}`)}</div>`;
    }
    const verified = side.locationVerified || side.qrVerified;
    return `<div><strong>${label}:</strong> ${verified ? method : 'ללא אימות'}</div>`;
  };
  return `${sideHtml('כניסה', meta.in)}${record.clock_out ? sideHtml('יציאה', meta.out) : ''}`;
}

export function punchVerificationPlain(record: Attendance): string {
  const meta = readPunchMeta(record);
  const sidePlain = (label: string, side: PunchSide) => {
    const method = punchMethodLabel(side);
    if (side.lat != null && side.lng != null) {
      return `${label}: ${method} (${punchCoordsLabel(side)})`;
    }
    return `${label}: ${side.locationVerified || side.qrVerified ? method : 'ללא אימות'}`;
  };
  return [sidePlain('כניסה', meta.in), record.clock_out ? sidePlain('יציאה', meta.out) : null]
    .filter(Boolean)
    .join(' | ');
}

export function buildClockInNote(base: string, side: PunchSide): string {
  return writePunchMeta(base, { in: side, out: emptyPunchSide() });
}

export function buildClockOutNote(existingNote: string | null, out: PunchSide): string {
  const current = readPunchMeta({
    id: '',
    user_id: '',
    clock_in: null,
    clock_out: null,
    lat: null,
    lng: null,
    location_verified: false,
    qr_verified: false,
    note: existingNote,
    status: 'approved',
    created_at: '',
  });
  return writePunchMeta(stripPunchMeta(existingNote), { in: current.in, out });
}

export function attendanceWritePayload(input: {
  side: 'in' | 'out';
  method: PunchMethod;
  coords: { lat: number; lng: number } | null;
  locationVerified: boolean;
  qrVerified: boolean;
  noteBase: string;
  existingNote?: string | null;
  includeExtendedColumns: boolean;
}) {
  const side: PunchSide = {
    method: input.method,
    lat: input.coords?.lat ?? null,
    lng: input.coords?.lng ?? null,
    locationVerified: input.locationVerified,
    qrVerified: input.qrVerified,
  };

  if (input.side === 'in') {
    const note = buildClockInNote(input.noteBase, side);
    const base: Record<string, unknown> = {
      lat: side.lat,
      lng: side.lng,
      location_verified: side.locationVerified,
      qr_verified: side.qrVerified,
      note,
    };
    if (input.includeExtendedColumns) {
      base.clock_in_lat = side.lat;
      base.clock_in_lng = side.lng;
      base.clock_in_location_verified = side.locationVerified;
      base.clock_in_qr_verified = side.qrVerified;
      base.clock_out_lat = null;
      base.clock_out_lng = null;
      base.clock_out_location_verified = false;
      base.clock_out_qr_verified = false;
    }
    return base;
  }

  const note = buildClockOutNote(input.existingNote ?? null, side);
  const base: Record<string, unknown> = {
    note,
    location_verified: side.locationVerified, // merged by caller
    qr_verified: side.qrVerified,
  };
  if (input.includeExtendedColumns) {
    base.clock_out_lat = side.lat;
    base.clock_out_lng = side.lng;
    base.clock_out_location_verified = side.locationVerified;
    base.clock_out_qr_verified = side.qrVerified;
  }
  return base;
}
