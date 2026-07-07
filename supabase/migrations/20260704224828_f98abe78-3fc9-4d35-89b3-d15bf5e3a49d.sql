
CREATE TABLE IF NOT EXISTS public.pending_admin_signups (
  email text PRIMARY KEY,
  full_name text NOT NULL,
  cargo text NOT NULL,
  masp text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.pending_admin_signups TO service_role;

ALTER TABLE public.pending_admin_signups ENABLE ROW LEVEL SECURITY;
-- No policies: only service_role (via supabaseAdmin) can access.
