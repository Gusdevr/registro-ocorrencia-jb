import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export const Route = createFileRoute("/_authenticated/minhas")({
  component: MinhasOcorrencias,
});

async function fetchMinhas() {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return [];
  const { data, error } = await supabase
    .from("occurrences")
    .select("*")
    .eq("created_by", u.user.id)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

function MinhasOcorrencias() {
  const { data, isLoading } = useQuery({
    queryKey: ["minhas-ocorrencias"],
    queryFn: fetchMinhas,
  });

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-semibold">Minhas ocorrências</h2>
        <p className="text-sm text-muted-foreground">Registros enviados por você.</p>
      </div>
      {isLoading && <p className="text-sm text-muted-foreground">Carregando...</p>}
      {data && data.length === 0 && (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Nenhuma ocorrência registrada ainda.
          </CardContent>
        </Card>
      )}
      <div className="grid gap-3">
        {data?.map((o) => (
          <Card key={o.id}>
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="text-base">{o.aluno}</CardTitle>
                <Badge variant="secondary">{o.turma}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              <p><span className="font-medium">Professor(a):</span> {o.professor}</p>
              <p><span className="font-medium">Motivo:</span> {o.motivo}
                {o.motivo_outro ? ` — ${o.motivo_outro}` : ""}</p>
              <p className="text-xs text-muted-foreground">
                {format(new Date(o.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
