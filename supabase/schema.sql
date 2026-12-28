-- Finhab: struktur database. Jalankan seluruh isi file ini di Supabase > SQL Editor.

create table public.profiles (
  id         uuid primary key references auth.users on delete cascade,
  name       text not null default '' check (char_length(name) <= 60),
  currency   text check (currency in ('NTD','IDR')),          -- null = belum dipilih
  lang       text not null default 'id' check (lang in ('id','en')),
  created_at timestamptz not null default now()
);

create table public.transactions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  type       text not null check (type in ('income','expense')),
  amount     bigint not null check (amount > 0),
  category   text not null,
  note       text not null default '' check (char_length(note) <= 200),
  date       date not null,
  created_at timestamptz not null default now()
);
create index on public.transactions (user_id, date desc);

-- Satu batas bulanan per kategori, berlaku tiap bulan.
create table public.budgets (
  user_id  uuid not null default auth.uid() references auth.users on delete cascade,
  category text not null,
  amount   bigint not null check (amount > 0),
  primary key (user_id, category)
);

create table public.goals (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  name       text not null check (char_length(name) between 1 and 60),
  target     bigint not null check (target > 0),
  saved      bigint not null default 0 check (saved >= 0),
  deadline   date,
  created_at timestamptz not null default now()
);

-- Izin tabel: hanya pengguna yang sudah login (pengunjung anonim tidak mendapat apa pun).
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.transactions, public.budgets, public.goals to authenticated;

-- Row Level Security: tiap pengguna hanya bisa melihat dan mengubah datanya sendiri.
alter table public.profiles     enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets      enable row level security;
alter table public.goals        enable row level security;

create policy own_profile      on public.profiles     for all to authenticated using (id = auth.uid())      with check (id = auth.uid());
create policy own_transactions on public.transactions for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_budgets      on public.budgets      for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_goals        on public.goals        for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Profil dibuat otomatis saat pengguna mendaftar.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Mata uang dikunci setelah ada data bernominal.
create function public.lock_currency() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.currency is not null and new.currency is distinct from old.currency and (
       exists (select 1 from public.transactions where user_id = old.id)
    or exists (select 1 from public.budgets      where user_id = old.id)
    or exists (select 1 from public.goals        where user_id = old.id)) then
    raise exception 'currency_locked';
  end if;
  return new;
end $$;
create trigger lock_currency before update on public.profiles
  for each row execute function public.lock_currency();

-- Hapus akun sendiri (semua data ikut terhapus lewat cascade).
create function public.delete_my_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
