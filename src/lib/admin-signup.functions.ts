import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const registerSchema = z.object({
  code: z.string().min(1),
  email: z.string().trim().email().max(255),
  fullName: z.string().trim().min(2).max(120),
  cargo: z.string().trim().min(2).max(80),
  masp: z.string().trim().min(1).max(30),
});

// Called from the public /auth page BEFORE signup. Validates the admin code
// and stores the pending admin data keyed by email.
export const registerPendingAdmin = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => registerSchema.parse(input))
  .handler(async ({ data }) => {
    const expected = process.env.ADMIN_SIGNUP_CODE;
    if (!expected || data.code !== expected) {
      throw new Error("Código de administrador inválido.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("pending_admin_signups")
      .upsert({
        email: data.email.toLowerCase(),
        full_name: data.fullName,
        cargo: data.cargo,
        masp: data.masp,
      });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// Called from the authenticated layout after any login. No-op if no pending
// entry exists for the current user's email.
export const completePendingAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId, claims } = context;
    const email = (claims as { email?: string } | null)?.email?.toLowerCase();
    if (!email) return { promoted: false };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: pending, error: pendErr } = await supabaseAdmin
      .from("pending_admin_signups")
      .select("full_name, cargo, masp")
      .eq("email", email)
      .maybeSingle();
    if (pendErr) throw new Error(pendErr.message);
    if (!pending) return { promoted: false };

    const { error: profErr } = await supabase
      .from("profiles")
      .update({
        full_name: pending.full_name,
        cargo: pending.cargo,
        masp: pending.masp,
      })
      .eq("id", userId);
    if (profErr) throw new Error(profErr.message);

    const { error: roleErr } = await supabaseAdmin
      .from("user_roles")
      .insert({ user_id: userId, role: "admin" });
    if (roleErr && !roleErr.message.toLowerCase().includes("duplicate")) {
      throw new Error(roleErr.message);
    }

    await supabaseAdmin
      .from("pending_admin_signups")
      .delete()
      .eq("email", email);

    return { promoted: true };
  });
