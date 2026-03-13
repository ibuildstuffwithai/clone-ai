/**
 * @file TechnicalProposal.tsx — Technical proposal review panel.
 *
 * Displays the AI-generated technical proposal for user review before
 * building starts. Shows collapsible sections for requirements, architecture
 * diagram, technology choices, integration points, compliance checklist,
 * and complexity/timeline estimates. User can approve to start building
 * or request changes via a text input.
 */

'use client'

import { useState } from 'react'
import { Check, X, ChevronDown, ChevronRight, Target, GitBranch, Plug, Shield, Clock, BarChart3, MessageSquare } from 'lucide-react'
import { useStore, type TechnicalProposal as TProposal } from '@/store/useStore'

// --- Sub-Components ---

/** Collapsible section container with icon and title. */
function Section({ title, icon: Icon, children, defaultOpen = true }: {
  title: string; icon: React.ElementType; children: React.ReactNode; defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="border border-zinc-800 rounded-lg overflow-hidden">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center gap-2 px-4 py-3 bg-zinc-900/50 hover:bg-zinc-800/50 transition-colors text-left">
        {open ? <ChevronDown size={14} className="text-zinc-500" /> : <ChevronRight size={14} className="text-zinc-500" />}
        <Icon size={14} className="text-indigo-400" />
        <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">{title}</span>
      </button>
      {open && <div className="px-4 py-3 border-t border-zinc-800/50">{children}</div>}
    </div>
  )
}

// --- Main Component ---

/**
 * TechnicalProposal — full-width panel for reviewing and approving
 * the AI's proposed architecture before the build phase begins.
 */
export default function TechnicalProposal({ proposal, onApprove, onRequestChanges }: {
  proposal: TProposal
  onApprove: () => void
  onRequestChanges: () => void
}) {
  const { enterpriseContext } = useStore()
  const [changeNotes, setChangeNotes] = useState('')
  const [showChangeInput, setShowChangeInput] = useState(false)

  // --- Render ---
  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="max-w-3xl mx-auto space-y-4">
        {/* Header with approval actions */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold text-zinc-200">Technical Proposal</h2>
            <p className="text-sm text-zinc-500">Review the proposed architecture before building begins</p>
          </div>
          {/* Action buttons — shown when not yet approved */}
          {proposal.approved === null && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowChangeInput(!showChangeInput)}
                className="flex items-center gap-2 text-sm px-4 py-2 rounded-lg border border-zinc-700 text-zinc-400 hover:text-zinc-200 hover:border-zinc-500 transition-colors"
              >
                <MessageSquare size={14} />
                Request Changes
              </button>
              <button
                onClick={onApprove}
                className="flex items-center gap-2 text-sm bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white px-5 py-2 rounded-lg transition-all"
              >
                <Check size={14} />
                Approve & Build
              </button>
            </div>
          )}
          {/* Approved badge */}
          {proposal.approved === true && (
            <div className="flex items-center gap-2 text-green-400 text-sm bg-green-500/10 px-3 py-1.5 rounded-lg">
              <Check size={14} /> Approved
            </div>
          )}
        </div>

        {/* Change request textarea — toggle visibility */}
        {showChangeInput && (
          <div className="bg-zinc-800/50 rounded-lg p-4 border border-zinc-700/50">
            <textarea
              value={changeNotes}
              onChange={(e) => setChangeNotes(e.target.value)}
              placeholder="What would you like changed?"
              rows={3}
              className="w-full bg-zinc-900/50 border border-zinc-700/50 rounded-lg px-4 py-2 text-sm text-zinc-200 outline-none resize-none focus:border-indigo-500/50 placeholder:text-zinc-600"
            />
            <div className="flex justify-end gap-2 mt-2">
              <button onClick={() => setShowChangeInput(false)} className="text-xs text-zinc-500 hover:text-zinc-300 px-3 py-1.5">Cancel</button>
              <button onClick={onRequestChanges} className="text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-1.5 rounded-lg">Submit</button>
            </div>
          </div>
        )}

        {/* Requirements Interpretation */}
        <Section title="Requirements Interpretation" icon={Target}>
          <ul className="space-y-2">
            {proposal.requirements.map((req, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-zinc-300">
                <span className="text-indigo-400 mt-0.5">•</span>
                <span>{req}</span>
              </li>
            ))}
          </ul>
        </Section>

        {/* Architecture diagram (monospace pre block) */}
        <Section title="Architecture" icon={GitBranch}>
          <pre className="text-sm text-zinc-300 whitespace-pre-wrap font-mono leading-relaxed bg-zinc-900/50 rounded-lg p-4">
            {proposal.architecture}
          </pre>
        </Section>

        {/* Technology Choices — each with rationale */}
        <Section title="Technology Choices" icon={BarChart3}>
          <div className="space-y-3">
            {proposal.technologyChoices.map((tc, i) => (
              <div key={i} className="flex items-start gap-3 p-3 bg-zinc-800/30 rounded-lg">
                <div className="w-2 h-2 rounded-full bg-indigo-500 mt-2 shrink-0" />
                <div>
                  <div className="text-sm font-medium text-indigo-300">{tc.tech}</div>
                  <div className="text-xs text-zinc-500 mt-0.5">{tc.reason}</div>
                </div>
              </div>
            ))}
          </div>
        </Section>

        {/* Integration Points — external system connections */}
        <Section title="Integration Points" icon={Plug}>
          <div className="space-y-2">
            {proposal.integrationPoints.map((ip, i) => (
              <div key={i} className="flex items-center gap-3 p-3 bg-zinc-800/30 rounded-lg">
                <Plug size={14} className="text-purple-400 shrink-0" />
                <div>
                  <div className="text-sm font-medium text-zinc-300">{ip.system}</div>
                  <div className="text-xs text-zinc-500">{ip.purpose}</div>
                </div>
              </div>
            ))}
            {proposal.integrationPoints.length === 0 && (
              <p className="text-sm text-zinc-600">No external integrations required.</p>
            )}
          </div>
        </Section>

        {/* Compliance Checklist — check/x icons for each item */}
        <Section title="Compliance Checklist" icon={Shield}>
          <div className="space-y-1.5">
            {proposal.complianceChecklist.map((item, i) => (
              <div key={i} className="flex items-center gap-3 text-sm">
                {item.met ? (
                  <Check size={14} className="text-green-500 shrink-0" />
                ) : (
                  <X size={14} className="text-zinc-600 shrink-0" />
                )}
                <span className={item.met ? 'text-zinc-300' : 'text-zinc-600'}>{item.item}</span>
              </div>
            ))}
          </div>
        </Section>

        {/* Complexity & Timeline summary cards */}
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 rounded-lg border border-zinc-800 bg-zinc-900/30">
            <div className="flex items-center gap-2 text-xs text-zinc-500 mb-2">
              <BarChart3 size={12} />
              Estimated Complexity
            </div>
            {/* Color-coded complexity level */}
            <div className={`text-lg font-semibold ${
              proposal.complexity === 'Low' ? 'text-green-400' :
              proposal.complexity === 'Medium' ? 'text-yellow-400' :
              proposal.complexity === 'High' ? 'text-orange-400' : 'text-red-400'
            }`}>
              {proposal.complexity}
            </div>
          </div>
          <div className="p-4 rounded-lg border border-zinc-800 bg-zinc-900/30">
            <div className="flex items-center gap-2 text-xs text-zinc-500 mb-2">
              <Clock size={12} />
              Estimated Timeline
            </div>
            <div className="text-lg font-semibold text-zinc-200">{proposal.timeline}</div>
          </div>
        </div>

        {/* Enterprise context note — shown when context is configured */}
        {enterpriseContext.configured && (
          <div className="p-3 rounded-lg bg-indigo-500/5 border border-indigo-500/20 text-xs text-indigo-400/80">
            💡 This proposal was generated with your enterprise context ({enterpriseContext.organization.name}) — technology choices, compliance requirements, and integrations are tailored to your environment.
          </div>
        )}
      </div>
    </div>
  )
}
