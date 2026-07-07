import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { completePendingAdmin } from "@/lib/admin-signup.functions";
import { toast } from "sonner";

function AuthedLayout() {
  const finishAdmin = useServerFn(completePendingAdmin);
  useEffect(() => {
    (async () => {
      try {
        const res = await finishAdmin();
        if (res.promoted) {
          toast.success("Conta de administrador ativada!");
          window.location.reload();
        }
      } catch (err) {
        // Silent — user may not be a pending admin
        console.warn("completePendingAdmin:", err);
      }
    })();
  }, [finishAdmin]);

  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: AuthedLayout,
});
