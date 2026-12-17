/**
 * TypeScript Database definitions matching:
 * - supabase/migrations/20261216000001_initial_auth_profiles_roles.sql
 * - supabase/migrations/20261216000003_forum_system.sql
 *
 * After applying migrations remotely, regenerate directly from live schema via:
 *   npx supabase gen types typescript --linked > src/types/database.ts
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "12";
  };
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string;
          username_normalized: string;
          display_name: string;
          minecraft_ign: string | null;
          bio: string | null;
          avatar_path: string | null;
          is_public: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          username: string;
          username_normalized?: string;
          display_name: string;
          minecraft_ign?: string | null;
          bio?: string | null;
          avatar_path?: string | null;
          is_public?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          username?: string;
          username_normalized?: string;
          display_name?: string;
          minecraft_ign?: string | null;
          bio?: string | null;
          avatar_path?: string | null;
          is_public?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          user_id: string;
          role: Database["public"]["Enums"]["app_role"];
          granted_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          role?: Database["public"]["Enums"]["app_role"];
          granted_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          granted_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      forum_categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string | null;
          icon: string | null;
          display_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          description?: string | null;
          icon?: string | null;
          display_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          description?: string | null;
          icon?: string | null;
          display_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      forum_threads: {
        Row: {
          id: string;
          category_id: string;
          author_id: string;
          title: string;
          slug: string;
          content: string;
          status: string;
          is_pinned: boolean;
          is_locked: boolean;
          view_count: number;
          reply_count: number;
          reaction_count: number;
          last_activity_at: string;
          search_tsv: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          category_id: string;
          author_id: string;
          title: string;
          slug: string;
          content: string;
          status?: string;
          is_pinned?: boolean;
          is_locked?: boolean;
          view_count?: number;
          reply_count?: number;
          reaction_count?: number;
          last_activity_at?: string;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          category_id?: string;
          author_id?: string;
          title?: string;
          slug?: string;
          content?: string;
          status?: string;
          is_pinned?: boolean;
          is_locked?: boolean;
          view_count?: number;
          reply_count?: number;
          reaction_count?: number;
          last_activity_at?: string;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "forum_threads_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "forum_categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "forum_threads_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      forum_posts: {
        Row: {
          id: string;
          thread_id: string;
          author_id: string;
          parent_id: string | null;
          depth: number;
          content: string;
          status: string;
          reaction_count: number;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          thread_id: string;
          author_id: string;
          parent_id?: string | null;
          depth?: number;
          content: string;
          status?: string;
          reaction_count?: number;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          thread_id?: string;
          author_id?: string;
          parent_id?: string | null;
          depth?: number;
          content?: string;
          status?: string;
          reaction_count?: number;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "forum_posts_thread_id_fkey";
            columns: ["thread_id"];
            isOneToOne: false;
            referencedRelation: "forum_threads";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "forum_posts_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      forum_thread_likes: {
        Row: {
          id: string;
          thread_id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          thread_id: string;
          user_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          thread_id?: string;
          user_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      forum_post_likes: {
        Row: {
          id: string;
          post_id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          post_id: string;
          user_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          post_id?: string;
          user_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      forum_bookmarks: {
        Row: {
          id: string;
          thread_id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          thread_id: string;
          user_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          thread_id?: string;
          user_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      forum_thread_views: {
        Row: {
          thread_id: string;
          viewer_id: string;
          last_viewed_at: string;
        };
        Insert: {
          thread_id: string;
          viewer_id: string;
          last_viewed_at?: string;
        };
        Update: {
          thread_id?: string;
          viewer_id?: string;
          last_viewed_at?: string;
        };
        Relationships: [];
      };
      forum_reports: {
        Row: {
          id: string;
          reporter_id: string;
          thread_id: string | null;
          post_id: string | null;
          reason: string;
          description: string | null;
          status: string;
          reviewed_by: string | null;
          reviewed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          reporter_id: string;
          thread_id?: string | null;
          post_id?: string | null;
          reason: string;
          description?: string | null;
          status?: string;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          reporter_id?: string;
          thread_id?: string | null;
          post_id?: string | null;
          reason?: string;
          description?: string | null;
          status?: string;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      forum_moderation_logs: {
        Row: {
          id: string;
          moderator_id: string;
          action: string;
          target_type: string;
          target_id: string;
          reason: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          moderator_id: string;
          action: string;
          target_type: string;
          target_id: string;
          reason?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          moderator_id?: string;
          action?: string;
          target_type?: string;
          target_id?: string;
          reason?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      schematic_categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string | null;
          icon: string;
          display_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          description?: string | null;
          icon?: string;
          display_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          description?: string | null;
          icon?: string;
          display_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      schematics: {
        Row: {
          id: string;
          author_id: string;
          category_id: string;
          title: string;
          slug: string;
          description: string;
          minecraft_version: string;
          file_format: string;
          file_path: string;
          preview_path: string | null;
          file_size: number;
          width: number | null;
          height: number | null;
          length: number | null;
          block_count: number | null;
          status: string;
          rejection_reason: string | null;
          is_featured: boolean;
          download_count: number;
          favorite_count: number;
          search_tsv: unknown;
          created_at: string;
          updated_at: string;
          submitted_at: string | null;
          published_at: string | null;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          author_id: string;
          category_id: string;
          title: string;
          slug: string;
          description: string;
          minecraft_version: string;
          file_format: string;
          file_path: string;
          preview_path?: string | null;
          file_size?: number;
          width?: number | null;
          height?: number | null;
          length?: number | null;
          block_count?: number | null;
          status?: string;
          rejection_reason?: string | null;
          is_featured?: boolean;
          download_count?: number;
          favorite_count?: number;
          created_at?: string;
          updated_at?: string;
          submitted_at?: string | null;
          published_at?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          author_id?: string;
          category_id?: string;
          title?: string;
          slug?: string;
          description?: string;
          minecraft_version?: string;
          file_format?: string;
          file_path?: string;
          preview_path?: string | null;
          file_size?: number;
          width?: number | null;
          height?: number | null;
          length?: number | null;
          block_count?: number | null;
          status?: string;
          rejection_reason?: string | null;
          is_featured?: boolean;
          download_count?: number;
          favorite_count?: number;
          created_at?: string;
          updated_at?: string;
          submitted_at?: string | null;
          published_at?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      schematic_versions: {
        Row: {
          id: string;
          schematic_id: string;
          version_label: string;
          file_path: string;
          file_format: string;
          file_size: number;
          changelog: string | null;
          uploaded_by: string;
          status: string;
          rejection_reason: string | null;
          reviewed_by: string | null;
          reviewed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          schematic_id: string;
          version_label: string;
          file_path: string;
          file_format: string;
          file_size?: number;
          changelog?: string | null;
          uploaded_by: string;
          status?: string;
          rejection_reason?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          schematic_id?: string;
          version_label?: string;
          file_path?: string;
          file_format?: string;
          file_size?: number;
          changelog?: string | null;
          uploaded_by?: string;
          status?: string;
          rejection_reason?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      schematic_favorites: {
        Row: {
          id: string;
          schematic_id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          schematic_id: string;
          user_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          schematic_id?: string;
          user_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      schematic_downloads: {
        Row: {
          id: string;
          schematic_id: string;
          version_id: string | null;
          user_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          schematic_id: string;
          version_id?: string | null;
          user_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          schematic_id?: string;
          version_id?: string | null;
          user_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      schematic_reports: {
        Row: {
          id: string;
          schematic_id: string;
          reporter_id: string;
          reason: string;
          description: string | null;
          status: string;
          reviewed_by: string | null;
          reviewed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          schematic_id: string;
          reporter_id: string;
          reason: string;
          description?: string | null;
          status?: string;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          schematic_id?: string;
          reporter_id?: string;
          reason?: string;
          description?: string | null;
          status?: string;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      schematic_moderation_logs: {
        Row: {
          id: string;
          schematic_id: string;
          moderator_id: string;
          action: string;
          reason: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          schematic_id: string;
          moderator_id: string;
          action: string;
          reason?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          schematic_id?: string;
          moderator_id?: string;
          action?: string;
          reason?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      get_my_role: {
        Args: Record<PropertyKey, never>;
        Returns: Database["public"]["Enums"]["app_role"];
      };
      has_min_role: {
        Args: {
          p_user_id: string;
          p_required_role: Database["public"]["Enums"]["app_role"];
        };
        Returns: boolean;
      };
      is_my_min_role: {
        Args: {
          p_required_role: Database["public"]["Enums"]["app_role"];
        };
        Returns: boolean;
      };
      is_username_available: {
        Args: {
          p_username: string;
        };
        Returns: boolean;
      };
      role_rank: {
        Args: {
          p_role: Database["public"]["Enums"]["app_role"];
        };
        Returns: number;
      };
      record_forum_thread_view: {
        Args: {
          p_thread_id: string;
        };
        Returns: number | null;
      };
      soft_delete_forum_thread: {
        Args: {
          p_thread_id: string;
        };
        Returns: boolean;
      };
      soft_delete_forum_post: {
        Args: {
          p_post_id: string;
        };
        Returns: boolean;
      };
      moderate_forum_thread: {
        Args: {
          p_thread_id: string;
          p_action: string;
          p_reason?: string | null;
        };
        Returns: Database["public"]["Tables"]["forum_threads"]["Row"];
      };
      moderate_forum_post: {
        Args: {
          p_post_id: string;
          p_action: string;
          p_reason?: string | null;
        };
        Returns: Database["public"]["Tables"]["forum_posts"]["Row"];
      };
      review_forum_report: {
        Args: {
          p_report_id: string;
          p_status: string;
          p_reason?: string | null;
        };
        Returns: Database["public"]["Tables"]["forum_reports"]["Row"];
      };
      manage_forum_category: {
        Args: {
          p_category_id: string;
          p_name: string;
          p_description?: string | null;
          p_is_active?: boolean;
        };
        Returns: Database["public"]["Tables"]["forum_categories"]["Row"];
      };
      finalize_schematic_upload: {
        Args: {
          p_schematic_id: string;
          p_verified_size: number;
        };
        Returns: Database["public"]["Tables"]["schematics"]["Row"];
      };
      update_own_schematic_submission: {
        Args: {
          p_schematic_id: string;
          p_category_id: string;
          p_title: string;
          p_description: string;
          p_minecraft_version: string;
          p_width: number | null;
          p_height: number | null;
          p_length: number | null;
          p_block_count: number | null;
          p_preview_path: string | null;
          p_target_status?: string | null;
        };
        Returns: Database["public"]["Tables"]["schematics"]["Row"];
      };
      finalize_schematic_version: {
        Args: {
          p_version_id: string;
          p_verified_size: number;
        };
        Returns: Database["public"]["Tables"]["schematic_versions"]["Row"];
      };
      soft_delete_schematic: {
        Args: {
          p_schematic_id: string;
        };
        Returns: boolean;
      };
      record_schematic_download: {
        Args: {
          p_schematic_id: string;
          p_version_id?: string | null;
        };
        Returns: number;
      };
      moderate_schematic: {
        Args: {
          p_schematic_id: string;
          p_action: string;
          p_reason?: string | null;
        };
        Returns: Database["public"]["Tables"]["schematics"]["Row"];
      };
      moderate_schematic_version: {
        Args: {
          p_version_id: string;
          p_action: string;
          p_reason?: string | null;
        };
        Returns: Database["public"]["Tables"]["schematic_versions"]["Row"];
      };
      review_schematic_report: {
        Args: {
          p_report_id: string;
          p_status: string;
          p_reason?: string | null;
        };
        Returns: Database["public"]["Tables"]["schematic_reports"]["Row"];
      };
      manage_schematic_category: {
        Args: {
          p_category_id: string;
          p_name: string;
          p_description: string | null;
          p_is_active: boolean;
        };
        Returns: Database["public"]["Tables"]["schematic_categories"]["Row"];
      };
    };
    Enums: {
      app_role: "owner" | "admin" | "moderator" | "member";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
