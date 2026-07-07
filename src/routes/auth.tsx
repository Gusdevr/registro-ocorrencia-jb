import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { registerPendingAdmin } from "@/lib/admin-signup.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { GraduationCap, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/auth")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) throw redirect({ to: "/" });
  },
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const registerAdmin = useServerFn(registerPendingAdmin);

  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<"signin" | "signup">("signin");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");

  const [asAdmin, setAsAdmin] = useState(false);
  const [adminCode, setAdminCode] = useState("");
  const [cargo, setCargo] = useState("");
  const [masp, setMasp] = useState("");

  // For Google signup we don't know the email yet — require it here too when admin.
  const [adminEmail, setAdminEmail] = useState("");

  // Validates the admin code and registers pending admin data in the DB.
  // For email/password signup, uses the form email. For Google, uses adminEmail.
  const prepareAdminIfNeeded = async (emailForAdmin: string): Promise<boolean> => {
    if (!asAdmin) return true;
    if (!adminCode.trim() || !fullName.trim() || !cargo.trim() || !masp.trim() || !emailForAdmin.trim()) {
      toast.error("Preencha e-mail, código, nome, cargo e MASP para cadastro de administrador.");
      return false;
    }
    try {
      await registerAdmin({
        data: {
          code: adminCode.trim(),
          email: emailForAdmin.trim(),
          fullName: fullName.trim(),
          cargo: cargo.trim(),
          masp: masp.trim(),
        },
      });
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao validar código.");
      return false;
    }
  };


  const handleGoogle = async () => {
    setLoading(true);
    try {
      if (tab === "signup") {
        const ok = await prepareAdminIfNeeded(adminEmail);
        if (!ok) return;
      }
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
      });
      if (result.error) {
        toast.error("Não foi possível entrar com o Google.");
        return;
      }
      if (result.redirected) return;
      navigate({ to: "/" });
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) return toast.error(error.message);
    navigate({ to: "/" });
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const ok = await prepareAdminIfNeeded(email);
      if (!ok) return;
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: { full_name: fullName },
        },
      });
      if (error) return toast.error(error.message);
      if (data.session) {
        toast.success("Cadastro realizado!");
        navigate({ to: "/" });
      } else {
        toast.success(
          asAdmin
            ? "Cadastro enviado! Confirme o e-mail e faça login — a promoção a administrador acontece automaticamente."
            : "Cadastro realizado! Verifique seu e-mail e faça login para concluir.",
        );
      }
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background to-accent/40 px-4 py-10">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-xl bg-brand text-brand-foreground">
            <GraduationCap className="h-7 w-7" />
          </div>
          <CardTitle className="text-lg">E.E. José Bonifácio</CardTitle>
          <CardDescription>Sistema de Registro de Ocorrências</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Tabs value={tab} onValueChange={(v) => setTab(v as "signin" | "signup")}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">Entrar</TabsTrigger>
              <TabsTrigger value="signup">Cadastrar</TabsTrigger>
            </TabsList>

            <TabsContent value="signin" className="space-y-4">
              <Button variant="outline" className="w-full" onClick={handleGoogle} disabled={loading}>
                <GoogleIcon />
                Entrar com Google
              </Button>
              <Divider />
              <form onSubmit={handleSignIn} className="space-y-3">
                <div>
                  <Label htmlFor="email-in">E-mail</Label>
                  <Input id="email-in" type="email" required value={email}
                    onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="pw-in">Senha</Label>
                  <Input id="pw-in" type="password" required value={password}
                    onChange={(e) => setPassword(e.target.value)} />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  Entrar
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signup" className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border bg-accent/30 p-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-brand" />
                  <div className="text-sm">
                    <div className="font-medium">Cadastrar como administrador</div>
                    <div className="text-xs text-muted-foreground">Requer código, nome, cargo e MASP</div>
                  </div>
                </div>
                <Switch checked={asAdmin} onCheckedChange={setAsAdmin} />
              </div>

              {asAdmin && (
                <div className="space-y-3 rounded-lg border border-brand/30 bg-brand/5 p-3">
                  <p className="text-xs text-muted-foreground">
                    Ao entrar com Google, use estes dados. Para e-mail/senha, use os campos abaixo (o mesmo nome é aplicado).
                  </p>
                  <div>
                    <Label htmlFor="admin-code">Código de administrador</Label>
                    <Input id="admin-code" required value={adminCode}
                      onChange={(e) => setAdminCode(e.target.value)} />
                  </div>
                  <div>
                    <Label htmlFor="admin-email">E-mail (para login com Google)</Label>
                    <Input id="admin-email" type="email" value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)} />
                  </div>
                  <div>
                    <Label htmlFor="cargo">Cargo</Label>
                    <Input id="cargo" required value={cargo}
                      onChange={(e) => setCargo(e.target.value)} />
                  </div>
                  <div>
                    <Label htmlFor="masp">MASP</Label>
                    <Input id="masp" required value={masp}
                      onChange={(e) => setMasp(e.target.value)} />
                  </div>
                </div>
              )}


              <Button variant="outline" className="w-full" onClick={handleGoogle} disabled={loading}>
                <GoogleIcon />
                Cadastrar com Google
              </Button>
              <Divider />
              <form onSubmit={handleSignUp} className="space-y-3">
                <div>
                  <Label htmlFor="name-up">Nome completo</Label>
                  <Input id="name-up" required value={fullName}
                    onChange={(e) => setFullName(e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="email-up">E-mail</Label>
                  <Input id="email-up" type="email" required value={email}
                    onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="pw-up">Senha</Label>
                  <Input id="pw-up" type="password" required minLength={6} value={password}
                    onChange={(e) => setPassword(e.target.value)} />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {asAdmin ? "Criar conta de administrador" : "Criar conta"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}

function Divider() {
  return (
    <div className="relative">
      <div className="absolute inset-0 flex items-center">
        <span className="w-full border-t" />
      </div>
      <div className="relative flex justify-center text-xs uppercase">
        <span className="bg-card px-2 text-muted-foreground">ou</span>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg className="mr-2 h-4 w-4" viewBox="0 0 48 48">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.5 29.3 4.5 24 4.5 12.7 4.5 3.5 13.7 3.5 25S12.7 45.5 24 45.5c11.1 0 20.5-8.1 20.5-20.5 0-1.4-.1-2.7-.4-4z"/>
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.5 29.3 4.5 24 4.5 16.3 4.5 9.7 8.8 6.3 14.7z"/>
      <path fill="#4CAF50" d="M24 45.5c5.2 0 9.9-2 13.5-5.2l-6.2-5.2c-2 1.4-4.6 2.2-7.3 2.2-5.2 0-9.6-3.3-11.2-8l-6.5 5C9.6 41 16.2 45.5 24 45.5z"/>
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.2 5.7l6.2 5.2C41.9 35.6 44.5 30.7 44.5 25c0-1.4-.1-2.7-.4-4z"/>
    </svg>
  );
}
