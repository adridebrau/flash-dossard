-- Tâche planifiée : toutes les 15 minutes, expire les propositions de plus de 24 h (R32)
-- et ferme les bourses dont la date limite est passée (R35).
-- À exécuter après schema.sql. Active d'abord l'extension pg_cron dans Database > Extensions.
select cron.schedule('flash-dossard-housekeeping', '*/15 * * * *', $$select public.run_housekeeping()$$);
