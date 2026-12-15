import { supabase } from '@/lib/supabase';

let extendedPunchColumns: boolean | null = null;

export async function hasExtendedPunchColumns(): Promise<boolean> {
  if (extendedPunchColumns != null) return extendedPunchColumns;
  const { error } = await supabase.from('attendance').select('clock_in_lat').limit(1);
  if (!error) {
    extendedPunchColumns = true;
    return true;
  }
  if (/column|schema cache|does not exist/i.test(error.message)) {
    extendedPunchColumns = false;
    return false;
  }
  // Permission or other errors: assume columns may exist; caller can fall back on write failure.
  extendedPunchColumns = true;
  return true;
}

export function markExtendedPunchColumns(available: boolean) {
  extendedPunchColumns = available;
}

export function isMissingColumnError(message: string | null | undefined): boolean {
  return !!message && /clock_in_lat|clock_out_lat|schema cache|column .* does not exist/i.test(message);
}
