/**
 * @file route.ts — /api/projects
 *
 * REST endpoints for listing and creating projects.
 * Returns mock/empty data when Supabase is not configured.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createProject, getProjects } from '@/lib/db'
import { isSupabaseConfigured } from '@/lib/supabase'

/**
 * GET /api/projects?userId=...
 * List all projects for the authenticated user.
 */
export async function GET(req: NextRequest) {
  // Graceful fallback when DB is not connected
  if (!isSupabaseConfigured) {
    return NextResponse.json({ projects: [], mock: true })
  }

  const userId = req.nextUrl.searchParams.get('userId')
  if (!userId) {
    return NextResponse.json({ error: 'userId is required' }, { status: 400 })
  }

  try {
    const projects = await getProjects(userId)
    return NextResponse.json({ projects })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

/**
 * POST /api/projects
 * Create a new project.
 * Body: { userId, name, problemStatement, status?, enterpriseContext?, technicalProposal? }
 */
export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured) {
    return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 })
  }

  try {
    const body = await req.json()
    const { userId, name, problemStatement, status, enterpriseContext, technicalProposal } = body

    if (!name || !problemStatement) {
      return NextResponse.json({ error: 'name and problemStatement are required' }, { status: 400 })
    }

    // Map camelCase request fields to snake_case DB columns
    const project = await createProject({
      user_id: userId ?? null,
      name,
      problem_statement: problemStatement,
      ...(status ? { status } : {}),
      ...(enterpriseContext ? { enterprise_context: enterpriseContext } : {}),
      ...(technicalProposal ? { technical_proposal: technicalProposal } : {}),
    })

    return NextResponse.json({ project }, { status: 201 })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
