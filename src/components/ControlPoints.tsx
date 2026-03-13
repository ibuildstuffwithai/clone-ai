/**
 * @file ControlPoints.tsx — Decision point panel (Pillar 2: Steerability).
 *
 * Displays architectural decision points (e.g., database choice, auth
 * strategy) that the user can resolve manually or delegate to the AI.
 * Each control point has urgency level, options with descriptions, and
 * tracks who made the decision (user vs agent). Resolving points
 * updates the steerability interaction score.
 */

'use client'

import { useState } from 'react'
import { ChevronDown, ChevronRight, Zap } from 'lucide-react'
import { useStore } from '@/store/useStore'

export default function ControlPoints() {
  const { controlPoints, resolveControlPoint, setInteractionScores, interactionScores } = useStore()
  const [expanded, setExpanded] = useState<string | null>(null)

  if (controlPoints.length === 0) return null

  // --- Helpers ---

  /** Maps urgency level to a colored emoji indicator. */
  const urgencyIcon = (u: string) => u === 'blocking' ? '🔴' : u === 'important' ? '🟡' : '🟢'
  const resolved = controlPoints.filter(cp => cp.selected !== null).length
  const total = controlPoints.length

  /** Resolves a control point as a user decision and bumps steerability score. */
  const handleSelect = (cpId: string, optionLabel: string) => {
    resolveControlPoint(cpId, optionLabel, 'user')
    const newResolved = resolved + 1
    // User decisions score higher (100%) than agent decisions (70%)
    const score = Math.round((newResolved / total) * 100)
    setInteractionScores({ steerability: Math.max(interactionScores.steerability, score) })
  }

  /** Lets the AI auto-decide by selecting the first option. */
  const handleAuto = (cpId: string, options: { label: string }[]) => {
    resolveControlPoint(cpId, options[0].label, 'agent')
    const newResolved = resolved + 1
    const score = Math.round((newResolved / total) * 70)
    setInteractionScores({ steerability: Math.max(interactionScores.steerability, score) })
  }

  // --- Render ---
  return (
    <div className="bg-[#141416] border border-zinc-800 rounded-xl overflow-hidden">
      {/* Header with resolution counter */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
        <div className="flex items-center gap-2">
          <Zap size={14} className="text-indigo-400" />
          <span className="text-sm font-medium text-zinc-300">Decision Points</span>
        </div>
        <span className="text-xs text-zinc-600">{resolved}/{total} resolved</span>
      </div>

      {/* Control point list */}
      <div className="divide-y divide-zinc-800/50">
        {controlPoints.map((cp) => (
          <div key={cp.id} className="px-4 py-3">
            {/* Expandable header row */}
            <button onClick={() => setExpanded(expanded === cp.id ? null : cp.id)}
              className="flex items-center gap-2 w-full text-left">
              {expanded === cp.id ? <ChevronDown size={12} className="text-zinc-600" /> : <ChevronRight size={12} className="text-zinc-600" />}
              <span className="text-xs">{urgencyIcon(cp.urgency)}</span>
              <span className="text-sm text-zinc-300 flex-1">{cp.label}</span>
              {/* Status badge: resolved or pending */}
              {cp.selected ? (
                <span className={`text-xs px-2 py-0.5 rounded-full ${cp.decidedBy === 'user' ? 'bg-indigo-500/20 text-indigo-400' : 'bg-zinc-700 text-zinc-400'}`}>
                  {cp.selected} {cp.decidedBy === 'user' ? '(you)' : '(auto)'}
                </span>
              ) : (
                <span className="text-xs text-yellow-400/60">pending</span>
              )}
            </button>

            {/* Expanded: show options for unresolved points */}
            {expanded === cp.id && !cp.selected && (
              <div className="mt-3 ml-6 space-y-2">
                {cp.options.map((opt) => (
                  <button key={opt.label} onClick={() => handleSelect(cp.id, opt.label)}
                    className="w-full text-left bg-zinc-900/50 border border-zinc-800 hover:border-indigo-500/40 rounded-lg px-3 py-2 transition-colors group">
                    <span className="text-sm text-zinc-200 group-hover:text-indigo-300">{opt.label}</span>
                    <p className="text-[11px] text-zinc-600 mt-0.5">{opt.description}</p>
                  </button>
                ))}
                {/* Delegate to AI option */}
                <button onClick={() => handleAuto(cp.id, cp.options)}
                  className="text-[11px] text-zinc-600 hover:text-zinc-400 transition-colors">
                  Let AI decide →
                </button>
              </div>
            )}

            {/* Expanded: show result for resolved points */}
            {expanded === cp.id && cp.selected && (
              <div className="mt-2 ml-6">
                <div className="text-xs text-zinc-500">
                  Selected <span className="text-indigo-400">{cp.selected}</span> — decided by {cp.decidedBy}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
