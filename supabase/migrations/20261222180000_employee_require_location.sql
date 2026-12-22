-- Per-employee GPS requirement. Global force-GPS still applies to everyone when enabled.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS require_location_verification boolean NOT NULL DEFAULT false;
