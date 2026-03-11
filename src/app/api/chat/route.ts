import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

const SYSTEM_PROMPT = `You are Holly Code AI, an expert web developer. When the user asks you to build or modify something, respond with the complete file contents.

IMPORTANT: Structure your response as JSON with this format:
{
  "message": "Brief explanation of what you did",
  "files": [
    { "path": "/index.html", "content": "..." },
    { "path": "/style.css", "content": "..." },
    { "path": "/script.js", "content": "..." }
  ]
}

Rules:
- Always return valid JSON
- Always include the full file content, not partial updates
- Use modern HTML5, CSS3, and vanilla JavaScript
- Make beautiful, responsive UIs with clean design
- Use Inter font from Google Fonts when appropriate
- Dark themes preferred unless asked otherwise
- Include all CSS inline in the HTML file or in style.css
- If the user just asks a question without requesting code, return: { "message": "your answer", "files": [] }
- Be creative and make things look polished and professional`

export async function POST(req: NextRequest) {
  try {
    const { messages } = await req.json()

    const anthropicMessages = messages.map((m: { role: string; content: string }) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    }))

    const response = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 8192,
      system: SYSTEM_PROMPT,
      messages: anthropicMessages,
    })

    const text = response.content
      .filter((b) => b.type === 'text')
      .map((b) => {
        if (b.type === 'text') return b.text
        return ''
      })
      .join('')

    // Try to parse JSON from response
    let parsed
    try {
      // Extract JSON from possible markdown code blocks
      const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/) 
      const jsonStr = jsonMatch ? jsonMatch[1].trim() : text.trim()
      parsed = JSON.parse(jsonStr)
    } catch {
      parsed = { message: text, files: [] }
    }

    return NextResponse.json(parsed)
  } catch (error: unknown) {
    console.error('Chat API error:', error)
    const message = error instanceof Error ? error.message : 'Unknown error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
