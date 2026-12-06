-- Setup after Resend is verified and QUOTE_WORKER_SECRET is configured in
-- Supabase Edge Function Secrets. Enable pg_cron and pg_net in Dashboard first.
-- Store the same random value as QUOTE_WORKER_SECRET in Supabase Vault under
-- the name quote_worker_secret. Do not put the secret in this file or in Git.
-- Running cron.schedule again with this exact job name replaces the schedule.
select cron.schedule(
  'mensagem-studio-quote-delivery-worker',
  '* * * * *',
  $$
    select net.http_post(
      url := 'https://ktkikndmcsezuivfcsft.supabase.co/functions/v1/quote-intake?worker=1',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || (
          select decrypted_secret
          from vault.decrypted_secrets
          where name = 'quote_worker_secret'
        )
      ),
      body := '{}'::jsonb,
      timeout_milliseconds := 10000
    );
  $$
);
