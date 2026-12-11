-- Pega todo esto en Supabase > SQL Editor > Run
create table public.cruces (
  id bigint generated always as identity primary key,
  creado timestamptz not null default now(),
  apodo text not null default 'Alguien' check (char_length(apodo) between 1 and 14),
  condicion text not null check (condicion in ('cataratas','glaucoma','macular','ceguera')),
  choques_antes int not null check (choques_antes between 0 and 200),
  choques_despues int not null check (choques_despues between 0 and 200),
  compromiso text not null check (compromiso in ('banqueta','pregunto','reporto','describo'))
);
alter table public.cruces enable row level security;
revoke all on public.cruces from anon, authenticated;
grant select on public.cruces to anon;
grant insert (apodo, condicion, choques_antes, choques_despues, compromiso) on public.cruces to anon;
create policy "todos leen" on public.cruces for select to anon using (true);
create policy "todos registran su cruce" on public.cruces for insert to anon with check (true);
alter publication supabase_realtime add table public.cruces;
