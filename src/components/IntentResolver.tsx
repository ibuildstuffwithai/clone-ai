/**
 * @file IntentResolver.tsx — Intent resolution modal (Pillar 1: Alignment).
 *
 * A full-screen overlay that shows the AI's parsed understanding of the
 * user's request before building starts. Displays:
 *   - Parsed requirements (editable, removable, addable)
 *   - Detected ambiguities (warnings)
 *   - Clarifying questions (optional answers)
 *
 * User confirms or cancels to proceed to the build phase.
 * Confirming bumps the alignment interaction score.
 */

'use client'

import { useState } from 'react'
import { X, Check, AlertTriangle, HelpCircle, Edit3 } from 'lucide-react'
import { useStore } from '@/store/useStore'

export default function IntentResolver() {
  // --- State Management ---
  const { intentResolution, setIntentResolution, confirmIntent, setShowIntentResolver, setBuildPhase, setInteractionScores } = useStore()
  const [editingIdx, setEditingIdx] = useState<number | null>(null)
  const [editValue, setEditValue] = useState('')
  const [answers, setAnswers] = useState<Record<number, string>>({})

  // --- Event Handlers ---

  /** Confirms intent, merges any user answers, and transitions to building. */
  const handleConfirm = () => {
    const answeredClarifications = intentResolution.clarifications.map((c, i) => ({
      ...c,
      a: answers[i] || c.a,
    }))
    setIntentResolution({ clarifications: answeredClarifications, confirmed: true })
    confirmIntent()
    setInteractionScores({ alignment: 70 })
    setShowIntentResolver(false)
    setBuildPhase('building')
  }

  /** Enters edit mode for a specific requirement. */
  const handleEditReq = (idx: number) => {
    setEditingIdx(idx)
    setEditValue(intentResolution.requirements[idx])
  }

  /** Saves the edited requirement text. */
  const handleSaveEdit = () => {
    if (editingIdx === null) return
    const newReqs = [...intentResolution.requirements]
    newReqs[editingIdx] = editValue
    setIntentResolution({ requirements: newReqs })
    setEditingIdx(null)
  }

  /** Removes a requirement from the list. */
  const handleRemoveReq = (idx: number) => {
    setIntentResolution({
      requirements: intentResolution.requirements.filter((_, i) => i !== idx),
    })
  }

  /** Adds a new placeholder requirement for the user to edit. */
  const handleAddReq = () => {
    setIntentResolution({
      requirements: [...intentResolution.requirements, 'New requirement...'],
    })
  }

  // --- Render ---
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-[#141416] border border-zinc-800 rounded-2xl w-full max-w-2xl max-h-[80vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
          <div>
            <h2 className="text-lg font-semibold text-zinc-200">Intent Resolution</h2>
            <p className="text-xs text-zinc-500 mt-0.5">Confirm what I understood before building</p>
          </div>
          <button onClick={() => { setShowIntentResolver(false); setBuildPhase('idle') }}
            className="text-zinc-600 hover:text-zinc-400 transition-colors">
            <X size={18} />
          </button>
        </div>

        {/* Parsed Requirements — editable list */}
        <div className="px-6 py-4">
          <h3 className="text-sm font-medium text-indigo-400 flex items-center gap-2 mb-3">
            <Check size={14} /> What I Understood
          </h3>
          <div className="space-y-2">
            {intentResolution.requirements.map((req, i) => (
              <div key={i} className="flex items-start gap-2 group">
                {editingIdx === i ? (
                  // Inline edit mode
                  <div className="flex-1 flex gap-2">
                    <input value={editValue} onChange={(e) => setEditValue(e.target.value)}
                      className="flex-1 bg-zinc-900 border border-indigo-500/50 rounded-lg px-3 py-1.5 text-sm text-zinc-200 outline-none"
                      autoFocus onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit()} />
                    <button onClick={handleSaveEdit} className="text-green-400 hover:text-green-300"><Check size={14} /></button>
                  </div>
                ) : (
                  // Display mode with hover edit/delete buttons
                  <>
                    <span className="text-green-400 mt-0.5 shrink-0">✓</span>
                    <span className="text-sm text-zinc-300 flex-1">{req}</span>
                    <button onClick={() => handleEditReq(i)}
                      className="opacity-0 group-hover:opacity-100 text-zinc-600 hover:text-indigo-400 transition-all">
                      <Edit3 size={12} />
                    </button>
                    <button onClick={() => handleRemoveReq(i)}
                      className="opacity-0 group-hover:opacity-100 text-zinc-600 hover:text-red-400 transition-all">
                      <X size={12} />
                    </button>
                  </>
                )}
              </div>
            ))}
            <button onClick={handleAddReq}
              className="text-xs text-indigo-400/60 hover:text-indigo-400 transition-colors mt-1">
              + Add requirement
            </button>
          </div>
        </div>

        {/* Ambiguities — warning indicators */}
        {intentResolution.ambiguities.length > 0 && (
          <div className="px-6 py-4 border-t border-zinc-800/50">
            <h3 className="text-sm font-medium text-yellow-400 flex items-center gap-2 mb-3">
              <AlertTriangle size={14} /> Ambiguities Detected
            </h3>
            <div className="space-y-2">
              {intentResolution.ambiguities.map((amb, i) => (
                <div key={i} className="flex items-start gap-2 bg-yellow-500/5 border border-yellow-500/10 rounded-lg px-3 py-2">
                  <span className="text-yellow-400 mt-0.5 shrink-0">⚠</span>
                  <span className="text-sm text-yellow-200/80">{amb}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Clarifying Questions — optional text inputs */}
        {intentResolution.clarifications.length > 0 && (
          <div className="px-6 py-4 border-t border-zinc-800/50">
            <h3 className="text-sm font-medium text-purple-400 flex items-center gap-2 mb-3">
              <HelpCircle size={14} /> Questions to Clarify
            </h3>
            <div className="space-y-3">
              {intentResolution.clarifications.map((c, i) => (
                <div key={i} className="bg-zinc-900/50 border border-zinc-800 rounded-lg px-4 py-3">
                  <p className="text-sm text-zinc-300 mb-2">{c.q}</p>
                  <input
                    value={answers[i] || ''}
                    onChange={(e) => setAnswers({ ...answers, [i]: e.target.value })}
                    placeholder="Your answer (optional — skip to let AI decide)"
                    className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg px-3 py-1.5 text-sm text-zinc-200 placeholder-zinc-600 outline-none focus:border-purple-500/50"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-zinc-800">
          <span className="text-[10px] text-zinc-600">Edit requirements above or answer questions, then confirm</span>
          <div className="flex items-center gap-2">
            <button onClick={() => { setShowIntentResolver(false); setBuildPhase('idle') }}
              className="px-4 py-2 text-sm text-zinc-500 hover:text-zinc-300 transition-colors">
              Cancel
            </button>
            <button onClick={handleConfirm}
              className="px-5 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors">
              Confirm & Build
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
