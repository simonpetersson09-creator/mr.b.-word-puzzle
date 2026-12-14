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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      friend_devices: {
        Row: {
          code: string
          completed: number
          daily_results: Json | null
          day: string | null
          hcp: number | null
          hunt_result: Json | null
          id: string
          name: string
          name_is_custom: boolean
          request_at: string | null
          short_code: string | null
          token_hash: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code?: string
          completed?: number
          daily_results?: Json | null
          day?: string | null
          hcp?: number | null
          hunt_result?: Json | null
          id: string
          name?: string
          name_is_custom?: boolean
          request_at?: string | null
          short_code?: string | null
          token_hash: string
          updated_at?: string
        }
        Update: {
          code?: string
          completed?: number
          daily_results?: Json | null
          day?: string | null
          hcp?: number | null
          hunt_result?: Json | null
          id?: string
          name?: string
          name_is_custom?: boolean
          request_at?: string | null
          short_code?: string | null
          token_hash?: string
          updated_at?: string
        }
        Relationships: []
      }
      friend_links: {
        Row: {
          recipient: string
          sender: string
          status: string
        }
        ComputedFields: never
        Insert: {
          recipient: string
          sender: string
          status?: string
        }
        Update: {
          recipient?: string
          sender?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "friend_links_recipient_fkey"
            columns: ["recipient"]
            isOneToOne: false
            referencedRelation: "friend_devices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friend_links_sender_fkey"
            columns: ["sender"]
            isOneToOne: false
            referencedRelation: "friend_devices"
            referencedColumns: ["id"]
          },
        ]
      }
      game_backups: {
        Row: {
          device_id: string
          recovery_hash: string
          snapshot: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          device_id: string
          recovery_hash: string
          snapshot: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          device_id?: string
          recovery_hash?: string
          snapshot?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_backups_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: true
            referencedRelation: "friend_devices"
            referencedColumns: ["id"]
          },
        ]
      }
      hunt_results: {
        Row: {
          created_at: string
          day: string
          device_id: string
          language: string
          score: number
          total: number
          words: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day: string
          device_id: string
          language: string
          score: number
          total: number
          words: number
        }
        Update: {
          created_at?: string
          day?: string
          device_id?: string
          language?: string
          score?: number
          total?: number
          words?: number
        }
        Relationships: [
          {
            foreignKeyName: "hunt_results_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "friend_devices"
            referencedColumns: ["id"]
          },
        ]
      }
      mini_friend_results: {
        Row: {
          day: string
          device_id: string
          helped: boolean
          language: string
          time_ms: number
        }
        ComputedFields: never
        Insert: {
          day: string
          device_id: string
          helped: boolean
          language: string
          time_ms: number
        }
        Update: {
          day?: string
          device_id?: string
          helped?: boolean
          language?: string
          time_ms?: number
        }
        Relationships: [
          {
            foreignKeyName: "mini_friend_results_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "friend_devices"
            referencedColumns: ["id"]
          },
        ]
      }
      mini_results: {
        Row: {
          created_at: string
          day: string
          device_id: string
          language: string
          time_ms: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day: string
          device_id: string
          language: string
          time_ms: number
        }
        Update: {
          created_at?: string
          day?: string
          device_id?: string
          language?: string
          time_ms?: number
        }
        Relationships: [
          {
            foreignKeyName: "mini_results_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "friend_devices"
            referencedColumns: ["id"]
          },
        ]
      }
      monthly_players: {
        Row: {
          country: string
          device_id: string
          enabled: boolean
          first_seen_at: string | null
          name: string
          platform: string
        }
        ComputedFields: never
        Insert: {
          country: string
          device_id: string
          enabled?: boolean
          first_seen_at?: string | null
          name: string
          platform: string
        }
        Update: {
          country?: string
          device_id?: string
          enabled?: boolean
          first_seen_at?: string | null
          name?: string
          platform?: string
        }
        Relationships: [
          {
            foreignKeyName: "monthly_players_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: true
            referencedRelation: "friend_devices"
            referencedColumns: ["id"]
          },
        ]
      }
      monthly_rounds: {
        Row: {
          day: string
          device_id: string
          score: number
          slot: number
        }
        ComputedFields: never
        Insert: {
          day: string
          device_id: string
          score: number
          slot: number
        }
        Update: {
          day?: string
          device_id?: string
          score?: number
          slot?: number
        }
        Relationships: [
          {
            foreignKeyName: "monthly_rounds_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "monthly_players"
            referencedColumns: ["device_id"]
          },
        ]
      }
      player_scores: {
        Row: {
          country: string
          device_id: string
          played: number
          updated_at: string
          wins: number
          write_token_hash: string | null
        }
        ComputedFields: never
        Insert: {
          country: string
          device_id: string
          played?: number
          updated_at?: string
          wins?: number
          write_token_hash?: string | null
        }
        Update: {
          country?: string
          device_id?: string
          played?: number
          updated_at?: string
          wins?: number
          write_token_hash?: string | null
        }
        Relationships: []
      }
      word_ad_devices: {
        Row: {
          device_id: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          device_id: string
          token_hash: string
        }
        Update: {
          device_id?: string
          token_hash?: string
        }
        Relationships: []
      }
      word_ad_diagnostics: {
        Row: {
          device_id: string
          event: string
          is_test: boolean
          occurred_at: string
          platform: string
          reason: string
          received_at: string
          round_id: string
        }
        ComputedFields: never
        Insert: {
          device_id: string
          event: string
          is_test: boolean
          occurred_at: string
          platform: string
          reason: string
          received_at?: string
          round_id: string
        }
        Update: {
          device_id?: string
          event?: string
          is_test?: boolean
          occurred_at?: string
          platform?: string
          reason?: string
          received_at?: string
          round_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "word_ad_diagnostics_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "word_ad_devices"
            referencedColumns: ["device_id"]
          },
        ]
      }
      word_ad_displays: {
        Row: {
          device_id: string
          displayed_at: string
          is_test: boolean
          platform: string
          received_at: string
          round_id: string
        }
        ComputedFields: never
        Insert: {
          device_id: string
          displayed_at: string
          is_test: boolean
          platform: string
          received_at?: string
          round_id: string
        }
        Update: {
          device_id?: string
          displayed_at?: string
          is_test?: boolean
          platform?: string
          received_at?: string
          round_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "word_ad_displays_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "word_ad_devices"
            referencedColumns: ["device_id"]
          },
        ]
      }
      word_board_calls: {
        Row: {
          action: string
          called_at: string
          device_id: string
          id: number
          platform: string
        }
        ComputedFields: never
        Insert: {
          action: string
          called_at?: string
          device_id: string
          id?: never
          platform: string
        }
        Update: {
          action?: string
          called_at?: string
          device_id?: string
          id?: never
          platform?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      country_monthly_rank: {
        Args: {
          p_country: string
          p_device: string
          p_month: string
          p_platform: string
          p_rounds?: Json
          p_token: string
        }
        Returns: Json
      }
      friends_action: {
        Args: {
          p_action: string
          p_code?: string
          p_completed?: number
          p_day?: string
          p_device: string
          p_hcp?: number
          p_name?: string
          p_target?: string
          p_token: string
        }
        Returns: Json
      }
      friends_daily_action: {
        Args: {
          p_action: string
          p_code?: string
          p_completed?: number
          p_day?: string
          p_device: string
          p_hcp?: number
          p_name?: string
          p_results?: Json
          p_target?: string
          p_token: string
        }
        Returns: Json
      }
      friends_monthly_board: {
        Args: {
          p_device: string
          p_month: string
          p_today?: string
          p_token: string
        }
        Returns: Json
      }
      friends_search: {
        Args: { p_device: string; p_query: string; p_token: string }
        Returns: Json
      }
      friends_set_search_name: {
        Args: {
          p_custom: boolean
          p_device: string
          p_name: string
          p_token: string
        }
        Returns: Json
      }
      game_backup: {
        Args: {
          p_device: string
          p_platform: string
          p_recovery: string
          p_save: Json
          p_token: string
        }
        Returns: Json
      }
      game_backup_read: {
        Args: { p_device: string; p_platform: string; p_token: string }
        Returns: Json
      }
      game_restore: {
        Args: {
          p_device: string
          p_platform: string
          p_recovery: string
          p_token: string
        }
        Returns: Json
      }
      global_monthly_board: {
        Args: {
          p_action?: string
          p_country?: string
          p_device: string
          p_month: string
          p_name?: string
          p_platform?: string
          p_rounds?: Json
          p_today?: string
          p_token: string
        }
        Returns: Json
      }
      hunt_language_monthly_board: {
        Args: {
          p_device: string
          p_language: string
          p_month: string
          p_scope: string
          p_today: string
          p_token: string
        }
        Returns: Json
      }
      hunt_language_supported: {
        Args: { p_language: string }
        Returns: boolean
      }
      hunt_monthly_board: {
        Args: {
          p_device: string
          p_month: string
          p_scope: string
          p_today: string
          p_token: string
        }
        Returns: Json
      }
      hunt_restore_move: {
        Args: { p_source: string; p_target: string }
        Returns: undefined
      }
      hunt_submit: {
        Args: {
          p_device: string
          p_platform: string
          p_results: Json
          p_token: string
        }
        Returns: Json
      }
      mini_friend_submit: {
        Args: {
          p_device: string
          p_platform: string
          p_results: Json
          p_token: string
        }
        Returns: Json
      }
      mini_monthly_board: {
        Args: {
          p_device: string
          p_language: string
          p_month: string
          p_platform: string
          p_scope: string
          p_today: string
          p_token: string
        }
        Returns: Json
      }
      mini_submit: {
        Args: {
          p_device: string
          p_platform: string
          p_results: Json
          p_token: string
        }
        Returns: Json
      }
      monthly_board: {
        Args: {
          p_action?: string
          p_country: string
          p_device: string
          p_month: string
          p_name?: string
          p_platform?: string
          p_rounds?: Json
          p_token: string
        }
        Returns: Json
      }
      monthly_hcp_percentile: {
        Args: { p_average: number; p_others: number[] }
        Returns: number
      }
      new_friend_code: { Args: Record<PropertyKey, never>; Returns: string }
      submit_score:
        | {
            Args: {
              p_country: string
              p_device: string
              p_played: number
              p_wins: number
            }
            Returns: Json
          }
        | {
            Args: {
              p_country: string
              p_device: string
              p_played: number
              p_token: string
              p_wins: number
            }
            Returns: Json
          }
      word_admin_daily_stats: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      word_record_ad_diagnostic: {
        Args: {
          p_device: string
          p_event: string
          p_occurred_at: string
          p_platform: string
          p_reason: string
          p_round: string
          p_test: boolean
          p_token: string
        }
        Returns: boolean
      }
      word_record_ad_display: {
        Args: {
          p_device: string
          p_displayed_at: string
          p_platform: string
          p_round: string
          p_test: boolean
          p_token: string
        }
        Returns: boolean
      }
      word_register_open: {
        Args: {
          p_country: string
          p_device: string
          p_platform: string
          p_token: string
        }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
