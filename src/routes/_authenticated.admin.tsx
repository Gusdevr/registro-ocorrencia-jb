import { createFileRoute, redirect } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { TURMAS, MOTIVOS } from "@/lib/occurrences";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { FileSpreadsheet, FileText, FileUser, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) throw redirect({ to: "/auth" });
    const { data } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", u.user.id)
      .eq("role", "admin")
      .maybeSingle();
    if (!data) throw redirect({ to: "/" });
  },
  component: AdminPage,
});

type Row = {
  id: string;
  created_at: string;
  professor: string;
  turma: string;
  aluno: string;
  motivo: string;
  motivo_outro: string | null;
  created_by: string;
};

async function fetchAll(): Promise<Row[]> {
  const { data, error } = await supabase
    .from("occurrences")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as Row[];
}

async function fetchAdmins() {
  const { data, error } = await supabase
    .from("user_roles")
    .select("id, user_id, created_at")
    .eq("role", "admin");
  if (error) throw error;
  return data;
}

async function fetchProfiles() {
  const { data, error } = await supabase.from("profiles").select("id, full_name, email");
  if (error) throw error;
  return data;
}

function AdminPage() {
  const qc = useQueryClient();
  const { data: rows = [], isLoading } = useQuery({ queryKey: ["all-occ"], queryFn: fetchAll });
  const { data: admins = [] } = useQuery({ queryKey: ["admins"], queryFn: fetchAdmins });
  const { data: profiles = [] } = useQuery({ queryKey: ["profiles"], queryFn: fetchProfiles });

  const profileMap = useMemo(() => {
    const m = new Map<string, { name?: string | null; email?: string | null }>();
    profiles.forEach((p) => m.set(p.id, { name: p.full_name, email: p.email }));
    return m;
  }, [profiles]);

  const [fTurma, setFTurma] = useState<string>("all");
  const [fMotivo, setFMotivo] = useState<string>("all");
  const [fBusca, setFBusca] = useState("");
  const [fDe, setFDe] = useState("");
  const [fAte, setFAte] = useState("");

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (fTurma !== "all" && r.turma !== fTurma) return false;
      if (fMotivo !== "all" && r.motivo !== fMotivo) return false;
      if (fBusca) {
        const q = fBusca.toLowerCase();
        if (
          !r.aluno.toLowerCase().includes(q) &&
          !r.professor.toLowerCase().includes(q)
        )
          return false;
      }
      const d = new Date(r.created_at);
      if (fDe && d < new Date(fDe)) return false;
      if (fAte) {
        const end = new Date(fAte);
        end.setHours(23, 59, 59, 999);
        if (d > end) return false;
      }
      return true;
    });
  }, [rows, fTurma, fMotivo, fBusca, fDe, fAte]);

  const exportRows = () =>
    filtered.map((r) => ({
      Data: format(new Date(r.created_at), "dd/MM/yyyy HH:mm"),
      Professor: r.professor,
      Turma: r.turma,
      Aluno: r.aluno,
      Motivo: r.motivo + (r.motivo_outro ? ` — ${r.motivo_outro}` : ""),
      "Registrado por": profileMap.get(r.created_by)?.email ?? "—",
    }));

  const exportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(exportRows());
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Ocorrências");
    XLSX.writeFile(wb, `ocorrencias_${format(new Date(), "yyyy-MM-dd_HHmm")}.xlsx`);
  };

  const exportPDF = () => {
    const doc = new jsPDF({ orientation: "landscape" });
    doc.setFontSize(14);
    doc.text("E.E. José Bonifácio", 14, 14);
    doc.setFontSize(11);
    doc.text("Relatório de Ocorrências Escolares", 14, 21);
    doc.setFontSize(9);
    doc.text(
      `Gerado em ${format(new Date(), "dd/MM/yyyy HH:mm", { locale: ptBR })} — ${filtered.length} registro(s)`,
      14,
      27,
    );
    autoTable(doc, {
      startY: 32,
      head: [["Data", "Professor", "Turma", "Aluno", "Motivo", "Registrado por"]],
      body: exportRows().map((r) => [
        r.Data, r.Professor, r.Turma, r.Aluno, r.Motivo, r["Registrado por"],
      ]),
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [40, 60, 130] },
    });
    doc.save(`ocorrencias_${format(new Date(), "yyyy-MM-dd_HHmm")}.pdf`);
  };

  const exportStudentPDF = (row: Row) => {
    const doc = new jsPDF();
    const pageW = doc.internal.pageSize.getWidth();

    doc.setFontSize(14);
    doc.text("E.E. José Bonifácio", pageW / 2, 18, { align: "center" });
    doc.setFontSize(11);
    doc.text("Relatório Individual de Ocorrência", pageW / 2, 25, { align: "center" });

    doc.setDrawColor(180);
    doc.line(14, 30, pageW - 14, 30);

    const motivoTexto =
      row.motivo + (row.motivo_outro ? ` — ${row.motivo_outro}` : "");

    autoTable(doc, {
      startY: 36,
      theme: "grid",
      styles: { fontSize: 10, cellPadding: 3 },
      columnStyles: { 0: { fontStyle: "bold", cellWidth: 45, fillColor: [240, 240, 245] } },
      body: [
        ["Data", format(new Date(row.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })],
        ["Aluno(a)", row.aluno],
        ["Turma", row.turma],
        ["Professor(a)", row.professor],
        ["Motivo", motivoTexto],
        ["Registrado por", profileMap.get(row.created_by)?.email ?? "—"],
      ],
    });

    const finalY =
      (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 90;

    let y = finalY + 20;
    doc.setFontSize(10);
    doc.text(
      "Declaro estar ciente da ocorrência descrita acima:",
      14,
      y,
    );
    y += 18;

    const signatures = [
      "Coordenação / Supervisão / Direção",
      "Aluno(a)",
      "Responsável",
    ];

    signatures.forEach((label) => {
      doc.setDrawColor(0);
      doc.line(14, y, pageW - 14, y);
      doc.setFontSize(9);
      doc.text(label, pageW / 2, y + 5, { align: "center" });
      y += 25;
      if (y > 270) {
        doc.addPage();
        y = 30;
      }
    });

    const safeAluno = row.aluno.replace(/[^\p{L}\p{N}]+/gu, "_").slice(0, 40);
    doc.save(
      `ocorrencia_${safeAluno}_${format(new Date(row.created_at), "yyyy-MM-dd")}.pdf`,
    );
  };


  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("occurrences").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Ocorrência excluída.");
      qc.invalidateQueries({ queryKey: ["all-occ"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const [newAdminEmail, setNewAdminEmail] = useState("");
  const promoteMut = useMutation({
    mutationFn: async (email: string) => {
      const target = profiles.find(
        (p) => (p.email ?? "").toLowerCase() === email.toLowerCase(),
      );
      if (!target)
        throw new Error("Usuário não encontrado. Peça que ele faça login uma vez.");
      const { error } = await supabase
        .from("user_roles")
        .insert({ user_id: target.id, role: "admin" });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Administrador adicionado.");
      setNewAdminEmail("");
      qc.invalidateQueries({ queryKey: ["admins"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const revokeMut = useMutation({
    mutationFn: async (roleId: string) => {
      const { error } = await supabase.from("user_roles").delete().eq("id", roleId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Administrador removido.");
      qc.invalidateQueries({ queryKey: ["admins"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">Painel Administrativo</h2>
        <p className="text-sm text-muted-foreground">
          Gerencie ocorrências e administradores. Exporte relatórios em Excel ou PDF.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Filtros</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <Label>Turma</Label>
              <Select value={fTurma} onValueChange={setFTurma}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  {TURMAS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Motivo</Label>
              <Select value={fMotivo} onValueChange={setFMotivo}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {MOTIVOS.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>De</Label>
              <Input type="date" value={fDe} onChange={(e) => setFDe(e.target.value)} />
            </div>
            <div>
              <Label>Até</Label>
              <Input type="date" value={fAte} onChange={(e) => setFAte(e.target.value)} />
            </div>
            <div>
              <Label>Buscar aluno/professor</Label>
              <Input value={fBusca} onChange={(e) => setFBusca(e.target.value)} />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{filtered.length} registro(s)</Badge>
            <div className="ml-auto flex gap-2">
              <Button onClick={exportExcel} variant="outline" disabled={!filtered.length}>
                <FileSpreadsheet className="mr-2 h-4 w-4" /> Excel
              </Button>
              <Button onClick={exportPDF} disabled={!filtered.length}>
                <FileText className="mr-2 h-4 w-4" /> PDF
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Ocorrências</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Carregando...</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Professor</TableHead>
                  <TableHead>Turma</TableHead>
                  <TableHead>Aluno</TableHead>
                  <TableHead>Motivo</TableHead>
                  <TableHead>Registrado por</TableHead>
                  <TableHead className="w-24"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="whitespace-nowrap text-xs">
                      {format(new Date(r.created_at), "dd/MM/yy HH:mm")}
                    </TableCell>
                    <TableCell>{r.professor}</TableCell>
                    <TableCell><Badge variant="secondary">{r.turma}</Badge></TableCell>
                    <TableCell>{r.aluno}</TableCell>
                    <TableCell className="max-w-xs">
                      {r.motivo}
                      {r.motivo_outro && (
                        <span className="text-muted-foreground"> — {r.motivo_outro}</span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {profileMap.get(r.created_by)?.email ?? "—"}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          title="Gerar relatório individual (PDF com assinaturas)"
                          onClick={() => exportStudentPDF(r)}
                        >
                          <FileUser className="h-4 w-4 text-primary" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          title="Excluir ocorrência"
                          onClick={() => {
                            if (confirm("Excluir esta ocorrência?"))
                              deleteMut.mutate(r.id);
                          }}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {!filtered.length && (
                  <TableRow>
                    <TableCell colSpan={7} className="py-8 text-center text-sm text-muted-foreground">
                      Nenhum registro para os filtros atuais.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Administradores</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end gap-2">
            <div className="flex-1 min-w-[200px]">
              <Label>Promover usuário por e-mail</Label>
              <Input
                placeholder="usuario@exemplo.com"
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
              />
            </div>
            <Button
              onClick={() => promoteMut.mutate(newAdminEmail.trim())}
              disabled={!newAdminEmail.trim() || promoteMut.isPending}
            >
              <UserPlus className="mr-2 h-4 w-4" /> Adicionar admin
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            O usuário precisa ter feito login ao menos uma vez para aparecer no sistema.
          </p>
          <div className="divide-y rounded-md border">
            {admins.map((a) => {
              const p = profileMap.get(a.user_id);
              return (
                <div key={a.id} className="flex items-center justify-between p-3 text-sm">
                  <div>
                    <p className="font-medium">{p?.name || "(sem nome)"}</p>
                    <p className="text-xs text-muted-foreground">{p?.email ?? a.user_id}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (confirm("Remover privilégio de admin?"))
                        revokeMut.mutate(a.id);
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              );
            })}
            {!admins.length && (
              <p className="p-4 text-center text-sm text-muted-foreground">
                Nenhum administrador cadastrado.
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
