/**
 * @file AgentOrchestration.tsx — Multi-agent build progress view.
 *
 * Displays a list of AI agent cards (UX, Frontend, Backend, Security,
 * Integration) with real-time status, progress bars, and streaming output
 * logs. Shows overall build progress at the top.
 */

'use client'

import { useEffect, useRef } from 'react'
import { Loader2, CheckCircle2, AlertCircle, Circle } from 'lucide-react'
import { useStore, type AgentState, type AgentStatus } from '@/store/useStore'

// --- Sub-Components ---

/** Renders a small colored badge with icon for an agent's current status. */
function StatusBadge({ status }: { status: AgentStatus }) {
  switch (status) {
    case 'idle': return <span className="flex items-center gap-1 text-[10px] text-zinc-600"><Circle size={8} />Idle</span>
    case 'working': return <span className="flex items-center gap-1 text-[10px] text-indigo-400"><Loader2 size={10} className="animate-spin" />Working</span>
    case 'done': return <span className="flex items-center gap-1 text-[10px] text-green-400"><CheckCircle2 size={10} />Complete</span>
    case 'error': return <span className="flex items-center gap-1 text-[10px] text-red-400"><AlertCircle size={10} />Error</span>
  }
}

/**
 * AgentCard — displays a single agent's status, current task, progress bar,
 * and scrollable output log. Border color changes based on status.
 */
function AgentCard({ agent }: { agent: AgentState }) {
  const outputRef = useRef<HTMLDivElement>(null)

  // Auto-scroll output log to bottom when new lines appear
  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight
    }
  }, [agent.output])

  return (
    <div className={`rounded-xl border p-4 transition-all ${
      agent.status === 'working'
        ? 'bg-indigo-500/5 border-indigo-500/30 shadow-lg shadow-indigo-500/5'
        : agent.status === 'done'
        ? 'bg-green-500/5 border-green-500/20'
        : agent.status === 'error'
        ? 'bg-red-500/5 border-red-500/20'
        : 'bg-zinc-800/20 border-zinc-700/30'
    }`}>
      {/* Agent header: emoji + name + current task + status badge */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-lg">{agent.emoji}</span>
          <div>
            <div className="text-sm font-medium text-zinc-200">{agent.label}</div>
            {agent.currentTask && (
              <div className="text-[11px] text-zinc-500">{agent.currentTask}</div>
            )}
          </div>
        </div>
        <StatusBadge status={agent.status} />
      </div>

      {/* Progress bar — only visible while working */}
      {agent.status === 'working' && (
        <div className="h-1 bg-zinc-800 rounded-full overflow-hidden mb-3">
          <div
            className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-700"
            style={{ width: `${agent.progress}%` }}
          />
        </div>
      )}

      {/* Output log — monospace scrollable list of completed items */}
      {agent.output.length > 0 && (
        <div ref={outputRef} className="max-h-24 overflow-y-auto space-y-0.5 scrollbar-thin">
          {agent.output.map((line, i) => (
            <div key={i} className="text-[11px] font-mono text-zinc-500 flex items-start gap-1.5">
              <span className="text-zinc-700 shrink-0">›</span>
              <span>{line}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// --- Main Component ---

/**
 * AgentOrchestration — the full agent panel showing all 5 agents
 * and an aggregate progress bar with completion counts.
 */
export default function AgentOrchestration() {
  const { agents } = useStore()

  // --- Derived State ---
  const totalDone = agents.filter(a => a.status === 'done').length
  const totalWorking = agents.filter(a => a.status === 'working').length
  const overallProgress = agents.reduce((sum, a) => sum + a.progress, 0) / agents.length

  // --- Render ---
  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="max-w-3xl mx-auto">
        {/* Header with aggregate stats */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold text-zinc-200">Agent Orchestration</h2>
            <p className="text-sm text-zinc-500">AI engineering team building your application</p>
          </div>
          <div className="text-right">
            <div className="text-sm text-zinc-400">
              {totalDone}/{agents.length} agents complete
              {totalWorking > 0 && <span className="text-indigo-400 ml-2">• {totalWorking} active</span>}
            </div>
            {/* Overall progress bar */}
            <div className="w-32 h-1.5 bg-zinc-800 rounded-full overflow-hidden mt-1">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-500"
                style={{ width: `${overallProgress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Agent cards grid */}
        <div className="grid grid-cols-1 gap-3">
          {agents.map((agent) => (
            <AgentCard key={agent.role} agent={agent} />
          ))}
        </div>
      </div>
    </div>
  )
}
