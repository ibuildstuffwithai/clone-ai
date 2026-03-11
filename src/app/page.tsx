'use client'

import { Code2, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import FileTree from '@/components/FileTree'
import CodeEditor from '@/components/CodeEditor'
import Preview from '@/components/Preview'
import ChatPanel from '@/components/ChatPanel'
import { useStore } from '@/store/useStore'

export default function Home() {
  const { sidebarOpen, toggleSidebar } = useStore()

  return (
    <div className="h-screen flex flex-col bg-[#0e0e10] text-zinc-200">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-800 bg-[#111113]">
        <div className="flex items-center gap-3">
          <button onClick={toggleSidebar} className="text-zinc-500 hover:text-indigo-400">
            {sidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
          </button>
          <div className="flex items-center gap-2">
            <Code2 size={20} className="text-indigo-400" />
            <span className="font-semibold text-sm bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
              Holly Code
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-zinc-600 px-2 py-1 rounded bg-zinc-800/50">
            ⌘ + Enter to send
          </span>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        <FileTree />
        <CodeEditor />
        <Preview />
        <ChatPanel />
      </div>
    </div>
  )
}
