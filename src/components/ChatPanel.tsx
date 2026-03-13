/**
 * @file ChatPanel.tsx — AI chat sidebar for the CloneAI workspace.
 *
 * Provides a conversational interface where users describe what to build.
 * Sends messages to /api/chat, parses the streaming SSE response for
 * structured protocol blocks (tasks, files, decisions, design docs),
 * and updates the global store accordingly. Also renders code blocks
 * and file-change indicators inline in messages.
 */

'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { Send, Sparkles, Loader2, ChevronDown, ChevronRight, FileCode, Zap } from 'lucide-react'
import { useStore, type Task, type FileChange } from '@/store/useStore'

// --- Sub-Components ---

/** Collapsible syntax-highlighted code block inside chat messages. */
function CodeBlock({ code, language }: { code: string; language?: string }) {
  const [collapsed, setCollapsed] = useState(code.length > 500)
  return (
    <div className="my-1 rounded-md overflow-hidden border border-zinc-700/50">
      <div
        className="flex items-center justify-between px-2 py-1 bg-zinc-800/80 text-zinc-500 text-[10px] cursor-pointer"
        onClick={() => setCollapsed(!collapsed)}
      >
        <span>{language || 'code'}</span>
        {collapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
      </div>
      {!collapsed && (
        <pre className="p-2 text-xs overflow-x-auto bg-zinc-900/50 text-zinc-300">
          <code>{code}</code>
        </pre>
      )}
    </div>
  )
}

/** Expandable list of files changed by an assistant message. */
function FileChangesList({ files }: { files: FileChange[] }) {
  const [open, setOpen] = useState(false)
  if (!files.length) return null
  return (
    <div className="mt-1">
      <button onClick={() => setOpen(!open)} className="flex items-center gap-1 text-[11px] text-indigo-400 hover:text-indigo-300">
        <FileCode size={12} />
        {files.length} file{files.length > 1 ? 's' : ''} changed
        {open ? <ChevronDown size={10} /> : <ChevronRight size={10} />}
      </button>
      {open && (
        <div className="mt-1 space-y-0.5">
          {files.map((f) => (
            <div key={f.path} className="text-[11px] text-zinc-500 flex items-center gap-1 pl-2">
              <span className={f.status === 'created' ? 'text-green-500' : 'text-yellow-500'}>
                {f.status === 'created' ? '+' : '~'}
              </span>
              {f.path}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// --- Message Rendering Helpers ---

/**
 * Splits message content into text spans and collapsible code blocks
 * by matching triple-backtick fenced code regions.
 */
function renderMessageContent(content: string) {
  const parts: React.ReactNode[] = []
  const codeRegex = /```(\w+)?\n([\s\S]*?)```/g
  let lastIndex = 0
  let match
  let i = 0

  while ((match = codeRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      parts.push(<span key={i++}>{content.slice(lastIndex, match.index)}</span>)
    }
    parts.push(<CodeBlock key={i++} language={match[1]} code={match[2]} />)
    lastIndex = match.index + match[0].length
  }
  if (lastIndex < content.length) {
    parts.push(<span key={i++}>{content.slice(lastIndex)}</span>)
  }
  return parts.length ? parts : content
}

// --- Stream Protocol Parser ---

/**
 * Parses the full accumulated stream text to extract structured protocol
 * blocks: tasks, files, decisions, design-doc, and a trailing summary.
 * These blocks drive the Dashboard, DesignDoc, and file-tree updates.
 */
function parseStreamProtocol(fullText: string) {
  const tasks: Task[] = []
  const files: FileChange[] = []
  const decisions: string[] = []
  let summary = ''
  let designDoc = null

  // Extract design doc JSON block
  const designDocMatch = fullText.match(/```json:design-doc\n([\s\S]*?)```/)
  if (designDocMatch) {
    try { designDoc = JSON.parse(designDocMatch[1]) } catch { /* ignore */ }
  }

  // Extract task list
  const tasksMatch = fullText.match(/```json:tasks\n([\s\S]*?)```/)
  if (tasksMatch) {
    try {
      const parsed = JSON.parse(tasksMatch[1])
      for (const t of parsed) { tasks.push({ id: t.id, label: t.label, status: 'pending' }) }
    } catch { /* ignore */ }
  }

  // Update task statuses from task-start / task-done / task-error markers
  let m
  const startRegex = /```json:task-start\n([\s\S]*?)```/g
  while ((m = startRegex.exec(fullText)) !== null) {
    try {
      const parsed = JSON.parse(m[1])
      const t = tasks.find((x) => x.id === parsed.id)
      if (t && t.status === 'pending') { t.status = 'in-progress'; t.startedAt = Date.now() }
    } catch { /* ignore */ }
  }

  const doneRegex = /```json:task-done\n([\s\S]*?)```/g
  while ((m = doneRegex.exec(fullText)) !== null) {
    try {
      const parsed = JSON.parse(m[1])
      const t = tasks.find((x) => x.id === parsed.id)
      if (t) { t.status = 'done'; t.completedAt = Date.now() }
    } catch { /* ignore */ }
  }

  const errRegex = /```json:task-error\n([\s\S]*?)```/g
  while ((m = errRegex.exec(fullText)) !== null) {
    try {
      const parsed = JSON.parse(m[1])
      const t = tasks.find((x) => x.id === parsed.id)
      if (t) { t.status = 'error'; t.error = parsed.error }
    } catch { /* ignore */ }
  }

  // Extract generated files
  const fileRegex = /```json:file\n([\s\S]*?)```/g
  while ((m = fileRegex.exec(fullText)) !== null) {
    try {
      const parsed = JSON.parse(m[1])
      const existing = files.findIndex((f) => f.path === parsed.path)
      const change: FileChange = { path: parsed.path, content: parsed.content, status: 'created' }
      if (existing >= 0) files[existing] = change
      else files.push(change)
    } catch { /* ignore */ }
  }

  // Extract architecture decisions
  const decRegex = /```json:decision\n([\s\S]*?)```/g
  while ((m = decRegex.exec(fullText)) !== null) {
    try {
      const parsed = JSON.parse(m[1])
      decisions.push(parsed.text)
    } catch { /* ignore */ }
  }

  // Everything after the last structured block is the natural-language summary
  const allBlocks = /```json:\w+[\s\S]*?```/g
  let lastEnd = 0
  while ((m = allBlocks.exec(fullText)) !== null) { lastEnd = m.index + m[0].length }
  if (lastEnd > 0 && lastEnd < fullText.length) { summary = fullText.slice(lastEnd).trim() }
  else if (!tasksMatch) { summary = fullText.trim() }

  return { tasks, files, decisions, summary, designDoc }
}

// --- Main Component ---

/**
 * ChatPanel — the right-side chat sidebar. Handles user input, streams
 * AI responses via SSE, and incrementally updates the workspace (files,
 * tasks, design doc, preview) as structured blocks arrive.
 */
export default function ChatPanel() {
  // --- State Management ---
  const [input, setInput] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const {
    chatMessages, addChatMessage, isGenerating, setIsGenerating,
    files, updateFileContent, setFiles, setActiveFile, setPreviewHtml,
    startSession, setTasks, updateTask, addFileChange, addDecision, completeSession,
    streamingContent, setStreamingContent, appendStreamingContent, setDesignDoc,
    enterpriseContext,
  } = useStore()

  // Auto-scroll to bottom when new messages or streaming content arrives
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages, streamingContent])

  // --- Event Handlers ---

  /**
   * Sends the user's message to /api/chat, reads the SSE stream,
   * and incrementally parses structured protocol blocks to update
   * tasks, files, decisions, and the design doc in real time.
   */
  const handleSend = useCallback(async () => {
    const val = input.trim()
    if (!val || isGenerating) return
    setInput('')
    addChatMessage({ role: 'user', content: val, timestamp: Date.now() })
    setIsGenerating(true)
    startSession(val)
    setStreamingContent('')
    setDesignDoc(null)

    try {
      // Build full conversation history for context
      const apiMessages = [...chatMessages, { role: 'user' as const, content: val }].map((m) => ({
        role: m.role, content: m.content,
      }))

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: apiMessages, enterpriseContext }),
      })

      if (!res.ok) throw new Error('API error')
      const reader = res.body?.getReader()
      if (!reader) throw new Error('No response body')

      const decoder = new TextDecoder()
      let fullText = ''
      let lastParsed = { tasks: [] as Task[], files: [] as FileChange[], decisions: [] as string[], summary: '', designDoc: null as ReturnType<typeof parseStreamProtocol>['designDoc'] }

      // Read the SSE stream chunk by chunk
      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value, { stream: true })
        const lines = chunk.split('\n')

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const data = line.slice(6)
          if (data === '[DONE]') continue

          try {
            const evt = JSON.parse(data)
            if (evt.type === 'text') {
              fullText += evt.content
              appendStreamingContent(evt.content)

              // Re-parse on each chunk to detect newly completed blocks
              const parsed = parseStreamProtocol(fullText)

              // Diff against previous parse to emit incremental updates
              if (parsed.tasks.length > lastParsed.tasks.length) setTasks(parsed.tasks)
              for (const t of parsed.tasks) {
                const prev = lastParsed.tasks.find((x) => x.id === t.id)
                if (!prev || prev.status !== t.status) {
                  updateTask(t.id, { status: t.status, startedAt: t.startedAt, completedAt: t.completedAt, error: t.error })
                }
              }
              for (const f of parsed.files) {
                if (!lastParsed.files.find((x) => x.path === f.path)) addFileChange(f)
              }
              for (let di = lastParsed.decisions.length; di < parsed.decisions.length; di++) {
                addDecision(parsed.decisions[di])
              }
              if (parsed.designDoc && !lastParsed.designDoc) setDesignDoc(parsed.designDoc)
              lastParsed = parsed
            } else if (evt.type === 'error') {
              throw new Error(evt.content)
            }
          } catch (parseErr) {
            // Ignore partial JSON chunks — they'll complete in the next read
            if (parseErr instanceof Error && parseErr.message !== 'Unexpected end of JSON input') {
              if (data !== '[DONE]' && !data.startsWith('{')) continue
            }
          }
        }
      }

      // Final parse: sync generated files into the workspace file tree
      const final = parseStreamProtocol(fullText)
      if (final.files.length > 0) {
        const currentFiles = [...files]
        // Update content for existing files
        for (const f of final.files) {
          const exists = currentFiles.some((cf) => cf.path === f.path)
          if (exists) updateFileContent(f.path, f.content)
        }
        // Add new files to the tree
        const newFiles = final.files.filter((f) => !files.some((cf) => cf.path === f.path))
        if (newFiles.length > 0) {
          setFiles([...files, ...newFiles.map((f) => ({
            name: f.path.split('/').pop() || f.path,
            path: f.path, type: 'file' as const, content: f.content,
          }))])
        }
        // Auto-update preview if index.html was generated
        const indexFile = final.files.find((f) => f.path === '/index.html')
        if (indexFile) setPreviewHtml(indexFile.content)
        // Focus the first generated file in the editor
        if (final.files[0]) setActiveFile(final.files[0].path)
      }

      addChatMessage({ role: 'assistant', content: final.summary || 'Done!', timestamp: Date.now(), files: final.files })
      completeSession()
    } catch (err) {
      addChatMessage({ role: 'assistant', content: `Error: ${err instanceof Error ? err.message : 'Something went wrong'}`, timestamp: Date.now() })
      completeSession()
    } finally {
      setIsGenerating(false)
      setStreamingContent('')
    }
  }, [input, isGenerating, chatMessages, files, enterpriseContext, addChatMessage, setIsGenerating, startSession, setStreamingContent, appendStreamingContent, setTasks, updateTask, addFileChange, addDecision, completeSession, updateFileContent, setFiles, setActiveFile, setPreviewHtml, setDesignDoc])

  // --- Render ---
  return (
    <div className="w-80 border-l border-zinc-800 bg-[#111113] flex flex-col shrink-0">
      {/* Panel header */}
      <div className="flex items-center gap-2 px-3 py-2 border-b border-zinc-800">
        <Zap size={14} className="text-indigo-400" />
        <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">CloneAI Chat</span>
      </div>

      {/* Message list */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* Empty state with example prompts */}
        {chatMessages.length === 0 && !isGenerating && (
          <div className="text-center text-zinc-600 mt-8 px-4">
            <Sparkles size={24} className="mx-auto mb-3 text-indigo-500/50" />
            <p className="text-sm">Describe what you want to build and CloneAI will generate it.</p>
            <div className="mt-4 space-y-2">
              {['Build a dashboard', 'Create an inventory tracker', 'Make a customer portal'].map((s) => (
                <button
                  key={s}
                  onClick={() => setInput(s)}
                  className="block w-full text-left text-xs text-zinc-500 hover:text-indigo-400 hover:bg-indigo-500/10 px-3 py-2 rounded-lg transition-colors"
                >
                  &quot;{s}&quot;
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Chat messages — user messages right-aligned, assistant left-aligned */}
        {chatMessages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[90%] rounded-lg px-3 py-2 text-sm ${msg.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-zinc-800 text-zinc-300'}`}>
              <div className="whitespace-pre-wrap break-words">
                {renderMessageContent(msg.content)}
              </div>
              {msg.files && <FileChangesList files={msg.files} />}
            </div>
          </div>
        ))}

        {/* Streaming indicator — shows current task progress */}
        {isGenerating && (
          <div className="flex justify-start">
            <div className="bg-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-400">
              <div className="flex items-center gap-2 mb-1">
                <Loader2 size={14} className="animate-spin text-indigo-400" />
                <span className="text-indigo-400 text-xs font-medium">Building...</span>
              </div>
              {streamingContent && (
                <div className="text-[11px] text-zinc-500 max-h-20 overflow-hidden">
                  {(() => {
                    const parsed = parseStreamProtocol(streamingContent)
                    if (parsed.summary) return parsed.summary
                    const inProgress = parsed.tasks.find((t) => t.status === 'in-progress')
                    if (inProgress) return `⏳ ${inProgress.label}`
                    const lastDone = [...parsed.tasks].reverse().find((t) => t.status === 'done')
                    if (lastDone) return `✅ ${lastDone.label}`
                    return 'Analyzing request...'
                  })()}
                </div>
              )}
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input area */}
      <div className="p-3 border-t border-zinc-800">
        <div className="flex items-center gap-2 bg-zinc-800/50 rounded-lg px-3 py-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() } }}
            placeholder="Describe what to build..."
            className="flex-1 bg-transparent text-sm text-zinc-200 outline-none placeholder:text-zinc-600"
            disabled={isGenerating}
          />
          <button
            onClick={handleSend}
            disabled={isGenerating || !input.trim()}
            className="text-indigo-400 hover:text-indigo-300 disabled:text-zinc-600 disabled:cursor-not-allowed"
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}
