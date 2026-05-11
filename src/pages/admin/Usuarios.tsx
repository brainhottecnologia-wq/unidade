import { useState, useEffect, useMemo } from "react";
import { Shield, UserPlus, Pencil, Trash2, Users, Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Navigate } from "react-router-dom";

interface UserProfile {
  id: string;
  user_id: string;
  nome: string;
  email: string | null;
  nivel_acesso: "master" | "colaborador";
  unidade: string | null;
  avatar_url: string | null;
  created_at: string;
}

const UNIDADES = [
  { value: "unidade1", label: "unidade1" },
  { value: "unidade2", label: "unidade2" },
  { value: "unidade3", label: "unidade3" },
];

const PERMISSOES_MASTER = [
  "Criar eventos",
  "Editar eventos",
  "Cancelar eventos",
  "Excluir eventos",
  "Gerenciar usuários",
  "Acessar todas as unidades",
  "Gerenciar contratos",
  "Acessar configurações",
];

const PERMISSOES_COLABORADOR = [
  "Criar eventos",
  "Editar eventos (próprios)",
  "Cancelar eventos (próprios)",
  "Visualizar eventos da sua unidade",
  "Visualizar contratos da sua unidade",
];

export default function Usuarios() {
  const { profile } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [formData, setFormData] = useState({
    nome: "",
    email: "",
    senha: "",
    nivel_acesso: "colaborador" as "master" | "colaborador",
    unidade: "" as string,
  });
  const [saving, setSaving] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<UserProfile | null>(null);
  const [search, setSearch] = useState("");

  const filteredUsers = useMemo(() => {
    if (!search.trim()) return users;
    const q = search.toLowerCase();
    return users.filter((u) =>
      u.nome.toLowerCase().includes(q) ||
      (u.email && u.email.toLowerCase().includes(q)) ||
      u.nivel_acesso.toLowerCase().includes(q) ||
      (u.unidade && u.unidade.toLowerCase().includes(q))
    );
  }, [users, search]);

  const fetchUsers = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: true });

    if (error) {
      toast.error("Erro ao carregar usuários");
    } else {
      setUsers((data || []) as UserProfile[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // Only master can access this page
  if (profile && profile.nivel_acesso !== "master") {
    return <Navigate to="/admin" replace />;
  }

  const handleOpenCreate = () => {
    setEditingUser(null);
    setFormData({ nome: "", email: "", senha: "", nivel_acesso: "colaborador", unidade: "" });
    setDialogOpen(true);
  };

  const handleOpenEdit = (user: UserProfile) => {
    setEditingUser(user);
    setFormData({
      nome: user.nome,
      email: user.email || "",
      senha: "",
      nivel_acesso: user.nivel_acesso,
      unidade: user.unidade || "",
    });
    setDialogOpen(true);
  };

  const toTitleCase = (str: string) =>
    str.toLowerCase().replace(/(?:^|\s)\S/g, (l) => l.toUpperCase());

  const handleSave = async () => {
    if (!formData.nome.trim()) {
      toast.error("Preencha o nome do usuário");
      return;
    }

    const nomeFormatado = toTitleCase(formData.nome.trim());

    setSaving(true);

    if (editingUser) {
      // Update via edge function (supports password change)
      const { data, error } = await supabase.functions.invoke("update-user", {
        body: {
          user_id: editingUser.user_id,
          nome: nomeFormatado,
          nivel_acesso: formData.nivel_acesso,
          unidade: formData.nivel_acesso === "master" ? null : (formData.unidade || null),
          password: formData.senha || undefined,
        },
      });

      if (error) {
        toast.error("Erro ao atualizar usuário: " + error.message);
      } else if (data?.error) {
        toast.error("Erro ao atualizar usuário: " + data.error);
      } else {
        toast.success("Usuário atualizado com sucesso");
        setDialogOpen(false);
        fetchUsers();
      }
    } else {
      // Create new user via edge function or auth signup
      if (!formData.email.trim() || !formData.senha.trim()) {
        toast.error("Preencha e-mail e senha para criar um novo usuário");
        setSaving(false);
        return;
      }

      if (formData.senha.length < 6) {
        toast.error("A senha deve ter pelo menos 6 caracteres");
        setSaving(false);
        return;
      }

      // Create user via Supabase Auth admin (using edge function)
      const { data, error } = await supabase.functions.invoke("create-user", {
        body: {
          email: formData.email.trim().toLowerCase(),
          password: formData.senha,
          nome: nomeFormatado,
          nivel_acesso: formData.nivel_acesso,
          unidade: formData.nivel_acesso === "master" ? null : (formData.unidade || null),
        },
      });

      if (error) {
        toast.error("Erro ao criar usuário: " + error.message);
      } else if (data?.error) {
        toast.error("Erro ao criar usuário: " + data.error);
      } else {
        toast.success("Usuário criado com sucesso");
        setDialogOpen(false);
        fetchUsers();
      }
    }

    setSaving(false);
  };

  const handleDeleteConfirm = async () => {
    if (!userToDelete) return;

    // Don't allow deleting own profile
    if (userToDelete.user_id === profile?.user_id) {
      toast.error("Você não pode remover seu próprio usuário");
      setDeleteDialogOpen(false);
      return;
    }

    const { error } = await supabase.functions.invoke("delete-user", {
      body: { user_id: userToDelete.user_id },
    });

    if (error) {
      toast.error("Erro ao remover usuário");
    } else {
      toast.success("Usuário removido com sucesso");
      fetchUsers();
    }
    setDeleteDialogOpen(false);
    setUserToDelete(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground flex items-center gap-2"><Users className="w-6 h-6 text-primary" />Usuários & Acessos</h1>
          <p className="text-sm text-muted-foreground">Gerencie os usuários e seus níveis de acesso</p>
        </div>
        <Button onClick={handleOpenCreate} className="gradient-primary gap-2">
          <UserPlus className="w-4 h-4" />
          Novo Usuário
        </Button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Pesquisar por nome, nível ou unidade..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Users table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>E-mail</TableHead>
                <TableHead>Nível</TableHead>
                <TableHead>Unidade</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    Carregando...
                  </TableCell>
                </TableRow>
              ) : filteredUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    Nenhum usuário encontrado
                  </TableCell>
                </TableRow>
              ) : (
                filteredUsers.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.nome}</TableCell>
                    <TableCell className="text-muted-foreground">{user.email || "—"}</TableCell>
                    <TableCell>
                      <Badge
                        variant={user.nivel_acesso === "master" ? "default" : "secondary"}
                        className={user.nivel_acesso === "master" ? "bg-primary text-primary-foreground" : ""}
                      >
                        {user.nivel_acesso === "master" ? "Master" : "Colaborador"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {user.unidade
                        ? UNIDADES.find((u) => u.value === user.unidade)?.label || user.unidade
                        : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => handleOpenEdit(user)}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        {user.user_id !== profile?.user_id && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() => {
                              setUserToDelete(user);
                              setDeleteDialogOpen(true);
                            }}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Create/Edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingUser ? "Editar Usuário" : "Novo Usuário"}</DialogTitle>
            <DialogDescription>
              {editingUser
                ? "Altere as informações e o nível de acesso do usuário."
                : "Preencha os dados para cadastrar um novo usuário no sistema."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Nome</Label>
              <Input
                value={formData.nome}
                onChange={(e) => setFormData({ ...formData, nome: toTitleCase(e.target.value) })}
                placeholder="Nome completo"
              />
            </div>

            <div className="space-y-2">
              <Label>E-mail</Label>
              <Input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value.toLowerCase() })}
                placeholder="usuario@email.com"
                disabled={!!editingUser}
              />
            </div>
            <div className="space-y-2">
              <Label>{editingUser ? "Nova Senha (deixe em branco para manter)" : "Senha"}</Label>
              <Input
                type="password"
                value={formData.senha}
                onChange={(e) => setFormData({ ...formData, senha: e.target.value })}
                placeholder="Mínimo 6 caracteres"
              />
            </div>

            <div className="space-y-2">
              <Label>Nível de Acesso</Label>
              <Select
                value={formData.nivel_acesso}
                onValueChange={(v) => setFormData({ ...formData, nivel_acesso: v as "master" | "colaborador" })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="master">Master — Acesso total</SelectItem>
                  <SelectItem value="colaborador">Colaborador — Acesso restrito</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {formData.nivel_acesso === "colaborador" && (
              <div className="space-y-2">
                <Label>Unidade</Label>
                <Select
                  value={formData.unidade}
                  onValueChange={(v) => setFormData({ ...formData, unidade: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a unidade" />
                  </SelectTrigger>
                  <SelectContent>
                    {UNIDADES.map((u) => (
                      <SelectItem key={u.value} value={u.value}>
                        {u.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <Separator />

            <div>
              <p className="text-xs text-muted-foreground mb-2">
                Permissões do nível <strong>{formData.nivel_acesso === "master" ? "Master" : "Colaborador"}</strong>:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(formData.nivel_acesso === "master" ? PERMISSOES_MASTER : PERMISSOES_COLABORADOR).map((p) => (
                  <Badge key={p} variant="outline" className="text-[10px] font-normal">
                    {p}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={saving} className="gradient-primary">
              {saving ? "Salvando..." : editingUser ? "Salvar Alterações" : "Criar Usuário"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remover Usuário</DialogTitle>
            <DialogDescription>
              Tem certeza que deseja remover <strong>{userToDelete?.nome}</strong>? Esta ação não pode ser desfeita.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDeleteConfirm}>
              Remover
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
