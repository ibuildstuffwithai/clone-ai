/**
 * @file DesignDoc.tsx — Design document sidebar panel.
 *
 * Displays the AI-generated technical design document with collapsible
 * sections: Requirements, Architecture Plan, Implementation Plan (with
 * step-by-step progress), File Manifest, Trade-offs, and a live Progress
 * tracker tied to the current task session.
 */

'use client'

import { useState } from 'react'
import { ChevronDown, ChevronRight, FileText, Target, GitBranch, ListChecks, FolderTree, AlertTriangle, Activity, CheckCircle2, Clock, Circle } from 'lucide-react'
import { useStore } from '@/store/useStore'

// --- Sub-Components ---

/** Collapsible section container with icon and title. */
function Section({ title, icon: Icon, children, defaultOpen = true }: {
  title: string
  icon: React.ElementType
  children: React.ReactNode
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="border border-zinc-800 rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-4 py-3 bg-zinc-900/50 hover:bg-zinc-800/50 transition-colors text-left"
      >
        {open ? <ChevronDown size={14} className="text-zinc-500" /> : <ChevronRight size={14} className="text-zinc-500" />}
        <Icon size={14} className="text-indigo-400" />
        <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">{title}</span>
      </button>
      {open && <div className="px-4 py-3 border-t border-zinc-800/50">{children}</div>}
    </div>
  )
}

/** A single step in the implementation plan with status icon and dependency info. */
function PlanStep({ step, task, depends, status }: {
  step: number
  task: string
  depends: number[]
  status: 'pending' | 'in-progress' | 'done'
}) {
  const statusIcon = status === 'done'
    ? <CheckCircle2 size={14} className="text-green-500" />
    : status === 'in-progress'
    ? <Clock size={14} className="text-indigo-400 animate-pulse" />
    : <Circle size={14} className="text-zinc-600" />

  return (
    <div className="flex items-start gap-3 py-2">
      <div className="mt-0.5">{statusIcon}</div>
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono text-indigo-400/60 bg-indigo-500/10 px-1.5 py-0.5 rounded">
            Step {step}
          </span>
          {depends.length > 0 && (
            <span className="text-[10px] text-zinc-600">
              depends on: {depends.map(d => `#${d}`).join(', ')}
            </span>
          )}
        </div>
        <p className={`text-sm mt-1 ${status === 'done' ? 'text-zinc-500 line-through' : 'text-zinc-300'}`}>
          {task}
        </p>
      </div>
    </div>
  )
}

// --- Main Component ---

/**
 * DesignDoc — right-side panel showing the technical design document.
 * Maps task session progress onto plan steps for live status tracking.
 */
export default function DesignDoc() {
  const { designDoc, designDocOpen, currentSession } = useStore()

  if (!designDocOpen) return null
  if (!designDoc && !currentSession) return null

  const tasks = currentSession?.tasks || []

  /**
   * Maps a plan step index to a status based on the corresponding
   * task in the current session (if one exists at that index).
   */
  function getStepStatus(stepIndex: number): 'pending' | 'in-progress' | 'done' {
    if (!tasks.length) return 'pending'
    const task = tasks[stepIndex]
    if (!task) return 'pending'
    if (task.status === 'done') return 'done'
    if (task.status === 'in-progress') return 'in-progress'
    return 'pending'
  }

  // --- Render ---
  return (
    <div className="w-80 border-l border-zinc-800 bg-[#0e0e10] flex flex-col shrink-0 overflow-hidden">
      {/* Panel header */}
      <div className="flex items-center gap-2 px-3 py-2 border-b border-zinc-800 bg-[#111113]">
        <FileText size={14} className="text-indigo-400" />
        <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Design Document</span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3 scrollbar-thin">
        {/* Empty state */}
        {!designDoc ? (
          <div className="text-center text-zinc-600 mt-8 px-4">
            <FileText size={24} className="mx-auto mb-3 text-indigo-500/30" />
            <p className="text-sm">Submit a job to generate a technical design document.</p>
            <p className="text-xs text-zinc-700 mt-2">The AI will analyze your request and produce an architecture plan before writing code.</p>
          </div>
        ) : (
          <>
            {/* Requirements section */}
            <Section title="Requirements" icon={Target}>
              <ul className="space-y-1.5">
                {designDoc.requirements.map((req, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-zinc-300">
                    <span className="text-indigo-400 mt-1 shrink-0">•</span>
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </Section>

            {/* Architecture diagram / description */}
            <Section title="Architecture Plan" icon={GitBranch}>
              <div className="text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap">
                {designDoc.architecture}
              </div>
            </Section>

            {/* Implementation plan with live step statuses */}
            <Section title="Implementation Plan" icon={ListChecks}>
              <div className="divide-y divide-zinc-800/50">
                {designDoc.plan.map((p, i) => (
                  <PlanStep
                    key={p.step}
                    step={p.step}
                    task={p.task}
                    depends={p.depends}
                    status={getStepStatus(i)}
                  />
                ))}
              </div>
            </Section>

            {/* File manifest — what files will be created and why */}
            <Section title="File Manifest" icon={FolderTree}>
              <div className="space-y-2">
                {designDoc.files.map((f, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <span className="text-[11px] font-mono text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded shrink-0 mt-0.5">
                      {f.path}
                    </span>
                    <span className="text-xs text-zinc-500">{f.reason}</span>
                  </div>
                ))}
              </div>
            </Section>

            {/* Trade-offs and known limitations */}
            <Section title="Trade-offs & Risks" icon={AlertTriangle}>
              <ul className="space-y-1.5">
                {designDoc.tradeoffs.map((t, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-zinc-400">
                    <span className="text-yellow-500/70 mt-1 shrink-0">⚠</span>
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </Section>

            {/* Live progress tracker tied to current task session */}
            {tasks.length > 0 && (
              <Section title="Progress" icon={Activity}>
                <div className="space-y-1">
                  {tasks.map((t) => (
                    <div key={t.id} className="flex items-center gap-2 text-xs">
                      {t.status === 'done' ? (
                        <CheckCircle2 size={12} className="text-green-500" />
                      ) : t.status === 'in-progress' ? (
                        <Clock size={12} className="text-indigo-400 animate-pulse" />
                      ) : t.status === 'error' ? (
                        <AlertTriangle size={12} className="text-red-500" />
                      ) : (
                        <Circle size={12} className="text-zinc-600" />
                      )}
                      <span className={t.status === 'done' ? 'text-zinc-500' : 'text-zinc-300'}>
                        {t.label}
                      </span>
                    </div>
                  ))}
                  {/* Summary bar: completion count + progress bar */}
                  <div className="mt-2 pt-2 border-t border-zinc-800/50">
                    <div className="flex justify-between text-[10px] text-zinc-600">
                      <span>{tasks.filter(t => t.status === 'done').length}/{tasks.length} completed</span>
                      <span>
                        {tasks.every(t => t.status === 'done') ? '✅ Complete' :
                         tasks.some(t => t.status === 'in-progress') ? '⏳ In progress...' : '○ Pending'}
                      </span>
                    </div>
                    <div className="mt-1 h-1 bg-zinc-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-500"
                        style={{ width: `${tasks.length ? (tasks.filter(t => t.status === 'done').length / tasks.length) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                </div>
              </Section>
            )}
          </>
        )}
      </div>
    </div>
  )
}
