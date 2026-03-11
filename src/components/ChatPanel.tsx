'use client'

import { useState, useRef, useEffect } from 'react'
import { Send, Sparkles, Loader2 } from 'lucide-react'
import { useStore } from '@/store/useStore'

export default function ChatPanel() {
  const [input, setInput] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const { chatMessages, addChatMessage, isGenerating, setIsGenerating, setFiles, files, updateFileContent, setActiveFile, setPreviewHtml } = useStore()

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages])

  const handleSend = async () => {
    if (!input.trim() || isGenerating) return
    const userMsg = input.trim()
    setInput('')
    addChatMessage({ role: 'user', content: userMsg, timestamp: Date.now() })
    setIsGenerating(true)

    try {
      const apiMessages = [...chatMessages, { role: 'user', content: userMsg }].map((m) => ({
        role: m.role,
        content: m.content,
      }))

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: apiMessages }),
      })

      if (!res.ok) throw new Error('API error')
      const data = await res.json()

      if (data.error) throw new Error(data.error)

      addChatMessage({ role: 'assistant', content: data.message || 'Done!', timestamp: Date.now() })

      // Apply file changes
      if (data.files && data.files.length > 0) {
        const currentFiles = [...files]
        for (const f of data.files) {
          const exists = currentFiles.some((cf) => cf.path === f.path)
          if (exists) {
            updateFileContent(f.path, f.content)
          } else {
            currentFiles.push({ name: f.path.split('/').pop() || f.path, path: f.path, type: 'file', content: f.content })
          }
        }
        // Update files if new ones were added
        const newFiles = data.files.filter((f: { path: string }) => !files.some((cf) => cf.path === f.path))
        if (newFiles.length > 0) {
          setFiles([...files, ...newFiles.map((f: { path: string; content: string }) => ({
            name: f.path.split('/').pop() || f.path,
            path: f.path,
            type: 'file' as const,
            content: f.content,
          }))])
        }

        // Update preview with index.html
        const indexFile = data.files.find((f: { path: string }) => f.path === '/index.html')
        if (indexFile) {
          setPreviewHtml(indexFile.content)
        }

        // Open first changed file
        if (data.files[0]) {
          setActiveFile(data.files[0].path)
        }
      }
    } catch (err) {
      addChatMessage({ role: 'assistant', content: `Error: ${err instanceof Error ? err.message : 'Something went wrong'}`, timestamp: Date.now() })
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <div className="w-80 border-l border-zinc-800 bg-[#111113] flex flex-col shrink-0">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-zinc-800">
        <Sparkles size={14} className="text-indigo-400" />
        <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">AI Chat</span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {chatMessages.length === 0 && (
          <div className="text-center text-zinc-600 mt-8 px-4">
            <Sparkles size={24} className="mx-auto mb-3 text-indigo-500/50" />
            <p className="text-sm">Describe what you want to build and I&apos;ll generate the code for you.</p>
            <div className="mt-4 space-y-2">
              {['Build a landing page', 'Create a todo app', 'Make a calculator'].map((s) => (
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
        {chatMessages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[90%] rounded-lg px-3 py-2 text-sm ${
                msg.role === 'user'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-zinc-800 text-zinc-300'
              }`}
            >
              {msg.content}
            </div>
          </div>
        ))}
        {isGenerating && (
          <div className="flex justify-start">
            <div className="bg-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-400 flex items-center gap-2">
              <Loader2 size={14} className="animate-spin" /> Generating...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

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
