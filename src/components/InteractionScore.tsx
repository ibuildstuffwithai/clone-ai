/**
 * @file InteractionScore.tsx — 4-pillar interaction quality score bar.
 *
 * Renders a bottom bar showing the overall interaction quality score
 * and its four constituent pillars:
 *   1. Alignment — how well the AI understood the user's intent
 *   2. Steerability — how many decisions the user controlled vs AI
 *   3. Verification — how many output artifacts the user approved
 *   4. Adaptability — how many learned preferences are active
 *
 * Each pillar is shown as a circular progress indicator with a
 * contextual stat underneath. A mini decision timeline shows the
 * last 8 control point resolutions.
 */

'use client'

import { useStore } from '@/store/useStore'

// --- Sub-Components ---

/**
 * CircularProgress — SVG ring progress indicator with color thresholds:
 * red (<33), yellow (33-66), green (>66).
 */
function CircularProgress({ value, size = 48, stroke = 4, label }: { value: number; size?: number; stroke?: number; label: string }) {
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  // Offset determines how much of the ring is "filled"
  const offset = circumference - (value / 100) * circumference
  const color = value < 33 ? '#ef4444' : value < 66 ? '#eab308' : '#22c55e'

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          {/* Background track */}
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#27272a" strokeWidth={stroke} />
          {/* Filled progress arc */}
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={color} strokeWidth={stroke}
            strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round"
            className="transition-all duration-700" />
        </svg>
        {/* Numeric value centered inside the ring */}
        <span className="absolute inset-0 flex items-center justify-center text-xs font-bold" style={{ color }}>
          {value}
        </span>
      </div>
      <span className="text-[10px] text-zinc-500 text-center leading-tight">{label}</span>
    </div>
  )
}

// --- Main Component ---

/**
 * InteractionScore — bottom bar with overall + per-pillar quality scores.
 * Also shows a mini timeline of recent control-point decisions.
 */
export default function InteractionScore() {
  const { interactionScores, controlPoints, verificationArtifacts, preferences, intentResolution } = useStore()
  const { alignment, steerability, verification, adaptability } = interactionScores

  // Weighted average: alignment 30%, steerability 25%, verification 25%, adaptability 20%
  const overall = Math.round((alignment * 0.3 + steerability * 0.25 + verification * 0.25 + adaptability * 0.2))

  // --- Derived Stats ---
  const userDecisions = controlPoints.filter(cp => cp.decidedBy === 'user').length
  const silentDecisions = controlPoints.filter(cp => cp.decidedBy === 'agent').length
  const approvedVerifications = verificationArtifacts.filter(v => v.status === 'approved').length
  const enabledPrefs = preferences.filter(p => p.enabled).length

  // --- Render ---
  return (
    <div className="border-t border-zinc-800 bg-[#111113] px-4 py-3">
      <div className="flex items-center gap-6">
        {/* Overall score (larger ring) */}
        <div className="flex items-center gap-3 pr-4 border-r border-zinc-800">
          <CircularProgress value={overall} size={56} stroke={5} label="" />
          <div>
            <div className="text-xs font-semibold text-zinc-300">Interaction Quality</div>
            <div className="text-[10px] text-zinc-600">4-pillar score</div>
          </div>
        </div>

        {/* Individual pillar scores with contextual stats */}
        <div className="flex items-start gap-5 flex-1">
          <div className="flex flex-col gap-1">
            <CircularProgress value={alignment} size={40} stroke={3} label="Alignment" />
            <div className="text-[9px] text-zinc-600 max-w-[100px] truncate">
              Clarifications: {intentResolution.clarifications.length}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <CircularProgress value={steerability} size={40} stroke={3} label="Steerability" />
            <div className="text-[9px] text-zinc-600 max-w-[100px] truncate">
              User: {userDecisions} | Auto: {silentDecisions}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <CircularProgress value={verification} size={40} stroke={3} label="Verification" />
            <div className="text-[9px] text-zinc-600 max-w-[100px] truncate">
              Approved: {approvedVerifications}/{verificationArtifacts.length}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <CircularProgress value={adaptability} size={40} stroke={3} label="Adaptability" />
            <div className="text-[9px] text-zinc-600 max-w-[100px] truncate">
              Prefs: {enabledPrefs}
            </div>
          </div>
        </div>

        {/* Mini decision timeline — dots colored by who decided */}
        {controlPoints.length > 0 && (
          <div className="flex items-center gap-1 pl-4 border-l border-zinc-800">
            {controlPoints.slice(-8).map((cp) => (
              <div key={cp.id} title={cp.label}
                className={`w-2.5 h-2.5 rounded-full ${cp.decidedBy === 'user' ? 'bg-indigo-500' : 'bg-zinc-600'}`} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
