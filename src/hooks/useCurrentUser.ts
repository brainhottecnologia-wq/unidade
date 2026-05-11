import { useAuth } from "@/contexts/AuthContext";

export type NivelAcesso = "master" | "colaborador";

export interface CurrentUser {
  id: string;
  nome: string;
  nivelAcesso: NivelAcesso;
  unidade: string | null;
}

export function useCurrentUser(): CurrentUser | null {
  const { profile } = useAuth();
  
  if (!profile) return null;

  return {
    id: profile.user_id,
    nome: profile.nome,
    nivelAcesso: profile.nivel_acesso,
    unidade: profile.unidade,
  };
}
