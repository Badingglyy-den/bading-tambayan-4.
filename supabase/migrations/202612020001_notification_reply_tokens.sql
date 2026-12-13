-- One-time, recipient-scoped capabilities for replying from Android Chrome notifications.
-- Tokens are random, short-lived, single-use, and never readable by client roles.
create table if not exists public.notification_reply_tokens (
  token_hash text primary key,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  target_type text not null check (target_type in ('room', 'dm')),
  target_id text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notification_reply_tokens_expiry_idx
  on public.notification_reply_tokens(expires_at);

alter table public.notification_reply_tokens enable row level security;
revoke all on public.notification_reply_tokens from anon, authenticated;

-- Edge Functions use the service_role client for token lifecycle operations.
-- Keep client roles revoked; only the server-side role receives table access.
grant select, insert, update, delete on table public.notification_reply_tokens to service_role;

-- The notification reply Edge Function inserts on behalf of the authenticated
-- recipient after validating its single-use capability and current membership.
grant insert on table public.dm_messages to service_role;
grant insert on table public.messages to service_role;
