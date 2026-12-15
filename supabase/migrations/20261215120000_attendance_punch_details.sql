-- Per-punch GPS/QR details + shared app settings for forcing GPS with QR.

ALTER TABLE public.attendance
  ADD COLUMN IF NOT EXISTS clock_in_lat double precision,
  ADD COLUMN IF NOT EXISTS clock_in_lng double precision,
  ADD COLUMN IF NOT EXISTS clock_out_lat double precision,
  ADD COLUMN IF NOT EXISTS clock_out_lng double precision,
  ADD COLUMN IF NOT EXISTS clock_in_location_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS clock_in_qr_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS clock_out_location_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS clock_out_qr_verified boolean NOT NULL DEFAULT false;

UPDATE public.attendance
SET
  clock_in_lat = COALESCE(clock_in_lat, lat),
  clock_in_lng = COALESCE(clock_in_lng, lng),
  clock_in_location_verified = COALESCE(clock_in_location_verified, location_verified, false),
  clock_in_qr_verified = COALESCE(clock_in_qr_verified, qr_verified, false)
WHERE clock_in IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.app_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  alert_missing_clock_out boolean NOT NULL DEFAULT true,
  allow_manual_report boolean NOT NULL DEFAULT true,
  require_location_verification boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.app_settings (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "app_settings_select_authenticated" ON public.app_settings;
CREATE POLICY "app_settings_select_authenticated" ON public.app_settings
  FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "app_settings_upsert_manager" ON public.app_settings;
CREATE POLICY "app_settings_upsert_manager" ON public.app_settings
  FOR ALL TO authenticated
  USING (public.is_manager())
  WITH CHECK (public.is_manager());
