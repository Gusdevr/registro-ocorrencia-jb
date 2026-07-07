
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS cargo text,
  ADD COLUMN IF NOT EXISTS masp text;

DROP TRIGGER IF EXISTS on_auth_user_created_grant_seed_admin ON auth.users;
DROP FUNCTION IF EXISTS public.grant_admin_for_seed_email();
