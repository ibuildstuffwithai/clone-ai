/**
 * @file db.ts — Database helper functions for CloneAI.
 *
 * Provides typed CRUD operations for all Supabase tables. Every function
 * guards with `isSupabaseConfigured` and returns null/empty when Supabase
 * is not set up, allowing the app to run in local mock mode without a DB.
 *
 * Tables covered: projects, project_files, messages, interaction_scores,
 * control_points, preferences, enterprise_contexts, verification_artifacts,
 * design_docs.
 */

import { supabase, isSupabaseConfigured } from './supabase'
import type {
  DbProject, DbProjectInsert,
  DbProjectFile, DbProjectFileInsert,
  DbMessage, DbMessageInsert,
  DbInteractionScore, DbInteractionScoreInsert,
  DbControlPoint, DbControlPointInsert,
  DbPreference, DbPreferenceInsert,
  DbEnterpriseContext, DbEnterpriseContextInsert,
  DbVerificationArtifact, DbVerificationArtifactInsert,
  DbDesignDoc, DbDesignDocInsert,
} from './database.types'

// ── Projects ──────────────────────────────────────────────

/** Create a new project. Returns null if Supabase is not configured. */
export async function createProject(data: DbProjectInsert): Promise<DbProject | null> {
  if (!isSupabaseConfigured) return null
  const { data: row, error } = await supabase
    .from('projects')
    .insert(data)
    .select()
    .single()
  if (error) throw new Error(`createProject: ${error.message}`)
  return row
}

/** List all projects for a user, newest first. */
export async function getProjects(userId: string): Promise<DbProject[]> {
  if (!isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw new Error(`getProjects: ${error.message}`)
  return data ?? []
}

/** Get a single project by ID. */
export async function getProject(id: string): Promise<DbProject | null> {
  if (!isSupabaseConfigured) return null
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('id', id)
    .single()
  if (error) throw new Error(`getProject: ${error.message}`)
  return data
}

/** Update a project by ID with partial fields. */
export async function updateProject(id: string, data: Partial<DbProjectInsert>): Promise<DbProject | null> {
  if (!isSupabaseConfigured) return null
  const { data: row, error } = await supabase
    .from('projects')
    .update(data)
    .eq('id', id)
    .select()
    .single()
  if (error) throw new Error(`updateProject: ${error.message}`)
  return row
}

/** Delete a project by ID. Returns true on success. */
export async function deleteProject(id: string): Promise<boolean> {
  if (!isSupabaseConfigured) return false
  const { error } = await supabase.from('projects').delete().eq('id', id)
  if (error) throw new Error(`deleteProject: ${error.message}`)
  return true
}

// ── Project Files ─────────────────────────────────────────

/** Get all files for a project, ordered by path. */
export async function getProjectFiles(projectId: string): Promise<DbProjectFile[]> {
  if (!isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('project_files')
    .select('*')
    .eq('project_id', projectId)
    .order('path')
  if (error) throw new Error(`getProjectFiles: ${error.message}`)
  return data ?? []
}

/** Insert or update a file by project + path (upsert on composite key). */
export async function upsertFile(projectId: string, path: string, content: string, language?: string): Promise<DbProjectFile | null> {
  if (!isSupabaseConfigured) return null
  const insert: DbProjectFileInsert = { project_id: projectId, path, content, ...(language ? { language } : {}) }
  const { data, error } = await supabase
    .from('project_files')
    .upsert(insert, { onConflict: 'project_id,path' })
    .select()
    .single()
  if (error) throw new Error(`upsertFile: ${error.message}`)
  return data
}

// ── Messages ──────────────────────────────────────────────

/** Get chat messages for a project, oldest first. */
export async function getMessages(projectId: string): Promise<DbMessage[]> {
  if (!isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: true })
  if (error) throw new Error(`getMessages: ${error.message}`)
  return data ?? []
}

/** Add a chat message to a project's conversation. */
export async function addMessage(projectId: string, role: DbMessage['role'], content: string, metadata?: Record<string, unknown>): Promise<DbMessage | null> {
  if (!isSupabaseConfigured) return null
  const insert: DbMessageInsert = { project_id: projectId, role, content, ...(metadata ? { metadata } : {}) }
  const { data, error } = await supabase
    .from('messages')
    .insert(insert)
    .select()
    .single()
  if (error) throw new Error(`addMessage: ${error.message}`)
  return data
}

// ── Interaction Scores ────────────────────────────────────

/** Get the latest interaction score record for a project. */
export async function getScores(projectId: string): Promise<DbInteractionScore | null> {
  if (!isSupabaseConfigured) return null
  const { data, error } = await supabase
    .from('interaction_scores')
    .select('*')
    .eq('project_id', projectId)
    .order('updated_at', { ascending: false })
    .limit(1)
    .single()
  // PGRST116 = no rows found — not an error, just empty
  if (error && error.code !== 'PGRST116') throw new Error(`getScores: ${error.message}`)
  return data ?? null
}

/** Upsert interaction scores — updates existing record or creates new one. */
export async function upsertScores(projectId: string, scores: Partial<DbInteractionScoreInsert>): Promise<DbInteractionScore | null> {
  if (!isSupabaseConfigured) return null
  const existing = await getScores(projectId)
  if (existing) {
    const { data, error } = await supabase
      .from('interaction_scores')
      .update(scores)
      .eq('id', existing.id)
      .select()
      .single()
    if (error) throw new Error(`upsertScores(update): ${error.message}`)
    return data
  }
  const { data, error } = await supabase
    .from('interaction_scores')
    .insert({ project_id: projectId, ...scores })
    .select()
    .single()
  if (error) throw new Error(`upsertScores(insert): ${error.message}`)
  return data
}

// ── Control Points ────────────────────────────────────────

/** Get all control points for a project, in creation order. */
export async function getControlPoints(projectId: string): Promise<DbControlPoint[]> {
  if (!isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('control_points')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: true })
  if (error) throw new Error(`getControlPoints: ${error.message}`)
  return data ?? []
}

/** Add a new control point (decision point) to a project. */
export async function addControlPoint(projectId: string, data_: Omit<DbControlPointInsert, 'project_id'>): Promise<DbControlPoint | null> {
  if (!isSupabaseConfigured) return null
  const { data, error } = await supabase
    .from('control_points')
    .insert({ project_id: projectId, ...data_ })
    .select()
    .single()
  if (error) throw new Error(`addControlPoint: ${error.message}`)
  return data
}

/** Resolve a control point by selecting an option. */
export async function resolveControlPoint(id: string, selectedOption: string, decidedBy: 'user' | 'agent'): Promise<DbControlPoint | null> {
  if (!isSupabaseConfigured) return null
  const { data, error } = await supabase
    .from('control_points')
    .update({ selected_option: selectedOption, decided_by: decidedBy })
    .eq('id', id)
    .select()
    .single()
  if (error) throw new Error(`resolveControlPoint: ${error.message}`)
  return data
}

// ── Preferences ───────────────────────────────────────────

/** Get all preferences for a user, grouped by category. */
export async function getPreferences(userId: string): Promise<DbPreference[]> {
  if (!isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('preferences')
    .select('*')
    .eq('user_id', userId)
    .order('category')
  if (error) throw new Error(`getPreferences: ${error.message}`)
  return data ?? []
}

/** Upsert a preference (unique on user_id + category + key). */
export async function upsertPreference(userId: string, data_: Omit<DbPreferenceInsert, 'user_id'>): Promise<DbPreference | null> {
  if (!isSupabaseConfigured) return null
  const { data, error } = await supabase
    .from('preferences')
    .upsert({ user_id: userId, ...data_ }, { onConflict: 'user_id,category,key' })
    .select()
    .single()
  if (error) throw new Error(`upsertPreference: ${error.message}`)
  return data
}

/** Toggle a preference's active/inactive state. */
export async function togglePreference(id: string, active: boolean): Promise<DbPreference | null> {
  if (!isSupabaseConfigured) return null
  const { data, error } = await supabase
    .from('preferences')
    .update({ active })
    .eq('id', id)
    .select()
    .single()
  if (error) throw new Error(`togglePreference: ${error.message}`)
  return data
}

// ── Enterprise Contexts ───────────────────────────────────

/** Get all enterprise contexts for a user, most recently updated first. */
export async function getContexts(userId: string): Promise<DbEnterpriseContext[]> {
  if (!isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('enterprise_contexts')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
  if (error) throw new Error(`getContexts: ${error.message}`)
  return data ?? []
}

/** Save (insert or update) an enterprise context for a user. */
export async function saveContext(userId: string, data_: DbEnterpriseContextInsert): Promise<DbEnterpriseContext | null> {
  if (!isSupabaseConfigured) return null
  const payload = { user_id: userId, ...data_ }
  // Update if ID is provided, otherwise insert
  if (data_.id) {
    const { data, error } = await supabase
      .from('enterprise_contexts')
      .update(payload)
      .eq('id', data_.id)
      .select()
      .single()
    if (error) throw new Error(`saveContext(update): ${error.message}`)
    return data
  }
  const { data, error } = await supabase
    .from('enterprise_contexts')
    .insert(payload)
    .select()
    .single()
  if (error) throw new Error(`saveContext(insert): ${error.message}`)
  return data
}

// ── Verification Artifacts ────────────────────────────────

/** Get all verification artifacts for a project, in creation order. */
export async function getArtifacts(projectId: string): Promise<DbVerificationArtifact[]> {
  if (!isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('verification_artifacts')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: true })
  if (error) throw new Error(`getArtifacts: ${error.message}`)
  return data ?? []
}

/** Add a verification artifact (preview, diff, etc.) to a project. */
export async function addArtifact(projectId: string, data_: Omit<DbVerificationArtifactInsert, 'project_id'>): Promise<DbVerificationArtifact | null> {
  if (!isSupabaseConfigured) return null
  const { data, error } = await supabase
    .from('verification_artifacts')
    .insert({ project_id: projectId, ...data_ })
    .select()
    .single()
  if (error) throw new Error(`addArtifact: ${error.message}`)
  return data
}

/** Update a verification artifact's review status (approved/rejected). */
export async function updateArtifactStatus(id: string, status: DbVerificationArtifact['status']): Promise<DbVerificationArtifact | null> {
  if (!isSupabaseConfigured) return null
  const { data, error } = await supabase
    .from('verification_artifacts')
    .update({ status })
    .eq('id', id)
    .select()
    .single()
  if (error) throw new Error(`updateArtifactStatus: ${error.message}`)
  return data
}

// ── Design Docs ───────────────────────────────────────────

/** Get the design doc for a project (one per project). */
export async function getDesignDoc(projectId: string): Promise<DbDesignDoc | null> {
  if (!isSupabaseConfigured) return null
  const { data, error } = await supabase
    .from('design_docs')
    .select('*')
    .eq('project_id', projectId)
    .limit(1)
    .single()
  if (error && error.code !== 'PGRST116') throw new Error(`getDesignDoc: ${error.message}`)
  return data ?? null
}

/** Upsert the design doc for a project — updates existing or creates new. */
export async function upsertDesignDoc(projectId: string, data_: Partial<DbDesignDocInsert>): Promise<DbDesignDoc | null> {
  if (!isSupabaseConfigured) return null
  const existing = await getDesignDoc(projectId)
  if (existing) {
    const { data, error } = await supabase
      .from('design_docs')
      .update(data_)
      .eq('id', existing.id)
      .select()
      .single()
    if (error) throw new Error(`upsertDesignDoc(update): ${error.message}`)
    return data
  }
  const { data, error } = await supabase
    .from('design_docs')
    .insert({ project_id: projectId, ...data_ })
    .select()
    .single()
  if (error) throw new Error(`upsertDesignDoc(insert): ${error.message}`)
  return data
}
