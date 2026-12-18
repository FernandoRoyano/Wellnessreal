-- Recibos inmutables de Stripe. Las marcas históricas en notas siguen siendo
-- válidas: no se inventan importes ni identificadores para pagos anteriores.
begin;
set local lock_timeout = '5s';
create table public.thyroid_payments (
  session_id text primary key check (length(session_id) > 0),
  event_id text not null unique,
  application_id uuid not null references public.asesoria_solicitudes(id) on delete restrict,
  installment smallint not null check (installment in (0, 1, 2)),
  amount_cents integer not null check (amount_cents > 0),
  currency text not null check (currency = 'eur'),
  paid_at timestamptz not null,
  recorded_at timestamptz not null default now()
);
-- Conservar dos cobros reales de la misma cuota para poder conciliarlos.
create index thyroid_payments_application on public.thyroid_payments(application_id, installment);
alter table public.thyroid_payments enable row level security;
revoke all on public.thyroid_payments from public, anon, authenticated, service_role;
grant select, insert on public.thyroid_payments to service_role;
commit;
