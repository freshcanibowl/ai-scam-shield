begin;

create schema if not exists scam_shield;

-- Intake is private. Store a redacted description rather than a raw scan.
create table scam_shield.reports (
  id uuid primary key default gen_random_uuid(),
  category text not null check (char_length(category) between 1 and 80),
  redacted_summary text not null check (char_length(redacted_summary) between 1 and 2000),
  status text not null default 'pending' check (status in ('pending', 'verified', 'rejected')),
  created_at timestamptz not null default now()
);

-- Curated entries are the only records intended for AI retrieval.
create table scam_shield.scam_patterns (
  id uuid primary key default gen_random_uuid(),
  category text not null check (char_length(category) between 1 and 80),
  summary text not null check (char_length(summary) between 1 and 2000),
  source_reference text not null check (char_length(source_reference) between 1 and 500),
  reviewed_at timestamptz not null default now()
);

alter table scam_shield.reports enable row level security;
alter table scam_shield.scam_patterns enable row level security;
revoke all on schema scam_shield from public, anon, authenticated;
revoke all on all tables in schema scam_shield from public, anon, authenticated;

commit;
