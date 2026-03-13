/**
 * @file route.ts — POST /api/chat
 *
 * Streaming chat endpoint that proxies user messages to the Anthropic API
 * (Claude) and returns Server-Sent Events (SSE). When no API key is set,
 * falls back to a mock demo stream that showcases the structured protocol
 * (design-doc, tasks, files, control-points, verification, preferences).
 */

import { NextRequest } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'

// --- System Prompt Builder ---

/**
 * Constructs the system prompt for Claude, optionally injecting enterprise
 * context (org info, tech stack, compliance, design standards, data sources)
 * so the AI can make context-aware technology and architecture decisions.
 */
function buildSystemPrompt(enterpriseContext?: Record<string, unknown>): string {
  let contextBlock = ''
  if (enterpriseContext && (enterpriseContext as { configured?: boolean }).configured) {
    const ctx = enterpriseContext as {
      organization?: { name?: string; industry?: string; techStack?: string[] }
      infrastructure?: { databases?: string[]; cloud?: string[]; authProviders?: string[] }
      compliance?: { frameworks?: string[]; dataResidency?: string }
      designStandards?: { uiFramework?: string; colorScheme?: string; componentLibrary?: string }
      dataSources?: { connected?: string[] }
    }
    contextBlock = `

ENTERPRISE CONTEXT (use this to inform all decisions):
- Organization: ${ctx.organization?.name || 'Unknown'} (${ctx.organization?.industry || 'Unknown industry'})
- Tech Stack: ${ctx.organization?.techStack?.join(', ') || 'Not specified'}
- Databases: ${ctx.infrastructure?.databases?.join(', ') || 'Not specified'}
- Cloud: ${ctx.infrastructure?.cloud?.join(', ') || 'Not specified'}
- Auth: ${ctx.infrastructure?.authProviders?.join(', ') || 'Not specified'}
- Compliance: ${ctx.compliance?.frameworks?.join(', ') || 'None specified'}
- Data Residency: ${ctx.compliance?.dataResidency || 'No requirement'}
- UI Framework: ${ctx.designStandards?.uiFramework || 'Not specified'}
- Color Scheme: ${ctx.designStandards?.colorScheme || 'Dark'}
- Component Library: ${ctx.designStandards?.componentLibrary || 'Not specified'}
- Connected Systems: ${ctx.dataSources?.connected?.join(', ') || 'None'}

When making technology choices, ALWAYS prefer technologies from the org's existing stack. Justify choices by referencing the enterprise context.`
  }

  return `You are CloneAI, an enterprise AI software builder. You build production-ready, enterprise-grade applications through conversation. When the user describes a problem, you design and build a solution.${contextBlock}

INTERACTION QUALITY BLOCKS: You may also output these structured blocks to drive the 4-pillar interaction system:
- \`\`\`json:intent { "requirements": [...], "ambiguities": [...] } \`\`\` — parsed requirements
- \`\`\`json:control-point { "id": "cp-X", "label": "...", "options": [...], "urgency": "blocking|important|minor" } \`\`\` — decision points
- \`\`\`json:verification { "type": "preview|api-test|data|diff", "content": "..." } \`\`\` — verification artifacts
- \`\`\`json:preference { "category": "...", "key": "...", "value": "...", "source": "explicit|inferred" } \`\`\` — detected preferences

STEP 0 - DESIGN DOC: Before anything else, output a technical design document as a JSON block:
\`\`\`json:design-doc
{
  "requirements": ["What you understood from the prompt"],
  "architecture": "Component structure, data flow, patterns chosen",
  "plan": [{"step": 1, "task": "Description", "depends": []}],
  "files": [{"path": "/index.html", "reason": "Main entry point"}],
  "tradeoffs": ["Trade-off 1", "Known limitation"]
}
\`\`\`

STEP 1 - PLAN: Output a task plan:
\`\`\`json:tasks
[{ "id": "task-1", "label": "Description" }]
\`\`\`

STEP 2 - EXECUTE: For each task use these markers:
- \`\`\`json:task-start { "id": "task-1" } \`\`\`
- \`\`\`json:decision { "text": "Rationale for choice" } \`\`\`
- \`\`\`json:file { "path": "/file.html", "content": "..." } \`\`\`
- \`\`\`json:task-done { "id": "task-1" } \`\`\`

STEP 3 - SUMMARY: Brief natural language summary.

Rules:
- Always output tasks block first
- Build enterprise-grade, production-ready UIs
- Dark theme with indigo/purple accents unless asked otherwise
- Reference enterprise context in decisions when available
- Be creative and make things polished`
}

// --- POST Handler ---

/**
 * POST /api/chat
 * Accepts { messages, enterpriseContext } and returns an SSE stream.
 * If ANTHROPIC_API_KEY is missing, returns a mock demo stream instead.
 */
export async function POST(req: NextRequest) {
  try {
    const { messages, enterpriseContext } = await req.json()
    const systemPrompt = buildSystemPrompt(enterpriseContext)

    const apiKey = process.env.ANTHROPIC_API_KEY

    // --- Fallback: mock demo stream when no API key ---
    if (!apiKey) {
      const encoder = new TextEncoder()
      const ctx = enterpriseContext as {
        configured?: boolean
        organization?: { name?: string; techStack?: string[] }
        designStandards?: { uiFramework?: string }
        dataSources?: { connected?: string[] }
      } | undefined
      const orgName = ctx?.organization?.name || 'your organization'
      const hasReact = ctx?.organization?.techStack?.includes('React')
      const uiFw = ctx?.designStandards?.uiFramework || 'Tailwind CSS'

      // Pre-built SSE events that demonstrate the full structured protocol
      const stream = new ReadableStream({
        async start(controller) {
          const events = [
            { type: 'text', content: `\`\`\`json:intent\n{"requirements":["Build enterprise application for ${orgName}","Integrate with existing systems","Follow compliance standards"],"ambiguities":["Authentication method not specified","Data volume unclear"]}\n\`\`\`\n\n` },
            { type: 'text', content: `\`\`\`json:preference\n{"category":"Tech Stack","key":"React","value":"Preferred frontend framework","source":"inferred"}\n\`\`\`\n\n` },
            { type: 'text', content: `\`\`\`json:design-doc\n{\n  "requirements": ["Build enterprise application for ${orgName}", "Integrate with existing systems", "Follow compliance standards"],\n  "architecture": "Full-stack application using ${hasReact ? 'React (org standard)' : 'React'} with ${uiFw}. API layer with authentication. Database-backed with caching.",\n  "plan": [{"step": 1, "task": "Create application structure", "depends": []}, {"step": 2, "task": "Build UI components", "depends": [1]}, {"step": 3, "task": "Add data layer", "depends": [1]}],\n  "files": [{"path": "/index.html", "reason": "Main application entry point"}],\n  "tradeoffs": ["Using ${hasReact ? 'React per org standards' : 'vanilla JS for simplicity'}", "Mock data — connect real APIs in production"]\n}\n\`\`\`\n\n` },
            { type: 'text', content: '```json:tasks\n[\n  { "id": "task-1", "label": "Setting up application structure" },\n  { "id": "task-2", "label": "Building UI components" },\n  { "id": "task-3", "label": "Adding enterprise integrations" }\n]\n```\n\n' },
            { type: 'text', content: '```json:task-start\n{ "id": "task-1" }\n```\n\n' },
            { type: 'text', content: `\`\`\`json:decision\n{ "text": "Using ${uiFw} per ${orgName} design standards for consistent UI" }\n\`\`\`\n\n` },
            { type: 'text', content: '```json:file\n{ "path": "/index.html", "content": "<!DOCTYPE html>\\n<html lang=\\"en\\">\\n<head>\\n  <meta charset=\\"UTF-8\\">\\n  <title>CloneAI App</title>\\n  <style>\\n    * { margin: 0; padding: 0; box-sizing: border-box; }\\n    body { font-family: Inter, sans-serif; background: #0e0e10; color: #e4e4e7; min-height: 100vh; }\\n    .app { max-width: 1200px; margin: 0 auto; padding: 2rem; }\\n    h1 { background: linear-gradient(135deg, #818cf8, #a78bfa); -webkit-background-clip: text; -webkit-text-fill-color: transparent; font-size: 2rem; margin-bottom: 1rem; }\\n    .card { background: #18181b; border: 1px solid #27272a; border-radius: 12px; padding: 1.5rem; margin-bottom: 1rem; }\\n    .card h2 { color: #818cf8; font-size: 1.1rem; margin-bottom: 0.5rem; }\\n    .card p { color: #a1a1aa; font-size: 0.9rem; line-height: 1.6; }\\n    .badge { display: inline-block; background: rgba(99,102,241,0.15); color: #818cf8; padding: 4px 12px; border-radius: 20px; font-size: 0.75rem; }\\n  </style>\\n</head>\\n<body>\\n  <div class=\\"app\\">\\n    <span class=\\"badge\\">Enterprise Application</span>\\n    <h1>Built by CloneAI</h1>\\n    <div class=\\"card\\">\\n      <h2>Dashboard</h2>\\n      <p>Production-ready application built with enterprise context. API key not set — this is a demo.</p>\\n    </div>\\n    <div class=\\"card\\">\\n      <h2>Integrations</h2>\\n      <p>Connected systems will appear here when deployed.</p>\\n    </div>\\n  </div>\\n</body>\\n</html>" }\n```\n\n' },
            { type: 'text', content: '```json:task-done\n{ "id": "task-1" }\n```\n\n' },
            { type: 'text', content: '```json:task-start\n{ "id": "task-2" }\n```\n```json:task-done\n{ "id": "task-2" }\n```\n\n' },
            { type: 'text', content: '```json:task-start\n{ "id": "task-3" }\n```\n```json:task-done\n{ "id": "task-3" }\n```\n\n' },
            { type: 'text', content: `\`\`\`json:control-point\n{"id":"cp-deploy","label":"Deployment Target","options":[{"label":"Vercel","description":"Serverless, great for Next.js"},{"label":"AWS","description":"Full control, enterprise-grade"}],"urgency":"important"}\n\`\`\`\n\n` },
            { type: 'text', content: `\`\`\`json:verification\n{"type":"preview","content":"<html><body style=\\"background:#0e0e10;color:#e4e4e7;font-family:Inter,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh\\"><h1 style=\\"background:linear-gradient(135deg,#818cf8,#a78bfa);-webkit-background-clip:text;-webkit-text-fill-color:transparent\\">Built by CloneAI</h1></body></html>"}\n\`\`\`\n\n` },
            { type: 'text', content: `Built an enterprise application for ${orgName}. Set your \`ANTHROPIC_API_KEY\` for full AI capabilities with context-aware code generation.` },
          ]
          // Emit each event with a small delay to simulate streaming
          for (const evt of events) {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(evt)}\n\n`))
            await new Promise((r) => setTimeout(r, 300))
          }
          controller.enqueue(encoder.encode('data: [DONE]\n\n'))
          controller.close()
        },
      })
      return new Response(stream, {
        headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' },
      })
    }

    // --- Real Anthropic API streaming ---
    const client = new Anthropic({ apiKey })
    const anthropicMessages = messages.map((m: { role: string; content: string }) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    }))

    const response = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 8192,
      system: systemPrompt,
      messages: anthropicMessages,
      stream: true,
    })

    // Convert Anthropic's stream into SSE format for the client
    const encoder = new TextEncoder()
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const event of response) {
            // Only forward text deltas; ignore other event types
            if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ type: 'text', content: event.delta.text })}\n\n`)
              )
            }
          }
          controller.enqueue(encoder.encode('data: [DONE]\n\n'))
          controller.close()
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Stream error'
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'error', content: msg })}\n\n`))
          controller.close()
        }
      },
    })

    return new Response(stream, {
      headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' },
    })
  } catch (error: unknown) {
    console.error('Chat API error:', error)
    const message = error instanceof Error ? error.message : 'Unknown error'
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
