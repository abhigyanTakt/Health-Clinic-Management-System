-- ==============================================================================
-- Supabase PostgreSQL Schema: Healthcare Multi-Provider Authentication & Roles
-- Tables: profiles, doctor_profiles, patient_profiles, appointments
-- Includes Row Level Security (RLS) policies and user onboarding trigger
-- ==============================================================================

-- 1. PROFILES TABLE (Linked to Supabase Auth)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text not null,
  role text not null check (role in ('doctor', 'patient', 'hospital')),
  email text,
  phone text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. DOCTOR PROFILES TABLE
create table if not exists public.doctor_profiles (
  id uuid references public.profiles(id) on delete cascade primary key,
  specialization text not null default 'General Medicine',
  clinic_name text not null default 'PulseCare Health Center',
  years_experience integer not null default 1
);

-- 3. PATIENT PROFILES TABLE
create table if not exists public.patient_profiles (
  id uuid references public.profiles(id) on delete cascade primary key,
  age integer check (age > 0 and age < 130),
  gender text check (gender in ('Male', 'Female', 'Other', 'Prefer not to say')),
  medical_history text
);

-- 3B. HOSPITAL PROFILES TABLE (India Region Only)
create table if not exists public.hospital_profiles (
  id uuid references public.profiles(id) on delete cascade primary key,
  hospital_name text not null,
  address_name text not null,
  city text not null,
  state text not null,
  pin_code text not null check (pin_code ~ '^[1-9][0-9]{5}$'),
  country text not null default 'India' check (country = 'India'),
  trusted_auth_type text not null,
  trusted_auth_id text not null,
  authorized_signatory text not null,
  signatory_designation text default 'Medical Superintendent',
  emergency_helpline text,
  details_verified boolean not null default true,
  verification_status text not null default 'verified'
);

alter table public.hospital_profiles enable row level security;

create policy "Anyone can view verified Indian hospital profiles"
  on public.hospital_profiles for select
  using (details_verified = true);

create policy "Hospitals can manage own hospital profile"
  on public.hospital_profiles for all
  using (auth.uid() = id);

-- 4. APPOINTMENTS TABLE
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid references public.profiles(id) on delete cascade not null,
  doctor_id uuid references public.profiles(id) on delete cascade not null,
  appointment_date date not null,
  appointment_time text not null,
  reason text,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'completed', 'cancelled')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ENABLE ROW LEVEL SECURITY
alter table public.profiles enable row level security;
alter table public.doctor_profiles enable row level security;
alter table public.patient_profiles enable row level security;
alter table public.appointments enable row level security;

-- POLICIES: PROFILES
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Doctors can view patient profiles with appointments"
  on public.profiles for select
  using (
    exists (
      select 1 from public.appointments
      where appointments.doctor_id = auth.uid()
      and appointments.patient_id = profiles.id
    )
  );

-- POLICIES: DOCTOR PROFILES
create policy "Anyone can view doctor profiles"
  on public.doctor_profiles for select
  using (true);

create policy "Doctors can manage own doctor profile"
  on public.doctor_profiles for all
  using (auth.uid() = id);

-- POLICIES: PATIENT PROFILES
create policy "Patients can view and update own profile"
  on public.patient_profiles for all
  using (auth.uid() = id);

create policy "Doctors can view patient profiles with appointment"
  on public.patient_profiles for select
  using (
    exists (
      select 1 from public.appointments
      where appointments.doctor_id = auth.uid()
      and appointments.patient_id = patient_profiles.id
    )
  );

-- POLICIES: APPOINTMENTS
create policy "Patients can view own appointments"
  on public.appointments for select
  using (auth.uid() = patient_id);

create policy "Patients can create appointments"
  on public.appointments for insert
  with check (auth.uid() = patient_id);

create policy "Doctors can view assigned appointments"
  on public.appointments for select
  using (auth.uid() = doctor_id);

create policy "Doctors can update appointment status"
  on public.appointments for update
  using (auth.uid() = doctor_id);

-- AUTOMATIC PROFILE CREATION TRIGGER ON AUTH.USERS SIGNUP
create or replace function public.handle_new_user()
returns trigger as $$
declare
  user_role text;
  full_name_val text;
begin
  user_role := coalesce(new.raw_user_meta_data->>'role', 'patient');
  full_name_val := coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1));

  insert into public.profiles (id, full_name, role, email, phone)
  values (
    new.id,
    full_name_val,
    user_role,
    new.email,
    new.phone
  );

  if user_role = 'doctor' then
    insert into public.doctor_profiles (id, specialization, clinic_name, years_experience)
    values (
      new.id,
      coalesce(new.raw_user_meta_data->>'specialization', 'General Practice'),
      coalesce(new.raw_user_meta_data->>'clinic_name', 'PulseCare Health Center'),
      coalesce((new.raw_user_meta_data->>'years_experience')::integer, 3)
    );
  else
    insert into public.patient_profiles (id, age, gender, medical_history)
    values (
      new.id,
      (new.raw_user_meta_data->>'age')::integer,
      coalesce(new.raw_user_meta_data->>'gender', 'Prefer not to say'),
      coalesce(new.raw_user_meta_data->>'medical_history', 'No major conditions reported.')
    );
  end if;

  return new;
end;
$$ language plpgsql security definer;

-- CREATE TRIGGER
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
