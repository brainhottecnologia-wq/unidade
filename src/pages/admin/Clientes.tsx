import { Search, Plus, Phone, Mail } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const mockClientes = [
  { id: 1, nome: "Maria Silva", email: "maria@email.com", telefone: "(11) 99999-1111", eventos: 3, status: "Ativo" },
  { id: 2, nome: "João Santos", email: "joao@email.com", telefone: "(11) 99999-2222", eventos: 1, status: "Ativo" },
  { id: 3, nome: "Ana Oliveira", email: "ana@email.com", telefone: "(11) 99999-3333", eventos: 2, status: "Ativo" },
  { id: 4, nome: "Carlos Souza", email: "carlos@email.com", telefone: "(11) 99999-4444", eventos: 1, status: "Inativo" },
];

export default function Clientes() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Clientes</h1>
          <p className="text-sm text-muted-foreground">Gerencie seus clientes cadastrados</p>
        </div>
        <Button className="gradient-primary">
          <Plus className="w-4 h-4 mr-2" />
          Novo Cliente
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input placeholder="Buscar cliente..." className="pl-9" />
      </div>

      <div className="grid gap-3">
        {mockClientes.map((cliente) => (
          <Card key={cliente.id} className="hover:shadow-md transition-shadow cursor-pointer">
            <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <span className="text-primary font-semibold text-sm">{cliente.nome.charAt(0)}</span>
                </div>
                <div>
                  <p className="font-semibold text-foreground">{cliente.nome}</p>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{cliente.email}</span>
                    <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{cliente.telefone}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground">{cliente.eventos} evento(s)</span>
                <Badge variant={cliente.status === "Ativo" ? "default" : "secondary"}>{cliente.status}</Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
