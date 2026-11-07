export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      brands: {
        Row: {
          archived_at: string | null;
          created_at: string;
          id: string;
          logo_path: string | null;
          name: string;
          slug: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          id?: string;
          logo_path?: string | null;
          name: string;
          slug: string;
          updated_at?: string;
        };
        Update: {
          archived_at?: string | null;
          created_at?: string;
          id?: string;
          logo_path?: string | null;
          name?: string;
          slug?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          archived_at: string | null;
          created_at: string;
          id: string;
          is_active: boolean;
          name: string;
          parent_id: string | null;
          slug: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name: string;
          parent_id?: string | null;
          slug: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          archived_at?: string | null;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          parent_id?: string | null;
          slug?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'categories_parent_id_fkey';
            columns: ['parent_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          },
        ];
      };
      collection_items: {
        Row: {
          collection_id: string;
          created_at: string;
          id: string;
          product_id: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          collection_id: string;
          created_at?: string;
          id?: string;
          product_id: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          collection_id?: string;
          created_at?: string;
          id?: string;
          product_id?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'collection_items_collection_id_fkey';
            columns: ['collection_id'];
            isOneToOne: false;
            referencedRelation: 'collections';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'collection_items_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
        ];
      };
      collections: {
        Row: {
          archived_at: string | null;
          created_at: string;
          id: string;
          kind: Database['public']['Enums']['collection_kind'];
          name: string;
          publish_at: string | null;
          rules: Json | null;
          slug: string;
          status: Database['public']['Enums']['content_status'];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          id?: string;
          kind?: Database['public']['Enums']['collection_kind'];
          name: string;
          publish_at?: string | null;
          rules?: Json | null;
          slug: string;
          status?: Database['public']['Enums']['content_status'];
          updated_at?: string;
        };
        Update: {
          archived_at?: string | null;
          created_at?: string;
          id?: string;
          kind?: Database['public']['Enums']['collection_kind'];
          name?: string;
          publish_at?: string | null;
          rules?: Json | null;
          slug?: string;
          status?: Database['public']['Enums']['content_status'];
          updated_at?: string;
        };
        Relationships: [];
      };
      product_categories: {
        Row: {
          category_id: string;
          created_at: string;
          id: string;
          product_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          category_id: string;
          created_at?: string;
          id?: string;
          product_id: string;
          updated_at?: string;
        };
        Update: {
          category_id?: string;
          created_at?: string;
          id?: string;
          product_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'product_categories_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'product_categories_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
        ];
      };
      product_media: {
        Row: {
          alt: string;
          created_at: string;
          id: string;
          product_id: string;
          sort_order: number;
          storage_path: string;
          updated_at: string;
          variant_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt: string;
          created_at?: string;
          id?: string;
          product_id: string;
          sort_order?: number;
          storage_path: string;
          updated_at?: string;
          variant_id?: string | null;
        };
        Update: {
          alt?: string;
          created_at?: string;
          id?: string;
          product_id?: string;
          sort_order?: number;
          storage_path?: string;
          updated_at?: string;
          variant_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'product_media_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'product_media_variant_id_fkey';
            columns: ['variant_id'];
            isOneToOne: false;
            referencedRelation: 'product_variants';
            referencedColumns: ['id'];
          },
        ];
      };
      product_variants: {
        Row: {
          archived_at: string | null;
          colour: string | null;
          compare_at_pesewas: number | null;
          created_at: string;
          currency: string;
          height_cm: number | null;
          id: string;
          length_cm: number | null;
          price_pesewas: number;
          product_id: string;
          sku: string;
          stock_on_hand: number;
          stock_reserved: number;
          updated_at: string;
          weight_grams: number | null;
          width_cm: number | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          colour?: string | null;
          compare_at_pesewas?: number | null;
          created_at?: string;
          currency?: string;
          height_cm?: number | null;
          id?: string;
          length_cm?: number | null;
          price_pesewas: number;
          product_id: string;
          sku: string;
          stock_on_hand?: number;
          stock_reserved?: number;
          updated_at?: string;
          weight_grams?: number | null;
          width_cm?: number | null;
        };
        Update: {
          archived_at?: string | null;
          colour?: string | null;
          compare_at_pesewas?: number | null;
          created_at?: string;
          currency?: string;
          height_cm?: number | null;
          id?: string;
          length_cm?: number | null;
          price_pesewas?: number;
          product_id?: string;
          sku?: string;
          stock_on_hand?: number;
          stock_reserved?: number;
          updated_at?: string;
          weight_grams?: number | null;
          width_cm?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'product_variants_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
        ];
      };
      products: {
        Row: {
          age_max_months: number | null;
          age_min_months: number | null;
          archived_at: string | null;
          assembly_required: boolean;
          battery_voltage: number | null;
          brand_id: string | null;
          charge_time_hours: number | null;
          created_at: string;
          description: Json | null;
          featured: boolean;
          id: string;
          max_rider_weight_kg: number | null;
          name: string;
          publish_at: string | null;
          safety_notes: string | null;
          search: unknown;
          slug: string;
          specs: NonNullable<Json>;
          status: Database['public']['Enums']['content_status'];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          age_max_months?: number | null;
          age_min_months?: number | null;
          archived_at?: string | null;
          assembly_required?: boolean;
          battery_voltage?: number | null;
          brand_id?: string | null;
          charge_time_hours?: number | null;
          created_at?: string;
          description?: Json | null;
          featured?: boolean;
          id?: string;
          max_rider_weight_kg?: number | null;
          name: string;
          publish_at?: string | null;
          safety_notes?: string | null;
          search?: never;
          slug: string;
          specs?: NonNullable<Json>;
          status?: Database['public']['Enums']['content_status'];
          updated_at?: string;
        };
        Update: {
          age_max_months?: number | null;
          age_min_months?: number | null;
          archived_at?: string | null;
          assembly_required?: boolean;
          battery_voltage?: number | null;
          brand_id?: string | null;
          charge_time_hours?: number | null;
          created_at?: string;
          description?: Json | null;
          featured?: boolean;
          id?: string;
          max_rider_weight_kg?: number | null;
          name?: string;
          publish_at?: string | null;
          safety_notes?: string | null;
          search?: never;
          slug?: string;
          specs?: NonNullable<Json>;
          status?: Database['public']['Enums']['content_status'];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'products_brand_id_fkey';
            columns: ['brand_id'];
            isOneToOne: false;
            referencedRelation: 'brands';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          email: string | null;
          expo_push_token: string | null;
          full_name: string | null;
          id: string;
          marketing_opt_in: boolean;
          phone: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email?: string | null;
          expo_push_token?: string | null;
          full_name?: string | null;
          id: string;
          marketing_opt_in?: boolean;
          phone?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          email?: string | null;
          expo_push_token?: string | null;
          full_name?: string | null;
          id?: string;
          marketing_opt_in?: boolean;
          phone?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      reviews: {
        Row: {
          body: string | null;
          created_at: string;
          id: string;
          product_id: string;
          rating: number;
          status: Database['public']['Enums']['review_status'];
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body?: string | null;
          created_at?: string;
          id?: string;
          product_id: string;
          rating: number;
          status?: Database['public']['Enums']['review_status'];
          updated_at?: string;
          user_id: string;
        };
        Update: {
          body?: string | null;
          created_at?: string;
          id?: string;
          product_id?: string;
          rating?: number;
          status?: Database['public']['Enums']['review_status'];
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'reviews_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
        ];
      };
      staff_roles: {
        Row: {
          created_at: string;
          id: string;
          role: Database['public']['Enums']['staff_role'];
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          role: Database['public']['Enums']['staff_role'];
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          role?: Database['public']['Enums']['staff_role'];
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      wishlists: {
        Row: {
          created_at: string;
          id: string;
          product_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          product_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          product_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'wishlists_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      can: { Args: { wanted: Database['public']['Enums']['staff_role'] }; Returns: boolean };
      has_role: { Args: { wanted: Database['public']['Enums']['staff_role'] }; Returns: boolean };
      is_staff: { Args: Record<PropertyKey, never>; Returns: boolean };
      mfa_ok: { Args: Record<PropertyKey, never>; Returns: boolean };
    };
    Enums: {
      collection_kind: 'manual' | 'rule';
      content_status: 'draft' | 'scheduled' | 'published' | 'archived';
      order_status:
        | 'pending_payment'
        | 'paid'
        | 'payment_failed'
        | 'on_hold'
        | 'packing'
        | 'ready_for_dispatch'
        | 'out_for_delivery'
        | 'delivered'
        | 'delivery_failed'
        | 'cancelled'
        | 'refunded';
      review_status: 'pending' | 'approved' | 'rejected';
      staff_role: 'admin' | 'catalogue_manager' | 'content_editor' | 'fulfilment' | 'support';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      collection_kind: ['manual', 'rule'],
      content_status: ['draft', 'scheduled', 'published', 'archived'],
      order_status: [
        'pending_payment',
        'paid',
        'payment_failed',
        'on_hold',
        'packing',
        'ready_for_dispatch',
        'out_for_delivery',
        'delivered',
        'delivery_failed',
        'cancelled',
        'refunded',
      ],
      review_status: ['pending', 'approved', 'rejected'],
      staff_role: ['admin', 'catalogue_manager', 'content_editor', 'fulfilment', 'support'],
    },
  },
} as const;
