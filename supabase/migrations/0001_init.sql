-- ============================================================================
--  FinTrack — Schema inicial completo
-- ============================================================================
--  Cómo aplicar:
--    Opción A (recomendada): Supabase Dashboard → SQL Editor → "New query"
--                            → pega TODO este archivo → "Run"
--    Opción B (Supabase CLI): supabase db push  (usa este archivo automáticamente)
--
--  Es IDEMPOTENTE: se puede ejecutar varias veces sin romper nada.
--
--  Incluye:
--    1. 6 tablas (profiles, categories, transactions, budgets, savings_goals, debts)
--    2. Row Level Security (RLS) en todas — cada usuario solo ve lo suyo
--    3. Triggers automáticos:
--       - Crear profile + 9 categorías default al registrarse un nuevo user
--       - Recalcular budgets.spent cuando cambian transacciones
--       - Mantener updated_at consistente
--    4. Storage bucket "avatars" con policies por carpeta de usuario
--    5. Realtime habilitado en tablas mutables
--    6. 9 índices para queries comunes
-- ============================================================================

-- Extensiones necesarias --------------------------------------------------- --
create extension if not exists "pgcrypto";   -- gen_random_uuid()


-- ============================================================================
--  1. PROFILES
-- ============================================================================
create table if not exists public.profiles (
    id          uuid primary key default gen_random_uuid(),
    user_id     uuid not null unique references auth.users(id) on delete cascade,
    name        text not null,
    avatar_url  text,
    created_at  timestamptz not null default now(),
    updated_at  timestamptz not null default now()
);

comment on table public.profiles is
  'Perfil público del usuario. 1-a-1 con auth.users. Se crea automáticamente al registrarse.';


-- ============================================================================
--  2. CATEGORIES
-- ============================================================================
create table if not exists public.categories (
    id          uuid primary key default gen_random_uuid(),
    user_id     uuid not null references auth.users(id) on delete cascade,
    name        text not null,
    emoji       text not null default '💰',
    type        text not null check (type in ('income', 'expense')),
    color       text not null default '#6C63FF',
    is_default  boolean not null default false,
    created_at  timestamptz not null default now(),
    updated_at  timestamptz not null default now()
);

comment on table public.categories is
  'Categorías de transacciones. Cada usuario tiene 9 default + las que cree.';


-- ============================================================================
--  3. TRANSACTIONS
-- ============================================================================
create table if not exists public.transactions (
    id           uuid primary key default gen_random_uuid(),
    user_id      uuid not null references auth.users(id) on delete cascade,
    category_id  uuid references public.categories(id) on delete set null,
    amount       numeric(14, 2) not null check (amount > 0),
    type         text not null check (type in ('income', 'expense', 'transfer')),
    description  text,
    date         date not null default current_date,
    created_at   timestamptz not null default now(),
    updated_at   timestamptz not null default now()
);

comment on table public.transactions is
  'Movimientos de dinero. amount siempre > 0; el "tipo" determina si suma o resta.';


-- ============================================================================
--  4. BUDGETS
-- ============================================================================
create table if not exists public.budgets (
    id            uuid primary key default gen_random_uuid(),
    user_id       uuid not null references auth.users(id) on delete cascade,
    category_id   uuid not null references public.categories(id) on delete cascade,
    amount_limit  numeric(14, 2) not null check (amount_limit > 0),
    spent         numeric(14, 2) not null default 0,
    month         smallint not null check (month between 1 and 12),
    year          smallint not null check (year between 2000 and 2100),
    created_at    timestamptz not null default now(),
    updated_at    timestamptz not null default now(),
    -- Solo un presupuesto por categoría/mes/año/usuario
    constraint budgets_unique_period unique (user_id, category_id, month, year)
);

comment on table public.budgets is
  'Presupuesto mensual por categoría. spent se actualiza automáticamente vía trigger.';


-- ============================================================================
--  5. SAVINGS_GOALS
-- ============================================================================
create table if not exists public.savings_goals (
    id              uuid primary key default gen_random_uuid(),
    user_id         uuid not null references auth.users(id) on delete cascade,
    name            text not null,
    emoji           text not null default '🎯',
    target_amount   numeric(14, 2) not null check (target_amount > 0),
    current_amount  numeric(14, 2) not null default 0 check (current_amount >= 0),
    deadline        date,
    completed_at    timestamptz,
    created_at      timestamptz not null default now(),
    updated_at      timestamptz not null default now()
);

comment on table public.savings_goals is
  'Metas de ahorro. completed_at se setea cuando current_amount alcanza target_amount.';


-- ============================================================================
--  6. DEBTS
-- ============================================================================
create table if not exists public.debts (
    id              uuid primary key default gen_random_uuid(),
    user_id         uuid not null references auth.users(id) on delete cascade,
    name            text not null,
    total_amount    numeric(14, 2) not null check (total_amount > 0),
    paid_amount     numeric(14, 2) not null default 0 check (paid_amount >= 0),
    interest_rate   numeric(5, 2) check (interest_rate is null or interest_rate >= 0),
    due_date        date,
    type            text not null check (type in ('owed_to_me', 'i_owe')),
    completed_at    timestamptz,
    created_at      timestamptz not null default now(),
    updated_at      timestamptz not null default now()
);

comment on table public.debts is
  'Deudas. type = "owed_to_me" (me deben) | "i_owe" (yo debo).';


-- ============================================================================
--  ÍNDICES — para queries frecuentes
-- ============================================================================
create index if not exists idx_categories_user_type
    on public.categories(user_id, type);

create index if not exists idx_transactions_user_date
    on public.transactions(user_id, date desc);

create index if not exists idx_transactions_user_category
    on public.transactions(user_id, category_id);

create index if not exists idx_transactions_user_type_date
    on public.transactions(user_id, type, date desc);

create index if not exists idx_budgets_user_period
    on public.budgets(user_id, year, month);

create index if not exists idx_savings_goals_user_deadline
    on public.savings_goals(user_id, deadline);

create index if not exists idx_savings_goals_user_active
    on public.savings_goals(user_id, completed_at) where completed_at is null;

create index if not exists idx_debts_user_type
    on public.debts(user_id, type);

create index if not exists idx_debts_user_due
    on public.debts(user_id, due_date) where completed_at is null;


-- ============================================================================
--  TRIGGER GENÉRICO — mantener updated_at
-- ============================================================================
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

-- Aplicar a todas las tablas con updated_at
do $$
declare
    t text;
begin
    for t in
        select unnest(array[
            'profiles', 'categories', 'transactions',
            'budgets', 'savings_goals', 'debts'
        ])
    loop
        execute format('drop trigger if exists set_updated_at on public.%I', t);
        execute format(
            'create trigger set_updated_at before update on public.%I '
            'for each row execute function public.handle_updated_at()',
            t
        );
    end loop;
end $$;


-- ============================================================================
--  TRIGGER — recalcular budgets.spent cuando cambian transacciones
-- ============================================================================
-- Recalcula el "spent" de UN budget específico desde las transactions reales.
create or replace function public.recalc_budget_spent(
    p_user_id     uuid,
    p_category_id uuid,
    p_month       int,
    p_year        int
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
    update public.budgets
       set spent = coalesce((
               select sum(amount)
                 from public.transactions
                where user_id = p_user_id
                  and category_id = p_category_id
                  and type = 'expense'
                  and extract(month from date) = p_month
                  and extract(year from date)  = p_year
           ), 0)
     where user_id     = p_user_id
       and category_id = p_category_id
       and month       = p_month
       and year        = p_year;
end;
$$;

-- Trigger en transactions: detecta movimientos y recalcula budgets afectados.
-- Maneja: INSERT, UPDATE (incluso si cambia categoría/fecha → afecta dos buckets),
--         DELETE.
create or replace function public.handle_transaction_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    -- Si era una expense, recalcular el budget viejo
    if (tg_op = 'DELETE' or tg_op = 'UPDATE')
       and old.category_id is not null
       and old.type = 'expense' then
        perform public.recalc_budget_spent(
            old.user_id,
            old.category_id,
            extract(month from old.date)::int,
            extract(year  from old.date)::int
        );
    end if;

    -- Si ahora es una expense, recalcular el budget nuevo
    if (tg_op = 'INSERT' or tg_op = 'UPDATE')
       and new.category_id is not null
       and new.type = 'expense' then
        perform public.recalc_budget_spent(
            new.user_id,
            new.category_id,
            extract(month from new.date)::int,
            extract(year  from new.date)::int
        );
    end if;

    return coalesce(new, old);
end;
$$;

drop trigger if exists on_transaction_change on public.transactions;
create trigger on_transaction_change
after insert or update or delete on public.transactions
for each row execute function public.handle_transaction_change();


-- ============================================================================
--  TRIGGER — al crear un presupuesto, calcular el spent acumulado existente
-- ============================================================================
create or replace function public.handle_new_budget()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    new.spent = coalesce((
        select sum(amount)
          from public.transactions
         where user_id     = new.user_id
           and category_id = new.category_id
           and type        = 'expense'
           and extract(month from date) = new.month
           and extract(year  from date) = new.year
    ), 0);
    return new;
end;
$$;

drop trigger if exists on_budget_insert on public.budgets;
create trigger on_budget_insert
before insert on public.budgets
for each row execute function public.handle_new_budget();


-- ============================================================================
--  TRIGGER — auto-marcar metas y deudas como completadas
-- ============================================================================
create or replace function public.handle_goal_progress()
returns trigger
language plpgsql
as $$
begin
    if new.current_amount >= new.target_amount and new.completed_at is null then
        new.completed_at := now();
    elsif new.current_amount < new.target_amount and new.completed_at is not null then
        new.completed_at := null;  -- por si revierten un abono
    end if;
    return new;
end;
$$;

drop trigger if exists on_goal_progress on public.savings_goals;
create trigger on_goal_progress
before insert or update on public.savings_goals
for each row execute function public.handle_goal_progress();

create or replace function public.handle_debt_progress()
returns trigger
language plpgsql
as $$
begin
    if new.paid_amount >= new.total_amount and new.completed_at is null then
        new.completed_at := now();
    elsif new.paid_amount < new.total_amount and new.completed_at is not null then
        new.completed_at := null;
    end if;
    return new;
end;
$$;

drop trigger if exists on_debt_progress on public.debts;
create trigger on_debt_progress
before insert or update on public.debts
for each row execute function public.handle_debt_progress();


-- ============================================================================
--  TRIGGER — al registrarse user nuevo: crear profile + 9 categorías default
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
    user_name text;
    user_avatar text;
begin
    -- Extraer nombre/avatar del metadata (Google OAuth lo manda en raw_user_meta_data)
    user_name := coalesce(
        new.raw_user_meta_data ->> 'full_name',
        new.raw_user_meta_data ->> 'name',
        split_part(new.email, '@', 1),
        'Usuario'
    );

    user_avatar := new.raw_user_meta_data ->> 'avatar_url';

    -- 1. Crear el profile
    insert into public.profiles (user_id, name, avatar_url)
    values (new.id, user_name, user_avatar);

    -- 2. Sembrar 9 categorías default
    insert into public.categories (user_id, name, emoji, type, color, is_default) values
        (new.id, 'Comida',           '🍔', 'expense', '#EF4444', true),
        (new.id, 'Transporte',       '🚌', 'expense', '#3B82F6', true),
        (new.id, 'Vivienda',         '🏠', 'expense', '#8B5CF6', true),
        (new.id, 'Salud',            '💊', 'expense', '#EC4899', true),
        (new.id, 'Ocio',             '🎮', 'expense', '#F59E0B', true),
        (new.id, 'Ropa',             '👗', 'expense', '#10B981', true),
        (new.id, 'Educación',        '📚', 'expense', '#06B6D4', true),
        (new.id, 'Salario',          '💼', 'income',  '#22C55E', true),
        (new.id, 'Otros ingresos',   '💰', 'income',  '#84CC16', true);

    return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();


-- ============================================================================
--  ROW LEVEL SECURITY
-- ============================================================================
alter table public.profiles       enable row level security;
alter table public.categories     enable row level security;
alter table public.transactions   enable row level security;
alter table public.budgets        enable row level security;
alter table public.savings_goals  enable row level security;
alter table public.debts          enable row level security;

-- ---------- profiles ---------------------------------------------------------
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
    on public.profiles for select
    using (user_id = auth.uid());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
    on public.profiles for insert
    with check (user_id = auth.uid());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
    on public.profiles for update
    using (user_id = auth.uid())
    with check (user_id = auth.uid());

drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own"
    on public.profiles for delete
    using (user_id = auth.uid());

-- ---------- categories -------------------------------------------------------
drop policy if exists "categories_select_own" on public.categories;
create policy "categories_select_own"
    on public.categories for select
    using (user_id = auth.uid());

drop policy if exists "categories_insert_own" on public.categories;
create policy "categories_insert_own"
    on public.categories for insert
    with check (user_id = auth.uid());

drop policy if exists "categories_update_own" on public.categories;
create policy "categories_update_own"
    on public.categories for update
    using (user_id = auth.uid())
    with check (user_id = auth.uid());

drop policy if exists "categories_delete_own" on public.categories;
create policy "categories_delete_own"
    on public.categories for delete
    using (user_id = auth.uid() and is_default = false);
    -- ⚠ no permitir borrar las 9 categorías default

-- ---------- transactions -----------------------------------------------------
drop policy if exists "transactions_select_own" on public.transactions;
create policy "transactions_select_own"
    on public.transactions for select
    using (user_id = auth.uid());

drop policy if exists "transactions_insert_own" on public.transactions;
create policy "transactions_insert_own"
    on public.transactions for insert
    with check (user_id = auth.uid());

drop policy if exists "transactions_update_own" on public.transactions;
create policy "transactions_update_own"
    on public.transactions for update
    using (user_id = auth.uid())
    with check (user_id = auth.uid());

drop policy if exists "transactions_delete_own" on public.transactions;
create policy "transactions_delete_own"
    on public.transactions for delete
    using (user_id = auth.uid());

-- ---------- budgets ----------------------------------------------------------
drop policy if exists "budgets_select_own" on public.budgets;
create policy "budgets_select_own"
    on public.budgets for select
    using (user_id = auth.uid());

drop policy if exists "budgets_insert_own" on public.budgets;
create policy "budgets_insert_own"
    on public.budgets for insert
    with check (user_id = auth.uid());

drop policy if exists "budgets_update_own" on public.budgets;
create policy "budgets_update_own"
    on public.budgets for update
    using (user_id = auth.uid())
    with check (user_id = auth.uid());

drop policy if exists "budgets_delete_own" on public.budgets;
create policy "budgets_delete_own"
    on public.budgets for delete
    using (user_id = auth.uid());

-- ---------- savings_goals ----------------------------------------------------
drop policy if exists "savings_goals_select_own" on public.savings_goals;
create policy "savings_goals_select_own"
    on public.savings_goals for select
    using (user_id = auth.uid());

drop policy if exists "savings_goals_insert_own" on public.savings_goals;
create policy "savings_goals_insert_own"
    on public.savings_goals for insert
    with check (user_id = auth.uid());

drop policy if exists "savings_goals_update_own" on public.savings_goals;
create policy "savings_goals_update_own"
    on public.savings_goals for update
    using (user_id = auth.uid())
    with check (user_id = auth.uid());

drop policy if exists "savings_goals_delete_own" on public.savings_goals;
create policy "savings_goals_delete_own"
    on public.savings_goals for delete
    using (user_id = auth.uid());

-- ---------- debts ------------------------------------------------------------
drop policy if exists "debts_select_own" on public.debts;
create policy "debts_select_own"
    on public.debts for select
    using (user_id = auth.uid());

drop policy if exists "debts_insert_own" on public.debts;
create policy "debts_insert_own"
    on public.debts for insert
    with check (user_id = auth.uid());

drop policy if exists "debts_update_own" on public.debts;
create policy "debts_update_own"
    on public.debts for update
    using (user_id = auth.uid())
    with check (user_id = auth.uid());

drop policy if exists "debts_delete_own" on public.debts;
create policy "debts_delete_own"
    on public.debts for delete
    using (user_id = auth.uid());


-- ============================================================================
--  STORAGE — bucket "avatars" para fotos de perfil
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
    'avatars',
    'avatars',
    true,
    2097152,                                          -- 2 MB
    array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
   set public = excluded.public,
       file_size_limit = excluded.file_size_limit,
       allowed_mime_types = excluded.allowed_mime_types;

-- Policies de Storage (la convención: archivos en avatars/{user_id}/...)
drop policy if exists "avatars_public_read" on storage.objects;
create policy "avatars_public_read"
    on storage.objects for select
    using (bucket_id = 'avatars');

drop policy if exists "avatars_users_insert_own_folder" on storage.objects;
create policy "avatars_users_insert_own_folder"
    on storage.objects for insert
    with check (
        bucket_id = 'avatars'
        and auth.uid()::text = (storage.foldername(name))[1]
    );

drop policy if exists "avatars_users_update_own_folder" on storage.objects;
create policy "avatars_users_update_own_folder"
    on storage.objects for update
    using (
        bucket_id = 'avatars'
        and auth.uid()::text = (storage.foldername(name))[1]
    );

drop policy if exists "avatars_users_delete_own_folder" on storage.objects;
create policy "avatars_users_delete_own_folder"
    on storage.objects for delete
    using (
        bucket_id = 'avatars'
        and auth.uid()::text = (storage.foldername(name))[1]
    );


-- ============================================================================
--  REALTIME — sincronización en vivo entre dispositivos
-- ============================================================================
-- Agrega tablas a la publicación supabase_realtime (si no existen ya).
do $$
begin
    if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename  = 'transactions'
    ) then
        alter publication supabase_realtime add table public.transactions;
    end if;

    if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename  = 'budgets'
    ) then
        alter publication supabase_realtime add table public.budgets;
    end if;

    if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename  = 'savings_goals'
    ) then
        alter publication supabase_realtime add table public.savings_goals;
    end if;

    if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename  = 'debts'
    ) then
        alter publication supabase_realtime add table public.debts;
    end if;

    if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename  = 'categories'
    ) then
        alter publication supabase_realtime add table public.categories;
    end if;
end $$;


-- ============================================================================
--  ✅ FIN — al ejecutarse correctamente debería mostrar:
--     "Success. No rows returned"
-- ============================================================================
