import { supabase } from '@/lib/supabase';

export const SETTINGS_KEY = 'bezman_global_settings';

export type AppSettings = {
  alertMissingClockOut: boolean;
  allowManualReport: boolean;
  /** Require GPS geofence on every punch, including QR. */
  requireLocationVerification: boolean;
};

export const DEFAULT_SETTINGS: AppSettings = {
  alertMissingClockOut: true,
  allowManualReport: true,
  requireLocationVerification: true,
};

let remoteAvailable: boolean | null = null;

export function loadLocalSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveLocalSettings(settings: AppSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

async function tableExists(): Promise<boolean> {
  if (remoteAvailable != null) return remoteAvailable;
  const { error } = await supabase.from('app_settings').select('id').limit(1);
  remoteAvailable = !error || !/relation|does not exist|schema cache/i.test(error.message);
  if (error && /permission|rls|policy/i.test(error.message)) remoteAvailable = true;
  if (error && /relation|does not exist|schema cache/i.test(error.message)) remoteAvailable = false;
  return remoteAvailable;
}

export async function loadAppSettings(): Promise<AppSettings> {
  const local = loadLocalSettings();
  try {
    if (!(await tableExists())) return local;
    const { data, error } = await supabase.from('app_settings').select('*').eq('id', 1).maybeSingle();
    if (error || !data) return local;
    const merged: AppSettings = {
      alertMissingClockOut: data.alert_missing_clock_out ?? local.alertMissingClockOut,
      allowManualReport: data.allow_manual_report ?? local.allowManualReport,
      requireLocationVerification:
        data.require_location_verification ?? local.requireLocationVerification,
    };
    saveLocalSettings(merged);
    return merged;
  } catch {
    return local;
  }
}

export async function saveAppSettings(settings: AppSettings): Promise<{ error: string | null }> {
  saveLocalSettings(settings);
  try {
    if (!(await tableExists())) return { error: null };
    const { error } = await supabase.from('app_settings').upsert({
      id: 1,
      alert_missing_clock_out: settings.alertMissingClockOut,
      allow_manual_report: settings.allowManualReport,
      require_location_verification: settings.requireLocationVerification,
      updated_at: new Date().toISOString(),
    });
    if (error) {
      if (/relation|does not exist|schema cache/i.test(error.message)) {
        remoteAvailable = false;
        return { error: null };
      }
      return { error: error.message };
    }
    return { error: null };
  } catch {
    return { error: null };
  }
}
