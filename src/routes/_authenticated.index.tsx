import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { TURMAS, MOTIVOS, type Turma } from "@/lib/occurrences";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/")({
  component: NovaOcorrencia,
});

function NovaOcorrencia() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [professor, setProfessor] = useState("");
  const [turma, setTurma] = useState<Turma | "">("");
  const [aluno, setAluno] = useState("");
  const [motivo, setMotivo] = useState("");
  const [motivoOutro, setMotivoOutro] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!turma || !motivo) return toast.error("Preencha todos os campos.");
    if (motivo === "Outro" && !motivoOutro.trim())
      return toast.error("Descreva o motivo em 'Outro'.");

    setLoading(true);
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) {
      setLoading(false);
      return toast.error("Sessão expirada.");
    }
    const { error } = await supabase.from("occurrences").insert({
      created_by: u.user.id,
      professor: professor.trim(),
      turma,
      aluno: aluno.trim(),
      motivo,
      motivo_outro: motivo === "Outro" ? motivoOutro.trim() : null,
    });
    setLoading(false);
    if (error) return toast.error("Erro ao salvar: " + error.message);
    toast.success("Ocorrência registrada com sucesso.");
    navigate({ to: "/minhas" });
  };

  return (
    <div className="mx-auto max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle>Registro de Ocorrência</CardTitle>
          <CardDescription>
            Preencha todos os campos com atenção. Este formulário registra ocorrências
            escolares para acompanhamento pedagógico e disciplinar do(a) estudante.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            <div>
              <Label htmlFor="prof">Professor(a) *</Label>
              <Input id="prof" required value={professor}
                onChange={(e) => setProfessor(e.target.value)} maxLength={120} />
            </div>
            <div>
              <Label>Turma *</Label>
              <Select value={turma} onValueChange={(v) => setTurma(v as Turma)}>
                <SelectTrigger><SelectValue placeholder="Selecione a turma" /></SelectTrigger>
                <SelectContent>
                  {TURMAS.map((t) => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="aluno">Aluno(a) *</Label>
              <Input id="aluno" required value={aluno}
                onChange={(e) => setAluno(e.target.value)} maxLength={160} />
            </div>
            <div>
              <Label>Motivo da ocorrência *</Label>
              <Select value={motivo} onValueChange={setMotivo}>
                <SelectTrigger><SelectValue placeholder="Selecione o motivo" /></SelectTrigger>
                <SelectContent>
                  {MOTIVOS.map((m) => (
                    <SelectItem key={m} value={m}>{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {motivo === "Outro" && (
              <div>
                <Label htmlFor="outro">Descreva o motivo *</Label>
                <Textarea id="outro" required value={motivoOutro}
                  onChange={(e) => setMotivoOutro(e.target.value)} maxLength={1000} />
              </div>
            )}
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? "Enviando..." : "Registrar ocorrência"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
