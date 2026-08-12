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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      ai_prediction_logs: {
        Row: {
          confidence: number | null
          context: Json
          created_at: string
          error_message: string | null
          id: string
          model_version: string | null
          prediction: Json
          prediction_type: string
          review_outcome: string | null
          reviewed_at: string | null
          reviewer_id: string | null
          status: string
          user_id: string
        }
        Insert: {
          confidence?: number | null
          context?: Json
          created_at?: string
          error_message?: string | null
          id?: string
          model_version?: string | null
          prediction?: Json
          prediction_type: string
          review_outcome?: string | null
          reviewed_at?: string | null
          reviewer_id?: string | null
          status?: string
          user_id: string
        }
        Update: {
          confidence?: number | null
          context?: Json
          created_at?: string
          error_message?: string | null
          id?: string
          model_version?: string | null
          prediction?: Json
          prediction_type?: string
          review_outcome?: string | null
          reviewed_at?: string | null
          reviewer_id?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      complaints: {
        Row: {
          accused_id: string
          complainant_id: string
          created_at: string
          id: string
          points_deducted: number | null
          reason: string
          resolution: string | null
          status: string
          transaction_id: string | null
        }
        Insert: {
          accused_id: string
          complainant_id: string
          created_at?: string
          id?: string
          points_deducted?: number | null
          reason: string
          resolution?: string | null
          status?: string
          transaction_id?: string | null
        }
        Update: {
          accused_id?: string
          complainant_id?: string
          created_at?: string
          id?: string
          points_deducted?: number | null
          reason?: string
          resolution?: string | null
          status?: string
          transaction_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "complaints_accused_id_fkey"
            columns: ["accused_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "complaints_complainant_id_fkey"
            columns: ["complainant_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "complaints_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_score_events: {
        Row: {
          balance_after: number | null
          created_at: string
          delta: number
          event_key: string
          id: string
          metadata: Json
          source: string
          source_id: string | null
          user_id: string
        }
        Insert: {
          balance_after?: number | null
          created_at?: string
          delta: number
          event_key: string
          id?: string
          metadata?: Json
          source: string
          source_id?: string | null
          user_id: string
        }
        Update: {
          balance_after?: number | null
          created_at?: string
          delta?: number
          event_key?: string
          id?: string
          metadata?: Json
          source?: string
          source_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      credit_score_rules: {
        Row: {
          id: boolean
          penalty_default_points: number
          reward_fixed_points: number
          reward_mode: string
          reward_per_ton_points: number
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: boolean
          penalty_default_points?: number
          reward_fixed_points?: number
          reward_mode?: string
          reward_per_ton_points?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: boolean
          penalty_default_points?: number
          reward_fixed_points?: number
          reward_mode?: string
          reward_per_ton_points?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      fraud_reports: {
        Row: {
          created_at: string
          details: string | null
          id: string
          penalty_points: number | null
          reason: string
          reported_user_id: string
          reporter_user_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          details?: string | null
          id?: string
          penalty_points?: number | null
          reason: string
          reported_user_id: string
          reporter_user_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          details?: string | null
          id?: string
          penalty_points?: number | null
          reason?: string
          reported_user_id?: string
          reporter_user_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      industry_profiles: {
        Row: {
          address: string | null
          company_name: string
          created_at: string
          id: string
          industry_type: string | null
          lat: number | null
          lng: number | null
          monthly_requirement: number
          price_offered_per_ton: number
          user_id: string
        }
        Insert: {
          address?: string | null
          company_name: string
          created_at?: string
          id?: string
          industry_type?: string | null
          lat?: number | null
          lng?: number | null
          monthly_requirement?: number
          price_offered_per_ton?: number
          user_id: string
        }
        Update: {
          address?: string | null
          company_name?: string
          created_at?: string
          id?: string
          industry_type?: string | null
          lat?: number | null
          lng?: number | null
          monthly_requirement?: number
          price_offered_per_ton?: number
          user_id?: string
        }
        Relationships: []
      }
      ngo_campaigns: {
        Row: {
          created_at: string
          description: string | null
          end_date: string | null
          id: string
          name: string
          ngo_id: string
          start_date: string | null
          status: string
          target_farmers: number
          target_tons: number
          target_villages: string[]
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          name: string
          ngo_id: string
          start_date?: string | null
          status?: string
          target_farmers?: number
          target_tons?: number
          target_villages?: string[]
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          name?: string
          ngo_id?: string
          start_date?: string | null
          status?: string
          target_farmers?: number
          target_tons?: number
          target_villages?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          message: string
          read: boolean
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          read?: boolean
          type?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          read?: boolean
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      burning_incidents: {
        Row: {
          created_at: string
          id: string
          incident_date: string
          notes: string | null
          panchayat_id: string
          severity: string
          status: string
          updated_at: string
          village: string
        }
        Insert: {
          created_at?: string
          id?: string
          incident_date?: string
          notes?: string | null
          panchayat_id: string
          severity?: string
          status?: string
          updated_at?: string
          village: string
        }
        Update: {
          created_at?: string
          id?: string
          incident_date?: string
          notes?: string | null
          panchayat_id?: string
          severity?: string
          status?: string
          updated_at?: string
          village?: string
        }
        Relationships: []
      }
      panchayat_awareness_programs: {
        Row: {
          attendees: number
          created_at: string
          id: string
          notes: string | null
          panchayat_id: string
          program_date: string | null
          status: string
          title: string
          updated_at: string
          village: string
        }
        Insert: {
          attendees?: number
          created_at?: string
          id?: string
          notes?: string | null
          panchayat_id: string
          program_date?: string | null
          status?: string
          title: string
          updated_at?: string
          village: string
        }
        Update: {
          attendees?: number
          created_at?: string
          id?: string
          notes?: string | null
          panchayat_id?: string
          program_date?: string | null
          status?: string
          title?: string
          updated_at?: string
          village?: string
        }
        Relationships: []
      }
      panchayat_collection_drives: {
        Row: {
          collected_tons: number
          created_at: string
          id: string
          name: string
          notes: string | null
          panchayat_id: string
          scheduled_date: string | null
          status: string
          target_tons: number
          updated_at: string
          village: string
        }
        Insert: {
          collected_tons?: number
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          panchayat_id: string
          scheduled_date?: string | null
          status?: string
          target_tons?: number
          updated_at?: string
          village: string
        }
        Update: {
          collected_tons?: number
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          panchayat_id?: string
          scheduled_date?: string | null
          status?: string
          target_tons?: number
          updated_at?: string
          village?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          address: string | null
          approved: boolean
          credit_score: number
          created_at: string
          email: string | null
          id: string
          land_size: number | null
          lat: number | null
          lng: number | null
          name: string
          phone: string | null
          updated_at: string
          user_id: string
          village: string | null
        }
        Insert: {
          address?: string | null
          approved?: boolean
          credit_score?: number
          created_at?: string
          email?: string | null
          id?: string
          land_size?: number | null
          lat?: number | null
          lng?: number | null
          name?: string
          phone?: string | null
          updated_at?: string
          user_id: string
          village?: string | null
        }
        Update: {
          address?: string | null
          approved?: boolean
          credit_score?: number
          created_at?: string
          email?: string | null
          id?: string
          land_size?: number | null
          lat?: number | null
          lng?: number | null
          name?: string
          phone?: string | null
          updated_at?: string
          user_id?: string
          village?: string | null
        }
        Relationships: []
      }
      residue_listings: {
        Row: {
          address: string | null
          adjusted_price_per_ton: number
          ai_confidence: number | null
          base_price_per_ton: number
          created_at: string
          crop_type: string
          farmer_id: string
          id: string
          image_url: string | null
          lat: number | null
          lng: number | null
          moisture_level: number | null
          quality_grade: string | null
          quantity: number
          status: string
          total_value: number
        }
        Insert: {
          address?: string | null
          adjusted_price_per_ton: number
          ai_confidence?: number | null
          base_price_per_ton: number
          created_at?: string
          crop_type: string
          farmer_id: string
          id?: string
          image_url?: string | null
          lat?: number | null
          lng?: number | null
          moisture_level?: number | null
          quality_grade?: string | null
          quantity: number
          status?: string
          total_value: number
        }
        Update: {
          address?: string | null
          adjusted_price_per_ton?: number
          ai_confidence?: number | null
          base_price_per_ton?: number
          created_at?: string
          crop_type?: string
          farmer_id?: string
          id?: string
          image_url?: string | null
          lat?: number | null
          lng?: number | null
          moisture_level?: number | null
          quality_grade?: string | null
          quantity?: number
          status?: string
          total_value?: number
        }
        Relationships: []
      }
      transactions: {
        Row: {
          carbon_saved: number | null
          cluster_eligible: boolean | null
          created_at: string
          credit_points: number | null
          crop_type: string
          farmer_id: string
          id: string
          industry_id: string
          listing_id: string | null
          net_profit: number | null
          pickup_date: string | null
          price_per_ton: number
          quantity: number
          status: string
          total_value: number
          transport_cost: number | null
          transport_distance: number | null
          transport_savings: number | null
        }
        Insert: {
          carbon_saved?: number | null
          cluster_eligible?: boolean | null
          created_at?: string
          credit_points?: number | null
          crop_type: string
          farmer_id: string
          id?: string
          industry_id: string
          listing_id?: string | null
          net_profit?: number | null
          pickup_date?: string | null
          price_per_ton: number
          quantity: number
          status?: string
          total_value: number
          transport_cost?: number | null
          transport_distance?: number | null
          transport_savings?: number | null
        }
        Update: {
          carbon_saved?: number | null
          cluster_eligible?: boolean | null
          created_at?: string
          credit_points?: number | null
          crop_type?: string
          farmer_id?: string
          id?: string
          industry_id?: string
          listing_id?: string | null
          net_profit?: number | null
          pickup_date?: string | null
          price_per_ton?: number
          quantity?: number
          status?: string
          total_value?: number
          transport_cost?: number | null
          transport_distance?: number | null
          transport_savings?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "transactions_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "residue_listings"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_stats: {
        Row: {
          created_at: string
          current_streak: number
          id: string
          last_activity_date: string | null
          longest_streak: number
          total_co2_saved: number
          total_points: number
          total_transactions: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          current_streak?: number
          id?: string
          last_activity_date?: string | null
          longest_streak?: number
          total_co2_saved?: number
          total_points?: number
          total_transactions?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_streak?: number
          id?: string
          last_activity_date?: string | null
          longest_streak?: number
          total_co2_saved?: number
          total_points?: number
          total_transactions?: number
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
      apply_credit_score_delta: {
        Args: {
          p_delta: number
          p_event_key: string
          p_metadata?: Json
          p_source: string
          p_source_id: string | null
          p_user_id: string
        }
        Returns: number
      }
      get_public_stats: { Args: never; Returns: Json }
      get_ngo_village_intelligence: {
        Args: Record<PropertyKey, never>
        Returns: {
          active_farmers: number
          adopted_farmers: number
          avg_lat: number | null
          avg_lng: number | null
          burning_risk: number
          co2_avoided: number
          completed_tons: number
          crop_types: string[]
          farmers: number
          intervention_priority: string
          latest_activity: string | null
          residue_available: number
          residue_submissions: number
          village: string
        }[]
      }
      get_panchayat_village_operations: {
        Args: Record<PropertyKey, never>
        Returns: {
          active_drives: number
          avg_lat: number | null
          avg_lng: number | null
          awareness_programs: number
          burning_incidents: number
          burning_risk: number
          collection_progress: number
          completed_tons: number
          farmers: number
          latest_activity: string | null
          open_incidents: number
          residue_available: number
          village: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "farmer" | "ngo" | "panchayat" | "industry" | "admin"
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
      app_role: ["farmer", "ngo", "panchayat", "industry", "admin"],
    },
  },
} as const
