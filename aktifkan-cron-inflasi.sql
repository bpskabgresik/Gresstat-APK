-- Prasyarat: buat dua secret Vault sesuai README dan aktifkan Cron serta pg_net.
SELECT cron.schedule(
  'gresstat-sync-inflasi-harian',
  '15 10 * * *', -- Setiap hari 17.15 WIB (10.15 UTC).
  $cron$
  SELECT net.http_post(
    url := rtrim((SELECT decrypted_secret FROM vault.decrypted_secrets
      WHERE name = 'gresstat_project_url'), '/') || '/functions/v1/sync-bps-inflasi?simpan=true',
    headers := jsonb_build_object('Content-Type', 'application/json', 'apikey',
      (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'gresstat_cron_key')),
    body := '{}'::jsonb,
    timeout_milliseconds := 90000
  );
  $cron$
);
