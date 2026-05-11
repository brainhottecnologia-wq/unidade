import { Plus, MapPin, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const mockUnidades = [
  { id: 1, nome: "Moema", endereco: "Rua dos Sonhos, 123 - Moema, SP", capacidade: 40, status: "Ativa", eventosDoMes: 8 },
  { id: 2, nome: "Vila Mariana", endereco: "Av. da Alegria, 456 - Vila Mariana, SP", capacidade: 35, status: "Ativa", eventosDoMes: 6 },
  { id: 3, nome: "Itaim Bibi", endereco: "Rua da Fantasia, 789 - Itaim Bibi, SP", capacidade: 50, status: "Ativa", eventosDoMes: 10 },
];

export default function Unidades() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Unidades</h1>
          <p className="text-sm text-muted-foreground">Gerencie os espaços disponíveis</p>
        </div>
        <Button className="gradient-primary">
          <Plus className="w-4 h-4 mr-2" />
          Nova Unidade
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {mockUnidades.map((unidade) => (
          <Card key={unidade.id} className="hover:shadow-md transition-shadow cursor-pointer">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{unidade.nome}</CardTitle>
                <Badge variant="default">{unidade.status}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-start gap-2 text-sm text-muted-foreground">
                <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{unidade.endereco}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-1 text-muted-foreground">
                  <Users className="w-4 h-4" /> Capacidade: {unidade.capacidade}
                </span>
                <span className="font-semibold text-primary">{unidade.eventosDoMes} eventos/mês</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
