-- StyleConnect PostgreSQL / Supabase Schema
-- Ready to run in Supabase SQL Editor when migrating from the built-in Express backend.

create extension if not exists "pgcrypto";

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null unique,
  role text not null check (role in ('customer', 'designer')),
  city text not null default '',
  bio text default '',
  preferred_styles text[] default '{}',
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists designers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references profiles(id) on delete set null,
  name text not null,
  studio_name text not null,
  tier text not null check (tier in ('Fashion Student', 'Independent Designer', 'Boutique Owner', 'Senior Designer')),
  city text not null,
  experience_years integer not null default 1,
  rating numeric(2,1) not null default 5.0,
  review_count integer not null default 0,
  consultation_fee integer not null default 0,
  offers_free_intro boolean not null default true,
  availability text not null check (availability in ('Available Today', 'This Week', 'By Appointment')),
  available_slots text[] default '{}',
  specializations text[] default '{}',
  bio text not null default '',
  hero_image text,
  response_time text default 'Replies within 3 hrs',
  completed_looks integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists portfolio_items (
  id uuid primary key default gen_random_uuid(),
  designer_id uuid not null references designers(id) on delete cascade,
  title text not null,
  category text not null,
  image_url text,
  palette text[] default '{}',
  description text not null default '',
  estimated_range text not null default '',
  year text not null default '2026',
  created_at timestamptz not null default now()
);

create table if not exists favorite_designers (
  customer_id uuid not null references profiles(id) on delete cascade,
  designer_id uuid not null references designers(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (customer_id, designer_id)
);

create table if not exists consultations (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references profiles(id) on delete cascade,
  designer_id uuid not null references designers(id) on delete cascade,
  type text not null check (type in ('Free Intro', 'Paid Styling')),
  fee integer not null default 0,
  status text not null check (status in ('pending', 'confirmed', 'completed', 'declined')) default 'pending',
  occasion text not null,
  budget_range text not null,
  preferred_colors text[] default '{}',
  inspiration_notes text default '',
  preferred_date date not null,
  preferred_slot text not null,
  lookboard_id uuid,
  created_at timestamptz not null default now()
);

create table if not exists chat_threads (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references profiles(id) on delete cascade,
  designer_id uuid not null references designers(id) on delete cascade,
  last_message text default '',
  last_message_at timestamptz not null default now(),
  unique (customer_id, designer_id)
);

create table if not exists chat_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references chat_threads(id) on delete cascade,
  sender_id uuid not null references profiles(id) on delete cascade,
  sender_role text not null check (sender_role in ('customer', 'designer')),
  text text not null,
  lookboard_id uuid,
  created_at timestamptz not null default now()
);

create table if not exists lookboards (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  occasion text not null,
  customer_id uuid not null references profiles(id) on delete cascade,
  designer_id uuid not null references designers(id) on delete cascade,
  status text not null check (status in ('draft', 'shared', 'revision_requested', 'approved')) default 'shared',
  main_outfit jsonb not null,
  design_inspiration text default '',
  fabric_suggestions text[] default '{}',
  color_palette jsonb default '[]'::jsonb,
  jewellery text default '',
  footwear text default '',
  hairstyle text default '',
  makeup text default '',
  estimated_budget jsonb not null,
  detail_image_url text,
  created_at timestamptz not null default now()
);

create table if not exists lookboard_modifications (
  id uuid primary key default gen_random_uuid(),
  lookboard_id uuid not null references lookboards(id) on delete cascade,
  customer_id uuid not null references profiles(id) on delete cascade,
  section text not null,
  note text not null,
  status text not null check (status in ('open', 'addressed')) default 'open',
  created_at timestamptz not null default now()
);

-- Enable Row-Level Security on every table
alter table profiles enable row level security;
alter table designers enable row level security;
alter table portfolio_items enable row level security;
alter table favorite_designers enable row level security;
alter table consultations enable row level security;
alter table chat_threads enable row level security;
alter table chat_messages enable row level security;
alter table lookboards enable row level security;
alter table lookboard_modifications enable row level security;

-- Core policies
create policy "Public read designers" on designers for select using (true);
create policy "Public read portfolio" on portfolio_items for select using (true);
create policy "Users manage own profile" on profiles for all using (auth.uid() = id);
create policy "Customers manage favorites" on favorite_designers for all using (auth.uid() = customer_id);
create policy "Participants view consultations" on consultations for select using (
  auth.uid() = customer_id or exists (select 1 from designers d where d.id = designer_id and d.owner_id = auth.uid())
);
create policy "Customers create consultations" on consultations for insert with check (auth.uid() = customer_id);
create policy "Participants view lookboards" on lookboards for select using (
  auth.uid() = customer_id or exists (select 1 from designers d where d.id = designer_id and d.owner_id = auth.uid())
);
