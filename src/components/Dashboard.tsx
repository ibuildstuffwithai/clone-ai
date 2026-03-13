/**
 * @file Dashboard.tsx — Activity sidebar showing build session progress.
 *
 * Displays the current task session's status: prompt, elapsed time,
 * task list with status icons, file changes, architecture decisions,
 * and errors. Only visible when `dashboardOpen` is true. Updates in
 * real time as the AI streams its response.
 */

'use client'

import { useStore, type TaskStatus } from '@/store/useStore'
import { Activity, CheckCircle2, Circle, Loader2, AlertCircle, Clock, FileCode, Lightbulb, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'

// --- Sub-Components ---

/** Maps a task status to its corresponding icon. */
function StatusIcon({ status }: { status: TaskStatus }) {
  switch (status) {
    case 'pending': return <Circle size={14} className="text-zinc-600" />
    case 'in-progress': return <Loader2 size={14} className="animate-spin text-indigo-400" />
    case 'done': return <CheckCircle2 size={14} className="text-green-500" />
    case 'error': return <XCircle size={14} className="text-red-500" />
  }
}

/** Live elapsed-time counter for individual tasks. Updates every 100ms while running. */
function ElapsedTime({ startedAt, completedAt }: { startedAt?: number; completedAt?: number }) {
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    // Only tick while the task is in-progress (started but not completed)
    if (startedAt && !completedAt) {
      const interval = setInterval(() => setNow(Date.now()), 100)
      return () => clearInterval(interval)
    }
  }, [startedAt, completedAt])

  if (!startedAt) return null
  const elapsed = (completedAt || now) - startedAt
  const seconds = (elapsed / 1000).toFixed(1)
  return <span className="text-[10px] text-zinc-600 tabular-nums">{seconds}s</span>
}

/** Live session timer showing total build duration (mm:ss format). */
function SessionTimer({ startedAt, completedAt }: { startedAt: number; completedAt?: number }) {
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    if (!completedAt) {
      const interval = setInterval(() => setNow(Date.now()), 100)
      return () => clearInterval(interval)
    }
  }, [completedAt])

  const elapsed = (completedAt || now) - startedAt
  const seconds = Math.floor(elapsed / 1000)
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return (
    <span className="text-[10px] text-zinc-500 tabular-nums flex items-center gap-1">
      <Clock size={10} />
      {mins > 0 ? `${mins}m ${secs}s` : `${secs}s`}
    </span>
  )
}

// --- Main Component ---

/**
 * Dashboard — collapsible right-side panel showing the active build
 * session's tasks, files, decisions, and errors.
 */
export default function Dashboard() {
  const { currentSession, dashboardOpen } = useStore()

  // Hidden when panel is closed
  if (!dashboardOpen) return null

  // --- Render ---
  return (
    <div className="w-72 border-l border-zinc-800 bg-[#111113] flex flex-col shrink-0 overflow-hidden">
      {/* Panel header */}
      <div className="flex items-center gap-2 px-3 py-2 border-b border-zinc-800">
        <Activity size={14} className="text-indigo-400" />
        <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Activity</span>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Empty state — no active session */}
        {!currentSession ? (
          <div className="flex flex-col items-center justify-center h-full text-zinc-600 px-4">
            <Activity size={24} className="mb-2 text-zinc-700" />
            <p className="text-xs text-center">Send a message to see the AI&apos;s work progress here</p>
          </div>
        ) : (
          <div className="p-3 space-y-4">
            {/* Session Header — status + elapsed time + prompt */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-medium text-zinc-400">
                  {currentSession.completedAt ? '✅ Completed' : '⏳ Working...'}
                </span>
                <SessionTimer startedAt={currentSession.startedAt} completedAt={currentSession.completedAt} />
              </div>
              <p className="text-xs text-zinc-500 truncate">{currentSession.prompt}</p>
            </div>

            {/* Tasks — color-coded by status */}
            {currentSession.tasks.length > 0 && (
              <div>
                <h3 className="text-[10px] font-semibold text-zinc-600 uppercase tracking-wider mb-2">Tasks</h3>
                <div className="space-y-1">
                  {currentSession.tasks.map((task) => (
                    <div
                      key={task.id}
                      className={`flex items-start gap-2 px-2 py-1.5 rounded text-xs ${
                        task.status === 'in-progress' ? 'bg-indigo-500/10 border border-indigo-500/20' :
                        task.status === 'done' ? 'bg-green-500/5' :
                        task.status === 'error' ? 'bg-red-500/10 border border-red-500/20' :
                        'bg-zinc-800/30'
                      }`}
                    >
                      <div className="mt-0.5 shrink-0">
                        <StatusIcon status={task.status} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className={`${
                          task.status === 'done' ? 'text-zinc-500' :
                          task.status === 'in-progress' ? 'text-indigo-300' :
                          task.status === 'error' ? 'text-red-400' :
                          'text-zinc-500'
                        }`}>
                          {task.label}
                        </span>
                        {task.error && (
                          <p className="text-[10px] text-red-400 mt-0.5">{task.error}</p>
                        )}
                      </div>
                      <ElapsedTime startedAt={task.startedAt} completedAt={task.completedAt} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* File Changes — list of created/modified files */}
            {currentSession.fileChanges.length > 0 && (
              <div>
                <h3 className="text-[10px] font-semibold text-zinc-600 uppercase tracking-wider mb-2 flex items-center gap-1">
                  <FileCode size={10} /> Files Changed
                </h3>
                <div className="space-y-0.5">
                  {currentSession.fileChanges.map((f) => (
                    <div key={f.path} className="flex items-center gap-2 text-xs px-2 py-1 rounded bg-zinc-800/30">
                      <span className={f.status === 'created' ? 'text-green-500' : 'text-yellow-500'}>
                        {f.status === 'created' ? '+' : '~'}
                      </span>
                      <span className="text-zinc-400 truncate font-mono text-[11px]">{f.path}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Architecture Decisions — reasoning log */}
            {currentSession.decisions.length > 0 && (
              <div>
                <h3 className="text-[10px] font-semibold text-zinc-600 uppercase tracking-wider mb-2 flex items-center gap-1">
                  <Lightbulb size={10} /> Decisions
                </h3>
                <div className="space-y-1">
                  {currentSession.decisions.map((d) => (
                    <div key={d.id} className="text-[11px] text-zinc-500 px-2 py-1 rounded bg-zinc-800/30 border-l-2 border-indigo-500/30">
                      {d.text}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Errors */}
            {currentSession.errors.length > 0 && (
              <div>
                <h3 className="text-[10px] font-semibold text-red-600 uppercase tracking-wider mb-2 flex items-center gap-1">
                  <AlertCircle size={10} /> Errors
                </h3>
                <div className="space-y-1">
                  {currentSession.errors.map((e, i) => (
                    <div key={i} className="text-[11px] text-red-400 px-2 py-1 rounded bg-red-500/10">
                      {e}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
