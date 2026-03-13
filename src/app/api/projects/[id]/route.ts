/**
 * @file route.ts — /api/projects/[id]
 *
 * REST endpoints for fetching, updating, and deleting a single project by ID.
 * All operations return 503 when Supabase is not configured.
 */

import { NextRequest, NextResponse } from 'next/server'
import { getProject, updateProject, deleteProject } from '@/lib/db'
import { isSupabaseConfigured } from '@/lib/supabase'

interface RouteContext {
  params: { id: string }
}

/**
 * GET /api/projects/[id]
 * Fetch a single project by ID.
 */
export async function GET(_req: NextRequest, { params }: RouteContext) {
  if (!isSupabaseConfigured) {
    return NextResponse.json({ project: null, mock: true })
  }

  try {
    const project = await getProject(params.id)
    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 })
    }
    return NextResponse.json({ project })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

/**
 * PATCH /api/projects/[id]
 * Update a project. Body accepts partial fields (camelCase).
 */
export async function PATCH(req: NextRequest, { params }: RouteContext) {
  if (!isSupabaseConfigured) {
    return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 })
  }

  try {
    const body = await req.json()
    // Map camelCase request body to snake_case DB fields
    const update: Record<string, unknown> = {}
    if (body.name !== undefined) update.name = body.name
    if (body.problemStatement !== undefined) update.problem_statement = body.problemStatement
    if (body.status !== undefined) update.status = body.status
    if (body.enterpriseContext !== undefined) update.enterprise_context = body.enterpriseContext
    if (body.technicalProposal !== undefined) update.technical_proposal = body.technicalProposal

    const project = await updateProject(params.id, update)
    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 })
    }
    return NextResponse.json({ project })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

/**
 * DELETE /api/projects/[id]
 * Delete a project and all related data (cascade).
 */
export async function DELETE(_req: NextRequest, { params }: RouteContext) {
  if (!isSupabaseConfigured) {
    return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 })
  }

  try {
    const deleted = await deleteProject(params.id)
    if (!deleted) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 })
    }
    return NextResponse.json({ success: true })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
