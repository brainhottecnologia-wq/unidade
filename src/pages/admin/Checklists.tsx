import { Plus, CheckCircle2, Circle, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

const mockChecklists = [
  {
    id: 1, nome: "Preparação Festa Completa", itens: 12, concluidos: 8,
    tarefas: ["Decoração do espaço", "Preparar mesa do bolo", "Testar som e luzes", "Organizar brindes"],
  },
  {
    id: 2, nome: "Preparação Festa Básica", itens: 8, concluidos: 5,
    tarefas: ["Limpeza do espaço", "Montar mesas", "Conferir estoque", "Preparar cozinha"],
  },
  {
    id: 3, nome: "Pós-Evento", itens: 6, concluidos: 0,
    tarefas: ["Limpeza geral", "Inventário de materiais", "Enviar fotos ao cliente", "Solicitar avaliação"],
  },
];

export default function Checklists() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Checklists</h1>
          <p className="text-sm text-muted-foreground">Modelos de checklist para organização dos eventos</p>
        </div>
        <Button className="gradient-primary">
          <Plus className="w-4 h-4 mr-2" />
          Novo Checklist
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {mockChecklists.map((checklist) => {
          const progresso = Math.round((checklist.concluidos / checklist.itens) * 100);
          return (
            <Card key={checklist.id} className="hover:shadow-md transition-shadow cursor-pointer">
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <ClipboardList className="w-5 h-5 text-primary" />
                  <CardTitle className="text-base">{checklist.nome}</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{checklist.concluidos}/{checklist.itens} itens</span>
                    <span>{progresso}%</span>
                  </div>
                  <Progress value={progresso} className="h-2" />
                </div>
                <div className="space-y-2">
                  {checklist.tarefas.map((tarefa, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm">
                      {i < checklist.concluidos ? (
                        <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-muted-foreground/40 flex-shrink-0" />
                      )}
                      <span className={i < checklist.concluidos ? "text-muted-foreground line-through" : "text-foreground"}>
                        {tarefa}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
