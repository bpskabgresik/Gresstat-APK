-- Prasyarat: buat dua secret Vault sesuai README dan aktifkan Cron serta pg_net.
SELECT cron.schedule(
  'gresstat-sync-ekonomi-mingguan',
  '27 23 * * 0', -- Senin 06.27 WIB (Minggu 23.27 UTC).
  $cron$
  SELECT net.http_post(
    url := rtrim((SELECT decrypted_secret FROM vault.decrypted_secrets
      WHERE name = 'gresstat_project_url'), '/') || '/functions/v1/sync-bps-pertumbuhan-ekonomi?simpan=true',
    headers := jsonb_build_object('Content-Type', 'application/json', 'apikey',
      (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'gresstat_cron_key')),
    body := '{}'::jsonb,
    timeout_milliseconds := 90000
  );
  $cron$
);
