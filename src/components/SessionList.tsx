/**
 * @file SessionList.tsx — Session sidebar for managing multiple app sessions.
 *
 * Displays a sorted list of all app sessions (newest first) with status
 * indicators, message counts, and relative timestamps. Allows switching
 * between sessions and deleting inactive ones. Only visible when the
 * session sidebar is open.
 */

'use client'

import { History, X, Trash2, Clock, MessageSquare, ChevronRight } from 'lucide-react'
import { useStore } from '@/store/useStore'

/**
 * SessionList — collapsible sidebar showing all app sessions.
 * Active session is highlighted; inactive sessions can be switched to or deleted.
 */
export default function SessionList() {
  // --- State Management ---
  const {
    appSessions,
    currentAppSessionId,
    switchAppSession,
    deleteAppSession,
    sessionSidebarOpen,
    toggleSessionSidebar,
  } = useStore()

  // Hidden when sidebar is closed
  if (!sessionSidebarOpen) return null

  // Sort sessions newest first
  const sorted = [...appSessions].sort((a, b) => b.createdAt - a.createdAt)

  // --- Render ---
  return (
    <div className="w-72 border-r border-zinc-800 bg-[#111113] flex flex-col h-full shrink-0">
      {/* Header with session count */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
        <div className="flex items-center gap-2 text-sm font-medium text-zinc-300">
          <History size={14} className="text-indigo-400" />
          Sessions
          <span className="text-[10px] text-zinc-600 bg-zinc-800 px-1.5 py-0.5 rounded-full">
            {appSessions.length}
          </span>
        </div>
        <button
          onClick={toggleSessionSidebar}
          className="text-zinc-600 hover:text-zinc-400 transition-colors"
        >
          <X size={14} />
        </button>
      </div>

      {/* Session list */}
      <div className="flex-1 overflow-y-auto">
        {/* Empty state */}
        {sorted.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-zinc-600 px-4">
            <History size={24} className="mb-2 opacity-40" />
            <p className="text-xs text-center">No sessions yet. Start a new project to create one.</p>
          </div>
        ) : (
          <div className="p-2 space-y-1">
            {sorted.map((session) => {
              const isActive = session.id === currentAppSessionId
              // Status dot color: indigo=active, green=complete, gray=archived
              const statusColor =
                session.status === 'active'
                  ? 'bg-indigo-500'
                  : session.status === 'complete'
                  ? 'bg-green-500'
                  : 'bg-zinc-600'

              return (
                <button
                  key={session.id}
                  onClick={() => {
                    if (!isActive) switchAppSession(session.id)
                  }}
                  className={`w-full text-left p-3 rounded-lg transition-all group relative ${
                    isActive
                      ? 'bg-indigo-500/10 border border-indigo-500/30'
                      : 'hover:bg-zinc-800/60 border border-transparent'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {/* Status indicator dot */}
                    <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${statusColor} ${
                      session.status === 'active' && isActive ? 'animate-pulse' : ''
                    }`} />
                    <div className="flex-1 min-w-0">
                      <div className={`text-sm font-medium truncate ${
                        isActive ? 'text-indigo-300' : 'text-zinc-300'
                      }`}>
                        {session.name}
                      </div>
                      {/* Metadata: relative time + message count */}
                      <div className="flex items-center gap-3 mt-1">
                        <span className="flex items-center gap-1 text-[10px] text-zinc-600">
                          <Clock size={9} />
                          {formatDate(session.createdAt)}
                        </span>
                        <span className="flex items-center gap-1 text-[10px] text-zinc-600">
                          <MessageSquare size={9} />
                          {session.messages.length}
                        </span>
                      </div>
                    </div>
                    {/* Chevron for inactive sessions */}
                    {!isActive && (
                      <ChevronRight size={12} className="text-zinc-700 group-hover:text-zinc-500 mt-1 shrink-0" />
                    )}
                  </div>
                  {/* Delete button — visible on hover for inactive sessions */}
                  {!isActive && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        deleteAppSession(session.id)
                      }}
                      className="absolute top-2 right-2 text-zinc-700 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity p-1"
                    >
                      <Trash2 size={11} />
                    </button>
                  )}
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

// --- Helpers ---

/** Formats a timestamp as a human-readable relative time string. */
function formatDate(ts: number): string {
  const d = new Date(ts)
  const now = new Date()
  const diffMs = now.getTime() - d.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  if (diffMins < 1) return 'just now'
  if (diffMins < 60) return `${diffMins}m ago`
  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return `${diffHours}h ago`
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays < 7) return `${diffDays}d ago`
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}
