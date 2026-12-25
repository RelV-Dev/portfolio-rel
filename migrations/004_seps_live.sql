-- Latest SEPS reading for the public website. Run in Supabase SQL Editor after 001.
-- One row only: the site shows the present, and the device keeps its own history elsewhere.
BEGIN;
CREATE TABLE IF NOT EXISTS public.seps_live (
 id boolean PRIMARY KEY DEFAULT true CHECK (id),
 voltage_v real NOT NULL, current_ma real NOT NULL, power_mw real NOT NULL, temperature_c real NOT NULL,
 battery_pct real, recorded_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.seps_live ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS read_seps_live ON public.seps_live;
CREATE POLICY read_seps_live ON public.seps_live FOR SELECT TO anon, authenticated USING (true);
REVOKE ALL ON public.seps_live FROM anon, authenticated;
GRANT SELECT ON public.seps_live TO anon, authenticated;
CREATE OR REPLACE FUNCTION public.record_seps_reading(p_voltage real, p_current real, p_power real, p_temperature real, p_battery real DEFAULT NULL)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
 INSERT INTO public.seps_live AS s (id, voltage_v, current_ma, power_mw, temperature_c, battery_pct, recorded_at)
 VALUES (true, p_voltage, p_current, p_power, p_temperature, p_battery, now())
 ON CONFLICT (id) DO UPDATE SET voltage_v = EXCLUDED.voltage_v, current_ma = EXCLUDED.current_ma, power_mw = EXCLUDED.power_mw,
 temperature_c = EXCLUDED.temperature_c, battery_pct = EXCLUDED.battery_pct, recorded_at = EXCLUDED.recorded_at;
$$;
REVOKE ALL ON FUNCTION public.record_seps_reading(real, real, real, real, real) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_seps_reading(real, real, real, real, real) TO service_role;
COMMIT;
