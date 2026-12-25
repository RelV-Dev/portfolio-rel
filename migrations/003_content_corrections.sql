-- Content corrections for the public archive. Safe to run more than once.
-- Nothing is deleted: hidden rows can be shown again from the dashboard.
BEGIN;
-- Hidden until there is a certificate or record that can be checked.
UPDATE public.portfolio_gallery SET is_visible = false
WHERE title ILIKE 'Google Kick Start%'
   OR title ILIKE '%Indonesian Advance Science Competition%'
   OR (category = 'certificates' AND (description ILIKE '%HarvardX%' OR description ILIKE '%MITx%'));

-- KRENOVA was held in 2026.
UPDATE public.portfolio_gallery SET sub_category = 'Award - 2026'
WHERE title ILIKE '%KRENOVA%' AND sub_category ILIKE '%2025%';

-- The TechnoFair award was for IT Data Analytics, not app development.
UPDATE public.portfolio_gallery
SET title = 'Juara 2 IT Data Analytics TechnoFair 8.0',
    description = 'Juara 2 bidang IT Data Analytics pada TechnoFair 8.0 tahun 2025.'
WHERE title ILIKE '%TechnoFair%' AND title ILIKE '%App Development%';

-- These demo domains no longer resolve.
UPDATE public.portfolio_gallery SET live_url = NULL
WHERE live_url ILIKE '%osissmaga.my.id%' OR live_url ILIKE '%smanegeri3pati.site%';
COMMIT;
