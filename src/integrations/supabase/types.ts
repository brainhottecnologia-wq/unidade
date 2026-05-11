export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      evento_adicionais: {
        Row: {
          created_at: string
          descricao: string
          evento_id: string
          id: string
          pago: boolean
          valor: number
        }
        Insert: {
          created_at?: string
          descricao: string
          evento_id: string
          id?: string
          pago?: boolean
          valor?: number
        }
        Update: {
          created_at?: string
          descricao?: string
          evento_id?: string
          id?: string
          pago?: boolean
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "evento_adicionais_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: false
            referencedRelation: "eventos"
            referencedColumns: ["id"]
          },
        ]
      }
      evento_checklist_pais: {
        Row: {
          convidados_adultos: string[] | null
          convidados_criancas: string[] | null
          cores_forminhas: string[] | null
          created_at: string
          estimativa_adultos: number | null
          estimativa_criancas: number | null
          evento_id: string
          id: string
          itens_entrega: string | null
          itens_entrega_data: string | null
          observacoes: string | null
          preferencia_meias: string | null
          profissional_contratado: boolean | null
          profissional_nome: string | null
          profissional_telefone: string | null
          token: string
          updated_at: string
        }
        Insert: {
          convidados_adultos?: string[] | null
          convidados_criancas?: string[] | null
          cores_forminhas?: string[] | null
          created_at?: string
          estimativa_adultos?: number | null
          estimativa_criancas?: number | null
          evento_id: string
          id?: string
          itens_entrega?: string | null
          itens_entrega_data?: string | null
          observacoes?: string | null
          preferencia_meias?: string | null
          profissional_contratado?: boolean | null
          profissional_nome?: string | null
          profissional_telefone?: string | null
          token?: string
          updated_at?: string
        }
        Update: {
          convidados_adultos?: string[] | null
          convidados_criancas?: string[] | null
          cores_forminhas?: string[] | null
          created_at?: string
          estimativa_adultos?: number | null
          estimativa_criancas?: number | null
          evento_id?: string
          id?: string
          itens_entrega?: string | null
          itens_entrega_data?: string | null
          observacoes?: string | null
          preferencia_meias?: string | null
          profissional_contratado?: boolean | null
          profissional_nome?: string | null
          profissional_telefone?: string | null
          token?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "evento_checklist_pais_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: true
            referencedRelation: "eventos"
            referencedColumns: ["id"]
          },
        ]
      }
      evento_checklist_simples: {
        Row: {
          adultos_nomes: string[] | null
          ate_3_anos_nomes: string[] | null
          created_at: string
          criancas_nomes: string[] | null
          estimativa_adultos: number | null
          estimativa_criancas: number | null
          evento_id: string
          id: string
          quem_busca: string[] | null
          quem_tras: string[] | null
          token: string
          updated_at: string
        }
        Insert: {
          adultos_nomes?: string[] | null
          ate_3_anos_nomes?: string[] | null
          created_at?: string
          criancas_nomes?: string[] | null
          estimativa_adultos?: number | null
          estimativa_criancas?: number | null
          evento_id: string
          id?: string
          quem_busca?: string[] | null
          quem_tras?: string[] | null
          token?: string
          updated_at?: string
        }
        Update: {
          adultos_nomes?: string[] | null
          ate_3_anos_nomes?: string[] | null
          created_at?: string
          criancas_nomes?: string[] | null
          estimativa_adultos?: number | null
          estimativa_criancas?: number | null
          evento_id?: string
          id?: string
          quem_busca?: string[] | null
          quem_tras?: string[] | null
          token?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "evento_checklist_simples_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: false
            referencedRelation: "eventos"
            referencedColumns: ["id"]
          },
        ]
      }
      eventos: {
        Row: {
          adultos: number
          ambiente: string | null
          bandejas: string[] | null
          bebidas: Database["public"]["Enums"]["bebidas_opcao"] | null
          bebidas_descricao: string | null
          bebidas_extras: string[]
          chopp_desmontagem: string | null
          chopp_fornecedor_nome: string | null
          chopp_fornecedor_telefone: string | null
          chopp_montagem: string | null
          created_at: string
          crianca_idade: number
          crianca_nome: string
          data_evento: string
          decorador_desmontagem: string | null
          decorador_montagem: string | null
          decorador_nome: string | null
          decorador_observacoes: string | null
          decorador_telefone: string | null
          desconto: number
          excedentes: number
          garcons_extras: number
          horario_fim: string
          horario_inicio: string
          id: string
          kids: number
          maquete: string | null
          meias: Database["public"]["Enums"]["meias_opcao"] | null
          meias_adultos: boolean | null
          meias_quantidade: number | null
          mesa_cor: string | null
          modalidade: Database["public"]["Enums"]["evento_modalidade"] | null
          num_convidados: number
          observacoes: string | null
          painel: string | null
          responsavel_nome: string
          responsavel_telefone: string | null
          status: Database["public"]["Enums"]["evento_status"]
          tem_chopp: boolean
          tem_decorador: boolean
          tema: string | null
          tema_da_casa: boolean
          unidade: Database["public"]["Enums"]["evento_unidade"]
          updated_at: string
          user_id: string
          valor_contrato: number
          valor_excedentes: number
          valor_final: number
        }
        Insert: {
          adultos?: number
          ambiente?: string | null
          bandejas?: string[] | null
          bebidas?: Database["public"]["Enums"]["bebidas_opcao"] | null
          bebidas_descricao?: string | null
          bebidas_extras?: string[]
          chopp_desmontagem?: string | null
          chopp_fornecedor_nome?: string | null
          chopp_fornecedor_telefone?: string | null
          chopp_montagem?: string | null
          created_at?: string
          crianca_idade: number
          crianca_nome: string
          data_evento: string
          decorador_desmontagem?: string | null
          decorador_montagem?: string | null
          decorador_nome?: string | null
          decorador_observacoes?: string | null
          decorador_telefone?: string | null
          desconto?: number
          excedentes?: number
          garcons_extras?: number
          horario_fim: string
          horario_inicio: string
          id?: string
          kids?: number
          maquete?: string | null
          meias?: Database["public"]["Enums"]["meias_opcao"] | null
          meias_adultos?: boolean | null
          meias_quantidade?: number | null
          mesa_cor?: string | null
          modalidade?: Database["public"]["Enums"]["evento_modalidade"] | null
          num_convidados?: number
          observacoes?: string | null
          painel?: string | null
          responsavel_nome: string
          responsavel_telefone?: string | null
          status?: Database["public"]["Enums"]["evento_status"]
          tem_chopp?: boolean
          tem_decorador?: boolean
          tema?: string | null
          tema_da_casa?: boolean
          unidade: Database["public"]["Enums"]["evento_unidade"]
          updated_at?: string
          user_id: string
          valor_contrato?: number
          valor_excedentes?: number
          valor_final?: number
        }
        Update: {
          adultos?: number
          ambiente?: string | null
          bandejas?: string[] | null
          bebidas?: Database["public"]["Enums"]["bebidas_opcao"] | null
          bebidas_descricao?: string | null
          bebidas_extras?: string[]
          chopp_desmontagem?: string | null
          chopp_fornecedor_nome?: string | null
          chopp_fornecedor_telefone?: string | null
          chopp_montagem?: string | null
          created_at?: string
          crianca_idade?: number
          crianca_nome?: string
          data_evento?: string
          decorador_desmontagem?: string | null
          decorador_montagem?: string | null
          decorador_nome?: string | null
          decorador_observacoes?: string | null
          decorador_telefone?: string | null
          desconto?: number
          excedentes?: number
          garcons_extras?: number
          horario_fim?: string
          horario_inicio?: string
          id?: string
          kids?: number
          maquete?: string | null
          meias?: Database["public"]["Enums"]["meias_opcao"] | null
          meias_adultos?: boolean | null
          meias_quantidade?: number | null
          mesa_cor?: string | null
          modalidade?: Database["public"]["Enums"]["evento_modalidade"] | null
          num_convidados?: number
          observacoes?: string | null
          painel?: string | null
          responsavel_nome?: string
          responsavel_telefone?: string | null
          status?: Database["public"]["Enums"]["evento_status"]
          tem_chopp?: boolean
          tem_decorador?: boolean
          tema?: string | null
          tema_da_casa?: boolean
          unidade?: Database["public"]["Enums"]["evento_unidade"]
          updated_at?: string
          user_id?: string
          valor_contrato?: number
          valor_excedentes?: number
          valor_final?: number
        }
        Relationships: []
      }
      form_links: {
        Row: {
          active: boolean
          created_at: string
          created_by: string
          id: string
          token: string
          unidade: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          created_by: string
          id?: string
          token?: string
          unidade: string
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string
          id?: string
          token?: string
          unidade?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string | null
          id: string
          nivel_acesso: Database["public"]["Enums"]["nivel_acesso"]
          nome: string
          unidade: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          id?: string
          nivel_acesso?: Database["public"]["Enums"]["nivel_acesso"]
          nome: string
          unidade?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          id?: string
          nivel_acesso?: Database["public"]["Enums"]["nivel_acesso"]
          nome?: string
          unidade?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_nivel_acesso: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["nivel_acesso"]
      }
    }
    Enums: {
      bebidas_opcao: "sem" | "garcom" | "chopp" | "cerveja" | "outros"
      evento_modalidade:
        | "escolar"
        | "escolar_premium"
        | "escolar_promo"
        | "exclusiva"
        | "semi_exclusiva"
      evento_status: "confirmado" | "cancelado" | "pendente"
      evento_unidade: "unidade1" | "unidade2" | "unidade3"
      meias_opcao: "lembrancinha" | "trazer" | "vender" | "mae-pagar"
      nivel_acesso: "master" | "colaborador"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      bebidas_opcao: ["sem", "garcom", "chopp", "cerveja", "outros"],
      evento_modalidade: [
        "escolar",
        "escolar_premium",
        "escolar_promo",
        "exclusiva",
        "semi_exclusiva",
      ],
      evento_status: ["confirmado", "cancelado", "pendente"],
      evento_unidade: ["unidade1", "unidade2", "unidade3"],
      meias_opcao: ["lembrancinha", "trazer", "vender", "mae-pagar"],
      nivel_acesso: ["master", "colaborador"],
    },
  },
} as const
