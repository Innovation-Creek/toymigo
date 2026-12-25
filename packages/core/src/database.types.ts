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
      addresses: {
        Row: {
          archived_at: string | null;
          city: string;
          created_at: string;
          ghanapost_gps: string | null;
          id: string;
          is_default: boolean;
          label: string | null;
          landmark: string | null;
          lat: number | null;
          line1: string;
          lng: number | null;
          recipient_name: string;
          recipient_phone: string;
          region: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          city: string;
          created_at?: string;
          ghanapost_gps?: string | null;
          id?: string;
          is_default?: boolean;
          label?: string | null;
          landmark?: string | null;
          lat?: number | null;
          line1: string;
          lng?: number | null;
          recipient_name: string;
          recipient_phone: string;
          region: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          archived_at?: string | null;
          city?: string;
          created_at?: string;
          ghanapost_gps?: string | null;
          id?: string;
          is_default?: boolean;
          label?: string | null;
          landmark?: string | null;
          lat?: number | null;
          line1?: string;
          lng?: number | null;
          recipient_name?: string;
          recipient_phone?: string;
          region?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      announcements: {
        Row: {
          created_at: string;
          ends_at: string | null;
          id: string;
          link_url: string | null;
          message: string;
          starts_at: string | null;
          status: Database['public']['Enums']['content_status'];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          ends_at?: string | null;
          id?: string;
          link_url?: string | null;
          message: string;
          starts_at?: string | null;
          status?: Database['public']['Enums']['content_status'];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          ends_at?: string | null;
          id?: string;
          link_url?: string | null;
          message?: string;
          starts_at?: string | null;
          status?: Database['public']['Enums']['content_status'];
          updated_at?: string;
        };
        Relationships: [];
      };
      assistant_conversations: {
        Row: {
          channel: string;
          conversation_key: string;
          created_at: string;
          turns: NonNullable<Json>;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          channel: string;
          conversation_key: string;
          created_at?: string;
          turns?: NonNullable<Json>;
          updated_at?: string;
        };
        Update: {
          channel?: string;
          conversation_key?: string;
          created_at?: string;
          turns?: NonNullable<Json>;
          updated_at?: string;
        };
        Relationships: [];
      };
      assistant_usage: {
        Row: {
          created_at: string;
          day: string;
          messages: number;
          subject: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          day?: string;
          messages?: number;
          subject: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          day?: string;
          messages?: number;
          subject?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      audit_log: {
        Row: {
          actor_id: string | null;
          changes: NonNullable<Json>;
          created_at: string;
          id: string;
          operation: string;
          row_id: string | null;
          table_name: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          actor_id?: string | null;
          changes: NonNullable<Json>;
          created_at?: string;
          id?: string;
          operation: string;
          row_id?: string | null;
          table_name: string;
          updated_at?: string;
        };
        Update: {
          actor_id?: string | null;
          changes?: NonNullable<Json>;
          created_at?: string;
          id?: string;
          operation?: string;
          row_id?: string | null;
          table_name?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      banners: {
        Row: {
          alt: string | null;
          created_at: string;
          ends_at: string | null;
          id: string;
          image_desktop_path: string | null;
          image_mobile_path: string;
          link_url: string | null;
          placement: string;
          sort_order: number;
          starts_at: string | null;
          status: Database['public']['Enums']['content_status'];
          title: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          alt?: string | null;
          created_at?: string;
          ends_at?: string | null;
          id?: string;
          image_desktop_path?: string | null;
          image_mobile_path: string;
          link_url?: string | null;
          placement: string;
          sort_order?: number;
          starts_at?: string | null;
          status?: Database['public']['Enums']['content_status'];
          title?: string | null;
          updated_at?: string;
        };
        Update: {
          alt?: string | null;
          created_at?: string;
          ends_at?: string | null;
          id?: string;
          image_desktop_path?: string | null;
          image_mobile_path?: string;
          link_url?: string | null;
          placement?: string;
          sort_order?: number;
          starts_at?: string | null;
          status?: Database['public']['Enums']['content_status'];
          title?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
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
      carrier_rates: {
        Row: {
          carrier_code: string;
          created_at: string;
          est_days_max: number;
          est_days_min: number;
          fee_pesewas: number;
          id: string;
          max_longest_side_cm: number | null;
          max_weight_g: number;
          min_weight_g: number;
          region: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          carrier_code: string;
          created_at?: string;
          est_days_max: number;
          est_days_min: number;
          fee_pesewas: number;
          id?: string;
          max_longest_side_cm?: number | null;
          max_weight_g: number;
          min_weight_g?: number;
          region: string;
          updated_at?: string;
        };
        Update: {
          carrier_code?: string;
          created_at?: string;
          est_days_max?: number;
          est_days_min?: number;
          fee_pesewas?: number;
          id?: string;
          max_longest_side_cm?: number | null;
          max_weight_g?: number;
          min_weight_g?: number;
          region?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'carrier_rates_carrier_code_fkey';
            columns: ['carrier_code'];
            isOneToOne: false;
            referencedRelation: 'carriers';
            referencedColumns: ['code'];
          },
        ];
      };
      carriers: {
        Row: {
          booking_mode: Database['public']['Enums']['booking_mode'];
          code: string;
          created_at: string;
          id: string;
          is_active: boolean;
          name: string;
          tracking_url_template: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          booking_mode: Database['public']['Enums']['booking_mode'];
          code: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name: string;
          tracking_url_template?: string | null;
          updated_at?: string;
        };
        Update: {
          booking_mode?: Database['public']['Enums']['booking_mode'];
          code?: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          tracking_url_template?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      cart_items: {
        Row: {
          cart_id: string;
          created_at: string;
          id: string;
          quantity: number;
          updated_at: string;
          variant_id: string;
        };
        ComputedFields: never;
        Insert: {
          cart_id: string;
          created_at?: string;
          id?: string;
          quantity: number;
          updated_at?: string;
          variant_id: string;
        };
        Update: {
          cart_id?: string;
          created_at?: string;
          id?: string;
          quantity?: number;
          updated_at?: string;
          variant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'cart_items_cart_id_fkey';
            columns: ['cart_id'];
            isOneToOne: false;
            referencedRelation: 'carts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'cart_items_variant_id_fkey';
            columns: ['variant_id'];
            isOneToOne: false;
            referencedRelation: 'product_variants';
            referencedColumns: ['id'];
          },
        ];
      };
      carts: {
        Row: {
          created_at: string;
          id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          updated_at?: string;
          user_id?: string;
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
      content_revisions: {
        Row: {
          created_at: string;
          created_by: string | null;
          entity_id: string;
          entity_type: string;
          id: string;
          snapshot: NonNullable<Json>;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          entity_id: string;
          entity_type: string;
          id?: string;
          snapshot: NonNullable<Json>;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          entity_id?: string;
          entity_type?: string;
          id?: string;
          snapshot?: NonNullable<Json>;
          updated_at?: string;
        };
        Relationships: [];
      };
      deliveries: {
        Row: {
          actual_cost_pesewas: number | null;
          booked_at: string | null;
          booked_by: string | null;
          carrier_code: string;
          courier_name: string | null;
          courier_phone: string | null;
          created_at: string;
          eta: string | null;
          external_id: string | null;
          id: string;
          order_id: string;
          quote_pesewas: number | null;
          status: Database['public']['Enums']['delivery_status'];
          tracking_url: string | null;
          updated_at: string;
          vehicle: string | null;
          waybill_number: string | null;
        };
        ComputedFields: never;
        Insert: {
          actual_cost_pesewas?: number | null;
          booked_at?: string | null;
          booked_by?: string | null;
          carrier_code: string;
          courier_name?: string | null;
          courier_phone?: string | null;
          created_at?: string;
          eta?: string | null;
          external_id?: string | null;
          id?: string;
          order_id: string;
          quote_pesewas?: number | null;
          status?: Database['public']['Enums']['delivery_status'];
          tracking_url?: string | null;
          updated_at?: string;
          vehicle?: string | null;
          waybill_number?: string | null;
        };
        Update: {
          actual_cost_pesewas?: number | null;
          booked_at?: string | null;
          booked_by?: string | null;
          carrier_code?: string;
          courier_name?: string | null;
          courier_phone?: string | null;
          created_at?: string;
          eta?: string | null;
          external_id?: string | null;
          id?: string;
          order_id?: string;
          quote_pesewas?: number | null;
          status?: Database['public']['Enums']['delivery_status'];
          tracking_url?: string | null;
          updated_at?: string;
          vehicle?: string | null;
          waybill_number?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'deliveries_carrier_code_fkey';
            columns: ['carrier_code'];
            isOneToOne: false;
            referencedRelation: 'carriers';
            referencedColumns: ['code'];
          },
          {
            foreignKeyName: 'deliveries_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: true;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
        ];
      };
      delivery_zones: {
        Row: {
          carrier_code: string;
          created_at: string;
          id: string;
          is_active: boolean;
          name: string;
          polygon: NonNullable<Json>;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          carrier_code: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name: string;
          polygon: NonNullable<Json>;
          updated_at?: string;
        };
        Update: {
          carrier_code?: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          polygon?: NonNullable<Json>;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'delivery_zones_carrier_code_fkey';
            columns: ['carrier_code'];
            isOneToOne: false;
            referencedRelation: 'carriers';
            referencedColumns: ['code'];
          },
        ];
      };
      faqs: {
        Row: {
          answer: string;
          created_at: string;
          group_name: string;
          id: string;
          is_active: boolean;
          question: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          answer: string;
          created_at?: string;
          group_name: string;
          id?: string;
          is_active?: boolean;
          question: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          answer?: string;
          created_at?: string;
          group_name?: string;
          id?: string;
          is_active?: boolean;
          question?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      home_sections: {
        Row: {
          config: NonNullable<Json>;
          created_at: string;
          id: string;
          kind: Database['public']['Enums']['home_section_kind'];
          sort_order: number;
          status: Database['public']['Enums']['content_status'];
          title: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          config?: NonNullable<Json>;
          created_at?: string;
          id?: string;
          kind: Database['public']['Enums']['home_section_kind'];
          sort_order?: number;
          status?: Database['public']['Enums']['content_status'];
          title?: string | null;
          updated_at?: string;
        };
        Update: {
          config?: NonNullable<Json>;
          created_at?: string;
          id?: string;
          kind?: Database['public']['Enums']['home_section_kind'];
          sort_order?: number;
          status?: Database['public']['Enums']['content_status'];
          title?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      inventory_movements: {
        Row: {
          created_at: string;
          created_by: string | null;
          id: string;
          note: string | null;
          order_id: string | null;
          quantity: number;
          reason: Database['public']['Enums']['inventory_reason'];
          updated_at: string;
          variant_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          note?: string | null;
          order_id?: string | null;
          quantity: number;
          reason: Database['public']['Enums']['inventory_reason'];
          updated_at?: string;
          variant_id: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          note?: string | null;
          order_id?: string | null;
          quantity?: number;
          reason?: Database['public']['Enums']['inventory_reason'];
          updated_at?: string;
          variant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'inventory_movements_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'inventory_movements_variant_id_fkey';
            columns: ['variant_id'];
            isOneToOne: false;
            referencedRelation: 'product_variants';
            referencedColumns: ['id'];
          },
        ];
      };
      notifications: {
        Row: {
          attempts: number;
          body: string;
          channel: Database['public']['Enums']['notification_channel'];
          created_at: string;
          data: NonNullable<Json>;
          error: string | null;
          id: string;
          kind: string;
          read_at: string | null;
          sent_at: string | null;
          status: Database['public']['Enums']['notification_status'];
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          attempts?: number;
          body: string;
          channel?: Database['public']['Enums']['notification_channel'];
          created_at?: string;
          data?: NonNullable<Json>;
          error?: string | null;
          id?: string;
          kind: string;
          read_at?: string | null;
          sent_at?: string | null;
          status?: Database['public']['Enums']['notification_status'];
          title: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          attempts?: number;
          body?: string;
          channel?: Database['public']['Enums']['notification_channel'];
          created_at?: string;
          data?: NonNullable<Json>;
          error?: string | null;
          id?: string;
          kind?: string;
          read_at?: string | null;
          sent_at?: string | null;
          status?: Database['public']['Enums']['notification_status'];
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      order_events: {
        Row: {
          actor_id: string | null;
          created_at: string;
          from_status: Database['public']['Enums']['order_status'] | null;
          id: string;
          note: string | null;
          order_id: string;
          to_status: Database['public']['Enums']['order_status'];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          actor_id?: string | null;
          created_at?: string;
          from_status?: Database['public']['Enums']['order_status'] | null;
          id?: string;
          note?: string | null;
          order_id: string;
          to_status: Database['public']['Enums']['order_status'];
          updated_at?: string;
        };
        Update: {
          actor_id?: string | null;
          created_at?: string;
          from_status?: Database['public']['Enums']['order_status'] | null;
          id?: string;
          note?: string | null;
          order_id?: string;
          to_status?: Database['public']['Enums']['order_status'];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'order_events_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
        ];
      };
      order_items: {
        Row: {
          colour: string | null;
          created_at: string;
          id: string;
          line_total_pesewas: number;
          order_id: string;
          product_id: string;
          product_name: string;
          quantity: number;
          sku: string;
          unit_price_pesewas: number;
          updated_at: string;
          variant_id: string;
        };
        ComputedFields: never;
        Insert: {
          colour?: string | null;
          created_at?: string;
          id?: string;
          line_total_pesewas: number;
          order_id: string;
          product_id: string;
          product_name: string;
          quantity: number;
          sku: string;
          unit_price_pesewas: number;
          updated_at?: string;
          variant_id: string;
        };
        Update: {
          colour?: string | null;
          created_at?: string;
          id?: string;
          line_total_pesewas?: number;
          order_id?: string;
          product_id?: string;
          product_name?: string;
          quantity?: number;
          sku?: string;
          unit_price_pesewas?: number;
          updated_at?: string;
          variant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'order_items_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'order_items_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'order_items_variant_id_fkey';
            columns: ['variant_id'];
            isOneToOne: false;
            referencedRelation: 'product_variants';
            referencedColumns: ['id'];
          },
        ];
      };
      orders: {
        Row: {
          carrier_code: string;
          channel: string;
          created_at: string;
          currency: string;
          delivery_fee_pesewas: number;
          discount_pesewas: number;
          id: string;
          number: string;
          paid_at: string | null;
          payment_method: string;
          promotion_id: string | null;
          reservation_expires_at: string | null;
          shipping_address: NonNullable<Json>;
          status: Database['public']['Enums']['order_status'];
          subtotal_pesewas: number;
          total_pesewas: number;
          updated_at: string;
          user_id: string;
          whatsapp_opt_in: boolean;
        };
        ComputedFields: never;
        Insert: {
          carrier_code: string;
          channel: string;
          created_at?: string;
          currency?: string;
          delivery_fee_pesewas: number;
          discount_pesewas?: number;
          id?: string;
          number: string;
          paid_at?: string | null;
          payment_method?: string;
          promotion_id?: string | null;
          reservation_expires_at?: string | null;
          shipping_address: NonNullable<Json>;
          status?: Database['public']['Enums']['order_status'];
          subtotal_pesewas: number;
          total_pesewas: number;
          updated_at?: string;
          user_id: string;
          whatsapp_opt_in?: boolean;
        };
        Update: {
          carrier_code?: string;
          channel?: string;
          created_at?: string;
          currency?: string;
          delivery_fee_pesewas?: number;
          discount_pesewas?: number;
          id?: string;
          number?: string;
          paid_at?: string | null;
          payment_method?: string;
          promotion_id?: string | null;
          reservation_expires_at?: string | null;
          shipping_address?: NonNullable<Json>;
          status?: Database['public']['Enums']['order_status'];
          subtotal_pesewas?: number;
          total_pesewas?: number;
          updated_at?: string;
          user_id?: string;
          whatsapp_opt_in?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'orders_carrier_code_fkey';
            columns: ['carrier_code'];
            isOneToOne: false;
            referencedRelation: 'carriers';
            referencedColumns: ['code'];
          },
          {
            foreignKeyName: 'orders_promotion_id_fkey';
            columns: ['promotion_id'];
            isOneToOne: false;
            referencedRelation: 'promotions';
            referencedColumns: ['id'];
          },
        ];
      };
      pages: {
        Row: {
          archived_at: string | null;
          blocks: NonNullable<Json>;
          created_at: string;
          id: string;
          publish_at: string | null;
          seo_description: string | null;
          slug: string;
          status: Database['public']['Enums']['content_status'];
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          blocks?: NonNullable<Json>;
          created_at?: string;
          id?: string;
          publish_at?: string | null;
          seo_description?: string | null;
          slug: string;
          status?: Database['public']['Enums']['content_status'];
          title: string;
          updated_at?: string;
        };
        Update: {
          archived_at?: string | null;
          blocks?: NonNullable<Json>;
          created_at?: string;
          id?: string;
          publish_at?: string | null;
          seo_description?: string | null;
          slug?: string;
          status?: Database['public']['Enums']['content_status'];
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      payments: {
        Row: {
          amount_pesewas: number;
          authorization_url: string | null;
          channel: string | null;
          confirmed_by: string | null;
          created_at: string;
          currency: string;
          id: string;
          order_id: string;
          raw: Json | null;
          reference: string;
          status: Database['public']['Enums']['payment_status'];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount_pesewas: number;
          authorization_url?: string | null;
          channel?: string | null;
          confirmed_by?: string | null;
          created_at?: string;
          currency?: string;
          id?: string;
          order_id: string;
          raw?: Json | null;
          reference: string;
          status?: Database['public']['Enums']['payment_status'];
          updated_at?: string;
        };
        Update: {
          amount_pesewas?: number;
          authorization_url?: string | null;
          channel?: string | null;
          confirmed_by?: string | null;
          created_at?: string;
          currency?: string;
          id?: string;
          order_id?: string;
          raw?: Json | null;
          reference?: string;
          status?: Database['public']['Enums']['payment_status'];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'payments_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
        ];
      };
      product_alerts: {
        Row: {
          created_at: string;
          id: string;
          kind: Database['public']['Enums']['alert_kind'];
          product_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          kind: Database['public']['Enums']['alert_kind'];
          product_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          kind?: Database['public']['Enums']['alert_kind'];
          product_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'product_alerts_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
        ];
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
          child_age_groups: string[];
          city: string | null;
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
          child_age_groups?: string[];
          city?: string | null;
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
          child_age_groups?: string[];
          city?: string | null;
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
      promotions: {
        Row: {
          code: string;
          created_at: string;
          ends_at: string | null;
          id: string;
          is_active: boolean;
          kind: Database['public']['Enums']['promo_kind'];
          max_uses: number | null;
          min_subtotal_pesewas: number;
          source_order_id: string | null;
          starts_at: string | null;
          updated_at: string;
          user_id: string | null;
          uses_count: number;
          value: number;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          created_at?: string;
          ends_at?: string | null;
          id?: string;
          is_active?: boolean;
          kind: Database['public']['Enums']['promo_kind'];
          max_uses?: number | null;
          min_subtotal_pesewas?: number;
          source_order_id?: string | null;
          starts_at?: string | null;
          updated_at?: string;
          user_id?: string | null;
          uses_count?: number;
          value: number;
        };
        Update: {
          code?: string;
          created_at?: string;
          ends_at?: string | null;
          id?: string;
          is_active?: boolean;
          kind?: Database['public']['Enums']['promo_kind'];
          max_uses?: number | null;
          min_subtotal_pesewas?: number;
          source_order_id?: string | null;
          starts_at?: string | null;
          updated_at?: string;
          user_id?: string | null;
          uses_count?: number;
          value?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'promotions_source_order_id_fkey';
            columns: ['source_order_id'];
            isOneToOne: true;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
        ];
      };
      refunds: {
        Row: {
          amount_pesewas: number;
          approved_by: string | null;
          created_at: string;
          id: string;
          order_id: string;
          payment_id: string | null;
          provider_refund_id: string | null;
          reason: string | null;
          requested_by: string | null;
          status: Database['public']['Enums']['refund_status'];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount_pesewas: number;
          approved_by?: string | null;
          created_at?: string;
          id?: string;
          order_id: string;
          payment_id?: string | null;
          provider_refund_id?: string | null;
          reason?: string | null;
          requested_by?: string | null;
          status?: Database['public']['Enums']['refund_status'];
          updated_at?: string;
        };
        Update: {
          amount_pesewas?: number;
          approved_by?: string | null;
          created_at?: string;
          id?: string;
          order_id?: string;
          payment_id?: string | null;
          provider_refund_id?: string | null;
          reason?: string | null;
          requested_by?: string | null;
          status?: Database['public']['Enums']['refund_status'];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'refunds_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'refunds_payment_id_fkey';
            columns: ['payment_id'];
            isOneToOne: false;
            referencedRelation: 'payments';
            referencedColumns: ['id'];
          },
        ];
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
      site_settings: {
        Row: {
          created_at: string;
          id: string;
          is_public: boolean;
          key: string;
          updated_at: string;
          value: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          is_public?: boolean;
          key: string;
          updated_at?: string;
          value: NonNullable<Json>;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_public?: boolean;
          key?: string;
          updated_at?: string;
          value?: NonNullable<Json>;
        };
        Relationships: [];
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
      webhook_events: {
        Row: {
          created_at: string;
          error: string | null;
          event_id: string;
          id: string;
          payload: NonNullable<Json>;
          processed_at: string | null;
          provider: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          error?: string | null;
          event_id: string;
          id?: string;
          payload: NonNullable<Json>;
          processed_at?: string | null;
          provider: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          error?: string | null;
          event_id?: string;
          id?: string;
          payload?: NonNullable<Json>;
          processed_at?: string | null;
          provider?: string;
          updated_at?: string;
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
      adjust_stock: {
        Args: { p_note: string; p_quantity: number; p_reason: string; p_variant_id: string };
        Returns: undefined;
      };
      assistant_forget_old_conversations: { Args: Record<PropertyKey, never>; Returns: number };
      assistant_take_quota: {
        Args: { p_daily_cap?: number; p_limit: number; p_subject: string };
        Returns: boolean;
      };
      can: { Args: { wanted: Database['public']['Enums']['staff_role'] }; Returns: boolean };
      confirm_offline_payment: {
        Args: { p_amount_pesewas: number; p_order_id: string; p_reference: string };
        Returns: string;
      };
      create_offline_order: {
        Args: {
          p_address_id: string;
          p_carrier_code: string;
          p_channel: string;
          p_delivery_fee_pesewas: number;
          p_items: Json;
          p_method: string;
          p_promo_code: string;
          p_user_id: string;
        };
        Returns: {
          carrier_code: string;
          channel: string;
          created_at: string;
          currency: string;
          delivery_fee_pesewas: number;
          discount_pesewas: number;
          id: string;
          number: string;
          paid_at: string | null;
          payment_method: string;
          promotion_id: string | null;
          reservation_expires_at: string | null;
          shipping_address: NonNullable<Json>;
          status: Database['public']['Enums']['order_status'];
          subtotal_pesewas: number;
          total_pesewas: number;
          updated_at: string;
          user_id: string;
          whatsapp_opt_in: boolean;
        };
        SetofOptions: {
          from: '*';
          to: 'orders';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      create_order: {
        Args: {
          p_address_id: string;
          p_carrier_code: string;
          p_channel: string;
          p_delivery_fee_pesewas: number;
          p_items: Json;
          p_promo_code: string;
          p_user_id: string;
        };
        Returns: {
          carrier_code: string;
          channel: string;
          created_at: string;
          currency: string;
          delivery_fee_pesewas: number;
          discount_pesewas: number;
          id: string;
          number: string;
          paid_at: string | null;
          payment_method: string;
          promotion_id: string | null;
          reservation_expires_at: string | null;
          shipping_address: NonNullable<Json>;
          status: Database['public']['Enums']['order_status'];
          subtotal_pesewas: number;
          total_pesewas: number;
          updated_at: string;
          user_id: string;
          whatsapp_opt_in: boolean;
        };
        SetofOptions: {
          from: '*';
          to: 'orders';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      erase_customer_data: { Args: { p_user: string }; Returns: string };
      has_role: { Args: { wanted: Database['public']['Enums']['staff_role'] }; Returns: boolean };
      is_staff: { Args: Record<PropertyKey, never>; Returns: boolean };
      mark_order_paid: {
        Args: {
          p_amount_pesewas: number;
          p_channel: string;
          p_currency: string;
          p_order_id: string;
          p_raw: Json;
          p_reference: string;
        };
        Returns: string;
      };
      mfa_ok: { Args: Record<PropertyKey, never>; Returns: boolean };
      order_transition_allowed: {
        Args: {
          from_status: Database['public']['Enums']['order_status'];
          to_status: Database['public']['Enums']['order_status'];
        };
        Returns: boolean;
      };
      order_transition_manual: {
        Args: {
          from_status: Database['public']['Enums']['order_status'];
          to_status: Database['public']['Enums']['order_status'];
        };
        Returns: boolean;
      };
      promo_discount: { Args: { p_code: string; p_subtotal_pesewas: number }; Returns: number };
      promo_terms: {
        Args: { p_code: string; p_subtotal_pesewas: number; p_user_id: string };
        Returns: {
          discount_pesewas: number;
          promotion_id: string;
        }[];
      };
      publish_scheduled_content: { Args: Record<PropertyKey, never>; Returns: undefined };
      record_waybill: {
        Args: { p_actual_cost_pesewas: number; p_delivery_id: string; p_waybill: string };
        Returns: undefined;
      };
      release_expired_reservations: { Args: Record<PropertyKey, never>; Returns: number };
      resolve_refund: {
        Args: { p_processed: boolean; p_provider_refund_id: string; p_refund_id: string };
        Returns: undefined;
      };
      sales_report: { Args: { p_days?: number }; Returns: Json };
      save_cart: {
        Args: { p_lines: Json; p_merge?: boolean };
        Returns: {
          quantity: number;
          variant_id: string;
        }[];
      };
      whatsapp_delivery_summary: {
        Args: Record<PropertyKey, never>;
        Returns: {
          last_error: string;
          not_sent: number;
          sent: number;
          waiting: number;
        }[];
      };
    };
    Enums: {
      alert_kind: 'price_drop' | 'back_in_stock';
      booking_mode: 'api' | 'staff';
      collection_kind: 'manual' | 'rule';
      content_status: 'draft' | 'scheduled' | 'published' | 'archived';
      delivery_status:
        | 'pending'
        | 'awaiting_booking'
        | 'booked'
        | 'picked_up'
        | 'in_transit'
        | 'delivered'
        | 'failed'
        | 'cancelled'
        | 'returned';
      home_section_kind:
        | 'hero_carousel'
        | 'category_tiles'
        | 'product_rail'
        | 'promo_strip'
        | 'brand_row'
        | 'rich_text';
      inventory_reason: 'restock' | 'correction' | 'return' | 'reserve' | 'release' | 'sale';
      notification_channel: 'push' | 'sms' | 'email' | 'whatsapp';
      notification_status: 'queued' | 'sent' | 'failed' | 'skipped';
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
      payment_status: 'initialized' | 'success' | 'failed' | 'abandoned' | 'reversed';
      promo_kind: 'percent' | 'fixed';
      refund_status: 'requested' | 'approved' | 'rejected' | 'processing' | 'processed' | 'failed';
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
      alert_kind: ['price_drop', 'back_in_stock'],
      booking_mode: ['api', 'staff'],
      collection_kind: ['manual', 'rule'],
      content_status: ['draft', 'scheduled', 'published', 'archived'],
      delivery_status: [
        'pending',
        'awaiting_booking',
        'booked',
        'picked_up',
        'in_transit',
        'delivered',
        'failed',
        'cancelled',
        'returned',
      ],
      home_section_kind: [
        'hero_carousel',
        'category_tiles',
        'product_rail',
        'promo_strip',
        'brand_row',
        'rich_text',
      ],
      inventory_reason: ['restock', 'correction', 'return', 'reserve', 'release', 'sale'],
      notification_channel: ['push', 'sms', 'email', 'whatsapp'],
      notification_status: ['queued', 'sent', 'failed', 'skipped'],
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
      payment_status: ['initialized', 'success', 'failed', 'abandoned', 'reversed'],
      promo_kind: ['percent', 'fixed'],
      refund_status: ['requested', 'approved', 'rejected', 'processing', 'processed', 'failed'],
      review_status: ['pending', 'approved', 'rejected'],
      staff_role: ['admin', 'catalogue_manager', 'content_editor', 'fulfilment', 'support'],
    },
  },
} as const;
