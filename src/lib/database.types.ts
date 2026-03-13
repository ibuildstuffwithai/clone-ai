/**
 * @file database.types.ts — TypeScript type definitions for the Supabase database schema.
 *
 * Defines Row (read), Insert (create), and Update (partial) types for each
 * database table. These types are used by db.ts functions to ensure type-safe
 * Supabase queries. Tables covered:
 *   - projects — user projects with problem statements and proposals
 *   - project_files — source files belonging to a project
 *   - messages — chat message history per project
 *   - interaction_scores — 4-pillar quality scores per project
 *   - control_points — architectural decision points
 *   - preferences — learned user preferences
 *   - enterprise_contexts — org configuration profiles
 *   - verification_artifacts — output review artifacts
 *   - design_docs — AI-generated technical design documents
 */

export interface Database {
  public: {
    Tables: {
      projects: {
        Row: DbProject
        Insert: DbProjectInsert
        Update: Partial<DbProjectInsert>
        Relationships: []
      }
      project_files: {
        Row: DbProjectFile
        Insert: DbProjectFileInsert
        Update: Partial<DbProjectFileInsert>
        Relationships: []
      }
      messages: {
        Row: DbMessage
        Insert: DbMessageInsert
        Update: Partial<DbMessageInsert>
        Relationships: []
      }
      interaction_scores: {
        Row: DbInteractionScore
        Insert: DbInteractionScoreInsert
        Update: Partial<DbInteractionScoreInsert>
        Relationships: []
      }
      control_points: {
        Row: DbControlPoint
        Insert: DbControlPointInsert
        Update: Partial<DbControlPointInsert>
        Relationships: []
      }
      preferences: {
        Row: DbPreference
        Insert: DbPreferenceInsert
        Update: Partial<DbPreferenceInsert>
        Relationships: []
      }
      enterprise_contexts: {
        Row: DbEnterpriseContext
        Insert: DbEnterpriseContextInsert
        Update: Partial<DbEnterpriseContextInsert>
        Relationships: []
      }
      verification_artifacts: {
        Row: DbVerificationArtifact
        Insert: DbVerificationArtifactInsert
        Update: Partial<DbVerificationArtifactInsert>
        Relationships: []
      }
      design_docs: {
        Row: DbDesignDoc
        Insert: DbDesignDocInsert
        Update: Partial<DbDesignDocInsert>
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}

// ── Projects ──────────────────────────────────────────────

export interface DbProject {
  id: string
  user_id: string | null
  name: string
  problem_statement: string
  status: 'draft' | 'proposal' | 'building' | 'completed' | 'archived'
  enterprise_context: Record<string, unknown>
  technical_proposal: Record<string, unknown>
  created_at: string
  updated_at: string
}

export interface DbProjectInsert {
  id?: string
  user_id?: string | null
  name: string
  problem_statement: string
  status?: DbProject['status']
  enterprise_context?: Record<string, unknown>
  technical_proposal?: Record<string, unknown>
}

// ── Project Files ─────────────────────────────────────────

export interface DbProjectFile {
  id: string
  project_id: string
  path: string
  content: string
  language: string
  created_at: string
  updated_at: string
}

export interface DbProjectFileInsert {
  id?: string
  project_id: string
  path: string
  content?: string
  language?: string
}

// ── Messages ──────────────────────────────────────────────

export interface DbMessage {
  id: string
  project_id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  metadata: Record<string, unknown>
  created_at: string
}

export interface DbMessageInsert {
  id?: string
  project_id: string
  role: DbMessage['role']
  content: string
  metadata?: Record<string, unknown>
}

// ── Interaction Scores ────────────────────────────────────

export interface DbInteractionScore {
  id: string
  project_id: string
  alignment_score: number
  steerability_score: number
  verification_score: number
  adaptability_score: number
  overall_score: number
  details: Record<string, unknown>
  created_at: string
  updated_at: string
}

export interface DbInteractionScoreInsert {
  id?: string
  project_id: string
  alignment_score?: number
  steerability_score?: number
  verification_score?: number
  adaptability_score?: number
  overall_score?: number
  details?: Record<string, unknown>
}

// ── Control Points ────────────────────────────────────────

export interface DbControlPoint {
  id: string
  project_id: string
  label: string
  urgency: 'blocking' | 'important' | 'minor'
  options: unknown[]
  selected_option: string | null
  decided_by: 'user' | 'agent'
  rationale: string | null
  created_at: string
}

export interface DbControlPointInsert {
  id?: string
  project_id: string
  label: string
  urgency?: DbControlPoint['urgency']
  options: unknown[]
  selected_option?: string | null
  decided_by?: DbControlPoint['decided_by']
  rationale?: string | null
}

// ── Preferences ───────────────────────────────────────────

export interface DbPreference {
  id: string
  user_id: string | null
  category: string
  key: string
  value: string
  source: 'explicit' | 'inferred'
  active: boolean
  created_at: string
  updated_at: string
}

export interface DbPreferenceInsert {
  id?: string
  user_id?: string | null
  category: string
  key: string
  value: string
  source?: DbPreference['source']
  active?: boolean
}

// ── Enterprise Contexts ───────────────────────────────────

export interface DbEnterpriseContext {
  id: string
  user_id: string | null
  name: string
  org_name: string | null
  industry: string | null
  team_size: string | null
  tech_stack: string[]
  cloud_providers: string[]
  databases: string[]
  compliance_frameworks: string[]
  design_standards: Record<string, unknown>
  data_sources: Record<string, unknown>
  created_at: string
  updated_at: string
}

export interface DbEnterpriseContextInsert {
  id?: string
  user_id?: string | null
  name?: string
  org_name?: string | null
  industry?: string | null
  team_size?: string | null
  tech_stack?: string[]
  cloud_providers?: string[]
  databases?: string[]
  compliance_frameworks?: string[]
  design_standards?: Record<string, unknown>
  data_sources?: Record<string, unknown>
}

// ── Verification Artifacts ────────────────────────────────

export interface DbVerificationArtifact {
  id: string
  project_id: string
  type: 'preview' | 'api-test' | 'data' | 'diff' | 'custom'
  content: string
  status: 'pending' | 'approved' | 'rejected'
  created_at: string
}

export interface DbVerificationArtifactInsert {
  id?: string
  project_id: string
  type: DbVerificationArtifact['type']
  content?: string
  status?: DbVerificationArtifact['status']
}

// ── Design Docs ───────────────────────────────────────────

export interface DbDesignDoc {
  id: string
  project_id: string
  requirements: unknown[]
  architecture: string | null
  plan: unknown[]
  files: unknown[]
  tradeoffs: unknown[]
  created_at: string
  updated_at: string
}

export interface DbDesignDocInsert {
  id?: string
  project_id: string
  requirements?: unknown[]
  architecture?: string | null
  plan?: unknown[]
  files?: unknown[]
  tradeoffs?: unknown[]
}
