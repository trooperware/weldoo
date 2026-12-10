export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Row<T> = T;
type Insert<T> = Partial<T>;
type Update<T> = Partial<T>;

export type Database = {
  public: {
    Tables: {
      marketplace_inquiries: {Row:{conversation_id:string;product_id:string|null;buyer_id:string;seller_id:string;request_id:string};Insert:never;Update:never;Relationships:[]};
      marketplace_products: { Row: {id:string;owner_id:string;name:string;category:string;subcategory:string;brand:string;description:string;is_new:boolean;is_special_offer:boolean;status:'draft'|'published';specs:Json;images:string[];documents:string[];created_at:string;updated_at:string}; Insert: Partial<Database['public']['Tables']['marketplace_products']['Row']>; Update: Partial<Database['public']['Tables']['marketplace_products']['Row']>; Relationships:[] };
      marketplace_assets: {Row:{id:string;owner_id:string;name:string;size:number;kind:'image'|'document';path:string;created_at:string};Insert:Partial<Database['public']['Tables']['marketplace_assets']['Row']>;Update:never;Relationships:[]};
      profiles: {
        Row: Row<{
          id: string;
          profile_type: Database["public"]["Enums"]["profile_type"];
          status: Database["public"]["Enums"]["profile_status"];
          display_name: string;
          headline: string | null;
          bio: string | null;
          location: string | null;
          website_url: string | null;
          avatar_url: string | null;
          cover_url: string | null;
          cover_position_x: number;
          cover_position_y: number;
          onboarding_completed: boolean;
          created_at: string;
          updated_at: string;
        }>;
        Insert: Insert<Database["public"]["Tables"]["profiles"]["Row"]>;
        Update: Update<Database["public"]["Tables"]["profiles"]["Row"]>;
        Relationships: [];
      };
      professional_identity: {
        Row: {profile_id:string; first_name:string; last_name:string; languages:string[]; contact_email:string; phone:string; postal_code:string; country:string; birthday:string|null; company_id:string|null; school_id:string|null};
        Insert: Partial<Database["public"]["Tables"]["professional_identity"]["Row"]>;
        Update: Partial<Database["public"]["Tables"]["professional_identity"]["Row"]>;
        Relationships: [];
      };
      professional_profiles: {
        Row: Row<{
          profile_id: string;
          education_entries: import("@/lib/profile/education").EducationEntry[];
          experience_entries: import("@/lib/profile/experience").ExperienceEntry[];
          years_experience: number | null;
          current_status: import("@/lib/profile/status").ProfileCurrentStatus;
          availability: Database["public"]["Enums"]["availability_status"];
          welding_processes: string[];
          materials: string[];
          positions: string[];
          professional_roles: string[];
          skill_declarations: import("@/lib/constants/profile-skills").SkillDeclaration[];
          certifications: string[];
          work_preferences: string[];
          travel_availability: boolean;
          created_at: string;
          updated_at: string;
        }>;
        Insert: Insert<Database["public"]["Tables"]["professional_profiles"]["Row"]>;
        Update: Update<Database["public"]["Tables"]["professional_profiles"]["Row"]>;
        Relationships: [];
      };
      companies: {
        Row: Row<{
          id: string;
          owner_profile_id: string;
          business_types: import("@/lib/constants/organisation-profile").BusinessType[];
          current_status: import("@/lib/constants/organisation-profile").OrganisationStatus;
          name: string;
          sector: string | null;
          company_size: string | null;
          location: string | null;
          description: string | null;
          website_url: string | null;
          contact_email: string | null;
          logo_url: string | null;
          cover_url: string | null;
          cover_position_x: number;
          cover_position_y: number;
          created_at: string;
          updated_at: string;
        }>;
        Insert: Insert<Database["public"]["Tables"]["companies"]["Row"]>;
        Update: Update<Database["public"]["Tables"]["companies"]["Row"]>;
        Relationships: [];
      };
      training_providers: {
        Row: Row<{
          id: string;
          owner_profile_id: string;
          business_types: import("@/lib/constants/organisation-profile").BusinessType[];
          current_status: import("@/lib/constants/organisation-profile").OrganisationStatus;
          name: string;
          sector: string | null;
          location: string | null;
          description: string | null;
          website_url: string | null;
          contact_email: string | null;
          training_types: string[];
          logo_url: string | null;
          cover_url: string | null;
          cover_position_x: number;
          cover_position_y: number;
          created_at: string;
          updated_at: string;
        }>;
        Insert: Insert<Database["public"]["Tables"]["training_providers"]["Row"]>;
        Update: Update<Database["public"]["Tables"]["training_providers"]["Row"]>;
        Relationships: [];
      };
      post_reposts: {
        Row: Row<{ post_id: string; original_post_id: string | null }>;
        Insert: { post_id: string; original_post_id: string };
        Update: { post_id?: string; original_post_id?: string | null };
        Relationships: [];
      };
      post_event_shares: {
        Row: Row<{ post_id: string; event_id: string | null }>;
        Insert: Insert<Database["public"]["Tables"]["post_event_shares"]["Row"]>;
        Update: Update<Database["public"]["Tables"]["post_event_shares"]["Row"]>;
      };
      posts: {
        Row: Row<{
          id: string;
          author_profile_id: string;
          body: string;
          image_url: string | null;
          image_urls: string[];
          video_path?: string | null;
          status: Database["public"]["Enums"]["publication_status"];
          tags: string[];
          created_at: string;
          updated_at: string;
        }>;
        Insert: Insert<Database["public"]["Tables"]["posts"]["Row"]>;
        Update: Update<Database["public"]["Tables"]["posts"]["Row"]>;
      };
      comments: {
        Row: Row<{
          id: string;
          post_id: string;
          author_profile_id: string;
          body: string;
          status: Database["public"]["Enums"]["publication_status"];
          created_at: string;
          updated_at: string;
        }>;
        Insert: Insert<Database["public"]["Tables"]["comments"]["Row"]>;
        Update: Update<Database["public"]["Tables"]["comments"]["Row"]>;
      };
      likes: {
        Row: Row<{ reaction_emoji: import("@/lib/activity/reactions").ActivityReactionEmoji; id: string; post_id: string; profile_id: string; created_at: string }>;
        Insert: Insert<Database["public"]["Tables"]["likes"]["Row"]>;
        Update: Update<Database["public"]["Tables"]["likes"]["Row"]>;
      };
      saved_items: {
        Row: Row<{
          id: string;
          profile_id: string;
          item_type: Database["public"]["Enums"]["saved_item_type"];
          post_id: string | null;
          job_id: string | null;
          course_event_id: string | null;
          created_at: string;
        }>;
        Insert: Insert<Database["public"]["Tables"]["saved_items"]["Row"]>;
        Update: Update<Database["public"]["Tables"]["saved_items"]["Row"]>;
      };
      connections: {
        Row: Row<{
          id: string;
          requester_profile_id: string;
          recipient_profile_id: string;
          status: Database["public"]["Enums"]["connection_status"];
          message: string | null;
          responded_at: string | null;
          created_at: string;
          updated_at: string;
        }>;
        Insert: Insert<Database["public"]["Tables"]["connections"]["Row"]>;
        Update: Update<Database["public"]["Tables"]["connections"]["Row"]>;
      };
      contact_requests: {
        Row: Row<{
          id: string;
          sender_profile_id: string;
          recipient_profile_id: string;
          message: string;
          read_at: string | null;
          archived_at: string | null;
          created_at: string;
        }>;
        Insert: Insert<Database["public"]["Tables"]["contact_requests"]["Row"]>;
        Update: Update<Database["public"]["Tables"]["contact_requests"]["Row"]>;
      };
      message_conversations: {
        Row: Row<{
          id: string;
          created_by_profile_id: string;
          last_message_at: string | null;
          created_at: string;
          updated_at: string;
        }>;
        Insert: Insert<Database["public"]["Tables"]["message_conversations"]["Row"]>;
        Update: Update<Database["public"]["Tables"]["message_conversations"]["Row"]>;
      };
      message_conversation_participants: {
        Row: Row<{
          id: string;
          conversation_id: string;
          profile_id: string;
          last_read_at: string | null;
          archived_at: string | null;
          created_at: string;
        }>;
        Insert: Insert<Database["public"]["Tables"]["message_conversation_participants"]["Row"]>;
        Update: Update<Database["public"]["Tables"]["message_conversation_participants"]["Row"]>;
      };
      messages: {
        Row: Row<{
          id: string;
          conversation_id: string;
          sender_profile_id: string;
          body: string;
          created_at: string;
          edited_at: string | null;
          deleted_at: string | null;
        }>;
        Insert: Insert<Database["public"]["Tables"]["messages"]["Row"]>;
        Update: Update<Database["public"]["Tables"]["messages"]["Row"]>;
      };
      jobs: {
        Row: Row<{
          attachments: import("@/lib/jobs/attachments").JobAttachment[];
          display_company_name: string | null;
          salary_text: string | null;
          required_languages:string[]|null; minimum_years:number|null; ideal_years:number|null;
          skill_requirements: import("@/lib/constants/profile-skills").SkillDeclaration[];
          job_products: string[];
          application_deadline: string | null;
          application_mode: string;
          area: string | null;
          id: string;
          company_id: string | null;
          training_provider_id: string | null;
          hidden_previous_status: string | null;
          announce_to_feed: boolean;
          created_by_profile_id: string;
          title: string;
          description: string;
          responsibilities: string | null;
          requirements: string | null;
          location: string | null;
          work_mode: Database["public"]["Enums"]["work_mode"] | null;
          contract_type: Database["public"]["Enums"]["contract_type"] | null;
          salary_period: "hour" | "month" | "year" | null;
          salary_min: number | null;
          salary_max: number | null;
          salary_currency: string;
          welding_processes: string[];
          materials: string[];
          professional_roles: string[];
          welder_types: string[];
          welding_positions: string[];
          inspection_methods: string[];
          required_certifications: string[];
          experience_level: string | null;
          external_apply_url: string | null;
          salary_visible: boolean;
          skills: string[];
          travel_required: boolean;
          tools: string[];
          benefits: string[];
          status: Database["public"]["Enums"]["publication_status"];
          published_at: string | null;
          closed_at: string | null;
          created_at: string;
          updated_at: string;
        }>;
        Insert: Insert<Database["public"]["Tables"]["jobs"]["Row"]>;
        Update: Update<Database["public"]["Tables"]["jobs"]["Row"]>;
      };
      job_applications: {
        Row: Row<{
          id: string;
          job_id: string;
          applicant_profile_id: string;
          message: string | null;
          cv_url: string | null;
          external_cv_url: string | null;
          status: Database["public"]["Enums"]["application_status"];
          viewed_at: string | null;
          created_at: string;
          updated_at: string;
        }>;
        Insert: Insert<Database["public"]["Tables"]["job_applications"]["Row"]>;
        Update: Update<Database["public"]["Tables"]["job_applications"]["Row"]>;
      };
      course_events: {
        Row: Row<{
          course_roles: string[];
          course_language: string | null;
          event_platform: "zoom" | "meet" | "teams" | "other" | null;
          event_address: string | null;
          agenda_days: { title: string; timeRange: string }[];
          speakers: { name: string; role: string }[];
          cover_path: string | null;
          audience_roles: string[];
          expectations: string[];
          id: string;
          company_id: string | null;
          training_provider_id: string | null;
          created_by_profile_id: string;
          type: Database["public"]["Enums"]["course_event_type"];
          level: Database["public"]["Enums"]["course_level"] | null;
          title: string;
          description: string;
          agenda: string | null;
          topics: string[];
          welding_processes: string[];
          event_country: string | null;
          event_city: string | null;
          event_language: string | null;
          location: string | null;
          online_url: string | null;
          external_registration_url: string | null;
          recording_url: string | null;
          starts_at: string | null;
          ends_at: string | null;
          duration_text: string | null;
          capacity: number | null;
          price_text: string | null;
          status: Database["public"]["Enums"]["publication_status"];
          published_at: string | null;
          archived_at: string | null;
          created_at: string;
          updated_at: string;
        }>;
        Insert: Insert<Database["public"]["Tables"]["course_events"]["Row"]>;
        Update: Update<Database["public"]["Tables"]["course_events"]["Row"]>;
      };
      course_event_interests: {
        Row: Row<{
          id: string;
          course_event_id: string;
          profile_id: string;
          note: string | null;
          archived_at: string | null;
          created_at: string;
        }>;
        Insert: Insert<Database["public"]["Tables"]["course_event_interests"]["Row"]>;
        Update: Update<Database["public"]["Tables"]["course_event_interests"]["Row"]>;
      };
      notifications: {
        Row: Row<{
          id: string;
          recipient_profile_id: string;
          actor_profile_id: string | null;
          type: Database["public"]["Enums"]["notification_type"];
          title: string;
          body: string | null;
          target_path: string | null;
          read_at: string | null;
          created_at: string;
        }>;
        Insert: Insert<Database["public"]["Tables"]["notifications"]["Row"]>;
        Update: Update<Database["public"]["Tables"]["notifications"]["Row"]>;
      };
      reports: {
        Row: Row<{
          id: string;
          reporter_profile_id: string;
          target_type: Database["public"]["Enums"]["report_target_type"];
          post_id: string | null;
          comment_id: string | null;
          profile_id: string | null;
          job_id: string | null;
          course_event_id: string | null;
          reason: string;
          note: string | null;
          status: Database["public"]["Enums"]["report_status"];
          reviewed_by_profile_id: string | null;
          reviewed_at: string | null;
          created_at: string;
          updated_at: string;
        }>;
        Insert: Insert<Database["public"]["Tables"]["reports"]["Row"]>;
        Update: Update<Database["public"]["Tables"]["reports"]["Row"]>;
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_freemium_v29: { Args: Record<never, never>; Returns: boolean };
      send_marketplace_inquiry: {Args:{product:string;message_body:string;request:string};Returns:string};
      create_feed_repost: { Args: { source_post_id: string; thoughts?: string }; Returns: string };
      save_profile_education_v23: { Args: { entries: Json }; Returns: string };
      save_profile_experience_v23: { Args: { entries: Json }; Returns: string };
      save_profile_status_v23: { Args: { selected_status: string }; Returns: string };
      save_profile_cover_v23: { Args: { image_url: string | null; position_x: number; position_y: number }; Returns: string };
      save_profile_photo_v23: { Args: { photo_url: string }; Returns: string };
      academy_discovery_page: { Args: { filters?: Json; page_number?: number }; Returns: Json };
      jobs_discovery_salary_page: { Args: { filters?: Json; page_number?: number }; Returns: Json };
      jobs_discovery_technical_page: {
        Args: { filters?: Json; page_number?: number };
        Returns: Json;
      };
      jobs_discovery_page: { Args: { filters?: Json; page_number?: number }; Returns: Json };
      events_discovery_page: {
        Args: { filter_query?: string; filter_mode?: string; filter_country?: string; filter_city?: string; filter_language?: string; filter_location?: string; filter_topic?: string; date_from?: string; date_to?: string; calendar_month?: string; calendar_view?: boolean; page_number?: number; };
        Returns: Json;
      };
      events_discovery_multi_page: {
        Args: { filter_query?: string; filter_mode?: string[]; filter_country?: string[]; filter_city?: string[]; filter_language?: string[]; filter_location?: string; filter_topic?: string; date_from?: string; date_to?: string; calendar_month?: string; calendar_view?: boolean; page_number?: number; };
        Returns: Json;
      };
      network_mutual_connections_v21: {
        Args: { target_profile_ids: string[]; detail_target_profile_id?: string; detail_page?: number };
        Returns: Json;
      };
      save_organisation_profile_v21: {
        Args: { entity_type: string; entity_data: Json };
        Returns: string;
      };
      save_professional_profile_v21: {
        Args: { base_data: Json; professional_data: Json };
        Returns: undefined;
      };
    };
    Enums: {
      profile_type: "professional" | "company" | "training_provider" | "admin";
      profile_status: "onboarding" | "active" | "deactivated";
      availability_status: "available" | "open_to_opportunities" | "not_available";
      connection_status: "pending" | "accepted" | "rejected" | "cancelled";
      publication_status: "draft" | "published" | "closed" | "archived" | "removed";
      work_mode: "on_site" | "hybrid" | "remote";
      contract_type: "full_time" | "part_time" | "contract" | "temporary" | "freelance" | "internship";
      application_status: "submitted" | "viewed" | "contacted" | "rejected";
      course_event_type:
        | "online_course"
        | "webinar"
        | "in_person_course"
        | "workshop"
        | "sector_event";
      course_level: "basic" | "intermediate" | "advanced";
      saved_item_type: "post" | "job" | "course_event";
      report_target_type: "post" | "comment" | "profile" | "job" | "course_event";
      report_status: "open" | "reviewed" | "dismissed" | "action_taken";
      notification_type:
        | "connection_request"
        | "connection_accepted"
        | "post_like"
        | "post_comment"
        | "contact_request"
        | "job_application"
        | "course_event_interest";
    };
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];

export type TablesInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];

export type TablesUpdate<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];

export type Enums<T extends keyof Database["public"]["Enums"]> = Database["public"]["Enums"][T];
