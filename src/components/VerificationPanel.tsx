/**
 * @file VerificationPanel.tsx — Output verification modal (Pillar 3: Verification).
 *
 * Full-screen overlay for reviewing AI-generated output artifacts before
 * accepting them. Supports multiple artifact types (preview, API test,
 * data, diff) displayed as tabs. Each artifact can be individually
 * approved or rejected. When all artifacts are reviewed, user can
 * finalize the build. Approvals update the verification interaction score.
 */

'use client'

import { useState } from 'react'
import { CheckCircle, XCircle, Eye, Code2, Database, Layout } from 'lucide-react'
import { useStore } from '@/store/useStore'

// Maps artifact types to their display config (icon, label, color)
const typeConfig: Record<string, { icon: typeof Eye; label: string; color: string }> = {
  preview: { icon: Layout, label: 'Browser Preview', color: 'text-blue-400' },
  'api-test': { icon: Code2, label: 'API Test', color: 'text-green-400' },
  data: { icon: Database, label: 'Data Preview', color: 'text-purple-400' },
  diff: { icon: Code2, label: 'Code Diff', color: 'text-yellow-400' },
  custom: { icon: Eye, label: 'Custom', color: 'text-zinc-400' },
}

export default function VerificationPanel() {
  // --- State Management ---
  const { verificationArtifacts, updateVerificationStatus, setInteractionScores,
    intentResolution, setShowVerificationPanel, setBuildPhase } = useStore()
  const [activeTab, setActiveTab] = useState(0)

  // Don't render if there are no artifacts to verify
  if (verificationArtifacts.length === 0) return null

  // --- Event Handlers ---

  /** Approves an artifact and updates the verification score proportionally. */
  const handleApprove = (idx: number) => {
    updateVerificationStatus(idx, 'approved')
    const approved = verificationArtifacts.filter(v => v.status === 'approved').length + 1
    const score = Math.round((approved / verificationArtifacts.length) * 100)
    setInteractionScores({ verification: score })
  }

  /** Rejects an artifact (marks it as needing work). */
  const handleReject = (idx: number) => {
    updateVerificationStatus(idx, 'rejected')
  }

  // --- Derived State ---
  const allDone = verificationArtifacts.every(v => v.status !== 'pending')
  const allApproved = verificationArtifacts.every(v => v.status === 'approved')

  /** Closes the panel and finalizes scores based on approval status. */
  const handleFinish = () => {
    if (allApproved) {
      setInteractionScores({ alignment: 100, verification: 100 })
    }
    setShowVerificationPanel(false)
    setBuildPhase('complete')
  }

  // --- Render ---
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-[#141416] border border-zinc-800 rounded-2xl w-full max-w-3xl max-h-[80vh] overflow-hidden shadow-2xl flex flex-col">
        {/* Header with status dots for each artifact */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
          <div>
            <h2 className="text-lg font-semibold text-zinc-200">Verification</h2>
            <p className="text-xs text-zinc-500 mt-0.5">Review each output artifact</p>
          </div>
          <div className="flex items-center gap-2">
            {/* Status dots: green=approved, red=rejected, gray=pending */}
            {verificationArtifacts.map((v, i) => (
              <span key={i} className={`w-2 h-2 rounded-full ${v.status === 'approved' ? 'bg-green-500' : v.status === 'rejected' ? 'bg-red-500' : 'bg-zinc-600'}`} />
            ))}
          </div>
        </div>

        {/* Artifact type tabs */}
        <div className="flex border-b border-zinc-800 overflow-x-auto">
          {verificationArtifacts.map((v, i) => {
            const cfg = typeConfig[v.type] || typeConfig.custom
            const Icon = cfg.icon
            return (
              <button key={i} onClick={() => setActiveTab(i)}
                className={`flex items-center gap-1.5 px-4 py-2.5 text-xs border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === i ? `border-indigo-500 ${cfg.color}` : 'border-transparent text-zinc-600 hover:text-zinc-400'
                }`}>
                <Icon size={12} />
                {cfg.label}
                {v.status === 'approved' && <span className="text-green-400">✓</span>}
                {v.status === 'rejected' && <span className="text-red-400">✗</span>}
              </button>
            )
          })}
        </div>

        {/* Artifact content area */}
        <div className="flex-1 overflow-y-auto p-6">
          {verificationArtifacts[activeTab] && (
            <div>
              {/* Preview type renders in an iframe; others show as code */}
              {verificationArtifacts[activeTab].type === 'preview' ? (
                <div className="bg-white rounded-lg overflow-hidden" style={{ minHeight: 300 }}>
                  <iframe srcDoc={verificationArtifacts[activeTab].content}
                    className="w-full h-[300px] border-0" title="Preview" sandbox="allow-scripts" />
                </div>
              ) : (
                <pre className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 text-xs text-zinc-300 overflow-auto max-h-[300px] whitespace-pre-wrap">
                  {verificationArtifacts[activeTab].content}
                </pre>
              )}

              {/* Requirements checklist — cross-reference against intent */}
              {intentResolution.requirements.length > 0 && (
                <div className="mt-4">
                  <h4 className="text-xs font-medium text-zinc-500 mb-2">Requirements Checklist</h4>
                  <div className="space-y-1">
                    {intentResolution.requirements.map((req, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs text-zinc-400">
                        <span className="text-green-400">☐</span>
                        {req}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Action buttons — approve/reject for pending; finish when all done */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-zinc-800">
          <div className="flex items-center gap-2">
            {verificationArtifacts[activeTab]?.status === 'pending' && (
              <>
                <button onClick={() => handleApprove(activeTab)}
                  className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-green-600/20 text-green-400 hover:bg-green-600/30 rounded-lg transition-colors">
                  <CheckCircle size={14} /> Looks Good
                </button>
                <button onClick={() => handleReject(activeTab)}
                  className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-red-600/20 text-red-400 hover:bg-red-600/30 rounded-lg transition-colors">
                  <XCircle size={14} /> Needs Work
                </button>
              </>
            )}
          </div>
          {/* Finish button — appears when all artifacts have been reviewed */}
          {allDone && (
            <button onClick={handleFinish}
              className="px-5 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors">
              {allApproved ? 'Complete ✓' : 'Continue with Issues'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
