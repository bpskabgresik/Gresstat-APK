-- Prasyarat: buat dua secret Vault sesuai README dan aktifkan Cron serta pg_net.
SELECT cron.schedule(
  'gresstat-sync-pdrb-mingguan',
  '37 23 * * 0', -- Senin 06.37 WIB (Minggu 23.27 UTC).
  $cron$
  SELECT net.http_post(
    url := rtrim((SELECT decrypted_secret FROM vault.decrypted_secrets
      WHERE name = 'gresstat_project_url'), '/') || '/functions/v1/sync-bps-pdrb?simpan=true',
    headers := jsonb_build_object('Content-Type', 'application/json', 'apikey',
      (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'gresstat_cron_key')),
    body := '{}'::jsonb,
    timeout_milliseconds := 90000
  );
  $cron$
);
